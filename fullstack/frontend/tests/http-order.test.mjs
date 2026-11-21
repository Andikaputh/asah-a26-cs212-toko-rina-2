import test from 'node:test';
import assert from 'node:assert/strict';

const catalog = [{ product_id: 'p1', name: 'Barang synthetic', unit: 'kg', unit_price: 12501, source_version: 'test', provenance: 'Synthetic only' }];
const valid = { customer_alias: 'Pelanggan uji', delivery_required: true, address: 'Alamat uji', items: [{ product_id: 'p1', unit: 'kg', quantity: '1.125' }] };

test('request UUID supports LAN origins without randomUUID, and fails closed without secure randomness', async () => {
  const { createRequestId } = await import('../src/http/order.js');
  assert.equal(createRequestId({ randomUUID: () => 'native-uuid' }), 'native-uuid');
  assert.equal(createRequestId({ getRandomValues(bytes) { bytes.fill(255); return bytes; } }), 'ffffffff-ffff-4fff-bfff-ffffffffffff');
  assert.match(createRequestId(), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.throws(() => createRequestId({}), /acak aman/);
});

test('v1 draft validates per-field quantity, address, catalog pair and item bounds without client pricing', async () => {
  const { validateDraft, toPayload, money } = await import('../src/http/order.js');
  assert.deepEqual(validateDraft(valid, catalog), {});
  const bad = { ...valid, customer_alias: ' ', address: '', items: [{ product_id: 'p1', unit: 'pcs', quantity: '0.0001' }] };
  const errors = validateDraft(bad, catalog);
  for (const key of ['customer_alias', 'address', 'items.0.unit', 'items.0.quantity']) assert.ok(errors[key], key);
  for (const quantity of ['0', '-1', '1000000.001', '1e3', 'NaN', '', '1.1234']) assert.ok(validateDraft({ ...valid, items: [{ ...valid.items[0], quantity }] }, catalog)['items.0.quantity'], quantity);
  assert.ok(validateDraft({ ...valid, items: [] }, catalog).items);
  assert.ok(validateDraft({ ...valid, items: Array(21).fill(valid.items[0]) }, catalog).items);
  assert.ok(validateDraft({ ...valid, customer_alias: 'a'.repeat(1001) }, catalog).customer_alias);
  const payload = toPayload(valid, '00000000-0000-4000-8000-000000000001');
  assert.deepEqual(payload.items, [{ product_id: 'p1', unit: 'kg', quantity: 1.125 }]);
  assert.deepEqual(Object.keys(payload).sort(), ['address', 'client_request_id', 'customer_alias', 'delivery_required', 'items']);
  assert.equal(money(9007199254740991), 'Rp 9.007.199.254.740.991');
  assert.throws(() => money(9007199254740992), /aman/);
});
