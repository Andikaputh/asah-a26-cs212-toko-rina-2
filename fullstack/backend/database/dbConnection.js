if(process.env.RINA_UNIFIED_DEVELOPMENT==='true'){module.exports=require('../integrations/rinainsight/developmentDatabase.cjs').open();}else{
/**
 * dbConnection.js
 * Inisialisasi koneksi SQLite3 lokal offline Toko Rina 2.
 */

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const { applySqliteFoundation } = require('./schemaFoundation');

// Path database SQLite lokal (tersimpan di folder backend/database)
const DB_FILE = path.resolve(__dirname, 'pos_tokorina2.sqlite');
const SCHEMA_FILE = path.resolve(__dirname, 'schema.sql');

const db = new sqlite3.Database(DB_FILE, (err) => {
  if (err) {
    console.error('❌ Gagal membuka database SQLite:', err.message);
  } else {
    console.log('✅ Terhubung ke database SQLite lokal offline:', DB_FILE);
    initSchema();
  }
});

/**
 * Eksekusi skema awal jika tabel belum ada
 */
function initSchema() {
  if (fs.existsSync(SCHEMA_FILE)) {
    const schemaSql = fs.readFileSync(SCHEMA_FILE, 'utf-8');
    db.exec(schemaSql, (err) => {
      if (err) {
        console.error('❌ Gagal inisialisasi skema tabel:', err.message);
      } else {
        console.log('✅ Skema tabel SQLite siap & terverifikasi.');
        // Migrasi kolom tambahan (aman jika sudah ada)
        db.run('ALTER TABLE items ADD COLUMN min_stock INTEGER DEFAULT 2', () => {});
        db.run('ALTER TABLE items ADD COLUMN max_stock INTEGER DEFAULT 100', () => {});
        db.run('ALTER TABLE items ADD COLUMN initial_stock INTEGER DEFAULT 0', () => {});
        db.run('ALTER TABLE item_uoms ADD COLUMN barcode TEXT', () => {});
        db.run('ALTER TABLE item_uoms ADD COLUMN buy_price INTEGER DEFAULT 0', () => {});
        db.run('ALTER TABLE items ADD COLUMN warehouse_id TEXT DEFAULT "WH_01"', () => {});
        db.run('ALTER TABLE warehouses ADD COLUMN address TEXT', () => {});
        db.run('ALTER TABLE debt_payments ADD COLUMN ref_id TEXT', () => {});
        db.run('ALTER TABLE debt_payments ADD COLUMN contact_name TEXT', () => {});
        db.run('ALTER TABLE debt_payments ADD COLUMN ref_no TEXT', () => {});
        db.run('ALTER TABLE debt_payments ADD COLUMN party_name TEXT', () => {});
        db.run('ALTER TABLE debt_payments ADD COLUMN payment_date DATETIME', () => {});
        db.run('ALTER TABLE stock_transfers ADD COLUMN created_at DATETIME', () => {});
        db.run('ALTER TABLE suppliers ADD COLUMN address TEXT', () => {});
        db.run('ALTER TABLE transactions ADD COLUMN paid_amount INTEGER DEFAULT 0', () => {});
        db.run('ALTER TABLE transactions ADD COLUMN sisa_piutang INTEGER DEFAULT 0', () => {});
        db.run('ALTER TABLE transactions ADD COLUMN due_date TEXT', () => {});
        db.run('ALTER TABLE transactions ADD COLUMN cashier_name TEXT', () => {});
        db.run('ALTER TABLE transactions ADD COLUMN salesman_name TEXT', () => {});

        // Tabel Gudang & Lokasi Penyimpanan
        db.run(`CREATE TABLE IF NOT EXISTS warehouses (
          id TEXT PRIMARY KEY,
          code TEXT UNIQUE NOT NULL,
          name TEXT NOT NULL,
          address TEXT,
          description TEXT,
          is_default INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`, () => {
          db.get('SELECT COUNT(*) as count FROM warehouses', (wErr, row) => {
            if (!wErr && row && row.count === 0) {
              const stmt = db.prepare('INSERT INTO warehouses (id, code, name, address, description, is_default) VALUES (?, ?, ?, ?, ?, ?)');
              stmt.run('WH_01', 'GD-01', 'Gudang Utama Toko', 'Area Belakang Toko Rina', 'Gudang penyimpanan stok dus & karton utama', 1);
              stmt.run('WH_02', 'TK-01', 'Toko Depan / Rak Display', 'Area Depan Toko', 'Lokasi rak pajangan etalase kasir', 0);
              stmt.run('WH_03', 'RAK-A', 'Rak A (Kopi & Minuman)', 'Lorong Kiri', 'Display eceran kopi renteng dan minuman', 0);
              stmt.run('WH_04', 'RAK-B', 'Rak B (Sembako & Minyak)', 'Lorong Kanan', 'Display beras, pouch minyak, tepung', 0);
              stmt.finalize();
              console.log('🌱 Seed: Master gudang & lokasi bawaan berhasil dibuat.');
            }
          });
        });

        // Tabel Pemindahan / Transfer Stok Antar Gudang
        db.run(`CREATE TABLE IF NOT EXISTS stock_transfers (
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
        )`);
        db.run('ALTER TABLE stock_transfers ADD COLUMN from_warehouse TEXT', () => {});
        db.run('ALTER TABLE stock_transfers ADD COLUMN to_warehouse TEXT', () => {});

        // Tabel Pembayaran Hutang / Piutang (Cicilan)
        db.run(`CREATE TABLE IF NOT EXISTS debt_payments (
          id TEXT PRIMARY KEY,
          type TEXT NOT NULL CHECK(type IN ('HUTANG_SUPPLIER', 'PIUTANG_PELANGGAN')),
          ref_id TEXT,
          contact_name TEXT,
          amount INTEGER NOT NULL,
          payment_method TEXT NOT NULL DEFAULT 'CASH',
          notes TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        // Tabel Retur Pembelian & Penjualan
        db.run(`CREATE TABLE IF NOT EXISTS returns (
          id TEXT PRIMARY KEY,
          type TEXT NOT NULL CHECK(type IN ('RETUR_BELI', 'RETUR_JUAL')),
          return_no TEXT UNIQUE NOT NULL,
          invoice_no TEXT,
          contact_name TEXT,
          total_amount INTEGER NOT NULL,
          reason TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS return_items (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          return_id TEXT NOT NULL,
          item_id TEXT NOT NULL,
          item_name TEXT,
          qty INTEGER NOT NULL,
          uom TEXT,
          price INTEGER NOT NULL,
          subtotal INTEGER NOT NULL,
          FOREIGN KEY (return_id) REFERENCES returns(id) ON DELETE CASCADE
        )`);

        // Tabel Riwayat Faktur Pembelian (iPOS 5 Standard)
        db.run(`CREATE TABLE IF NOT EXISTS purchases (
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
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);
        db.run("ALTER TABLE purchases ADD COLUMN warehouse_id TEXT DEFAULT 'WH_01'", () => {});

        // Tabel Berita Acara Stok Opname (iPOS 5 Standard)
        db.run(`CREATE TABLE IF NOT EXISTS stock_opnames (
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
        )`);

        // Tabel Riwayat Jam Kerja & Presensi Karyawan Toko (iPOS 5 Standard)
        db.run(`CREATE TABLE IF NOT EXISTS work_shifts (
          id TEXT PRIMARY KEY,
          user_id TEXT,
          user_name TEXT NOT NULL,
          role TEXT NOT NULL,
          date TEXT NOT NULL,
          login_time TEXT NOT NULL,
          logout_time TEXT DEFAULT '-',
          status TEXT DEFAULT 'Aktif Bertugas',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        // Tabel Riwayat Pemecahan / Konversi Satuan Barang (Dus -> Renceng/Pcs)
        db.run(`CREATE TABLE IF NOT EXISTS stock_conversions (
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
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS cash_transfers (
          id TEXT PRIMARY KEY,
          transfer_no TEXT,
          date TEXT,
          from_account TEXT,
          to_account TEXT,
          amount INTEGER DEFAULT 0,
          notes TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS stock_adjustments (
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
        )`);

        seedInitialData();
        applySqliteFoundation(db, DB_FILE)
          .then((info) => console.log(`🛡️ [Foundation] Skema UUID/UTC/store_id/row_version siap (store_id=${info.storeId.slice(0, 8)}...)`))
          .catch((fErr) => console.warn('⚠️ [Foundation] Catatan:', fErr.message));
      }
    });
  }
}

/**
 * Buat data awal (Users, Items, Customers, Suppliers) HANYA saat instalasi pertama kali.
 * Jika pengguna sengaja mengosongkan/menghapus database, sistem TIDAK AKAN mengisinya kembali secara paksa.
 */
function seedInitialData() {
  db.run(`CREATE TABLE IF NOT EXISTS app_metadata (key TEXT PRIMARY KEY, value TEXT)`, (err) => {
    if (err) return;

    db.get(`SELECT value FROM app_metadata WHERE key = 'seeded'`, (err, row) => {
      if (!err && row && row.value === '1') {
        // Sudah pernah di-inisialisasi. Jangan isi ulang jika database kosong.
        return;
      }

      // Inisialisasi awal pertama kali
      runOneTimeSeed();
    });
  });
}

function runOneTimeSeed() {
  // 1. Seed Users
  db.get('SELECT COUNT(*) as count FROM users', (err, row) => {
    if (!err && row && row.count === 0) {
      const stmt = db.prepare(`
        INSERT INTO users (id, name, username, pin, role, status)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      stmt.run('usr_admin_01', 'Ibu Rina (Owner)', 'admin', '1234', 'admin', 'active');
      stmt.run('usr_kasir_01', 'Budi Santoso', 'budi', '1111', 'kasir', 'active');
      stmt.run('usr_pencatat_01', 'Doni Saputra', 'doni', '2222', 'pencatat', 'active');
      stmt.finalize();
      console.log('🌱 Seed: Akun bawaan (Admin, Kasir, Pencatat) berhasil dibuat.');
    }
  });

  // 2. Seed Master Items
  db.get('SELECT COUNT(*) as count FROM items', (err, row) => {
    if (!err && row && row.count === 0) {
      const stmt = db.prepare(`
        INSERT INTO items (id, barcode, name, category, base_uom, stock, buy_price, sell_price)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      stmt.run('ITM_001', '899275310001', 'Kopi Kapal Api Special Mix (Renceng)', 'Minuman / Kopi', 'RENCENG', 7, 10000, 13000);
      stmt.run('ITM_002', '899275312345', 'Kopi Kapal Api Special Mix (DUS / Karton)', 'Minuman / Kopi', 'DUS', 18, 120000, 126000);
      stmt.run('ITM_003', '899990912001', 'Minyak Goreng Sania 2 Liter (Pouch)', 'Sembako / Minyak', 'POUCH', 2, 31000, 34500);
      stmt.run('ITM_004', '899990912002', 'Minyak Goreng Sania 2 Liter (DUS)', 'Sembako / Minyak', 'DUS', 25, 186000, 195000);
      stmt.finalize();
      console.log('🌱 Seed: Data awal master item produk berhasil disimpan ke SQLite.');
    }
  });

  // 3. Seed Customers
  db.get('SELECT COUNT(*) as count FROM customers', (err, row) => {
    if (!err && row && row.count === 0) {
      const stmt = db.prepare(`
        INSERT INTO customers (id, name, type, phone, credit_limit, current_debt)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      stmt.run('CUST-0001', 'Toko Berkah Pak Haji', 'Grosir Warung', '0812-8822-1100', 5000000, 0);
      stmt.run('CUST-0002', 'Toko Makmur', 'Langganan Tempo', '0857-1122-3344', 3000000, 1250000);
      stmt.run('CUST-0000', 'Pelanggan Umum (Cash)', 'Eceran Umum', '-', 0, 0);
      stmt.finalize();
      console.log('🌱 Seed: Data awal pelanggan berhasil disimpan ke SQLite.');
    }
  });

  // 4. Seed Suppliers
  db.get('SELECT COUNT(*) as count FROM suppliers', (err, row) => {
    if (!err && row && row.count === 0) {
      const stmt = db.prepare(`
        INSERT INTO suppliers (id, name, contact_person, phone, term_days, current_debt)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      stmt.run('SUP-0001', 'PT Santos Jaya Abadi (Kapal Api)', 'Hendra Sales', '0811-3456-7890', 14, 0);
      stmt.run('SUP-0002', 'PT Indomarco Adi Prima', 'Rian Sales', '0812-9988-7766', 14, 3750000);
      stmt.finalize();
      console.log('🌱 Seed: Data awal supplier distributor berhasil disimpan ke SQLite.');
    }
  });

  // Tandai sudah di-seed
  db.run(`INSERT OR REPLACE INTO app_metadata (key, value) VALUES ('seeded', '1')`);
}

// =========================================================================
// DUAL-DB FACADE: OFFLINE (SQLite Lokal) <-> ONLINE (PostgreSQL)
// Logika SQLite di atas tetap utuh 100%; facade ini hanya mengarahkan
// query ke SQLite atau PostgreSQL sesuai mode yang aktif.
// =========================================================================
const { getDbModeConfig, saveDbModeConfig, maskPostgresUrl } = require('./dbModeConfig');
const { createPgAdapter, testPgConnection } = require('./pgAdapter');

const sqliteDb = db;
let activeMode = 'OFFLINE';
let activePgAdapter = null;
let lastPgError = null;

function getActiveDb() {
  return activeMode === 'ONLINE' && activePgAdapter ? activePgAdapter : sqliteDb;
}

function getModeStatus() {
  const cfg = getDbModeConfig();
  return {
    mode: activeMode,
    engine: activeMode === 'ONLINE' && activePgAdapter ? 'postgresql' : 'sqlite',
    configuredMode: cfg.mode,
    postgresConfigured: Boolean(cfg.postgresUrl),
    postgresUrlMasked: maskPostgresUrl(cfg.postgresUrl),
    updatedAt: cfg.updatedAt,
    lastError: lastPgError,
  };
}

async function switchMode(nextMode, postgresUrl) {
  const targetMode = String(nextMode || '').trim().toUpperCase() === 'ONLINE' ? 'ONLINE' : 'OFFLINE';
  const currentCfg = getDbModeConfig();
  const targetUrl = String(postgresUrl !== undefined ? postgresUrl : currentCfg.postgresUrl).trim();

  if (targetMode === 'ONLINE') {
    if (!targetUrl) {
      throw new Error('PostgreSQL Connection URL wajib diisi untuk mengaktifkan Mode Online.');
    }
    await testPgConnection(targetUrl);
    const nextAdapter = createPgAdapter(targetUrl);
    await nextAdapter.init();

    const prevAdapter = activePgAdapter;
    activePgAdapter = nextAdapter;
    activeMode = 'ONLINE';
    lastPgError = null;
    saveDbModeConfig({ mode: 'ONLINE', postgresUrl: targetUrl });

    if (prevAdapter && typeof prevAdapter.close === 'function') {
      prevAdapter.close(() => {});
    }
    console.log('🌐 [DB Mode] Beralih ke MODE ONLINE (PostgreSQL).');
    return getModeStatus();
  }

  const prevAdapter = activePgAdapter;
  activePgAdapter = null;
  activeMode = 'OFFLINE';
  lastPgError = null;
  saveDbModeConfig({ mode: 'OFFLINE', postgresUrl: targetUrl });

  if (prevAdapter && typeof prevAdapter.close === 'function') {
    prevAdapter.close(() => {});
  }
  console.log('💾 [DB Mode] Beralih ke MODE OFFLINE (SQLite Lokal).');
  return getModeStatus();
}

// Auto-connect PostgreSQL saat startup jika konfigurasi tersimpan adalah ONLINE
(async function initSavedModeOnStartup() {
  const cfg = getDbModeConfig();
  if (cfg.mode === 'ONLINE' && cfg.postgresUrl) {
    try {
      await testPgConnection(cfg.postgresUrl);
      const adapter = createPgAdapter(cfg.postgresUrl);
      await adapter.init();
      activePgAdapter = adapter;
      activeMode = 'ONLINE';
      lastPgError = null;
      console.log('🌐 [DB Mode] Startup aktif dalam MODE ONLINE (PostgreSQL).');
    } catch (err) {
      lastPgError = err.message;
      activeMode = 'OFFLINE';
      activePgAdapter = null;
      console.warn('⚠️ [DB Mode] Gagal konek PostgreSQL saat startup, fallback aman ke MODE OFFLINE (SQLite):', err.message);
    }
  }
})();

const dbFacade = new Proxy(sqliteDb, {
  get(target, prop) {
    if (prop === 'isPostgres') return activeMode === 'ONLINE' && Boolean(activePgAdapter);
    if (prop === 'getModeStatus') return getModeStatus;
    if (prop === 'switchMode') return switchMode;
    if (prop === 'getSqliteDb') return () => sqliteDb;

    const active = getActiveDb();
    const value = active[prop];
    if (typeof value === 'function') {
      return value.bind(active);
    }
    return value;
  },
});

module.exports = dbFacade;

}
