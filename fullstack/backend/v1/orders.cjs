const Joi = require('joi');
const { withTransaction } = require('./database.cjs');
const { randomUUID, createHash } = require('node:crypto');
const text = Joi.string().min(1).max(1000).pattern(/\S/);
const identifier = Joi.string().min(1).max(128);
const schema = Joi.object({
  client_request_id: Joi.string().guid().required(), customer_alias: text.required(), delivery_required: Joi.boolean().required(),
  address: text.when('delivery_required', { is: true, then: Joi.required() }),
  items: Joi.array().min(1).max(20).items(Joi.object({
    product_id: identifier.required(), unit: identifier.required(), quantity: Joi.number().greater(0).max(1000000).custom((value, helpers) => /^(?:0|[1-9]\d*)(?:\.\d{1,3})?$/.test(String(value)) ? value : helpers.error('number.precision')).required()
  })).unique((a, b) => a.product_id === b.product_id && a.unit === b.unit).required()
}).required();
const invalid = message => Object.assign(new Error(message), { status: 422, code: 'validation_error' });
function quantityMilli(quantity) {
  const [whole, fraction = ''] = String(quantity).split('.');
  return Number(BigInt(whole) * 1000n + BigInt(fraction.padEnd(3, '0')));
}
async function readOrder(db, orderId, user) {
  const query = db('v1_orders').where({ order_id: orderId });
  if (user && user.role === 'petugas') query.where({ creator_user_id: user.user_id });
  const row = await query.first();
  if (!row) throw Object.assign(new Error('Order not found'), { status: 404, code: 'not_found' });
  const items = await db('v1_order_items').where({ order_id: row.order_id }).orderBy('position');
  return { ...row, delivery_required: Boolean(row.delivery_required), items: items.map(item => JSON.parse(item.snapshot)) };
}
async function createOrder(db, body, user) {
  // Reconstruct every key explicitly: JSON object insertion order is not request identity.
  const canonical = {
    customer_alias: body.customer_alias, delivery_required: body.delivery_required, address: body.address ?? null,
    items: body.items.map(i => ({ product_id: i.product_id, unit: i.unit, quantity_milli: quantityMilli(i.quantity) }))
      .sort((a, b) => a.product_id < b.product_id ? -1 : a.product_id > b.product_id ? 1 : a.unit < b.unit ? -1 : a.unit > b.unit ? 1 : 0)
  };
  const fingerprint = createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
  return withTransaction(db, async trx => {
    const key = { creator_user_id: user.user_id, client_request_id: body.client_request_id };
    const existing = await trx('v1_order_keys').where(key).first();
    if (existing) {
      if (existing.fingerprint !== fingerprint) throw Object.assign(new Error('Request key already used with different order details'), { status: 409, code: 'idempotency_conflict' });
      return { order: await readOrder(trx, existing.order_id), created: false };
    }
    const orderId = randomUUID();
    await trx('v1_orders').insert({ order_id: orderId, creator_user_id: user.user_id, client_request_id: body.client_request_id,
      customer_alias: body.customer_alias, delivery_required: body.delivery_required, address: body.address ?? null,
      total: 0, status: 'submitted', created_at: new Date().toISOString() });
    let total = 0n;
    for (const [position, input] of body.items.entries()) {
      const product = await trx('v1_products').where({ product_id: input.product_id, unit: input.unit }).first();
      if (!product) throw invalid('Unknown product and unit pair');
      if (!Number.isSafeInteger(product.unit_price) || product.unit_price < 0) throw invalid('Catalog price is not a safe nonnegative integer');
      const quantity_milli = quantityMilli(input.quantity);
      const line = (BigInt(product.unit_price) * BigInt(quantity_milli) + 500n) / 1000n;
      total += line;
      if (line > BigInt(Number.MAX_SAFE_INTEGER) || total > BigInt(Number.MAX_SAFE_INTEGER)) throw invalid('Order money exceeds the safe integer limit');
      const snapshot = { ...product, quantity: input.quantity, quantity_milli, line_total: Number(line) };
      await trx('v1_order_items').insert({ order_id: orderId, position, snapshot: JSON.stringify(snapshot) });
    }
    await trx('v1_orders').where({ order_id: orderId }).update({ total: Number(total) });
    await trx('v1_order_keys').insert({ ...key, fingerprint, order_id: orderId });
    return { order: await readOrder(trx, orderId), created: true };
  });
}
async function issueReceipt(db, orderId, user) {
  if (!['kasir', 'admin'].includes(user.role)) throw Object.assign(new Error('Cashier or admin role required'), { status: 403, code: 'forbidden' });
  return withTransaction(db, async trx => {
    await readOrder(trx, orderId, user);
    let receipt = await trx('v1_receipts').where({ order_id: orderId }).first();
    if (!receipt) {
      await trx('v1_orders').where({ order_id: orderId }).update({ status: 'processed' });
      receipt = { receipt_id: randomUUID(), order_id: orderId, issued_at: new Date().toISOString() };
      await trx('v1_receipts').insert(receipt);
    }
    return { ...receipt, order: await readOrder(trx, orderId, user) };
  });
}
module.exports = { schema, createOrder, readOrder, issueReceipt };
