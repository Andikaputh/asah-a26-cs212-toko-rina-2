import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../src/services/session.js';

function harness({ base = '', status = 200, body = {} } = {}) {
  const calls = [], state = { base, status, body, expired: 0 }, data = new Map();
  const storage = new Proxy({}, {
    get: (_, key) => ({ getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)), removeItem: k => data.delete(k) })[key],
    ownKeys: () => [...data.keys()], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }),
  });
  const session = createSession({
    getBase: () => state.base, storage, onExpired: () => state.expired++,
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      const current = url.endsWith('/login') ? { status: state.loginStatus || 200, body: { success: true, user: { id: 'u1', role: 'kasir' }, token: state.token, capabilities: ['atomic-replace'], ...state.body } } : state;
      return { ok: current.status < 400, status: current.status, json: async () => current.body };
    },
  });
  return { session, calls, state, data };
}

test('same-origin login relies on the HttpOnly cookie and never exposes a token', async () => {
  const h = harness();
  await h.session.login('a', 'b');
  assert.equal(h.calls[0].options.credentials, 'same-origin');
  assert.equal(h.calls[0].options.headers['X-Rina-Client'], undefined);
  assert.equal(h.session.socketToken, null);
  assert.ok(h.session.active && h.session.supports('atomic-replace'));
  assert.ok(![...h.data.values()].some(v => /b/.test(v)), 'tidak ada kredensial di penyimpanan browser');
});

test('a paired device keeps its bearer token in memory and sends it only to the issuing server', async () => {
  const h = harness({ base: 'http://192.168.1.9:5001' }); h.state.token = 'secret-token';
  await h.session.login('a', 'b');
  assert.equal(h.calls[0].options.headers['X-Rina-Client'], 'native');
  await h.session.request('/api/items');
  assert.equal(h.calls[1].options.headers.Authorization, 'Bearer secret-token');
  h.state.base = 'http://192.168.1.66:5001';
  await h.session.request('/api/items');
  assert.equal(h.calls[2].options.headers.Authorization, undefined);
  assert.ok(![...h.data.values()].includes('secret-token'));
});

test('a server without secure login is refused instead of silently trusted', async () => {
  const h = harness({ base: 'http://192.168.1.9:5001' });
  await assert.rejects(h.session.login('a', 'b'), { code: 'SERVER_OUTDATED' });
  assert.equal(h.session.active, false);
});

test('rejected and unreachable logins never start a session', async () => {
  const h = harness(); h.state.loginStatus = 401; h.state.body = { success: false, code: 'UNAUTHENTICATED', message: 'salah' };
  await assert.rejects(h.session.login('admin', 'x'), { status: 401 });
  const offline = createSession({ getBase: () => '', storage: {}, fetchImpl: async () => { throw Error('down'); } });
  await assert.rejects(offline.login('admin', 'x'), { code: 'OFFLINE' });
  assert.equal(h.session.active || offline.active, false);
});

test('expiry is announced once and only for an active session', async () => {
  const h = harness(); await h.session.login('a', 'b'); h.state.status = 401;
  await Promise.all([h.session.request('/api/items'), h.session.request('/api/reports/stock')]);
  assert.equal(h.state.expired, 1); assert.equal(h.session.active, false);
  await h.session.request('/api/items'); assert.equal(h.state.expired, 1);
});

test('cached store data is removed when a different account signs in, but drafts stay', async () => {
  const h = harness(); h.data.set('pos_cache_owner', 'someone-else'); h.data.set('pos_cached_purchases', 'x'); h.data.set('pos_user_list', 'x'); h.data.set('pos_pencatat_outbox', 'draft');
  await h.session.login('a', 'b');
  assert.deepEqual([...h.data.keys()].sort(), ['pos_cache_owner', 'pos_pencatat_outbox']);
});

test('logout completes before the next login so it cannot end the new session', async () => {
  const order = []; let release;
  const session = createSession({ getBase: () => '', storage: {getItem(){}, setItem(){}}, fetchImpl: async url => {
    order.push(`start ${url}`); if (url.endsWith('logout')) await new Promise(r => { release = r; }); order.push(`end ${url}`);
    return { ok: true, status: 200, json: async () => ({ success: true, user: { id: 'u' } }) };
  } });
  await session.login('a', 'b'); session.logout(); const next = session.login('c', 'd');
  await new Promise(r => setImmediate(r)); release(); await next;
  assert.deepEqual(order.slice(2), ['start /api/session/logout', 'end /api/session/logout', 'start /api/users/login', 'end /api/users/login']);
});
