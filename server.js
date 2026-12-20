import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { empty, demo } from './model.js';
import { applyCommand } from './commands.js';

const token = () => randomBytes(32).toString('hex');
const derive = (password, salt) =>
  promisify(scrypt)(password, salt, 64, {
    N: 32768,
    r: 8,
    p: 3,
    maxmem: 64 * 1024 * 1024,
  });
function check(ok, status = 400, message = 'Permintaan tidak valid') {
  if (!ok) throw Object.assign(Error(message), { status });
}
export function start(file, origin) {
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS businesses(id INTEGER PRIMARY KEY, rev INTEGER NOT NULL DEFAULT 1, data TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS users(email TEXT PRIMARY KEY, business INTEGER NOT NULL REFERENCES businesses(id), owner INTEGER NOT NULL, salt TEXT NOT NULL, hash BLOB NOT NULL);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, email TEXT NOT NULL REFERENCES users(email) ON DELETE CASCADE, expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS audit(business INTEGER, rev INTEGER,email TEXT,op TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(business,rev));`);
  const sql = (q) => db.prepare(q);
  function tx(fn) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const r = fn();
      db.exec('COMMIT');
      return r;
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  }
  const limits = new Map();
  const server = createServer(async (req, res) => {
    const path = req.url.split('?')[0];
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    );
    const send = (data, status = 200) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(data));
    };
    try {
      if (!path.startsWith('/api/')) {
        const f = path === '/' ? 'index.html' : path.slice(1);
        check(
          /^(index\.html|l\.svg|Onest-LICENSE\.txt|assets\/[\w.-]+\.(js|css|woff2))$/.test(
            f,
          ),
          404,
        );
        const bytes = await readFile(new URL('./dist/' + f, import.meta.url));
        res.setHeader(
          'Content-Type',
          {
            '.html': 'text/html',
            '.css': 'text/css',
            '.js': 'text/javascript',
            '.svg': 'image/svg+xml',
            '.woff2': 'font/woff2',
          }[extname(f)] || 'text/plain',
        );
        return res.end(bytes);
      }
      const sid =
        req.headers.cookie?.match(/(?:^|; *)lajur=([a-f0-9]{64})/)?.[1] || '';
      const now = Date.now();
      const cookie = (value, age) =>
        res.setHeader(
          'Set-Cookie',
          'lajur=' +
            value +
            '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' +
            age +
            (origin.startsWith('https:') ? '; Secure' : ''),
        );
      let body = {};
      if (req.method === 'POST') {
        check(
          req.headers.origin === origin &&
            req.headers['content-type'] === 'application/json',
          403,
        );
        const parts = [];
        let size = 0;
        for await (const chunk of req) {
          size += chunk.length;
          check(size <= 8e6, 413);
          parts.push(chunk);
        }
        try {
          body = JSON.parse(Buffer.concat(parts).toString());
        } catch {
          check(false);
        }
        check(body && typeof body === 'object');
      } else check(req.method === 'GET' && path === '/api/session', 405);
      const current = () =>
        sql(
          'SELECT u.email,u.owner,u.business FROM sessions s JOIN users u ON s.email=u.email WHERE s.token=? AND s.expires>?',
        ).get(sid, Date.now());
      if (path === '/api/logout') {
        sql('DELETE FROM sessions WHERE token=?').run(sid);
        cookie('', 0);
        return send({});
      }
      if (['/api/register', '/api/login', '/api/staff'].includes(path)) {
        const ip = req.socket.remoteAddress;
        for (const [key, v] of limits) if (v.until < now) limits.delete(key);
        if (!limits.has(ip)) limits.set(ip, { n: 0, until: now + 60000 });
        check(++limits.get(ip).n <= 15, 429, 'Coba lagi dalam satu menit.');
        const email = String(body.email).trim().toLowerCase(),
          password = body.password;
        check(
          /^\S+@\S+\.\S+$/.test(email) &&
            email.length <= 200 &&
            typeof password === 'string' &&
            password.length >= 12 &&
            password.length <= 200,
          400,
          'Masukkan email dan sandi 12–200 karakter.',
        );
        const row = sql('SELECT * FROM users WHERE email=?').get(email);
        const salt = row?.salt || token();
        const hash = await derive(password, salt);
        if (path === '/api/login')
          check(
            row && timingSafeEqual(row.hash, hash),
            401,
            'Email atau sandi salah.',
          );
        else {
          const staff = path === '/api/staff',
            user = current();
          if (staff) check(user?.owner && body.business === user.business, 403);
          else
            check(
              typeof body.name === 'string' &&
                body.name.trim() &&
                body.name.length <= 60,
            );
          check(!row, 409, 'Email sudah digunakan.');
          tx(() => {
            const id = staff
              ? user.business
              : sql('INSERT INTO businesses(data) VALUES(?)').run(
                  JSON.stringify(body.demo ? demo() : empty(body.name.trim())),
                ).lastInsertRowid;
            sql('INSERT INTO users VALUES(?,?,?,?,?)').run(
              email,
              id,
              staff ? 0 : 1,
              salt,
              hash,
            );
          });
          if (staff) return send({});
        }
        const key = token();
        sql('DELETE FROM sessions WHERE expires<=? OR token=?').run(now, sid);
        sql('INSERT INTO sessions VALUES(?,?,?)').run(
          key,
          email,
          now + 86400000,
        );
        cookie(key, 86400);
        return send({});
      }
      const user = current();
      check(user, 401, 'Silakan masuk kembali.');
      const { business, email, owner } = user;
      if (path === '/api/session') {
        const row = sql('SELECT * FROM businesses WHERE id=?').get(business);
        return send({
          ...user,
          rev: row.rev,
          data: JSON.parse(row.data),
          staff: owner
            ? sql('SELECT email FROM users WHERE business=? AND owner=0')
                .all(business)
                .map((x) => x.email)
            : [],
        });
      }
      check(body.business === business, 403);
      if (path === '/api/remove') {
        check(owner, 403);
        sql('DELETE FROM users WHERE business=? AND email=? AND owner=0').run(
          business,
          body.email,
        );
        return send({});
      }
      check(path === '/api/command', 404);
      if (['restore', 'rename'].includes(body.op)) check(owner, 403);
      const result = tx(() => {
        const row = sql('SELECT * FROM businesses WHERE id=?').get(business);
        check(
          body.rev === row.rev,
          409,
          'Data berubah di perangkat lain. Muat ulang sebelum melanjutkan.',
        );
        let data;
        try {
          data = applyCommand(JSON.parse(row.data), body, owner, email);
        } catch {
          check(false, 422, 'Periksa nominal, stok, dan kelengkapan data.');
        }
        sql('UPDATE businesses SET data=?,rev=rev+1 WHERE id=?').run(
          JSON.stringify(data),
          business,
        );
        sql('INSERT INTO audit(business,rev,email,op) VALUES(?,?,?,?)').run(
          business,
          row.rev + 1,
          email,
          body.op,
        );
        return { data, rev: row.rev + 1 };
      });
      send(result);
    } catch (e) {
      send(
        { error: e.status ? e.message : 'Kesalahan server' },
        e.status || 500,
      );
    }
  });
  server.on('close', () => db.close());
  return server;
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  process.umask(0o077);
  const port = Number(process.env.PORT || 3000);
  start(
    process.env.DB_PATH || 'lajur.sqlite',
    process.env.ORIGIN || 'http://localhost:' + port,
  ).listen(port, process.env.HOST || '127.0.0.1', () =>
    console.log('Lajur listening on', port),
  );
}
