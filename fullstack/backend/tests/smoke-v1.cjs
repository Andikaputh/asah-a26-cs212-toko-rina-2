// Explicit synthetic local smoke only. Run setup first; never seeds implicitly.
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
async function smoke() {
  if (!process.env.V1_SYNTHETIC_PASSWORD) throw new Error('Explicit V1_SYNTHETIC_PASSWORD is required for this synthetic smoke');
  const child = spawn(process.execPath, [path.join(__dirname, '../v1/server.cjs')], { env: { ...process.env, V1_PORT: process.env.V1_PORT || '0', V1_HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'pipe'] });
  let logs = '', stderr = '';
  child.stderr.on('data', data => stderr += data);
  try {
    const ready = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Synthetic smoke startup timeout')), 10000);
      child.once('exit', code => { clearTimeout(timeout); reject(new Error(`Server exit ${code}: ${stderr}`)); });
      child.stdout.on('data', data => {
        logs += data;
        for (const line of logs.split('\n')) {
          try { const event = JSON.parse(line); if (event.event === 'listening') { clearTimeout(timeout); resolve(event); } } catch {}
        }
      });
    });
    const origin = `http://127.0.0.1:${ready.port}/api/v1`;
    async function call(route, method = 'GET', body, token) {
      const response = await fetch(origin + route, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
      return { status: response.status, body: await response.json() };
    }
    const health = await call('/health'); assert.equal(health.status, 200);
    const auth = {};
    for (const role of ['petugas', 'kasir']) {
      const login = await call('/auth/sessions', 'POST', { username: `synthetic-${role}`, password: process.env.V1_SYNTHETIC_PASSWORD });
      assert.equal(login.status, 201); auth[role] = login.body.data;
    }
    const products = await call('/products', 'GET', undefined, auth.petugas.access_token); assert.equal(products.status, 200);
    const input = { client_request_id: randomUUID(), customer_alias: 'SYNTHETIC ONLY local smoke', delivery_required: false, items: [{ product_id: 'synthetic-semen', quantity: 1.235, unit: 'sak' }] };
    const created = await call('/orders', 'POST', input, auth.petugas.access_token); assert.equal(created.status, 201); assert.equal(created.body.data.total, 1236);
    const replay = await call('/orders', 'POST', input, auth.petugas.access_token); assert.equal(replay.status, 200); assert.equal(replay.body.data.order_id, created.body.data.order_id);
    const listed = await call('/orders', 'GET', undefined, auth.kasir.access_token); assert.equal(listed.status, 200); assert.ok(listed.body.data.orders.some(order => order.order_id === created.body.data.order_id));
    const receipt = await call(`/orders/${created.body.data.order_id}/receipt`, 'POST', undefined, auth.kasir.access_token); assert.equal(receipt.status, 200);
    const forbidden = await call(`/orders/${created.body.data.order_id}/receipt`, 'POST', undefined, auth.petugas.access_token); assert.equal(forbidden.status, 403);
    // Revoke both smoke sessions; no reusable tokens are included in the report.
    for (const role of ['petugas', 'kasir']) assert.equal((await call('/auth/sessions/current', 'DELETE', undefined, auth[role].access_token)).status, 200);
    console.log(JSON.stringify({ notice: 'Actual synthetic localhost HTTP smoke; not browser/LAN/UAT/provider/deployment', base_url: origin, health, login_roles: Object.fromEntries(Object.entries(auth).map(([role, data]) => [role, data.user])), products, created, replay_status: replay.status, cashier_list_status: listed.status, receipt, petugas_receipt_status: forbidden.status, smoke_sessions_revoked: true }, null, 2));
  } finally {
    if (child.exitCode === null && child.signalCode === null) { const stopped = once(child, 'exit'); child.kill(); await stopped; }
  }
}
smoke().catch(error => { console.error(error.message); process.exitCode = 1; });
