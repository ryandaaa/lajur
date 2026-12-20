import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './server.js';
import { once } from 'node:events';
test('tenant isolation, revision checks, staff permissions and revocation', async (t) => {
  const origin = 'http://localhost:3000';
  const server = start(':memory:', origin).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const call = async (path, cookie = '', body, status = 200) => {
    const r = await fetch(
      'http://127.0.0.1:' + server.address().port + '/api/' + path,
      {
        headers: { cookie, origin, 'content-type': 'application/json' },
        method: body ? 'POST' : 'GET',
        body: body ? JSON.stringify(body) : undefined,
      },
    );
    const data = await r.json();
    assert.equal(r.status, status, JSON.stringify(data).slice(0, 120));
    return r.headers.get('set-cookie')?.split(';')[0] || data;
  };
  const account = {
    name: 'Kedai',
    email: 'a@example.com',
    password: 'Test-only-password',
  };
  await call('session', '', null, 401);
  const a = await call('register', '', account);
  const b = await call('register', '', { ...account, email: 'b@example.com' });
  const { business, rev } = await call('session', a);
  const command = {
    business,
    rev,
    op: 'cash',
    account: 'Kas',
    v: { type: 'Modal', sum: 10000, title: 'Modal awal' },
  };
  await call('command', b, command, 403);
  await call('command', a, command);
  await call('command', a, command, 409);
  assert.equal((await call('session', b)).data.entries.length, 0);
  const member = { ...account, business, email: 'staff@example.com' };
  await call('staff', a, member);
  const s = await call('login', '', member);
  assert.equal((await call('session', s)).data.entries[0].value, 10000);
  await call('command', s, { business, rev: 2, op: 'restore' }, 403);
  await call('remove', a, member);
  await call('session', s, null, 401);
});
