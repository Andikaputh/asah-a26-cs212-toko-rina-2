/**
 * migrations.js
 * Skema & migrasi SQLite yang idempoten: aman dijalankan berulang pada database baru
 * maupun database lama. Hanya menambah tabel/kolom/indeks dan mengisi alias kolom yang
 * masih NULL; tidak menghapus atau menghitung ulang riwayat transaksi.
 */
const fs = require('node:fs');
const path = require('node:path');
const { run, get, all, JOURNAL_DDL } = require('../services/inventoryMutation');
const { hashSecret, isHashed } = require('../security/credentials');

const TABLES = [
  JOURNAL_DDL,
  `CREATE TABLE IF NOT EXISTS app_metadata (key TEXT PRIMARY KEY, value TEXT)`,
  `CREATE TABLE IF NOT EXISTS warehouses (
    id TEXT PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    address TEXT,
    description TEXT,
    is_default INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS stock_transfers (
    id TEXT PRIMARY KEY,
    transfer_no TEXT UNIQUE NOT NULL,
    item_id TEXT NOT NULL,
    item_name TEXT,
    from_warehouse_id TEXT,
    to_warehouse_id TEXT,
    from_warehouse TEXT,
    to_warehouse TEXT,
    qty INTEGER NOT NULL,
    uom TEXT,
    notes TEXT,
    date DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS debt_payments (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL CHECK(type IN ('HUTANG_SUPPLIER', 'PIUTANG_PELANGGAN')),
    ref_id TEXT,
    contact_name TEXT,
    amount INTEGER NOT NULL,
    payment_method TEXT NOT NULL DEFAULT 'CASH',
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS returns (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL CHECK(type IN ('RETUR_BELI', 'RETUR_JUAL')),
    return_no TEXT UNIQUE NOT NULL,
    invoice_no TEXT,
    contact_name TEXT,
    total_amount INTEGER NOT NULL,
    reason TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS return_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    return_id TEXT NOT NULL,
    item_id TEXT NOT NULL,
    item_name TEXT,
    qty INTEGER NOT NULL,
    uom TEXT,
    price INTEGER NOT NULL,
    subtotal INTEGER NOT NULL,
    FOREIGN KEY (return_id) REFERENCES returns(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS purchases (
    id TEXT PRIMARY KEY,
    invoice_no TEXT UNIQUE NOT NULL,
    supplier_name TEXT NOT NULL,
    payment_method TEXT NOT NULL DEFAULT 'CASH',
    due_date TEXT,
    total_amount INTEGER NOT NULL DEFAULT 0,
    paid_amount INTEGER NOT NULL DEFAULT 0,
    debt_amount INTEGER NOT NULL DEFAULT 0,
    items_json TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS stock_opnames (
    id TEXT PRIMARY KEY,
    opname_no TEXT UNIQUE NOT NULL,
    date TEXT NOT NULL,
    warehouse_id TEXT NOT NULL,
    account_code TEXT DEFAULT '5-2200',
    notes TEXT,
    total_items INTEGER DEFAULT 0,
    total_diff_qty INTEGER DEFAULT 0,
    total_diff_rp INTEGER DEFAULT 0,
    status TEXT DEFAULT 'SELESAI',
    items_json TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS work_shifts (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    user_name TEXT NOT NULL,
    role TEXT NOT NULL,
    date TEXT NOT NULL,
    login_time TEXT NOT NULL,
    logout_time TEXT DEFAULT '-',
    status TEXT DEFAULT 'Aktif Bertugas',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS stock_conversions (
    id TEXT PRIMARY KEY,
    conversion_no TEXT UNIQUE NOT NULL,
    box_item_id TEXT NOT NULL,
    box_item_name TEXT,
    box_uom TEXT,
    piece_item_id TEXT NOT NULL,
    piece_item_name TEXT,
    piece_uom TEXT,
    box_qty INTEGER NOT NULL,
    conversion_ratio INTEGER NOT NULL,
    piece_added INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS cash_transfers (
    id TEXT PRIMARY KEY,
    transfer_no TEXT,
    date TEXT,
    from_account TEXT,
    to_account TEXT,
    amount INTEGER DEFAULT 0,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS stock_adjustments (
    id TEXT PRIMARY KEY,
    adj_no TEXT,
    type TEXT,
    date TEXT,
    item_id TEXT,
    item_name TEXT,
    barcode TEXT,
    uom TEXT,
    qty INTEGER DEFAULT 0,
    notes TEXT,
    warehouse_id TEXT DEFAULT 'WH_01',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
];

// Kolom tambahan per tabel. SQLite melarang default non-konstan pada ALTER TABLE,
// sehingga kolom tanggal ditambahkan tanpa default lalu diisi dari kolom lama.
const COLUMNS = {
  items: ['min_stock INTEGER DEFAULT 2', 'max_stock INTEGER DEFAULT 100', 'initial_stock INTEGER DEFAULT 0', "warehouse_id TEXT DEFAULT 'WH_01'"],
  item_uoms: ['barcode TEXT', 'buy_price INTEGER DEFAULT 0'],
  warehouses: ['address TEXT'],
  transactions: ['paid_amount INTEGER DEFAULT 0', 'sisa_piutang INTEGER DEFAULT 0', 'due_date TEXT', 'cashier_name TEXT', 'salesman_name TEXT'],
  // cost_basis NULL = baris lama yang HPP-nya dikirim browser (lihat scripts/reconcile-hpp.js).
  transaction_items: ['cost_basis TEXT'],
  return_items: ['buy_price_at_sale INTEGER', 'cost_basis TEXT'],
  returns: ['debt_adjustment INTEGER'],
  stock_transfers: ['from_warehouse TEXT', 'to_warehouse TEXT', 'from_warehouse_id TEXT', 'to_warehouse_id TEXT', 'date DATETIME', 'created_at DATETIME'],
  // Aplikasi Android lama memakai ref_no/party_name; backend memakai ref_id/contact_name.
  debt_payments: ['ref_id TEXT', 'contact_name TEXT', 'ref_no TEXT', 'party_name TEXT', 'payment_date DATETIME', 'contact_type TEXT'],
  stock_adjustments: ['item_barcode TEXT', 'reason TEXT', 'user_name TEXT'],
};

const BACKFILL = [
  'UPDATE debt_payments SET ref_id = ref_no WHERE ref_id IS NULL AND ref_no IS NOT NULL',
  'UPDATE debt_payments SET contact_name = party_name WHERE contact_name IS NULL AND party_name IS NOT NULL',
  'UPDATE debt_payments SET payment_date = created_at WHERE payment_date IS NULL',
  'UPDATE stock_transfers SET created_at = date WHERE created_at IS NULL',
];

const INDEXES = [
  'CREATE INDEX IF NOT EXISTS idx_transaction_items_tx ON transaction_items(transaction_id)',
  'CREATE INDEX IF NOT EXISTS idx_transactions_created ON transactions(created_at)',
  'CREATE INDEX IF NOT EXISTS idx_item_uoms_item ON item_uoms(item_id)',
  'CREATE INDEX IF NOT EXISTS idx_returns_invoice ON returns(type, invoice_no)',
];

const DEFAULT_WAREHOUSES = [
  ['WH_01', 'GD-01', 'Gudang Utama Toko', 'Area Belakang Toko Rina', 'Gudang penyimpanan stok dus & karton utama', 1],
  ['WH_02', 'TK-01', 'Toko Depan / Rak Display', 'Area Depan Toko', 'Lokasi rak pajangan etalase kasir', 0],
  ['WH_03', 'RAK-A', 'Rak A (Kopi & Minuman)', 'Lorong Kiri', 'Display eceran kopi renteng dan minuman', 0],
  ['WH_04', 'RAK-B', 'Rak B (Sembako & Minyak)', 'Lorong Kanan', 'Display beras, pouch minyak, tepung', 0],
];

async function addColumns(db) {
  for (const [table, columns] of Object.entries(COLUMNS)) {
    const existing = new Set((await all(db, `PRAGMA table_info(${table})`)).map(column => column.name));
    for (const definition of columns) if (!existing.has(definition.split(' ')[0])) await run(db, `ALTER TABLE ${table} ADD COLUMN ${definition}`);
  }
}

async function hashLegacySecrets(db) {
  for (const user of await all(db, 'SELECT id, pin FROM users')) {
    if (!isHashed(user.pin)) await run(db, 'UPDATE users SET pin = ? WHERE id = ? AND pin = ?', [await hashSecret(user.pin), user.id, user.pin]);
  }
  const stored = await get(db, "SELECT value FROM app_metadata WHERE key = 'admin_security_json'");
  if (!stored?.value) return;
  let security;
  try { security = JSON.parse(stored.value); } catch { return; }
  let changed = false;
  for (const key of ['password', 'pin']) if (security[key] && !isHashed(security[key])) { security[key] = await hashSecret(security[key]); changed = true; }
  if (changed) await run(db, "UPDATE app_metadata SET value = ? WHERE key = 'admin_security_json'", [JSON.stringify(security)]);
}

async function migrate(db) {
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await new Promise((resolve, reject) => db.exec(schema, err => err ? reject(err) : resolve()));
  for (const ddl of TABLES) await run(db, ddl);
  await addColumns(db);
  for (const sql of [...BACKFILL, ...INDEXES]) await run(db, sql);
  await hashLegacySecrets(db);
}

module.exports = { migrate, TABLES, DEFAULT_WAREHOUSES };
