const fs = require('node:fs');
const path = require('node:path');
const { openDatabase, migrate, seedSynthetic } = require('./database.cjs');
const { databasePath } = require('./config.cjs');
async function manage(args = process.argv.slice(2)) {
  const [command, ...flags] = args;
  if (!['setup', 'migrate'].includes(command) || flags.some(flag => flag !== '--synthetic')) throw new Error('Use setup --synthetic or migrate');
  if (command === 'setup' && (!flags.includes('--synthetic') || process.env.NODE_ENV === 'production' || !process.env.V1_SYNTHETIC_PASSWORD || process.env.V1_SYNTHETIC_PASSWORD.length < 16 || process.env.V1_SYNTHETIC_PASSWORD.length > 1000)) throw new Error('Synthetic setup requires --synthetic and an explicit 16..1000 character V1_SYNTHETIC_PASSWORD outside production');
  const filename = databasePath();
  fs.mkdirSync(path.dirname(filename), { recursive: true });
  const db = openDatabase(filename);
  try {
    await migrate(db);
    if (command === 'setup') await seedSynthetic(db, { enabled: true, password: process.env.V1_SYNTHETIC_PASSWORD });
    console.log(JSON.stringify({ event: command === 'setup' ? 'synthetic_setup_complete' : 'migration_complete', version: '1.0.0', ...(command === 'setup' ? { users: ['synthetic-petugas', 'synthetic-kasir', 'synthetic-admin', 'synthetic-other'], products: 2, notice: 'SYNTHETIC ONLY; no real users or selling prices' } : {}) }));
  } finally { await db.destroy(); }
}
if (require.main === module) manage().catch(error => { console.error(error.message.startsWith('Synthetic') || error.message.startsWith('V1_DB_PATH') || error.message.startsWith('Use ') ? error.message : 'v1 setup/migration failed; existing identities are not overwritten'); process.exitCode = 1; });
module.exports = { manage };
