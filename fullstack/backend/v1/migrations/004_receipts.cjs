exports.up = async function (db) {
  await db.schema.createTable('v1_receipts', t => {
    t.string('receipt_id').primary(); t.string('order_id').notNullable().unique().references('order_id').inTable('v1_orders');
    t.string('issued_at').notNullable();
  });
};
exports.down = async function (db) { await db.schema.dropTable('v1_receipts'); };
