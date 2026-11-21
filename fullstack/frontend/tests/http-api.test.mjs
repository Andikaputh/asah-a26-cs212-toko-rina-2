import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFileSync } from 'node:fs';
const examples = JSON.parse(readFileSync(new URL('../../../contracts/v1/api/examples.json', import.meta.url), 'utf8')).examples;
const response = (op, status) => examples.find(e => e.operation === op && e.direction === 'response' && e.http_status === status).value;

test('real Axios timeout keeps stable retry payload through recreated flow, with no automatic POST retry', async () => {
  const { createApi } = await import('../src/http/api.js');
  const { createOrderFlow } = await import('../src/http/flow.js');
  const stored = new Map();
  const storage = { getItem: k => stored.get(k), setItem: (k,v) => stored.set(k,v), removeItem: k => stored.delete(k) };
  const payloads = [];
  const order = response('GET /orders/{order_id}', 200);
  const server = http.createServer(async (req, res) => {
    let raw = ''; for await (const chunk of req) raw += chunk;
    if (req.method === 'POST') {
      payloads.push(JSON.parse(raw));
      assert.equal(req.headers['idempotency-key'], payloads.at(-1).client_request_id);
      if (payloads.length === 1) { setTimeout(() => res.end(JSON.stringify(order)), 200); return; }
    }
    res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(order));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const api = createApi({ baseURL: `http://127.0.0.1:${server.address().port}/api/v1`, timeout: 50 });
    let flow = createOrderFlow(api, { storage, userId: 'u' });
    flow.edit({ customer_alias: 'Synthetic retry', delivery_required: false, address: '', items: [{ product_id: 'p', unit: 'kg', quantity: '1.001' }] });
    flow.review([{ product_id: 'p', unit: 'kg' }]);
    await assert.rejects(flow.submit(), error => error.code === 'ECONNABORTED');
    assert.equal(flow.state.status, 'unconfirmed'); assert.equal(payloads.length, 1);
    flow = createOrderFlow(api, { storage, userId: 'u' });
    await flow.submit();
    assert.equal(flow.state.status, 'submitted'); assert.equal(payloads.length, 2);
    assert.deepEqual(payloads[0], payloads[1]);
  } finally { await new Promise(resolve => server.close(resolve)); }
});

test('Axios uses actual HTTP v1 envelopes, bearer, cursors and receipt with no body', async () => {
  const { createApi, explainError } = await import('../src/http/api.js');
  const requests = [];
  const server = http.createServer(async (req, res) => {
    let body = ''; for await (const part of req) body += part;
    requests.push({ url: req.url, method: req.method, body, headers: req.headers });
    res.setHeader('content-type', 'application/json');
    if (req.url.includes('status-')) { const status = Number(req.url.split('status-')[1]); res.writeHead(status); res.end(JSON.stringify(response('GET /orders/{order_id}', status))); return; }
    if (req.url.includes('null-envelope')) { res.end(JSON.stringify({ data: null, request_id: '00000000-0000-4000-8000-000000000001' })); return; }
    if (req.url.includes('unsafe-money')) { const body = structuredClone(response('GET /orders/{order_id}', 200)); body.data.total = Number.MAX_SAFE_INTEGER + 1; res.end(JSON.stringify(body)); return; }
    if (req.url.includes('missing')) { res.writeHead(404); res.end(JSON.stringify(response('GET /orders/{order_id}', 404))); return; }
    const op = req.url.startsWith('/api/v1/auth/sessions/current') ? 'DELETE /auth/sessions/current'
      : req.url.startsWith('/api/v1/auth') ? 'POST /auth/sessions'
      : req.url.includes('/receipt') ? 'POST /orders/{order_id}/receipt'
      : req.url.startsWith('/api/v1/products') ? 'GET /products'
      : req.method === 'POST' ? 'POST /orders'
      : req.url.startsWith('/api/v1/orders?') ? 'GET /orders' : 'GET /orders/{order_id}';
    const status = op === 'POST /auth/sessions' || op === 'POST /orders' ? 201 : 200;
    res.writeHead(status); res.end(JSON.stringify(response(op, status)));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const api = createApi({ baseURL: `http://127.0.0.1:${server.address().port}/api/v1` });
    const session = await api.login({ username: 'test', password: 'synthetic-test-only' });
    api.setToken(session.access_token);
    const catalog = await api.products('cursor +/');
    assert.ok(Array.isArray(catalog.products));
    await api.orders();
    const payload = { client_request_id: '00000000-0000-4000-8000-000000000001', customer_alias: 'test', delivery_required: false, items: [{ product_id: 'p1', quantity: 1, unit: 'pcs' }] };
    const order = await api.createOrder(payload);
    assert.ok(order.order_id);
    await api.order(order.order_id);
    const receipt = await api.issueReceipt(order.order_id);
    assert.equal(receipt.order_id, receipt.order.order_id);
    await assert.rejects(api.order('missing'), error => error.status === 404 && error.code === 'not_found' && !!error.requestId);
    await api.logout();
    await assert.rejects(api.order('unsafe-money'), /aman/);
    await assert.rejects(api.order('null-envelope'), /kontrak v1/);
    for (const [status, code] of [[401, 'unauthorized'], [403, 'forbidden'], [409, 'idempotency_conflict'], [422, 'validation_error'], [503, 'service_unavailable'], [504, 'upstream_timeout']]) {
      await assert.rejects(api.order(`status-${status}`), error => error.status === status && error.code === code && explainError(error).includes(code));
    }
    assert.deepEqual(JSON.parse(requests[0].body), { username: 'test', password: 'synthetic-test-only' });
    assert.equal(requests[1].headers.authorization, `Bearer ${session.access_token}`);
    assert.match(requests[1].url, /cursor=cursor/);
    assert.deepEqual(JSON.parse(requests[3].body), payload);
    assert.equal(requests[3].headers['idempotency-key'], payload.client_request_id);
    assert.equal(requests[5].body, '');
    assert.equal(requests[7].method, 'DELETE');
    assert.match(explainError({ message: 'Penyimpanan sesi browser diblokir.' }, true), /Penyimpanan/);
    assert.match(explainError({ code: 'ERR_NETWORK' }, false), /internet.*LAN/i);
    assert.match(explainError({ code: 'ECONNREFUSED' }, true), /backend.*dijangkau/i);
  } finally { await new Promise(resolve => server.close(resolve)); }
});
