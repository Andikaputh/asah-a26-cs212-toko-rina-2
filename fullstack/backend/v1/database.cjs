const knex = require('knex');
const path = require('node:path');
const { randomBytes, scrypt: scryptCallback } = require('node:crypto');
const { promisify } = require('node:util');
const scrypt = promisify(scryptCallback);
function openDatabase(filename) {
  if (!filename || filename === ':memory:') throw new Error('An explicit durable V1_DB_PATH is required');
  return knex({ client: 'sqlite3', connection: { filename }, useNullAsDefault: true,
    pool: { min: 1, max: 1, afterCreate(connection, done) {
      connection.run('PRAGMA foreign_keys = ON', error => {
        if (error) return done(error, connection);
        connection.run('PRAGMA busy_timeout = 5000', error => done(error, connection));
      });
    } } });
}
async function migrate(db) { return db.migrate.latest({ directory: path.join(__dirname, 'migrations'), loadExtensions: ['.cjs'] }); }
async function hashPassword(password, salt) { return (await scrypt(password, salt, 64)).toString('hex'); }
async function seedSynthetic(db, { enabled, password } = {}) {
  if (enabled !== true || process.env.NODE_ENV === 'production') throw new Error('Synthetic seed requires explicit opt-in outside production');
  if (typeof password !== 'string' || password.length < 16 || password.length > 1000) throw new Error('Explicit synthetic password of 16..1000 characters required');
  await db.transaction(async trx => {
    if ((await trx('v1_users').count('* as count').first()).count !== 0 || (await trx('v1_products').count('* as count').first()).count !== 0) throw new Error('Synthetic seed requires empty identity and catalog tables');
    for (const name of ['petugas', 'kasir', 'admin', 'other']) {
      const salt = randomBytes(16).toString('hex');
      await trx('v1_users').insert({ user_id: `synthetic-${name}`, username: `synthetic-${name}`, role: name === 'other' ? 'petugas' : name, password_salt: salt, password_hash: await hashPassword(password, salt) });
    }
    await trx('v1_products').insert([
      { product_id: 'synthetic-semen', unit: 'sak', name: 'SYNTHETIC ONLY semen fixture', unit_price: 1001, source_version: 'synthetic-v1', provenance: 'SYNTHETIC ONLY invented test price; not live selling price' },
      { product_id: 'synthetic-pasir', unit: 'm3', name: 'SYNTHETIC ONLY pasir fixture', unit_price: 2000, source_version: 'synthetic-v1', provenance: 'SYNTHETIC ONLY invented test price; not live selling price' }
    ]);
  });
}
async function withTransaction(db, operation) {
  for (let attempt = 0; ; attempt++) {
    try { return await db.transaction(operation); }
    catch (error) {
      // SQLite DEFERRED read-to-write upgrades can deadlock across connections.
      // Knex has rolled back the failed transaction before this retry begins.
      if (!['SQLITE_BUSY', 'SQLITE_LOCKED'].includes(error.code) || attempt >= 7) throw error;
      await new Promise(resolve => setTimeout(resolve, Math.min(20 * (2 ** attempt), 250)));
    }
  }
}
module.exports = { openDatabase, migrate, seedSynthetic, hashPassword, withTransaction };
