import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

import { createRequire } from 'node:module';
import { build } from 'esbuild';
const root = resolve(import.meta.dirname, '..');
const require = createRequire(resolve(root, 'package.json'));
async function renderApp() {
  const result = await build({ entryPoints: [resolve(root, 'src/App.jsx')], bundle: true, write: false, format: 'cjs', platform: 'node', packages: 'external', loader: { '.css': 'empty', '.png': 'dataurl' }, metafile: true });
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, mod, mod.exports);
  const React = require('react');
  return { html: require('react-dom/server').renderToStaticMarkup(React.createElement(mod.exports.default)), inputs: Object.keys(result.metafile.inputs) };
}

test('default navigation is limited to order flow and guidance with no implicit session', async () => {
  globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
  assert.doesNotMatch(readFileSync(resolve(root, 'src/App.jsx'), 'utf8'), /AdminRibbonLayout|AuthProvider|SyncProvider/);
  const { html, inputs } = await renderApp();
  assert.match(html, /Input pesanan/);
  assert.match(html, /Antrean kasir/);
  assert.match(html, /Nota digital/);
  assert.match(html, /Panduan/);
  assert.doesNotMatch(html, /Pembelian|Hutang|Piutang|Persediaan|Dashboard|Restok|Printer|Administrator/);
  assert.equal(inputs.some(path => /AuthContext|SyncContext|views\/admin/.test(path)), false);
  assert.match(html, /Masuk ke server/);
  assert.match(html, /Nama pengguna/);
  assert.match(html, /Kata sandi/);
  assert.doesNotMatch(html, /Peran simulasi|Pilih peran|tersinkron|offline siap/);
  assert.equal(inputs.some(path => /PrototypeApp|prototype\/orderFlow/.test(path)), false);
});
test('petugas input and cashier receipt use the same immutable local order', async () => {
  const modelPath = resolve(root, 'src/prototype/orderFlow.js');
  assert.equal(existsSync(modelPath), true, 'local flow model must exist');
  const { initialState, orderReducer } = await import('../src/prototype/orderFlow.js');
  let state = initialState();
  assert.equal(state.role, null);
  assert.deepEqual(state.orders, []);
  state = orderReducer(state, { type: 'role', role: 'petugas' });
  state = orderReducer(state, { type: 'addItem', item: { name: 'Barang latihan', unit: 'pcs', qty: '2', price: '12000' } });
  state = orderReducer(state, { type: 'queue' });
  assert.equal(state.orders[0].total, 24000);
  assert.equal(state.orders[0].items[0].qty, 2);
  assert.equal(state.draft.length, 0);
  assert.equal(state.message, 'Pesanan ditambahkan ke antrean simulasi di tab ini.');
  const order = state.orders[0];
  state = orderReducer(state, { type: 'role', role: 'kasir' });
  state = orderReducer(state, { type: 'receipt', id: order.id });
  assert.strictEqual(state.orders[0], order);
  assert.equal(state.receiptId, order.id);
  assert.equal(state.orders[0].status, 'simulasi');
  assert.equal(initialState().orders.length, 0, 'new page does not restore simulated orders');
});

test('invalid role, empty draft, invalid item and missing receipt return actionable errors', async () => {
  const { initialState, orderReducer } = await import('../src/prototype/orderFlow.js');
  let state = initialState();
  assert.match(orderReducer(state, { type: 'role', role: 'admin' }).error, /Peran/);
  assert.match(orderReducer(state, { type: 'queue' }).error, /Petugas/);
  state = orderReducer(state, { type: 'role', role: 'petugas' });
  assert.match(orderReducer(state, { type: 'queue' }).error, /Tambahkan/);
  for (const item of [
    { name: '', unit: 'pcs', qty: 1, price: 1 },
    { name: 'Latihan', unit: '', qty: 1, price: 1 },
    { name: 'Latihan', unit: 'pcs', qty: 0, price: 1 },
    { name: 'Latihan', unit: 'pcs', qty: 1.5, price: 1 },
    { name: 'Latihan', unit: 'pcs', qty: 1, price: -1 },
    { name: 'Latihan', unit: 'pcs', qty: 1, price: 'abc' },
    { name: 'Latihan', unit: 'pcs', qty: 999999999, price: 999999999999 }
  ]) {
    const invalid = orderReducer(state, { type: 'addItem', item });
    assert.ok(invalid.error, JSON.stringify(item));
    assert.deepEqual(invalid.draft, []);
  }
  assert.match(orderReducer(state, { type: 'receipt', id: 'SIM-1' }).error, /Kasir/);
  state = orderReducer(state, { type: 'role', role: 'kasir' });
  assert.match(orderReducer(state, { type: 'receipt', id: 'missing' }).error, /tidak ditemukan/);
  assert.match(orderReducer(state, { type: 'addItem', item: {} }).error, /Petugas/);
});

function sources(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = resolve(dir, entry.name);
    return entry.isDirectory() ? sources(path) : /\.(jsx?|mjs)$/.test(path) ? [path] : [];
  });
}

test('all retained frontend relative imports resolve, including inactive reports', () => {
  const missing = [];
  for (const file of sources(resolve(root, 'src'))) {
    const text = readFileSync(file, 'utf8');
    for (const match of text.matchAll(/(?:from\s*|import\s*)['"](\.[^'"]+)['"]/g)) {
      const target = resolve(dirname(file), match[1]);
      if (!['', '.js', '.jsx', '.mjs', '/index.js', '/index.jsx'].some(ext => existsSync(target + ext))) {
        missing.push(`${file}: ${match[1]}`);
      }
    }
  }
  assert.deepEqual(missing, []);
});
