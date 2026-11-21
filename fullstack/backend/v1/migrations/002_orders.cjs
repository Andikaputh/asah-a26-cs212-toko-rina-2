exports.up = async function (db) {
  await db.schema.createTable('v1_orders', t => {
    t.string('order_id').primary(); t.string('creator_user_id').notNullable().references('user_id').inTable('v1_users');
    t.string('client_request_id').notNullable(); t.string('customer_alias').notNullable();
    t.boolean('delivery_required').notNullable(); t.text('address').nullable(); t.bigInteger('total').notNullable();
    t.string('status').notNullable(); t.string('created_at').notNullable();
    t.index(['created_at', 'order_id']); t.index(['creator_user_id', 'created_at']);
  });
  await db.schema.createTable('v1_order_items', t => {
    t.string('order_id').notNullable().references('order_id').inTable('v1_orders').onDelete('CASCADE');
    t.integer('position').notNullable(); t.text('snapshot').notNullable(); t.primary(['order_id', 'position']);
  });
};
exports.down = async function (db) { await db.schema.dropTable('v1_order_items'); await db.schema.dropTable('v1_orders'); };
