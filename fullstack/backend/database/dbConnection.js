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
        seedInitialAdmin();
      }
    });
  }
}

/**
 * Buat akun Admin default jika tabel users masih kosong
 */
function seedInitialAdmin() {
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
      console.log('🌱 Akun bawaan (Admin, Kasir, Pencatat) berhasil dibuat untuk mode offline.');
    }
  });
}

module.exports = db;
