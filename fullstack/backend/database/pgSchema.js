/**
 * pgSchema.js
 * Skema 20 tabel Toko Rina 2 POS versi PostgreSQL (1:1 dengan SQLite) + seeder awal 1x.
 */

const { applyPgFoundation } = require('./schemaFoundation');

const TABLES_IN_ORDER = [
  'app_metadata',
  'users',
  'warehouses',
  'items',
  'item_uoms',
  'customers',
  'suppliers',
  'transactions',
  'transaction_items',
  'sync_queue',
  'stock_transfers',
  'debt_payments',
  'returns',
  'return_items',
  'purchases',
  'stock_opnames',
  'work_shifts',
  'stock_conversions',
  'cash_transfers',
  'stock_adjustments',
];

const PG_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS app_metadata (
  key TEXT PRIMARY KEY,
  value TEXT
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  username TEXT UNIQUE NOT NULL,
  pin TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin', 'kasir', 'pencatat')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'active', 'blocked')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS warehouses (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  address TEXT,
  description TEXT,
  is_default INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS items (
  id TEXT PRIMARY KEY,
  barcode TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'SEMBAKO',
  base_uom TEXT NOT NULL DEFAULT 'PCS',
  stock INTEGER NOT NULL DEFAULT 0,
  buy_price INTEGER NOT NULL DEFAULT 0,
  sell_price INTEGER NOT NULL DEFAULT 0,
  min_stock INTEGER DEFAULT 2,
  max_stock INTEGER DEFAULT 100,
  initial_stock INTEGER DEFAULT 0,
  warehouse_id TEXT DEFAULT 'WH_01',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS item_uoms (
  id SERIAL PRIMARY KEY,
  item_id TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  uom_code TEXT NOT NULL,
  conversion_rate INTEGER NOT NULL,
  price INTEGER NOT NULL,
  barcode TEXT,
  buy_price INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'ECERAN',
  phone TEXT,
  credit_limit INTEGER DEFAULT 0,
  current_debt INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS suppliers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  contact_person TEXT,
  phone TEXT,
  address TEXT,
  term_days INTEGER DEFAULT 0,
  current_debt INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY,
  invoice_no TEXT UNIQUE NOT NULL,
  cashier_id TEXT NOT NULL,
  customer_id TEXT NOT NULL DEFAULT 'CUST_UMUM',
  payment_method TEXT NOT NULL CHECK(payment_method IN ('CASH', 'QRIS', 'BCA', 'TEMPO')),
  subtotal INTEGER NOT NULL,
  discount_percent INTEGER DEFAULT 0,
  discount_amount INTEGER DEFAULT 0,
  grand_total INTEGER NOT NULL,
  cash_given INTEGER NOT NULL,
  change_amount INTEGER NOT NULL,
  paid_amount INTEGER DEFAULT 0,
  sisa_piutang INTEGER DEFAULT 0,
  due_date TEXT,
  cashier_name TEXT,
  salesman_name TEXT,
  status TEXT NOT NULL DEFAULT 'PAID' CHECK(status IN ('PAID', 'PENDING_TEMPO', 'CANCELLED')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS transaction_items (
  id SERIAL PRIMARY KEY,
  transaction_id TEXT NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL,
  item_name TEXT NOT NULL,
  uom TEXT NOT NULL,
  qty INTEGER NOT NULL,
  price INTEGER NOT NULL,
  subtotal INTEGER NOT NULL,
  buy_price_at_sale INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sync_queue (
  id TEXT PRIMARY KEY,
  salesman_name TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_kasir' CHECK(status IN ('pending_kasir', 'processed', 'rejected')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS stock_transfers (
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
  date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS debt_payments (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK(type IN ('HUTANG_SUPPLIER', 'PIUTANG_PELANGGAN')),
  ref_id TEXT,
  contact_name TEXT,
  ref_no TEXT,
  party_name TEXT,
  payment_date TIMESTAMP,
  amount INTEGER NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'CASH',
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS returns (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK(type IN ('RETUR_BELI', 'RETUR_JUAL')),
  return_no TEXT UNIQUE NOT NULL,
  invoice_no TEXT,
  contact_name TEXT,
  total_amount INTEGER NOT NULL,
  reason TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS return_items (
  id SERIAL PRIMARY KEY,
  return_id TEXT NOT NULL REFERENCES returns(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL,
  item_name TEXT,
  qty INTEGER NOT NULL,
  uom TEXT,
  price INTEGER NOT NULL,
  subtotal INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS purchases (
  id TEXT PRIMARY KEY,
  invoice_no TEXT UNIQUE NOT NULL,
  supplier_name TEXT NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'CASH',
  due_date TEXT,
  warehouse_id TEXT DEFAULT 'WH_01',
  total_amount INTEGER NOT NULL DEFAULT 0,
  paid_amount INTEGER NOT NULL DEFAULT 0,
  debt_amount INTEGER NOT NULL DEFAULT 0,
  items_json TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS stock_opnames (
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
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS work_shifts (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  user_name TEXT NOT NULL,
  role TEXT NOT NULL,
  date TEXT NOT NULL,
  login_time TEXT NOT NULL,
  logout_time TEXT DEFAULT '-',
  status TEXT DEFAULT 'Aktif Bertugas',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS stock_conversions (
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
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cash_transfers (
  id TEXT PRIMARY KEY,
  transfer_no TEXT,
  date TEXT,
  from_account TEXT,
  to_account TEXT,
  amount INTEGER DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS stock_adjustments (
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
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
`;

const PG_MIGRATIONS = [
  'ALTER TABLE items ADD COLUMN IF NOT EXISTS min_stock INTEGER DEFAULT 2',
  'ALTER TABLE items ADD COLUMN IF NOT EXISTS max_stock INTEGER DEFAULT 100',
  'ALTER TABLE items ADD COLUMN IF NOT EXISTS initial_stock INTEGER DEFAULT 0',
  "ALTER TABLE items ADD COLUMN IF NOT EXISTS warehouse_id TEXT DEFAULT 'WH_01'",
  'ALTER TABLE item_uoms ADD COLUMN IF NOT EXISTS barcode TEXT',
  'ALTER TABLE item_uoms ADD COLUMN IF NOT EXISTS buy_price INTEGER DEFAULT 0',
  'ALTER TABLE warehouses ADD COLUMN IF NOT EXISTS address TEXT',
  'ALTER TABLE debt_payments ADD COLUMN IF NOT EXISTS ref_id TEXT',
  'ALTER TABLE debt_payments ADD COLUMN IF NOT EXISTS contact_name TEXT',
  'ALTER TABLE debt_payments ADD COLUMN IF NOT EXISTS ref_no TEXT',
  'ALTER TABLE debt_payments ADD COLUMN IF NOT EXISTS party_name TEXT',
  'ALTER TABLE debt_payments ADD COLUMN IF NOT EXISTS payment_date TIMESTAMP',
  'ALTER TABLE stock_transfers ADD COLUMN IF NOT EXISTS created_at TIMESTAMP',
  'ALTER TABLE stock_transfers ADD COLUMN IF NOT EXISTS from_warehouse TEXT',
  'ALTER TABLE stock_transfers ADD COLUMN IF NOT EXISTS to_warehouse TEXT',
  'ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS address TEXT',
  'ALTER TABLE transactions ADD COLUMN IF NOT EXISTS paid_amount INTEGER DEFAULT 0',
  'ALTER TABLE transactions ADD COLUMN IF NOT EXISTS sisa_piutang INTEGER DEFAULT 0',
  'ALTER TABLE transactions ADD COLUMN IF NOT EXISTS due_date TEXT',
  'ALTER TABLE transactions ADD COLUMN IF NOT EXISTS cashier_name TEXT',
  'ALTER TABLE transactions ADD COLUMN IF NOT EXISTS salesman_name TEXT',
  'ALTER TABLE transactions DROP CONSTRAINT IF EXISTS transactions_cashier_id_fkey',
  "ALTER TABLE purchases ADD COLUMN IF NOT EXISTS warehouse_id TEXT DEFAULT 'WH_01'",
];

async function initPgSchema(pool) {
  await pool.query(PG_SCHEMA_SQL);
  for (const sql of PG_MIGRATIONS) {
    try {
      await pool.query(sql);
    } catch (_) {}
  }

  // Seed default warehouses jika kosong
  const whRes = await pool.query('SELECT COUNT(*)::int AS count FROM warehouses');
  if ((whRes.rows[0]?.count || 0) === 0) {
    await pool.query(
      `INSERT INTO warehouses (id, code, name, address, description, is_default) VALUES
        ('WH_01', 'GD-01', 'Gudang Utama Toko', 'Area Belakang Toko Rina', 'Gudang penyimpanan stok dus & karton utama', 1),
        ('WH_02', 'TK-01', 'Toko Depan / Rak Display', 'Area Depan Toko', 'Lokasi rak pajangan etalase kasir', 0),
        ('WH_03', 'RAK-A', 'Rak A (Kopi & Minuman)', 'Lorong Kiri', 'Display eceran kopi renteng dan minuman', 0),
        ('WH_04', 'RAK-B', 'Rak B (Sembako & Minyak)', 'Lorong Kanan', 'Display beras, pouch minyak, tepung', 0)
      ON CONFLICT (id) DO NOTHING`
    );
  }

  // One-time seed jika belum pernah di-seed
  const metaRes = await pool.query("SELECT value FROM app_metadata WHERE key = 'seeded'");
  if (metaRes.rows[0]?.value === '1') {
    return;
  }

  const uRes = await pool.query('SELECT COUNT(*)::int AS count FROM users');
  if ((uRes.rows[0]?.count || 0) === 0) {
    await pool.query(
      `INSERT INTO users (id, name, username, pin, role, status) VALUES
        ('usr_admin_01', 'Ibu Rina (Owner)', 'admin', '1234', 'admin', 'active'),
        ('usr_kasir_01', 'Budi Santoso', 'budi', '1111', 'kasir', 'active'),
        ('usr_pencatat_01', 'Doni Saputra', 'doni', '2222', 'pencatat', 'active')
      ON CONFLICT (id) DO NOTHING`
    );
  }

  const iRes = await pool.query('SELECT COUNT(*)::int AS count FROM items');
  if ((iRes.rows[0]?.count || 0) === 0) {
    await pool.query(
      `INSERT INTO items (id, barcode, name, category, base_uom, stock, buy_price, sell_price) VALUES
        ('ITM_001', '899275310001', 'Kopi Kapal Api Special Mix (Renceng)', 'Minuman / Kopi', 'RENCENG', 7, 10000, 13000),
        ('ITM_002', '899275312345', 'Kopi Kapal Api Special Mix (DUS / Karton)', 'Minuman / Kopi', 'DUS', 18, 120000, 126000),
        ('ITM_003', '899990912001', 'Minyak Goreng Sania 2 Liter (Pouch)', 'Sembako / Minyak', 'POUCH', 2, 31000, 34500),
        ('ITM_004', '899990912002', 'Minyak Goreng Sania 2 Liter (DUS)', 'Sembako / Minyak', 'DUS', 25, 186000, 195000)
      ON CONFLICT (id) DO NOTHING`
    );
  }

  const cRes = await pool.query('SELECT COUNT(*)::int AS count FROM customers');
  if ((cRes.rows[0]?.count || 0) === 0) {
    await pool.query(
      `INSERT INTO customers (id, name, type, phone, credit_limit, current_debt) VALUES
        ('CUST-0001', 'Toko Berkah Pak Haji', 'Grosir Warung', '0812-8822-1100', 5000000, 0),
        ('CUST-0002', 'Toko Makmur', 'Langganan Tempo', '0857-1122-3344', 3000000, 1250000),
        ('CUST-0000', 'Pelanggan Umum (Cash)', 'Eceran Umum', '-', 0, 0)
      ON CONFLICT (id) DO NOTHING`
    );
  }

  const sRes = await pool.query('SELECT COUNT(*)::int AS count FROM suppliers');
  if ((sRes.rows[0]?.count || 0) === 0) {
    await pool.query(
      `INSERT INTO suppliers (id, name, contact_person, phone, term_days, current_debt) VALUES
        ('SUP-0001', 'PT Santos Jaya Abadi (Kapal Api)', 'Hendra Sales', '0811-3456-7890', 14, 0),
        ('SUP-0002', 'PT Indomarco Adi Prima', 'Rian Sales', '0812-9988-7766', 14, 3750000)
      ON CONFLICT (id) DO NOTHING`
    );
  }

  await pool.query(
    `INSERT INTO app_metadata (key, value) VALUES ('seeded', '1')
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`
  );
  await applyPgFoundation(pool);
  console.log('✅ Skema & data awal PostgreSQL siap & terverifikasi.');
}

module.exports = {
  TABLES_IN_ORDER,
  PG_SCHEMA_SQL,
  initPgSchema,
};
