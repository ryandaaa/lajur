import { DurableObject } from 'cloudflare:workers';
import { Buffer } from 'node:buffer';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { clock, demo, empty } from '../model.js';

const SCRYPT_OPTIONS = {
  N: 32768,
  r: 8,
  p: 3,
  maxmem: 64 * 1024 * 1024,
};

const randomHex = () => randomBytes(32).toString('hex');

const derive = (password, salt) =>
  new Promise((resolve, reject) => {
    scrypt(password, salt, 64, SCRYPT_OPTIONS, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });

const fail = (status, error = 'Permintaan tidak valid') => ({ status, error });

function credentials(body) {
  const email = String(body?.email).trim().toLowerCase();
  const password = body?.password;
  if (
    !/^\S+@\S+\.\S+$/.test(email) ||
    email.length > 200 ||
    typeof password !== 'string' ||
    password.length < 12 ||
    password.length > 200
  ) {
    return null;
  }
  return { email, password };
}

function isUniqueError(err) {
  return String(err?.message || err).includes('UNIQUE');
}

export class Accounts extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.limits = new Map();
    ctx.blockConcurrencyWhile(async () => {
      this.sql.exec(
        'CREATE TABLE IF NOT EXISTS users(email TEXT PRIMARY KEY, business TEXT NOT NULL, owner INTEGER NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL)',
      );
      this.sql.exec(
        'CREATE INDEX IF NOT EXISTS idx_users_business ON users(business)',
      );
      this.sql.exec(
        'CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, email TEXT NOT NULL, expires INTEGER NOT NULL)',
      );
      this.sql.exec(
        'CREATE INDEX IF NOT EXISTS idx_sessions_email ON sessions(email)',
      );
    });
  }

  checkLimit(ip, now) {
    for (const [key, v] of this.limits) {
      if (v.until < now) this.limits.delete(key);
    }
    const key = ip || '';
    if (!this.limits.has(key)) this.limits.set(key, { n: 0, until: now + 60000 });
    const entry = this.limits.get(key);
    entry.n += 1;
    return entry.n <= 15;
  }

  createSession(email, now, oldToken) {
    const token = randomHex();
    this.ctx.storage.transactionSync(() => {
      this.sql.exec(
        'DELETE FROM sessions WHERE expires <= ? OR token = ?',
        now,
        oldToken || '',
      );
      this.sql.exec(
        'INSERT INTO sessions(token, email, expires) VALUES(?, ?, ?)',
        token,
        email,
        now + 86400000,
      );
    });
    return token;
  }

  session(token) {
    if (!token || typeof token !== 'string') return null;
    const row = this.sql
      .exec(
        'SELECT u.email, u.owner, u.business FROM sessions s JOIN users u ON s.email = u.email WHERE s.token = ? AND s.expires > ?',
        token,
        Date.now(),
      )
      .toArray()[0];
    if (!row) return null;
    const owner = row.owner === 1 ? 1 : 0;
    const staff = owner
      ? this.sql
          .exec(
            'SELECT email FROM users WHERE business = ? AND owner = 0',
            row.business,
          )
          .toArray()
          .map((x) => x.email)
      : [];
    return {
      email: row.email,
      owner,
      business: String(row.business),
      staff,
    };
  }

  async register({ ip, body, oldToken }) {
    const now = Date.now();
    if (!this.checkLimit(ip, now)) {
      return fail(429, 'Coba lagi dalam satu menit.');
    }
    const creds = credentials(body);
    if (!creds) {
      return fail(400, 'Masukkan email dan sandi 12–200 karakter.');
    }
    if (
      typeof body.name !== 'string' ||
      !body.name.trim() ||
      body.name.length > 60
    ) {
      return fail(400, 'Permintaan tidak valid');
    }
    const salt = randomHex();
    const hash = await derive(creds.password, salt);
    const existing = this.sql
      .exec('SELECT 1 FROM users WHERE email = ?', creds.email)
      .toArray()[0];
    if (existing) return fail(409, 'Email sudah digunakan.');
    const id = this.env.BUSINESS.newUniqueId();
    const business = id.toString();
    clock.zone = this.env.TZ;
    const data = body.demo ? demo() : empty(body.name.trim());
    const initResult = await this.env.BUSINESS.get(id).init(data);
    if (initResult?.error) return initResult;
    try {
      this.sql.exec(
        'INSERT INTO users(email, business, owner, salt, hash) VALUES(?, ?, ?, ?, ?)',
        creds.email,
        business,
        1,
        salt,
        Buffer.from(hash).toString('hex'),
      );
    } catch (err) {
      if (isUniqueError(err)) return fail(409, 'Email sudah digunakan.');
      throw err;
    }
    const token = this.createSession(creds.email, now, oldToken);
    return { token };
  }

  async login({ ip, body, oldToken }) {
    const now = Date.now();
    if (!this.checkLimit(ip, now)) {
      return fail(429, 'Coba lagi dalam satu menit.');
    }
    const creds = credentials(body);
    if (!creds) {
      return fail(400, 'Masukkan email dan sandi 12–200 karakter.');
    }
    const row = this.sql
      .exec('SELECT salt, hash FROM users WHERE email = ?', creds.email)
      .toArray()[0];
    const salt = row?.salt || randomHex();
    const hash = await derive(creds.password, salt);
    const expected = row ? Buffer.from(row.hash, 'hex') : null;
    const matched =
      expected &&
      expected.length === hash.length &&
      timingSafeEqual(expected, hash);
    if (!matched) return fail(401, 'Email atau sandi salah.');
    const token = this.createSession(creds.email, now, oldToken);
    return { token };
  }

  async addStaff({ ip, token, body }) {
    const now = Date.now();
    if (!this.checkLimit(ip, now)) {
      return fail(429, 'Coba lagi dalam satu menit.');
    }
    const creds = credentials(body);
    if (!creds) {
      return fail(400, 'Masukkan email dan sandi 12–200 karakter.');
    }
    const user = this.session(token);
    if (!user?.owner || body.business !== user.business) {
      return fail(403, 'Permintaan tidak valid');
    }
    const existing = this.sql
      .exec('SELECT 1 FROM users WHERE email = ?', creds.email)
      .toArray()[0];
    if (existing) return fail(409, 'Email sudah digunakan.');
    const salt = randomHex();
    const hash = await derive(creds.password, salt);
    try {
      this.sql.exec(
        'INSERT INTO users(email, business, owner, salt, hash) VALUES(?, ?, ?, ?, ?)',
        creds.email,
        user.business,
        0,
        salt,
        Buffer.from(hash).toString('hex'),
      );
    } catch (err) {
      if (isUniqueError(err)) return fail(409, 'Email sudah digunakan.');
      throw err;
    }
    return {};
  }

  removeStaff({ token, email, business }) {
    const user = this.session(token);
    if (!user?.owner || business !== user.business) {
      return fail(403, 'Permintaan tidak valid');
    }
    if (typeof email !== 'string') return {};
    this.ctx.storage.transactionSync(() => {
      const target = this.sql
        .exec(
          'SELECT email FROM users WHERE business = ? AND email = ? AND owner = 0',
          user.business,
          email,
        )
        .toArray()[0];
      if (target) {
        this.sql.exec(
          'DELETE FROM users WHERE business = ? AND email = ? AND owner = 0',
          user.business,
          email,
        );
        this.sql.exec('DELETE FROM sessions WHERE email = ?', email);
      }
    });
    return {};
  }

  logout(token) {
    if (token && typeof token === 'string') {
      this.sql.exec('DELETE FROM sessions WHERE token = ?', token);
    }
    return {};
  }
}
