import test from 'node:test';
import assert from 'node:assert/strict';
const catalog = [{ product_id: 'p', unit: 'kg', unit_price: 1 }];
const draft = { customer_alias: 'Uji', delivery_required: false, address: '', items: [{ product_id: 'p', unit: 'kg', quantity: '1.001' }] };
const memory = () => { const map = new Map(); return { getItem: k => map.get(k) || null, setItem: (k,v) => map.set(k,v), removeItem: k => map.delete(k) }; };

test('confirmation is required, one in-flight POST, uncertain replay persists key and returns server readback', async () => {
  const { createOrderFlow } = await import('../src/http/flow.js');
  const storage = memory(); let count = 0; const payloads = [];
  const saved = { order_id: 'o', total: 31415, status: 'submitted', items: [] };
  const api = { async createOrder(payload) { payloads.push(payload); count++; if (count === 1) throw new Error('timeout'); return saved; }, async order(id) { assert.equal(id, 'o'); return saved; } };
  let ids = 0;
  let flow = createOrderFlow(api, { storage, userId: 'u', uuid: () => `uuid-${++ids}` });
  flow.edit(draft);
  await assert.rejects(flow.submit(), /ringkasan/);
  assert.equal(count, 0);
  flow.edit({ ...draft, items: [{ ...draft.items[0], quantity: '1.0010' }] });
  assert.equal(flow.state.draft.items[0].quantity, '1.0010', 'allow raw text for per-field precision feedback');
  flow.edit(draft);
  assert.deepEqual(flow.review(catalog), {});
  await assert.rejects(flow.submit(), /timeout/);
  assert.equal(flow.state.status, 'unconfirmed');
  flow.edit({ ...draft, items: [{ ...draft.items[0], quantity: '01.001' }] });
  assert.equal(flow.state.requestId, payloads[0].client_request_id, 'format-only edit retains uncertain attempt key');
  flow.review(catalog);
  flow = createOrderFlow(api, { storage, userId: 'u', uuid: () => `uuid-${++ids}` });
  assert.equal(flow.state.status, 'unconfirmed');
  assert.equal(flow.state.draft.items[0].quantity, '01.001');
  const [one, two] = await Promise.all([flow.submit(), flow.submit()]);
  assert.strictEqual(one, two);
  assert.equal(count, 2);
  assert.deepEqual(payloads[0], payloads[1]);
  assert.equal(flow.state.order.total, 31415);
  await flow.submit(); assert.equal(count, 2, 'submitted state cannot create another order');
  flow.edit({ ...draft, customer_alias: 'Uji 2' });
  assert.equal(flow.state.confirmed, false);
  flow.review(catalog); await flow.submit();
  assert.notEqual(payloads[2].client_request_id, payloads[1].client_request_id);
  flow.newOrder(); assert.equal(flow.state.draft.items.length, 0);
  assert.equal(createOrderFlow(api, { storage, userId: 'other' }).state.draft.items.length, 0);
});

test('readback failure after accepted POST remains unconfirmed and replays the same attempt', async () => {
  const { createOrderFlow } = await import('../src/http/flow.js');
  const payloads = []; let reads = 0;
  const api = { async createOrder(payload) { payloads.push(payload); return { order_id: 'accepted' }; }, async order() { if (++reads === 1) throw Object.assign(new Error('Read unavailable'), { status: 404 }); return { order_id: 'accepted', total: 1 }; } };
  const flow = createOrderFlow(api, { storage: memory(), userId: 'u', uuid: () => 'same-key' });
  flow.edit(draft); flow.review(catalog);
  await assert.rejects(flow.submit(), /Read unavailable/);
  assert.equal(flow.state.status, 'unconfirmed');
  await flow.submit(); assert.deepEqual(payloads[0], payloads[1]);
});

test('invalid review and failed storage never send a request', async () => {
  const { createOrderFlow } = await import('../src/http/flow.js');
  let count = 0;
  const flow = createOrderFlow({ createOrder() { count++; } }, { userId: 'u', storage: { getItem() { return null; }, setItem() { throw new Error('Storage blocked'); }, removeItem() {} } });
  assert.ok(flow.review(catalog).items);
  flow.edit(draft); flow.review(catalog);
  await assert.rejects(flow.submit(), /Storage blocked/);
  assert.equal(count, 0);
});
