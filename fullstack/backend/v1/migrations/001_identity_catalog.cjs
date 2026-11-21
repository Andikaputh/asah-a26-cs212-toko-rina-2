exports.up = async function (db) {
  await db.schema.createTable('v1_users', t => {
    t.string('user_id').primary(); t.string('username').notNullable().unique();
    t.string('role').notNullable(); t.string('password_salt').notNullable(); t.string('password_hash').notNullable();
  });
  await db.schema.createTable('v1_sessions', t => {
    t.string('token_hash').primary(); t.string('user_id').notNullable().references('user_id').inTable('v1_users');
    t.bigInteger('expires_at').notNullable();
  });
  await db.schema.createTable('v1_products', t => {
    t.string('product_id').notNullable(); t.string('unit').notNullable(); t.string('name').notNullable();
    t.bigInteger('unit_price').notNullable(); t.string('source_version').notNullable(); t.string('provenance').notNullable();
    t.primary(['product_id', 'unit']);
  });
};
exports.down = async function (db) { await db.schema.dropTable('v1_sessions'); await db.schema.dropTable('v1_products'); await db.schema.dropTable('v1_users'); };
