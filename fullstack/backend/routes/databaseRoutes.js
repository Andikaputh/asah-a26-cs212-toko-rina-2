/**
 * databaseRoutes.js
 * Rute Pengelola Database (Ekspor, Impor/Restore, Status, dan Buat DB Baru ala iPOS 5).
 */

const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const db = require('../database/dbConnection');

const DB_FILE = path.resolve(__dirname, '../database/pos_tokorina2.sqlite');
const SCHEMA_FILE = path.resolve(__dirname, '../database/schema.sql');
// Folder cadangan ditaruh di luar direktori backend agar tidak memicu auto-restart pada node --watch
const BACKUPS_DIR = path.resolve(__dirname, '../../../backups');
if (!fs.existsSync(BACKUPS_DIR)) {
  try { fs.mkdirSync(BACKUPS_DIR, { recursive: true }); } catch (e) {}
}

// 1. GET: Status dan Info Database Aktif
router.get('/info', (req, res) => {
  try {
    let fileSizeKB = 0;
    let modifiedTime = null;

    if (fs.existsSync(DB_FILE)) {
      const stats = fs.statSync(DB_FILE);
      fileSizeKB = Math.round(stats.size / 1024);
      modifiedTime = stats.mtime.toLocaleString('id-ID');
    }

    // Ambil statistik jumlah data
    const queries = [
      new Promise((resolve) => db.get('SELECT COUNT(*) as count FROM items', (err, r) => resolve(r ? r.count : 0))),
      new Promise((resolve) => db.get('SELECT COUNT(*) as count FROM customers', (err, r) => resolve(r ? r.count : 0))),
      new Promise((resolve) => db.get('SELECT COUNT(*) as count FROM suppliers', (err, r) => resolve(r ? r.count : 0))),
      new Promise((resolve) => db.get('SELECT COUNT(*) as count FROM transactions', (err, r) => resolve(r ? r.count : 0))),
    ];

    Promise.all(queries).then(([totalItems, totalCustomers, totalSuppliers, totalTransactions]) => {
      res.json({
        success: true,
        fileName: 'pos_tokorina2.sqlite',
        fileSizeBytes: fs.existsSync(DB_FILE) ? fs.statSync(DB_FILE).size : 0,
        fileSizeFormatted: `${fileSizeKB} KB`,
        lastModified: modifiedTime,
        stats: {
          items: totalItems,
          customers: totalCustomers,
          suppliers: totalSuppliers,
          transactions: totalTransactions,
        },
      });
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. GET: Ekspor / Download Berkas Database SQLite
router.get('/export', (req, res) => {
  try {
    if (!fs.existsSync(DB_FILE)) {
      return res.status(404).send('Berkas database SQLite belum dibuat.');
    }
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const downloadName = `TokoRina2_Database_Backup_${dateStr}.sqlite`;

    res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
    res.setHeader('Content-Type', 'application/x-sqlite3');
    res.download(DB_FILE, downloadName);
  } catch (err) {
    res.status(500).send('Gagal mengekspor database: ' + err.message);
  }
});

// 3. POST: Impor / Restore Database dari Berkas Cadangan (Menerima raw buffer file)
router.post('/restore', express.raw({ type: '*/*', limit: '100mb' }), (req, res) => {
  try {
    if (!req.body || req.body.length === 0) {
      return res.status(400).json({ success: false, message: 'Tidak ada berkas database yang diunggah.' });
    }

    const tempUploadPath = path.resolve(BACKUPS_DIR, `temp_restore_${Date.now()}.sqlite`);
    fs.writeFileSync(tempUploadPath, req.body);

    const escapedTemp = tempUploadPath.replace(/\\/g, '/');

    // Buat cadangan database saat ini sebelum ditimpa (Safety Backup)
    if (fs.existsSync(DB_FILE)) {
      const autoBackupPath = path.resolve(BACKUPS_DIR, `pos_tokorina2_backup_before_restore_${Date.now()}.sqlite`);
      try { fs.copyFileSync(DB_FILE, autoBackupPath); } catch (e) {}
    }

    // Eksekusi pemulihan data via ATTACH DATABASE untuk menghindari EBUSY lock Windows
    db.serialize(() => {
      db.run(`ATTACH DATABASE '${escapedTemp}' AS backup_db`, (err) => {
        if (err) {
          try { fs.unlinkSync(tempUploadPath); } catch (e) {}
          return res.status(500).json({ success: false, error: 'Gagal membaca berkas SQLite cadangan: ' + err.message });
        }

        const tables = ['items', 'item_uoms', 'customers', 'suppliers', 'transactions', 'transaction_items'];
        let completed = 0;
        let hasError = null;

        tables.forEach((t) => {
          db.run(`DELETE FROM ${t}`, (delErr) => {
            db.run(`INSERT INTO ${t} SELECT * FROM backup_db.${t}`, (insErr) => {
              if (insErr && !insErr.message.includes('no such table')) {
                hasError = insErr;
              }
              completed++;
              if (completed === tables.length) {
                db.run(`DETACH DATABASE backup_db`, () => {
                  try { fs.unlinkSync(tempUploadPath); } catch (e) {}

                  // Pastikan app_metadata tercatat seeded
                  db.run(`CREATE TABLE IF NOT EXISTS app_metadata (key TEXT PRIMARY KEY, value TEXT)`);
                  db.run(`INSERT OR REPLACE INTO app_metadata (key, value) VALUES ('seeded', '1')`);

                  if (hasError) {
                    return res.status(500).json({ success: false, error: hasError.message });
                  }

                  // Ambil jumlah item yang berhasil dipulihkan
                  db.get('SELECT COUNT(*) as count FROM items', (err, row) => {
                    const itemCount = row ? row.count : 0;
                    res.json({
                      success: true,
                      message: `Database berhasil dipulihkan! ${itemCount} produk toko siap digunakan.`,
                      itemCount: itemCount,
                      sizeBytes: req.body.length,
                    });
                  });
                });
              }
            });
          });
        });
      });
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 4. POST: Buat Database Bersih Baru
router.post('/create-new', (req, res) => {
  try {
    const { storeName } = req.body || {};

    // Cadangkan berkas lama jika ada ke BACKUPS_DIR
    if (fs.existsSync(DB_FILE)) {
      const backupPath = path.resolve(BACKUPS_DIR, `pos_tokorina2_backup_old_${Date.now()}.sqlite`);
      try { fs.copyFileSync(DB_FILE, backupPath); } catch (e) {}
    }

    // Tulis ulang skema bersih
    if (fs.existsSync(SCHEMA_FILE)) {
      const schemaSql = fs.readFileSync(SCHEMA_FILE, 'utf-8');
      db.exec(schemaSql, (err) => {
        if (err) return res.status(500).json({ success: false, error: err.message });

        // Update profil toko jika disediakan
        if (storeName) {
          db.run(`UPDATE users SET name = ? WHERE role = 'admin'`, [storeName]);
        }

        res.json({
          success: true,
          message: `Database baru berhasil dibuat untuk toko "${storeName || 'Toko Rina 2'}"!`,
        });
      });
    } else {
      res.status(500).json({ success: false, message: 'File schema.sql tidak ditemukan.' });
    }
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 5. POST: Kosongkan / Hapus Seluruh Data Toko (Wipe Database untuk Test Restore)
router.post('/wipe', (req, res) => {
  try {
    // Safety Backup otomatis sebelum dikosongkan (disimpan di BACKUPS_DIR luar direktori backend)
    if (fs.existsSync(DB_FILE)) {
      const backupPath = path.resolve(BACKUPS_DIR, `pos_tokorina2_backup_before_wipe_${Date.now()}.sqlite`);
      try { fs.copyFileSync(DB_FILE, backupPath); } catch (e) {
        console.warn('Peringatan backup sebelum wipe:', e.message);
      }
    }

    // Tabel yang benar-benar ada di skema (anak terlebih dahulu, baru induk)
    const tablesToWipe = [
      'transaction_items',
      'transactions',
      'item_uoms',
      'items',
      'customers',
      'suppliers',
      'sync_queue'
    ];

    db.serialize(() => {
      let completed = 0;
      let hasError = null;

      tablesToWipe.forEach((table) => {
        db.run(`DELETE FROM ${table}`, (err) => {
          if (err && !err.message.includes('no such table')) {
            console.error(`Gagal menghapus tabel ${table}:`, err.message);
            hasError = err;
          }
          completed++;
          if (completed === tablesToWipe.length) {
            // Tandai app_metadata agar seeded tetap '1', supaya backend TIDAK otomatis mengisi ulang data contoh
            db.run(`CREATE TABLE IF NOT EXISTS app_metadata (key TEXT PRIMARY KEY, value TEXT)`, () => {
              db.run(`INSERT OR REPLACE INTO app_metadata (key, value) VALUES ('seeded', '1')`, () => {
                if (hasError) {
                  return res.status(500).json({ success: false, error: hasError.message });
                }
                res.json({
                  success: true,
                  message: 'Seluruh isi data barang, pelanggan, supplier, dan transaksi telah berhasil dikosongkan (Database Dihapus)! Silakan uji coba memulihkan data dengan fitur Restore.',
                });
              });
            });
          }
        });
      });
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
