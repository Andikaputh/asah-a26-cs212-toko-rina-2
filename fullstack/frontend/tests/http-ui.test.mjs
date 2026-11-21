import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import http from 'node:http';
import { createApi } from '../src/http/api.js';
const root = resolve(import.meta.dirname, '..');
const require = createRequire(resolve(root, 'package.json'));
const React = require('react');
const { create, act } = require('react-test-renderer');
async function loadApp() {
  const result = await build({ entryPoints: [resolve(root, 'src/App.jsx')], bundle: true, write: false, format: 'cjs', platform: 'node', packages: 'external', loader: { '.css': 'empty' } });
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, mod, mod.exports);
  return mod.exports.default;
}
const sleep = () => new Promise(resolve => setTimeout(resolve, 15));

test('rendered React form reviews before POST, reads server-priced order and cashier issues same-order receipt via HTTP', async () => {
  const App = await loadApp();
  let saved = null, orderPosts = 0, receiptPosts = 0;
  const traffic = [];
  const product = { product_id: 'p', name: 'Barang synthetic', unit: 'kg', unit_price: 12501, source_version: 'test-only', provenance: 'Synthetic fixture, not business price' };
  const server = http.createServer(async (req, res) => {
    let raw = ''; for await (const chunk of req) raw += chunk;
    traffic.push(`${req.method} ${req.url}`);
    let data;
    if (req.url.endsWith('/auth/sessions') && req.method === 'POST') { const login = JSON.parse(raw); data = { access_token: 'x'.repeat(43), token_type: 'Bearer', expires_in: 28800, user: { user_id: login.username, role: login.username === 'kasir' ? 'kasir' : 'petugas' } }; }
    else if (req.url.endsWith('/auth/sessions/current')) data = { revoked: true };
    else if (req.url.startsWith('/api/v1/products')) data = { products: [product], next_cursor: null };
    else if (req.method === 'POST' && req.url.endsWith('/orders')) {
      orderPosts++; const body = JSON.parse(raw);
      assert.deepEqual(Object.keys(body.items[0]).sort(), ['product_id', 'quantity', 'unit']);
      saved = { ...body, order_id: 'server-order-1', creator_user_id: 'petugas', address: body.address || null, total: 14064, status: 'submitted', created_at: '2026-11-20T00:00:00Z', items: [{ ...product, quantity: 1.125, quantity_milli: 1125, line_total: 14064 }] }; data = saved;
    } else if (req.url.includes('/receipt')) { receiptPosts++; assert.equal(raw, ''); saved = { ...saved, status: 'processed' }; data = { receipt_id: 'receipt-server-1', order_id: saved.order_id, issued_at: '2026-11-20T01:00:00Z', order: saved }; }
    else if (req.url.startsWith('/api/v1/orders?')) data = { orders: saved ? [saved] : [], next_cursor: null };
    else data = saved;
    res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ data, request_id: '00000000-0000-4000-8000-000000000001' }));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const api = createApi({ baseURL: `http://127.0.0.1:${server.address().port}/api/v1` });
  const cache = new Map(); const storage = { getItem: k => cache.get(k), setItem: (k,v) => cache.set(k,v), removeItem: k => cache.delete(k) };
  let renderer;
  const text = () => JSON.stringify(renderer.toJSON());
  const node = (type, label) => renderer.root.findAllByType(type).find(n => n.props['aria-label'] === label || n.props.name === label);
  const button = label => renderer.root.findAllByType('button').find(n => n.children.join('') === label);
  async function change(type, label, value) { await act(async () => { node(type, label).props.onChange({ target: { value } }); }); }
  async function click(label) { const target = button(label); assert.ok(target, label); await act(async () => { await target.props.onClick(); await sleep(); }); }
  async function submit(label) { await act(async () => { node('form', label).props.onSubmit({ preventDefault() {} }); await sleep(); }); }
  async function login(username) {
    await change('input', 'username', username); await change('input', 'password', 'synthetic-test-only'); await submit('Login server');
    for (let i = 0; i < 50 && button('Masuk'); i++) await act(sleep);
    assert.ok(button('Keluar'), text());
  }
  try {
    await act(async () => { renderer = create(React.createElement(App, { api, storage })); });
    assert.deepEqual(traffic, [], 'no implicit login or HTTP requests');
    assert.equal(renderer.root.findAllByType('select').length, 0, 'no role switch');
    await login('petugas');
    for (let i = 0; i < 50 && !button('Tambah baris barang'); i++) await act(sleep);
    await submit('Draf pesanan');
    assert.match(text(), /Isi alias pelanggan/); assert.match(text(), /Tambahkan 1 sampai 20/); assert.equal(orderPosts, 0);
    await change('input', 'Alias pelanggan', 'Pelanggan synthetic'); await click('Tambah baris barang');
    await change('select', 'Barang dan satuan 1', JSON.stringify(['p', 'kg']));
    await change('input', 'Jumlah 1', '1.1234'); await submit('Draf pesanan');
    assert.match(text(), /3 angka desimal/); assert.equal(orderPosts, 0);
    await change('input', 'Jumlah 1', '1.125'); await submit('Draf pesanan');
    assert.match(text(), /Ringkasan konfirmasi/); assert.equal(orderPosts, 0);
    await click('Konfirmasi dan kirim pesanan');
    for (let i = 0; i < 50 && !text().includes('Tersimpan di server'); i++) await act(sleep);
    assert.equal(orderPosts, 1); assert.match(text(), /14.064/); assert.match(text(), /server-order-1/);
    await click('Keluar'); assert.ok(button('Masuk'));
    await login('kasir'); await click('Antrean kasir');
    for (let i = 0; i < 50 && !button('Buka rincian server-order-1'); i++) await act(sleep);
    await click('Buka rincian server-order-1');
    assert.equal(renderer.root.findAllByType('input').length, 0, 'cashier does not retype order');
    await click('Terbitkan nota digital');
    for (let i = 0; i < 50 && !text().includes('receipt-server-1'); i++) await act(sleep);
    assert.equal(receiptPosts, 1); assert.match(text(), /receipt-server-1/); assert.match(text(), /14.064/);
    await click('Baca ulang nota yang sama');
    assert.equal(orderPosts, 1); assert.equal(receiptPosts, 2);
    assert.ok(traffic.includes('GET /api/v1/orders/server-order-1'));
  } finally { if (renderer) await act(async () => renderer.unmount()); await new Promise(resolve => server.close(resolve)); }
});
