import { clock } from '../model.js';

export { Accounts } from './accounts.js';
export { Business } from './business.js';

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function check(ok, status = 400, message = 'Permintaan tidak valid') {
  if (!ok) throw new HttpError(status, message);
}

function unwrap(result) {
  if (result?.error) {
    throw new HttpError(result.status || 500, result.error);
  }
  return result;
}

function json(data, status = 200, extraHeaders = {}) {
  const headers = new Headers(extraHeaders);
  headers.set('Content-Type', 'application/json');
  return new Response(JSON.stringify(data), { status, headers });
}

// Frontend dan API bisa berada di subdomain berbeda. connect-src mengizinkan
// origin API saat frontend memanggilnya lintas subdomain.
function securityHeaders(env) {
  const api = env.API_ORIGIN ? ' ' + env.API_ORIGIN : '';
  return {
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': `default-src 'self'; connect-src 'self'${api}; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`,
  };
}

async function api(request, env, path) {
  const sid =
    request.headers
      .get('cookie')
      ?.match(/(?:^|; *)lajur=([a-f0-9]{64})/)?.[1] || '';
  const secure = env.ORIGIN?.startsWith('https:') ? '; Secure' : '';
  const makeCookie = (value, maxAge) =>
    'lajur=' +
    value +
    '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' +
    maxAge +
    secure;

  let body = {};
  if (request.method === 'POST') {
    check(
      request.headers.get('origin') === env.ORIGIN,
      403,
      'Buka Lajur melalui ' + env.ORIGIN + ' agar bisa menyimpan.',
    );
    check(request.headers.get('content-type') === 'application/json', 403);
    const buf = await request.arrayBuffer();
    check(buf.byteLength <= 8e6, 413);
    try {
      body = JSON.parse(new TextDecoder().decode(buf));
    } catch {
      check(false);
    }
    check(body && typeof body === 'object');
  } else {
    check(request.method === 'GET' && path === '/api/session', 405);
  }

  const accounts = env.ACCOUNTS.get(env.ACCOUNTS.idFromName('global'));

  if (path === '/api/logout') {
    unwrap(await accounts.logout(sid));
    return json({}, 200, { 'Set-Cookie': makeCookie('', 0) });
  }

  if (path === '/api/register' || path === '/api/login') {
    const ip = request.headers.get('cf-connecting-ip') || '';
    const payload = { ip, body, oldToken: sid };
    const { token } = unwrap(
      path === '/api/register'
        ? await accounts.register(payload)
        : await accounts.login(payload),
    );
    return json({}, 200, { 'Set-Cookie': makeCookie(token, 86400) });
  }

  if (path === '/api/staff') {
    const ip = request.headers.get('cf-connecting-ip') || '';
    unwrap(await accounts.addStaff({ ip, token: sid, body }));
    return json({});
  }

  const user = await accounts.session(sid);
  check(user, 401, 'Silakan masuk kembali.');
  const owner = user.owner === 1 ? 1 : 0;
  const business = env.BUSINESS.get(env.BUSINESS.idFromString(user.business));

  if (request.method === 'GET' && path === '/api/session') {
    const { rev, data } = unwrap(await business.snapshot());
    return json({
      email: user.email,
      owner,
      business: user.business,
      rev,
      data,
      staff: user.staff,
    });
  }

  check(body.business === user.business, 403);

  if (path === '/api/remove') {
    unwrap(
      await accounts.removeStaff({
        token: sid,
        email: body.email,
        business: user.business,
      }),
    );
    return json({});
  }

  check(path === '/api/command', 404);
  if (body.op === 'restore' || body.op === 'rename') {
    check(owner === 1, 403);
  }

  const { data, rev } = unwrap(
    await business.command({ email: user.email, owner, body }),
  );
  return json({ data, rev });
}

async function handle(request, env) {
  const { pathname: path } = new URL(request.url);
  if (!path.startsWith('/api/')) return env.ASSETS.fetch(request);
  // Preflight CORS. Header Access-Control-* ditambahkan di finish().
  if (request.method === 'OPTIONS') return new Response(null, { status: 204 });
  try {
    return await api(request, env, path);
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message }, e.status);
    return json({ error: 'Kesalahan server' }, 500);
  }
}

function finish(request, env, res) {
  const headers = new Headers(res.headers);
  for (const [key, value] of Object.entries(securityHeaders(env))) {
    headers.set(key, value);
  }
  const { pathname: path } = new URL(request.url);
  if (path.startsWith('/api/') && request.headers.get('origin') === env.ORIGIN) {
    headers.set('Access-Control-Allow-Origin', env.ORIGIN);
    headers.set('Access-Control-Allow-Credentials', 'true');
    headers.set('Access-Control-Allow-Methods', 'GET, POST');
    headers.set('Access-Control-Allow-Headers', 'Content-Type');
    headers.set('Access-Control-Max-Age', '600');
    headers.append('Vary', 'Origin');
  }
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

export default {
  async fetch(request, env) {
    clock.zone = env.TZ;
    return finish(request, env, await handle(request, env));
  },
};
