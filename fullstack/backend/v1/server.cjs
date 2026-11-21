const fs = require('node:fs');
const { openDatabase } = require('./database.cjs');
const { configuration } = require('./config.cjs');
const { createApp } = require('./app.cjs');
async function start() {
  const config = configuration();
  if (!fs.existsSync(config.filename)) throw new Error('Explicit v1 setup required before starting');
  const db = openDatabase(config.filename);
  try {
    for (const table of ['v1_users', 'v1_sessions', 'v1_products', 'v1_orders', 'v1_order_items', 'v1_order_keys', 'v1_receipts']) {
      if (!await db.schema.hasTable(table)) throw new Error('Explicit v1 migration required before starting');
    }
    const server = createApp(db).listen(config.port, config.host);
    await new Promise((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
    console.log(JSON.stringify({ event: 'listening', host: config.host, port: server.address().port, service: 'fs', version: '1.0.0' }));
    let stopping = false;
    async function stop() {
      if (stopping) return; stopping = true;
      server.close(async () => { await db.destroy(); });
      server.closeIdleConnections();
    }
    process.once('SIGINT', stop); process.once('SIGTERM', stop);
    return { server, db, stop };
  } catch (error) { await db.destroy(); throw error; }
}
if (require.main === module) start().catch(() => { console.error('v1 startup failed: check explicit setup, synthetic/test DB path, host and port'); process.exitCode = 1; });
module.exports = { start };
