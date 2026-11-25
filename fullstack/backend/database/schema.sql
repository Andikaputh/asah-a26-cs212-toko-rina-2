-- schema.sql
-- Skema Database SQLite3 Toko Rina 2 POS (Offline-First iPOS 5)

-- 1. Tabel Pengguna (Admin, Kasir, Pencatat) dengan Gate Approval
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  username TEXT UNIQUE NOT NULL,
  pin TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin', 'kasir', 'pencatat')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'active', 'blocked')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. Tabel Master Barang / Produk
CREATE TABLE IF NOT EXISTS items (
  id TEXT PRIMARY KEY,
  barcode TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'SEMBAKO',
  base_uom TEXT NOT NULL DEFAULT 'PCS',
  stock INTEGER NOT NULL DEFAULT 0,
  buy_price INTEGER NOT NULL DEFAULT 0,     -- HPP Modal Beli (Hanya Admin)
  sell_price INTEGER NOT NULL DEFAULT 0,    -- Harga Jual Satuan Dasar
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 3. Tabel Konfigurasi Multi-UOM Satuan Bertingkat (Dus / Renceng / Pcs)
CREATE TABLE IF NOT EXISTS item_uoms (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  item_id TEXT NOT NULL,
  uom_code TEXT NOT NULL,                  -- DUS, RENCENG, POUCH, DLL
  conversion_rate INTEGER NOT NULL,        -- Misal: 1 Dus = 40 Pcs
  price INTEGER NOT NULL,                  -- Harga jual untuk satuan ini
  FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE
);

-- 4. Tabel Pelanggan Toko (Eceran & Grosir)
CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'ECERAN',
  phone TEXT,
  credit_limit INTEGER DEFAULT 0,
  current_debt INTEGER DEFAULT 0
);

-- 5. Tabel Pemasok / Supplier Distributor
CREATE TABLE IF NOT EXISTS suppliers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  contact_person TEXT,
  phone TEXT,
  term_days INTEGER DEFAULT 0,
  current_debt INTEGER DEFAULT 0
);

-- 6. Tabel Header Transaksi Penjualan Kasir POS
CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY,                     -- Contoh: #JL-20261119-0001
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
  status TEXT NOT NULL DEFAULT 'PAID' CHECK(status IN ('PAID', 'PENDING_TEMPO', 'CANCELLED')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (cashier_id) REFERENCES users(id)
);

-- 7. Tabel Rincian Item Transaksi Penjualan
CREATE TABLE IF NOT EXISTS transaction_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  transaction_id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  item_name TEXT NOT NULL,
  uom TEXT NOT NULL,
  qty INTEGER NOT NULL,
  price INTEGER NOT NULL,
  subtotal INTEGER NOT NULL,
  buy_price_at_sale INTEGER NOT NULL,      -- Modal HPP saat barang terjual (untuk kalkulasi laba DS)
  FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE
);

-- 8. Tabel Antrean Sinkronisasi Wi-Fi Direct (Salesman HP ➔ Tablet Kasir)
CREATE TABLE IF NOT EXISTS sync_queue (
  id TEXT PRIMARY KEY,                     -- Contoh: #ORD-20261119-001
  salesman_name TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_kasir' CHECK(status IN ('pending_kasir', 'processed', 'rejected')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
