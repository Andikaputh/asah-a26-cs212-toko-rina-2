// Canonical inventory is items.stock in items.base_uom. Prices and selected
// quantities remain transaction values; only stock mutations use base quantities.
const { createHash, randomUUID } = require('node:crypto');
const JOURNAL_DDL = `CREATE TABLE IF NOT EXISTS inventory_documents (
  kind TEXT NOT NULL, document_id TEXT NOT NULL, invoice_no TEXT NOT NULL,
  fingerprint TEXT NOT NULL, lines_json TEXT NOT NULL, reference_id TEXT,
  cancelled INTEGER NOT NULL DEFAULT 0, created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(kind, document_id))`;
const queues = new WeakMap();
const fail = (message, statusCode = 400) => Object.assign(new Error(message), { statusCode });
const run = (db, sql, args = []) => new Promise((resolve, reject) => db.run(sql, args, function (e) { e ? reject(e) : resolve(this); }));
const get = (db, sql, args = []) => new Promise((resolve, reject) => db.get(sql, args, (e, row) => e ? reject(e) : resolve(row)));
const all = (db, sql, args = []) => new Promise((resolve, reject) => db.all(sql, args, (e, rows) => e ? reject(e) : resolve(rows)));
const unit = value => String(value || '').trim().toUpperCase();
const quantity = value => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) throw fail('Jumlah dan faktor konversi harus berupa angka positif.');
  return n;
};
const id = prefix => `${prefix}_${randomUUID()}`;
function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(k => [k, canonical(value[k])]));
  return value;
}
const fingerprint = data => createHash('sha256').update(JSON.stringify(canonical(data))).digest('hex');

/**
 * Satu penulis pada satu waktu di dalam proses ini. Tanpa antrean, beberapa BEGIN IMMEDIATE
 * yang saling menunggu menghabiskan thread SQLite sehingga pemegang kunci tidak bisa selesai.
 * Proses lain (mis. skrip admin) tetap diatur oleh busyTimeout.
 */
function atomic(db, work) {
  const previous = queues.get(db) || Promise.resolve();
  const next = previous.catch(() => {}).then(() => isolated(db, work));
  queues.set(db, next);
  return next;
}
async function isolated(db, work) {
  // File-backed operations use their own connection: unrelated routes using the
  // shared connection must never become part of this transaction or rollback.
  if (!db.filename || db.filename === ':memory:') return transact(db, work);
  const connection = await new Promise((resolve, reject) => {
    const c = new db.constructor(db.filename, e => e ? reject(e) : resolve(c));
  });
  connection.configure('busyTimeout', 5000);
  try { return await transact(connection, work); }
  finally { await new Promise((resolve, reject) => connection.close(e => e ? reject(e) : resolve())); }
}
async function transact(db, work) {
  await run(db, 'BEGIN IMMEDIATE');
  try {
    // Additive journal, created only by an explicitly invoked commerce mutation.
    // No backfill or reinterpretation of historical documents.
    await run(db, JOURNAL_DDL);
    const result = await work(db);
    await run(db, 'COMMIT');
    return result;
  } catch (error) { await run(db, 'ROLLBACK').catch(() => {}); throw error; }
}
async function resolveItem(db, input, { optional = false } = {}) {
  const key = String(input.item_id || input.barcode || input.productId || input.id || '').trim();
  let rows = [];
  if (key) rows = await all(db, 'SELECT * FROM items WHERE id = ? OR barcode = ?', [key, key]);
  if (!rows.length && key) {
    // Alternate barcodes are authoritative too, when the schema provides them.
    const columns = await all(db, 'PRAGMA table_info(item_uoms)');
    if (columns.some(c => c.name === 'barcode')) rows = await all(db, `SELECT DISTINCT i.* FROM items i JOIN item_uoms u ON u.item_id = i.id WHERE u.barcode = ?`, [key]);
  }
  const name = String(input.item_name || input.name || '').trim();
  if (!rows.length && name) rows = await all(db, 'SELECT * FROM items WHERE LOWER(name) = LOWER(?)', [name]);
  if (!rows.length && optional) return null;
  if (rows.length !== 1) throw fail(rows.length ? 'Identitas barang tidak unik; pilih kode barang yang tepat.' : 'Barang tidak ditemukan; muat ulang master barang.');
  return rows[0];
}
async function line(db, input, frozen = null) {
  let item = await resolveItem(db, input);
  const selected_uom = unit(input.uom || item.base_uom);
  const selected_qty = quantity(input.qty);
  let factor = 1;
  if (selected_uom !== unit(item.base_uom)) {
    // Form master menyimpan tiap satuan sebagai barang berstok sendiri yang terhubung lewat
    // barcode satuan. Stok dan modal barang itulah yang berlaku, tanpa konversi.
    const matches = (frozen || []).filter(x => x.item_id === item.id && x.selected_uom === selected_uom);
    const linked = matches.length ? null : await linkedItem(db, item.id, selected_uom);
    if (linked) item = linked;
    else if (frozen) {
      if (!matches.length || matches.some(x => x.base_uom !== unit(item.base_uom) || x.factor !== matches[0].factor)) throw fail('Konversi retur tidak sesuai dokumen asal.', 409);
      factor = quantity(matches[0].factor);
    } else {
      const mapping = await all(db, 'SELECT conversion_rate, price FROM item_uoms WHERE item_id = ? AND UPPER(TRIM(uom_code)) = ?', [item.id, selected_uom]);
      if (mapping.length !== 1) throw fail('Satuan belum memiliki satu konversi master yang sah.');
      factor = quantity(mapping[0].conversion_rate);
      // conversion_rate berarti "1 satuan ini = N satuan dasar". Satuan yang lebih murah dari
      // satuan dasar berarti arahnya terbalik (1 dasar = N satuan); mengalikannya merusak stok.
      if (factor > 1 && Number(mapping[0].price) > 0 && Number(item.sell_price) > 0 && Number(mapping[0].price) < Number(item.sell_price)) {
        throw fail(`Satuan ${selected_uom} lebih kecil dari satuan dasar "${item.name}" tetapi belum memiliki barang tersendiri. Perbaiki satuan di Master Data.`, 409);
      }
    }
  }
  const base_qty = selected_qty * factor, base_uom = unit(item.base_uom);
  if (!Number.isFinite(base_qty) || base_qty > Number.MAX_SAFE_INTEGER) throw fail('Jumlah hasil konversi di luar batas.');
  return { item_id: item.id, base_uom, selected_uom, selected_qty, factor, base_qty };
}
async function linkedItem(db, itemId, uom) {
  const columns = await all(db, 'PRAGMA table_info(item_uoms)');
  if (!columns.some(c => c.name === 'barcode')) return null;
  const rows = await all(db, `SELECT DISTINCT i.* FROM item_uoms u JOIN items i ON i.barcode = u.barcode AND i.id <> u.item_id
    WHERE u.item_id = ? AND UPPER(TRIM(u.uom_code)) = ? AND UPPER(TRIM(i.base_uom)) = ?`, [itemId, uom, uom]);
  return rows.length === 1 ? rows[0] : null;
}
function totals(lines) {
  const result = new Map();
  for (const l of lines) {
    const total = (result.get(l.item_id) || 0) + l.base_qty;
    if (!Number.isFinite(total) || total > Number.MAX_SAFE_INTEGER) throw fail('Total jumlah hasil konversi di luar batas.');
    result.set(l.item_id, total);
  }
  return result;
}
async function apply(db, lines, direction, allowNegative = false) {
  for (const [itemId, q] of totals(lines)) {
    const item = await get(db, 'SELECT name, stock, base_uom FROM items WHERE id = ?', [itemId]);
    if (!item || lines.some(l => l.item_id === itemId && l.base_uom !== unit(item.base_uom))) throw fail('Satuan dasar berubah atau barang telah dihapus; perlu pemeriksaan FS.', 409);
    if (direction < 0 && !allowNegative && Number(item.stock) < q) throw fail(`Stok barang "${item.name}" tidak mencukupi (tersedia: ${item.stock}, diminta: ${q} ${item.base_uom}).`, 409);
    await run(db, 'UPDATE items SET stock = stock + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [direction * q, itemId]);
  }
}
async function journal(db, kind, documentId, invoice, hash, lines, referenceId = null) {
  await run(db, 'INSERT INTO inventory_documents(kind,document_id,invoice_no,fingerprint,lines_json,reference_id) VALUES(?,?,?,?,?,?)', [kind, documentId, invoice, hash, JSON.stringify(lines), referenceId]);
}
async function record(db, kind, documentId) {
  const row = await get(db, 'SELECT * FROM inventory_documents WHERE kind = ? AND document_id = ? AND cancelled = 0', [kind, documentId]);
  return row ? { ...row, lines: JSON.parse(row.lines_json) } : null;
}
async function duplicate(db, kind, existing, hash) {
  if (!existing) return false;
  const prior = await record(db, kind, existing.id);
  if (!prior || prior.fingerprint !== hash) throw fail('Nomor dokumen sudah digunakan dengan isi berbeda atau merupakan dokumen historis.', 409);
  return true;
}
async function reversible(db, kind, document, historicLines) {
  const saved = await record(db, kind, document.id);
  if (saved) {
    const returned = await all(db, 'SELECT lines_json FROM inventory_documents WHERE kind = ? AND reference_id = ? AND cancelled = 0', [kind === 'SALE' ? 'RETUR_JUAL' : 'RETUR_BELI', document.id]);
    const rest = totals(saved.lines);
    for (const row of returned) for (const [key, q] of totals(JSON.parse(row.lines_json))) rest.set(key, (rest.get(key) || 0) - q);
    return [...rest].filter(([, q]) => q > 0).map(([key, q]) => ({ ...saved.lines.find(l => l.item_id === key), base_qty: q }));
  }
  // Older software deducted raw quantities, even for converted units. Guessing
  // a conversion now would corrupt history; FS must reconcile those explicitly.
  const lines = [];
  for (const input of historicLines) {
    const item = await resolveItem(db, input);
    if (unit(input.uom) !== unit(item.base_uom)) throw fail('Dokumen historis multi-satuan belum memiliki bukti mutasi. Rekonsiliasi FS diperlukan.', 409);
    lines.push(await line(db, input));
  }
  const ret = await get(db, 'SELECT id FROM returns WHERE type = ? AND invoice_no = ?', [kind === 'SALE' ? 'RETUR_JUAL' : 'RETUR_BELI', document.invoice_no]).catch(e => { if (/no such table/.test(e.message)) return null; throw e; });
  if (ret) throw fail('Pembatalan dokumen historis yang sudah diretur memerlukan pemeriksaan FS.', 409);
  return lines;
}
module.exports = { JOURNAL_DDL, run, get, all, fail, unit, quantity, id, fingerprint, atomic, resolveItem, line, totals, apply, journal, record, duplicate, reversible };
