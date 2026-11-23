/**
 * dbConnection.js
 * Inisialisasi koneksi SQLite3 lokal offline Toko Rina 2.
 */

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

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
        seedInitialData();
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
      stmt.run('ITM_004', '899990912002', 'Minyak Goreng Sania 2 Liter (KARTON)', 'Sembako / Minyak', 'KARTON', 25, 186000, 195000);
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

module.exports = db;
