exports.up = async function (db) {
  await db.schema.createTable('v1_order_keys', t => {
    t.string('creator_user_id').notNullable().references('user_id').inTable('v1_users');
    t.string('client_request_id').notNullable(); t.string('fingerprint').notNullable();
    t.string('order_id').notNullable().unique().references('order_id').inTable('v1_orders');
    t.primary(['creator_user_id', 'client_request_id']);
  });
  await db.schema.alterTable('v1_orders', t => t.unique(['creator_user_id', 'client_request_id']));
};
exports.down = async function (db) {
  await db.schema.dropTable('v1_order_keys');
  await db.schema.alterTable('v1_orders', t => t.dropUnique(['creator_user_id', 'client_request_id']));
};
