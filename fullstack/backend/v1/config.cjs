const path = require('node:path');
function databasePath(env = process.env) {
  if (!env.V1_DB_PATH || !/(?:synthetic|test)[^/\\]*\.sqlite$/i.test(path.basename(env.V1_DB_PATH))) throw new Error('V1_DB_PATH must explicitly name a synthetic/test .sqlite database; legacy DB is not permitted');
  return path.resolve(env.V1_DB_PATH);
}
function configuration(env = process.env) {
  const rawPort = env.V1_PORT ?? '8080';
  if (!/^\d{1,5}$/.test(rawPort) || Number(rawPort) > 65535) throw new Error('V1_PORT must be 0..65535');
  return { filename: databasePath(env), host: env.V1_HOST || '127.0.0.1', port: Number(rawPort) };
}
module.exports = { databasePath, configuration };
