'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { assertResponse, checked } = require('./contract.cjs');
let db, server, base, directory, filename, petugas, kasir, admin, other;
async function request(route, { method = 'GET', token, body, headers = {} } = {}) {
  const response = await fetch(`${base}/api/v1${route}`, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
  const parsed = await response.json();
  assertResponse(route, method, response.status, parsed);
  return { status: response.status, body: parsed };
}
async function listen() {
  const { createApp } = require('../v1/app.cjs');
  server = createApp(db).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
}
async function closeServer() { if (server) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())); server = undefined; }
after(async () => { await closeServer(); if (db) await db.destroy(); if (directory) fs.rmSync(directory, { recursive: true, force: true }); });
let savedOrder, savedBody;

const orderBody = (overrides = {}) => ({ client_request_id: randomUUID(), customer_alias: 'SYNTHETIC ONLY buyer', delivery_required: false, items: [{ product_id: 'synthetic-semen', quantity: 1.235, unit: 'sak' }], ...overrides });

test('explicit migrated synthetic SQLite setup supports real HTTP login without exposing password or token hash', async () => {
  assert.ok(fs.existsSync(path.join(__dirname, '../v1/database.cjs')), 'v1 persistence service is not implemented');
  const { openDatabase, migrate, seedSynthetic } = require('../v1/database.cjs');
  directory = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'rina-v1-test-'));
  filename = path.join(directory, 'synthetic-test.sqlite');
  db = openDatabase(filename);
  await migrate(db);
  assert.equal((await db('v1_users')).length, 0, 'migration must not create default users');
  await seedSynthetic(db, { enabled: true, password: 'SYNTHETIC-ONLY-test-password-2026' });
  await listen();
  const health = await request('/health');
  assert.equal(health.status, 200);
  assert.deepEqual(health.body.data, { status: 'ok', service: 'fs', version: '1.0.0' });
  for (const role of ['petugas', 'kasir', 'admin', 'other']) {
    const result = await request('/auth/sessions', { method: 'POST', body: { username: `synthetic-${role}`, password: 'SYNTHETIC-ONLY-test-password-2026' } });
    assert.equal(result.status, 201);
    assert.equal(result.body.data.user.role, role === 'other' ? 'petugas' : role);
    assert.equal(result.body.data.expires_in, 28800);
    assert.equal(result.body.data.access_token.length, 43);
    ({ petugas: value => petugas = value, kasir: value => kasir = value, admin: value => admin = value, other: value => other = value })[role](result.body.data.access_token);
    assert.equal(JSON.stringify(result.body).includes('password_hash'), false);
    const stored = await db('v1_sessions').where({ user_id: result.body.data.user.user_id }).first();
    assert.notEqual(stored.token_hash, result.body.data.access_token);
    assert.equal(stored.token_hash.length, 64);
  }
  assert.ok(fs.statSync(filename).size > 0);
});

test('catalog requires persisted session, rejects forged roles, supports cursor and safe logout/expiry', async () => {
  assert.equal((await request('/products')).status, 401);
  assert.equal((await request('/products', { token: 'forged' })).status, 401);
  assert.equal((await request('/auth/sessions', { method: 'POST', body: { username: 'synthetic-petugas', password: 'SYNTHETIC-ONLY-test-password-2026', role: 'admin' } })).status, 422);
  assert.equal((await request('/auth/sessions', { method: 'POST', body: { username: 'synthetic-petugas', password: 'wrong' } })).status, 401);
  const page = await request('/products?limit=1', { token: petugas });
  assert.equal(page.status, 200);
  assert.equal(page.body.data.products.length, 1);
  assert.ok(page.body.data.next_cursor);
  const next = await request(`/products?limit=1&cursor=${encodeURIComponent(page.body.data.next_cursor)}`, { token: petugas });
  assert.equal(next.body.data.products.length, 1);
  assert.equal(next.body.data.next_cursor, null);
  assert.notEqual(next.body.data.products[0].product_id, page.body.data.products[0].product_id);
  assert.equal((await request('/products?limit=0', { token: petugas })).status, 422);
  assert.equal((await request('/products?cursor=bad', { token: petugas })).status, 422);
  assert.equal((await request('/auth/sessions/current', { token: petugas })).body.data.role, 'petugas');
  const login = await request('/auth/sessions', { method: 'POST', body: { username: 'synthetic-petugas', password: 'SYNTHETIC-ONLY-test-password-2026' } });
  const token = login.body.data.access_token;
  assert.equal((await request('/auth/sessions/current', { method: 'DELETE', token })).status, 200);
  assert.equal((await request('/products', { token })).status, 401);
  assert.equal((await request('/auth/sessions/current', { method: 'DELETE', token })).status, 401);
  await db('v1_sessions').where({ user_id: 'synthetic-admin' }).update({ expires_at: Date.now() - 1 });
  assert.equal((await request('/products', { token: admin })).status, 401);
});

test('manual order persists server-authoritative rounded snapshots and is readable by owner and cashier', async () => {
  savedBody = orderBody();
  const created = await request('/orders', { method: 'POST', token: petugas, body: savedBody });
  assert.equal(created.status, 201);
  savedOrder = created.body.data;
  assert.equal(savedOrder.creator_user_id, 'synthetic-petugas');
  assert.equal(savedOrder.total, 1236);
  assert.equal(savedOrder.items[0].quantity_milli, 1235);
  assert.equal(savedOrder.items[0].unit_price, 1001);
  assert.equal(savedOrder.status, 'submitted');
  assert.equal(savedOrder.address, null);
  assert.equal((await db('v1_orders').where({ order_id: savedOrder.order_id })).length, 1);
  assert.equal((await db('v1_order_items').where({ order_id: savedOrder.order_id })).length, 1);
  assert.deepEqual((await request(`/orders/${savedOrder.order_id}`, { token: petugas })).body.data, savedOrder);
  assert.deepEqual((await request(`/orders/${savedOrder.order_id}`, { token: kasir })).body.data, savedOrder);
  assert.equal((await request(`/orders/${savedOrder.order_id}`, { token: other })).status, 404);
  assert.equal((await request('/orders/missing', { token: other })).status, 404);
  assert.equal((await request('/orders', { token: other })).body.data.orders.length, 0);
  assert.equal((await request('/orders', { token: kasir })).body.data.orders.length, 1);
});

test('strict input rejects duplicate items, forged prices, coercion, address omissions and malformed quantities atomically', async () => {
  const before = Number((await db('v1_orders').count('* as n').first()).n);
  const item = { product_id: 'synthetic-semen', unit: 'sak', quantity: 1 };
  const invalidBodies = [
    orderBody({ items: [item, item] }),
    orderBody({ total: 1 }), orderBody({ role: 'admin' }), orderBody({ creator_user_id: 'synthetic-admin' }),
    orderBody({ items: [{ ...item, unit_price: 1 }] }),
    orderBody({ delivery_required: true }), orderBody({ delivery_required: true, address: '   ' }),
    orderBody({ delivery_required: 'false' }), orderBody({ customer_alias: '   ' }), orderBody({ client_request_id: 'not-uuid' }),
    orderBody({ items: [] }), orderBody({ items: Array(21).fill(item) }),
    ...[0, -1, 0.0001, 1.2345, 1000001, '1', null].map(quantity => orderBody({ items: [{ ...item, quantity }] })),
    orderBody({ items: [{ ...item, unit: 'unknown' }] }),
    orderBody({ items: [item, { product_id: 'unknown', unit: 'sak', quantity: 1 }] })
  ];
  for (const body of invalidBodies) {
    const response = await request('/orders', { method: 'POST', token: petugas, body });
    assert.equal(response.status, 422, JSON.stringify(body));
    assert.equal(response.body.error.code, 'validation_error');
  }
  assert.equal(Number((await db('v1_orders').count('* as n').first()).n), before);
  const delivered = await request('/orders', { method: 'POST', token: petugas, body: orderBody({ delivery_required: true, address: 'SYNTHETIC ONLY fixture address', items: [{ ...item, quantity: 1.001 }] }) });
  assert.equal(delivered.status, 201);
  assert.equal(delivered.body.data.items[0].quantity_milli, 1001);
  assert.equal(delivered.body.data.total, 1002);
});

test('safe integer money rejects line and summed overflow with rollback while accepting the exact maximum', async () => {
  const initial = Number((await db('v1_orders').count('* as n').first()).n);
  await db('v1_products').where({ product_id: 'synthetic-semen' }).update({ unit_price: Number.MAX_SAFE_INTEGER });
  try {
    const overflow = await request('/orders', { method: 'POST', token: petugas, body: orderBody({ items: [{ product_id: 'synthetic-semen', unit: 'sak', quantity: 2 }] }) });
    assert.equal(overflow.status, 422);
    const sumOverflow = await request('/orders', { method: 'POST', token: petugas, body: orderBody({ items: [{ product_id: 'synthetic-semen', unit: 'sak', quantity: 1 }, { product_id: 'synthetic-pasir', unit: 'm3', quantity: 1 }] }) });
    assert.equal(sumOverflow.status, 422);
    assert.equal(Number((await db('v1_orders').count('* as n').first()).n), initial);
    const boundary = await request('/orders', { method: 'POST', token: petugas, body: orderBody({ items: [{ product_id: 'synthetic-semen', unit: 'sak', quantity: 1 }] }) });
    assert.equal(boundary.status, 201);
    assert.equal(boundary.body.data.total, Number.MAX_SAFE_INTEGER);
    const original = await request(`/orders/${savedOrder.order_id}`, { token: petugas });
    assert.equal(original.body.data.total, 1236);
  } finally { await db('v1_products').where({ product_id: 'synthetic-semen' }).update({ unit_price: 1001 }); }
});

test('creator-scoped durable idempotency returns the same order across retries, sessions and concurrent requests', async () => {
  const replay = await request('/orders', { method: 'POST', token: petugas, body: savedBody });
  assert.equal(replay.status, 200);
  assert.deepEqual(replay.body.data, savedOrder);
  const reordered = { items: savedBody.items.map(({ unit, quantity, product_id }) => ({ unit, quantity, product_id })), delivery_required: false, customer_alias: savedBody.customer_alias, client_request_id: savedBody.client_request_id };
  assert.equal((await request('/orders', { method: 'POST', token: petugas, body: reordered })).body.data.order_id, savedOrder.order_id);
  const conflicting = await request('/orders', { method: 'POST', token: petugas, body: { ...savedBody, customer_alias: 'SYNTHETIC changed' } });
  assert.equal(conflicting.status, 409);
  assert.equal(conflicting.body.error.code, 'idempotency_conflict');
  assert.equal((await request('/orders', { method: 'POST', token: petugas, body: savedBody, headers: { 'Idempotency-Key': randomUUID() } })).status, 400);
  const secondSession = await request('/auth/sessions', { method: 'POST', body: { username: 'synthetic-petugas', password: 'SYNTHETIC-ONLY-test-password-2026' } });
  assert.equal((await request('/orders', { method: 'POST', token: secondSession.body.data.access_token, body: savedBody })).body.data.order_id, savedOrder.order_id);
  const anotherUser = await request('/orders', { method: 'POST', token: other, body: savedBody });
  assert.equal(anotherUser.status, 201);
  assert.notEqual(anotherUser.body.data.order_id, savedOrder.order_id);
  const concurrentBody = orderBody();
  const results = await Promise.all(Array.from({ length: 12 }, () => request('/orders', { method: 'POST', token: petugas, body: concurrentBody })));
  assert.equal(results.filter(r => r.status === 201).length, 1);
  assert.equal(results.filter(r => r.status === 200).length, 11);
  assert.equal(new Set(results.map(r => r.body.data.order_id)).size, 1);
  assert.equal(Number((await db('v1_orders').where({ creator_user_id: 'synthetic-petugas', client_request_id: concurrentBody.client_request_id }).count('* as n').first()).n), 1);
});

test('only cashier/admin can issue one atomic receipt from persisted snapshots, including concurrent reissue and rollback', async () => {
  const route = `/orders/${savedOrder.order_id}/receipt`;
  assert.equal((await request(route, { method: 'POST', token: petugas })).status, 403);
  assert.equal((await request(route, { method: 'POST', token: kasir, body: { total: 1 } })).status, 422);
  assert.equal((await request('/orders/missing/receipt', { method: 'POST', token: kasir })).status, 404);
  await db.raw("CREATE TRIGGER v1_test_receipt_failure BEFORE INSERT ON v1_receipts BEGIN SELECT RAISE(ABORT, 'synthetic failure'); END");
  try {
    const failed = await request(route, { method: 'POST', token: kasir });
    assert.equal(failed.status, 503);
    assert.equal(JSON.stringify(failed.body).includes('synthetic failure'), false);
    assert.equal((await db('v1_orders').where({ order_id: savedOrder.order_id }).first()).status, 'submitted');
    assert.equal(Number((await db('v1_receipts').count('* as n').first()).n), 0);
  } finally { await db.raw('DROP TRIGGER v1_test_receipt_failure'); }
  const results = await Promise.all(Array.from({ length: 8 }, () => request(route, { method: 'POST', token: kasir })));
  assert.ok(results.every(r => r.status === 200));
  assert.equal(new Set(results.map(r => r.body.data.receipt_id)).size, 1);
  assert.equal(new Set(results.map(r => r.body.data.issued_at)).size, 1);
  assert.equal(results[0].body.data.order.order_id, savedOrder.order_id);
  assert.equal(results[0].body.data.order.total, savedOrder.total);
  assert.deepEqual(results[0].body.data.order.items, savedOrder.items);
  assert.equal(results[0].body.data.order.status, 'processed');
  assert.equal(Number((await db('v1_receipts').where({ order_id: savedOrder.order_id }).count('* as n').first()).n), 1);
});

test('unconfigured AI/DS fail closed with envelopes; malformed and oversized JSON never expose internals', async () => {
  for (const route of ['/assistant/intent', '/assistant/draft']) {
    const response = await request(route, { method: 'POST', token: petugas, body: { text: 'SYNTHETIC ONLY text' } });
    assert.equal(response.status, 503);
    assert.equal(response.body.error.code, 'service_unavailable');
  }
  assert.equal((await request('/analytics/process', { token: petugas })).status, 403);
  const relogin = await request('/auth/sessions', { method: 'POST', body: { username: 'synthetic-admin', password: 'SYNTHETIC-ONLY-test-password-2026' } });
  admin = relogin.body.data.access_token;
  assert.equal((await request('/analytics/process', { token: admin })).status, 503);
  const malformed = await fetch(`${base}/api/v1/orders`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${petugas}` }, body: '{' });
  assert.equal(malformed.status, 400);
  assert.equal((await malformed.json()).error.code, 'invalid_request');
  const large = await request('/orders', { method: 'POST', token: petugas, body: { text: 'x'.repeat(40000) } });
  assert.equal(large.status, 413);
  assert.equal(large.body.error.code, 'payload_too_large');
});

test('separate v1 entry survives process restart with existing sessions, orders, receipt and idempotency intact', async () => {
  assert.ok(fs.existsSync(path.join(__dirname, '../v1/server.cjs')), 'separate v1 server entry is missing');
  const { spawn } = require('node:child_process');
  const { once } = require('node:events');
  const receiptBefore = (await request(`/orders/${savedOrder.order_id}/receipt`, { method: 'POST', token: kasir })).body.data;
  await closeServer(); await db.destroy(); db = undefined;
  async function boot() {
    const child = spawn(process.execPath, [path.join(__dirname, '../v1/server.cjs')], { env: { ...process.env, V1_DB_PATH: filename, V1_PORT: '0', V1_HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'pipe'] });
    let log = ''; let errors = '';
    child.stderr.on('data', chunk => errors += chunk);
    const ready = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`Server readiness timeout: ${errors}`)), 10000);
      child.once('exit', code => { clearTimeout(timer); reject(new Error(`Server exited ${code}: ${errors}`)); });
      child.stdout.on('data', chunk => {
        log += chunk;
        for (const line of log.split('\n')) {
          try { const event = JSON.parse(line); if (event.event === 'listening') { clearTimeout(timer); resolve(event); } } catch {}
        }
      });
    });
    try { const event = await ready; base = `http://127.0.0.1:${event.port}`; return child; }
    catch (error) { child.kill(); await once(child, 'exit').catch(() => {}); throw error; }
  }
  for (let iteration = 0; iteration < 2; iteration++) {
    const child = await boot();
    try {
      assert.equal((await request('/products', { token: petugas })).status, 200);
      const read = await request(`/orders/${savedOrder.order_id}`, { token: kasir });
      assert.equal(read.body.data.total, 1236);
      assert.deepEqual(read.body.data.items, savedOrder.items);
      assert.equal(read.body.data.status, 'processed');
      const replay = await request('/orders', { method: 'POST', token: petugas, body: savedBody });
      assert.equal(replay.status, 200);
      assert.equal(replay.body.data.order_id, savedOrder.order_id);
      assert.deepEqual((await request(`/orders/${savedOrder.order_id}/receipt`, { method: 'POST', token: kasir })).body.data, receiptBefore);
    } finally { const stopped = once(child, 'exit'); child.kill(); await stopped; }
  }
  const { openDatabase } = require('../v1/database.cjs'); db = openDatabase(filename); await listen();
});

test('concurrent HTTP requests through independent SQLite connections converge on one durable key', async () => {
  const { openDatabase } = require('../v1/database.cjs');
  const { createApp } = require('../v1/app.cjs');
  const secondDb = openDatabase(filename);
  const secondServer = createApp(secondDb).listen(0, '127.0.0.1');
  await new Promise(resolve => secondServer.once('listening', resolve));
  try {
    const body = orderBody();
    const origins = [base, `http://127.0.0.1:${secondServer.address().port}`];
    const responses = await Promise.all(Array.from({ length: 12 }, async (_, index) => {
      const response = await fetch(`${origins[index % 2]}/api/v1/orders`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${petugas}` }, body: JSON.stringify(body) });
      return { status: response.status, body: await response.json() };
    }));
    assert.ok(responses.every(r => r.status === 200 || r.status === 201), JSON.stringify(responses.map(r => ({ status: r.status, error: r.body.error }))));
    assert.equal(responses.filter(r => r.status === 201).length, 1);
    assert.equal(new Set(responses.map(r => r.body.data.order_id)).size, 1);
  } finally { await new Promise(resolve => secondServer.close(resolve)); await secondDb.destroy(); }
});

test('setup CLI is explicit, rejects production/default/legacy DB, migrates and seeds only an empty synthetic database', async () => {
  assert.ok(fs.existsSync(path.join(__dirname, '../v1/manage.cjs')), 'explicit v1 setup CLI is missing');
  const { spawnSync } = require('node:child_process');
  const entry = path.join(__dirname, '../v1/manage.cjs');
  const synthetic = path.join(directory, 'synthetic-cli.sqlite');
  const env = { ...process.env, V1_DB_PATH: synthetic, V1_SYNTHETIC_PASSWORD: 'SYNTHETIC-ONLY-test-password-2026' };
  const run = (args, changes = {}) => spawnSync(process.execPath, [entry, ...args], { env: { ...env, ...changes }, encoding: 'utf8', timeout: 20000 });
  assert.equal(run(['setup']).status, 1);
  assert.equal(run(['setup', '--synthetic'], { NODE_ENV: 'production' }).status, 1);
  assert.equal(run(['setup', '--synthetic'], { V1_DB_PATH: path.join(directory, 'legacy.sqlite') }).status, 1);
  assert.equal(run(['setup', '--synthetic'], { V1_DB_PATH: '' }).status, 1);
  assert.equal(fs.existsSync(synthetic), false);
  const success = run(['setup', '--synthetic']);
  assert.equal(success.status, 0, success.stderr);
  assert.equal(success.stdout.includes(env.V1_SYNTHETIC_PASSWORD), false);
  assert.equal(run(['setup', '--synthetic']).status, 1, 'must not overwrite existing identities');
  assert.equal(run(['migrate']).status, 0);
  const { openDatabase } = require('../v1/database.cjs');
  const seeded = openDatabase(synthetic);
  try {
    assert.equal(Number((await seeded('v1_users').count('* as n').first()).n), 4);
    assert.equal(Number((await seeded('v1_products').count('* as n').first()).n), 2);
    assert.equal(Number((await seeded('v1_orders').count('* as n').first()).n), 0);
  } finally { await seeded.destroy(); }
});

test('browser origins are exact allowlisted and login attempts are bounded without trusting forwarded headers', async () => {
  const allowed = await fetch(`${base}/api/v1/health`, { headers: { Origin: 'http://localhost:5173' } });
  assert.equal(allowed.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  const denied = await fetch(`${base}/api/v1/health`, { headers: { Origin: 'https://untrusted.invalid' } });
  assert.equal(denied.status, 403);
  assert.equal(denied.headers.get('access-control-allow-origin'), null);
  for (let attempt = 0; attempt < 65; attempt++) await request('/auth/sessions', { method: 'POST', body: {}, headers: { 'X-Forwarded-For': `spoof-${attempt}` } });
  const limited = await request('/auth/sessions', { method: 'POST', body: {} });
  assert.equal(limited.status, 429);
  assert.equal(limited.body.error.code, 'rate_limited');
  assert.equal((await request('/products', { token: petugas })).status, 200);
});

test('late item insert failure rolls back order, earlier item and idempotency key then permits safe retry', async () => {
  const body = orderBody({ items: [{ product_id: 'synthetic-semen', unit: 'sak', quantity: 1 }, { product_id: 'synthetic-pasir', unit: 'm3', quantity: 2 }] });
  const count = async table => Number((await db(table).count('* as n').first()).n);
  const tables = ['v1_orders', 'v1_order_items', 'v1_order_keys'];
  const before = await Promise.all(tables.map(count));
  await db.raw("CREATE TRIGGER v1_test_item_failure BEFORE INSERT ON v1_order_items WHEN NEW.position = 1 BEGIN SELECT RAISE(ABORT, 'SYNTHETIC ONLY injected failure'); END");
  try {
    const failed = await request('/orders', { method: 'POST', token: petugas, body });
    assert.equal(failed.status, 503);
    assert.equal(JSON.stringify(failed.body).includes('injected'), false);
    assert.deepEqual(await Promise.all(tables.map(count)), before);
  } finally { await db.raw('DROP TRIGGER v1_test_item_failure'); }
  const retry = await request('/orders', { method: 'POST', token: petugas, body });
  assert.equal(retry.status, 201);
  assert.equal(retry.body.data.items.length, 2);
  assert.equal(retry.body.data.total, 5001);
});

test('order keyset pages exhaust persisted rows exactly once, with schema validation on actual HTTP responses', async () => {
  const expected = Number((await db('v1_orders').count('* as n').first()).n);
  const seen = [];
  let cursor = null;
  do {
    const page = await request(`/orders?limit=2${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`, { token: kasir });
    assert.equal(page.status, 200);
    seen.push(...page.body.data.orders.map(order => order.order_id));
    cursor = page.body.data.next_cursor;
    assert.ok(seen.length <= expected);
  } while (cursor);
  assert.equal(seen.length, expected);
  assert.equal(new Set(seen).size, expected);
  assert.ok(checked() >= 100);
  console.log(`CONTRACT_HTTP_RESPONSES_CHECKED=${checked()}`);
});


