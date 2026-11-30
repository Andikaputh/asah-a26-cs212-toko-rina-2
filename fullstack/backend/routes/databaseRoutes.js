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

/**
 * Deteksi penyimpanan USB Flashdisk OTG atau memori internal tablet/PC
 */
function detectStorage() {
  const letters = 'DEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  for (const l of letters) {
    try {
      if (fs.existsSync(l + ':\\')) {
        return {
          otgDetected: true,
          title: 'Flashdisk OTG Terdeteksi',
          device: `Flashdisk OTG Drive (${l}:)`,
          badgeColor: 'emerald',
        };
      }
    } catch (e) {}
  }
  return {
    otgDetected: false,
    title: 'Penyimpanan Internal Tablet / PC',
    device: 'Folder Cadangan Lokal: backups/ (Internal)',
    badgeColor: 'sky',
  };
}

/**
 * Baca seluruh berkas cadangan database yang tersedia di folder backups/
 */
function getAvailableBackups() {
  if (!fs.existsSync(BACKUPS_DIR)) return [];
  try {
    const files = fs.readdirSync(BACKUPS_DIR);
    return files
      .filter((f) => (f.endsWith('.sqlite') || f.endsWith('.db')) && !f.startsWith('temp_'))
      .map((f) => {
        const fullPath = path.resolve(BACKUPS_DIR, f);
        const stat = fs.statSync(fullPath);
        const sizeKB = Math.round(stat.size / 1024);
        const sizeFormatted = sizeKB >= 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${sizeKB} KB`;
        const dt = new Date(stat.mtime);
        const datePart = dt.toLocaleDateString('id-ID', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        });
        const timePart = dt.toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        });
        const timeFormatted = `${datePart} ${timePart}`;

        return {
          fileName: f,
          mtime: stat.mtimeMs,
          timeFormatted,
          sizeBytes: stat.size,
          sizeFormatted,
          storageLocation: 'backups/',
          valid: stat.size > 0,
        };
      })
      .sort((a, b) => b.mtime - a.mtime);
  } catch (e) {
    return [];
  }
}

// 1. GET: Status dan Info Database Aktif (Termasuk Status OTG & Berkas Cadangan Terakhir)
router.get('/info', (req, res) => {
  try {
    let fileSizeKB = 0;
    let fileSizeFormatted = '0 KB';
    let modifiedTime = null;

    if (fs.existsSync(DB_FILE)) {
      const stats = fs.statSync(DB_FILE);
      fileSizeKB = Math.round(stats.size / 1024);
      fileSizeFormatted = fileSizeKB >= 1024 ? `${(fileSizeKB / 1024).toFixed(1)} MB` : `${fileSizeKB} KB`;
      modifiedTime = stats.mtime.toLocaleString('id-ID');
    }

    const storageInfo = detectStorage();
    const backups = getAvailableBackups();
    const latestBackup = backups.length > 0 ? {
      hasBackup: true,
      fileName: backups[0].fileName,
      timeFormatted: backups[0].timeFormatted,
      sizeFormatted: backups[0].sizeFormatted,
      status: 'Aman & Terverifikasi',
    } : {
      hasBackup: false,
      fileName: '-',
      timeFormatted: 'Belum Pernah Dicadangkan',
      sizeFormatted: '-',
      status: 'Menunggu pencadangan',
    };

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
        fileSizeFormatted,
        lastModified: modifiedTime,
        storageInfo,
        latestBackup,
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

// 1b. GET: Daftar Berkas Cadangan yang Tersedia di Folder backups/
router.get('/backups', (req, res) => {
  try {
    const backups = getAvailableBackups();
    res.json({ success: true, backups });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 1c. DELETE: Hapus Satu Berkas Cadangan Tertentu di Folder backups/
router.delete('/backups/:fileName', (req, res) => {
  try {
    const safeName = path.basename(req.params.fileName || '');
    if (!safeName || (!safeName.endsWith('.sqlite') && !safeName.endsWith('.db'))) {
      return res.status(400).json({ success: false, message: 'Nama berkas cadangan tidak valid.' });
    }
    const targetPath = path.resolve(BACKUPS_DIR, safeName);
    if (!fs.existsSync(targetPath)) {
      return res.status(404).json({ success: false, message: `Berkas "${safeName}" tidak ditemukan.` });
    }
    fs.unlinkSync(targetPath);
    res.json({ success: true, message: `Berkas cadangan "${safeName}" berhasil dihapus.` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 1d. DELETE: Hapus Semua Berkas Cadangan di Folder backups/
router.delete('/backups', (req, res) => {
  try {
    if (!fs.existsSync(BACKUPS_DIR)) {
      return res.json({ success: true, deletedCount: 0, message: 'Folder cadangan sudah kosong.' });
    }
    const files = fs.readdirSync(BACKUPS_DIR).filter(
      (f) => (f.endsWith('.sqlite') || f.endsWith('.db')) && !f.startsWith('temp_')
    );
    let deletedCount = 0;
    files.forEach((f) => {
      try {
        fs.unlinkSync(path.resolve(BACKUPS_DIR, f));
        deletedCount++;
      } catch (e) {}
    });
    res.json({
      success: true,
      deletedCount,
      message: `${deletedCount} berkas cadangan & log backup berhasil dihapus.`,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 2. GET: Ekspor / Download Berkas Database SQLite (Otomatis Simpan Salinan ke backups/)
router.get('/export', (req, res) => {
  try {
    if (!fs.existsSync(DB_FILE)) {
      return res.status(404).send('Berkas database SQLite belum dibuat.');
    }
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const timeStr = String(now.getHours()).padStart(2, '0') + String(now.getMinutes()).padStart(2, '0');
    const downloadName = `pos_toko_backup_${dateStr}_${timeStr}.sqlite`;

    // Simpan salinan ke folder backups/ agar langsung tercatat di tabel riwayat cadangan
    try {
      const localBackupCopy = path.resolve(BACKUPS_DIR, downloadName);
      fs.copyFileSync(DB_FILE, localBackupCopy);
    } catch (e) {
      console.warn('Peringatan simpan salinan backup:', e.message);
    }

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

    // Buat 1 cadangan pengaman bergulir sebelum ditimpa agar tidak menumpuk di daftar backup
    if (fs.existsSync(DB_FILE)) {
      const autoBackupPath = path.resolve(BACKUPS_DIR, 'pos_tokorina2_safety_before_restore.sqlite');
      try { fs.copyFileSync(DB_FILE, autoBackupPath); } catch (e) {}
    }

    // Eksekusi pemulihan data via ATTACH DATABASE untuk menghindari EBUSY lock Windows
    db.serialize(() => {
      db.run(`ATTACH DATABASE '${escapedTemp}' AS backup_db`, (err) => {
        if (err) {
          try { fs.unlinkSync(tempUploadPath); } catch (e) {}
          return res.status(500).json({ success: false, error: 'Gagal membaca berkas SQLite cadangan: ' + err.message });
        }

        const tables = [
          'items',
          'item_uoms',
          'customers',
          'suppliers',
          'transactions',
          'transaction_items',
          'purchases',
          'stock_opnames',
          'stock_transfers',
          'stock_conversions',
          'debt_payments',
          'returns',
          'return_items',
          'work_shifts'
        ];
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

// 3b. POST: Pulihkan / Restore dari Berkas Cadangan yang Ada di Folder backups/
router.post('/restore-file', (req, res) => {
  try {
    const { fileName } = req.body || {};
    if (!fileName) {
      return res.status(400).json({ success: false, message: 'Nama berkas cadangan wajib ditentukan.' });
    }

    const safeFileName = path.basename(String(fileName));
    const backupFilePath = path.resolve(BACKUPS_DIR, safeFileName);
    if (!fs.existsSync(backupFilePath)) {
      return res.status(404).json({ success: false, message: `Berkas cadangan "${fileName}" tidak ditemukan.` });
    }

    // Buat 1 cadangan pengaman bergulir sebelum ditimpa
    if (fs.existsSync(DB_FILE)) {
      const autoBackupPath = path.resolve(BACKUPS_DIR, 'pos_tokorina2_safety_before_restore.sqlite');
      try { fs.copyFileSync(DB_FILE, autoBackupPath); } catch (e) {}
    }

    const escapedBackupPath = backupFilePath.replace(/\\/g, '/');

    db.serialize(() => {
      db.run(`ATTACH DATABASE '${escapedBackupPath}' AS backup_db`, (err) => {
        if (err) {
          return res.status(500).json({ success: false, error: 'Gagal membaca berkas cadangan SQLite: ' + err.message });
        }

        const tables = [
          'items',
          'item_uoms',
          'customers',
          'suppliers',
          'transactions',
          'transaction_items',
          'purchases',
          'stock_opnames',
          'stock_transfers',
          'stock_conversions',
          'debt_payments',
          'returns',
          'return_items',
          'work_shifts',
        ];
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
                  db.run(`CREATE TABLE IF NOT EXISTS app_metadata (key TEXT PRIMARY KEY, value TEXT)`);
                  db.run(`INSERT OR REPLACE INTO app_metadata (key, value) VALUES ('seeded', '1')`);

                  if (hasError) {
                    return res.status(500).json({ success: false, error: hasError.message });
                  }

                  db.get('SELECT COUNT(*) as count FROM items', (itemErr, iRow) => {
                    const itemCount = iRow ? iRow.count : 0;
                    res.json({
                      success: true,
                      message: `Database berhasil dipulihkan dari "${fileName}"! ${itemCount} produk toko siap digunakan.`,
                      itemCount,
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
    const { storeName, storeAddress } = req.body || {};

    // Cadangkan berkas lama jika ada ke BACKUPS_DIR
    if (fs.existsSync(DB_FILE)) {
      const backupPath = path.resolve(BACKUPS_DIR, `pos_tokorina2_backup_old_${Date.now()}.sqlite`);
      try { fs.copyFileSync(DB_FILE, backupPath); } catch (e) {}
    }

    // Kosongkan data operasional lalu tulis ulang skema bersih
    if (fs.existsSync(SCHEMA_FILE)) {
      const schemaSql = fs.readFileSync(SCHEMA_FILE, 'utf-8');
      const clearTables = [
        'transaction_items', 'transactions', 'purchases', 'stock_opnames',
        'stock_transfers', 'stock_conversions', 'return_items', 'returns',
        'debt_payments', 'work_shifts', 'sync_queue', 'item_uoms',
        'items', 'customers', 'suppliers'
      ];
      db.serialize(() => {
        clearTables.forEach((tbl) => db.run(`DELETE FROM ${tbl}`, () => {}));
        db.exec(schemaSql, (err) => {
        if (err) return res.status(500).json({ success: false, error: err.message });

        // Update profil toko jika disediakan
        if (storeName) {
          db.run(`UPDATE users SET name = ? WHERE role = 'admin'`, [storeName]);
          db.run(`CREATE TABLE IF NOT EXISTS app_metadata (key TEXT PRIMARY KEY, value TEXT)`, () => {
            const initProf = {
              nama: storeName,
              bidang: 'Grosir & Eceran Sembako UMKM',
              alamat: storeAddress || '',
              kota: '-',
              telp: '-',
              npwp: '-',
              email: '-',
              footer: 'Barang yang sudah dibeli tidak dapat ditukar/dikembalikan.\nTerima kasih atas kunjungan Anda!',
              printerType: 'thermal',
              printerWidth: '80',
              openDrawer: true,
              autoCutter: true,
              printCashierTime: true,
            };
            db.run(
              `INSERT OR REPLACE INTO app_metadata (key, value) VALUES ('store_profile_json', ?)`,
              [JSON.stringify(initProf)]
            );
          });
        }

        res.json({
          success: true,
          message: `Database baru berhasil dibuat untuk toko "${storeName || 'Toko Rina 2'}"!`,
        });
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
    const tablesToWipe = [
      'transaction_items',
      'transactions',
      'purchases',
      'debt_payments',
      'stock_transfers',
      'stock_conversions',
      'stock_opnames',
      'return_items',
      'item_returns',
      'returns',
      'item_uoms',
      'items',
      'customers',
      'suppliers',
      'work_shifts',
      'sync_queue'
    ];

    const executeWipe = () => {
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
    };

    // Simpan maksimal 1 safety backup bergulir (hanya jika DB memiliki isi data) agar daftar backup tidak penuh file otomatis
    if (fs.existsSync(DB_FILE)) {
      db.get(
        `SELECT ((SELECT COUNT(*) FROM items) + (SELECT COUNT(*) FROM transactions) + (SELECT COUNT(*) FROM purchases)) AS total`,
        (cntErr, cntRow) => {
          if (!cntErr && cntRow && cntRow.total > 0) {
            const backupPath = path.resolve(BACKUPS_DIR, 'pos_tokorina2_safety_before_wipe.sqlite');
            try { fs.copyFileSync(DB_FILE, backupPath); } catch (e) {
              console.warn('Peringatan backup sebelum wipe:', e.message);
            }
          }
          executeWipe();
        }
      );
    } else {
      executeWipe();
    }
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
