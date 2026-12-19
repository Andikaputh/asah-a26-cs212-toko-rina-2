/**
 * databaseRoutes.js
 * Rute Pengelola Database Dual-Mode:
 * - Mode Offline: SQLite fisik (pos_tokorina2.sqlite) + folder backups/
 * - Mode Online : Cloud PostgreSQL (Supabase) Snapshot JSON + folder backups/online/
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
const ONLINE_BACKUPS_DIR = path.resolve(BACKUPS_DIR, 'online');

[BACKUPS_DIR, ONLINE_BACKUPS_DIR].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    try { fs.mkdirSync(dir, { recursive: true }); } catch (_) {}
  }
});

const SNAPSHOT_TABLES = [
  'warehouses',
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
  'telegram_order_drafts',
  'app_metadata',
];

function isOnlineMode() {
  return typeof db.getModeStatus === 'function' && db.getModeStatus().mode === 'ONLINE';
}

function dbAllAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows || [])));
  });
}

function dbGetAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => (err ? reject(err) : resolve(row || null)));
  });
}

function dbRunAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ lastID: this?.lastID, changes: this?.changes });
    });
  });
}

/**
 * Deteksi penyimpanan USB Flashdisk OTG atau memori internal tablet/PC / Cloud
 */
function detectStorage(onlineMode = isOnlineMode()) {
  if (onlineMode) {
    return {
      otgDetected: true,
      title: 'Cloud PostgreSQL (Supabase)',
      device: 'Database Cloud Online + Snapshot Lokal backups/online/',
      badgeColor: 'emerald',
    };
  }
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
    } catch (_) {}
  }
  return {
    otgDetected: false,
    title: 'Penyimpanan Internal Tablet / PC',
    device: 'Folder Cadangan Lokal: backups/ (Internal)',
    badgeColor: 'sky',
  };
}

/**
 * Baca seluruh berkas cadangan database yang tersedia sesuai mode aktif
 */
function getAvailableBackups(onlineMode = isOnlineMode()) {
  const targetDir = onlineMode ? ONLINE_BACKUPS_DIR : BACKUPS_DIR;
  if (!fs.existsSync(targetDir)) return [];
  try {
    const files = fs.readdirSync(targetDir);
    return files
      .filter((f) => {
        if (f.startsWith('temp_')) return false;
        return onlineMode ? f.endsWith('.json') : (f.endsWith('.sqlite') || f.endsWith('.db'));
      })
      .map((f) => {
        const fullPath = path.resolve(targetDir, f);
        const stat = fs.statSync(fullPath);
        const sizeKB = Math.round(stat.size / 1024);
        const sizeFormatted = sizeKB >= 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${Math.max(1, sizeKB)} KB`;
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
        return {
          fileName: f,
          mtime: stat.mtimeMs,
          timeFormatted: `${datePart} ${timePart}`,
          sizeBytes: stat.size,
          sizeFormatted,
          storageLocation: onlineMode ? 'backups/online/ (Snapshot JSON)' : 'backups/',
          valid: stat.size > 0,
        };
      })
      .sort((a, b) => b.mtime - a.mtime);
  } catch (_) {
    return [];
  }
}

async function exportOnlineSnapshotObject() {
  const tables = {};
  for (const tbl of SNAPSHOT_TABLES) {
    try {
      tables[tbl] = await dbAllAsync(`SELECT * FROM ${tbl}`);
    } catch (_) {
      tables[tbl] = [];
    }
  }
  return {
    format: 'FOS26_ONLINE_SNAPSHOT_V1',
    exportedAt: new Date().toISOString(),
    engine: 'postgresql',
    tables,
  };
}

async function restoreOnlineSnapshotObject(snapshotObj) {
  if (!snapshotObj || typeof snapshotObj !== 'object' || !snapshotObj.tables || typeof snapshotObj.tables !== 'object') {
    throw new Error('Format file snapshot JSON Online tidak valid (FOS26_ONLINE_SNAPSHOT_V1).');
  }

  // Simpan cadangan pengaman bergulir sebelum menimpa database Online
  try {
    const safetySnap = await exportOnlineSnapshotObject();
    const safetyPath = path.resolve(ONLINE_BACKUPS_DIR, 'pos_tokorina2_online_safety_before_restore.json');
    fs.writeFileSync(safetyPath, JSON.stringify(safetySnap, null, 2), 'utf-8');
  } catch (_) {}

  // Hapus dari child ke parent agar FK aman
  const reverseTables = [...SNAPSHOT_TABLES].reverse();
  for (const tbl of reverseTables) {
    if (!Array.isArray(snapshotObj.tables[tbl])) continue;
    try {
      await dbRunAsync(`DELETE FROM ${tbl}`);
    } catch (_) {}
  }

  // Sisipkan ulang dari parent ke child
  for (const tbl of SNAPSHOT_TABLES) {
    const rows = snapshotObj.tables[tbl];
    if (!Array.isArray(rows) || rows.length === 0) continue;

    for (const row of rows) {
      const cols = Object.keys(row);
      if (cols.length === 0) continue;
      const placeholders = cols.map(() => '?').join(', ');
      const values = cols.map((c) => {
        const v = row[c];
        if (v === undefined) return null;
        if (v !== null && typeof v === 'object' && !(v instanceof Date)) {
          return JSON.stringify(v);
        }
        return v instanceof Date ? v.toISOString() : v;
      });
      try {
        await dbRunAsync(
          `INSERT INTO ${tbl} (${cols.join(', ')}) VALUES (${placeholders})`,
          values
        );
      } catch (insErr) {
        if (!String(insErr.message || '').includes('duplicate key')) {
          console.warn(`[Restore Online] Peringatan insert ${tbl}:`, insErr.message);
        }
      }
    }

    // Reset sequence untuk tabel SERIAL (jika ada kolom id integer)
    if (rows.some((r) => typeof r.id === 'number')) {
      try {
        await dbRunAsync(
          `SELECT setval(pg_get_serial_sequence('${tbl}', 'id'), COALESCE((SELECT MAX(id) FROM ${tbl}), 1), true)`
        );
      } catch (_) {}
    }
  }

  const itemRow = await dbGetAsync('SELECT COUNT(*) as count FROM items').catch(() => ({ count: 0 }));
  return Number(itemRow?.count || 0);
}

// 1. GET: Status dan Info Database Aktif
router.get('/info', async (req, res) => {
  try {
    const online = isOnlineMode();
    let fileSizeBytes = 0;
    let fileSizeFormatted = online ? 'Cloud Managed' : '0 KB';
    let modifiedTime = online ? new Date().toLocaleString('id-ID') : null;

    if (!online && fs.existsSync(DB_FILE)) {
      const stats = fs.statSync(DB_FILE);
      fileSizeBytes = stats.size;
      const fileSizeKB = Math.round(stats.size / 1024);
      fileSizeFormatted = fileSizeKB >= 1024 ? `${(fileSizeKB / 1024).toFixed(1)} MB` : `${fileSizeKB} KB`;
      modifiedTime = stats.mtime.toLocaleString('id-ID');
    }

    const storageInfo = detectStorage(online);
    const backups = getAvailableBackups(online);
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

    const [totalItems, totalCustomers, totalSuppliers, totalTransactions] = await Promise.all([
      dbGetAsync('SELECT COUNT(*) as count FROM items').then((r) => Number(r?.count || 0)).catch(() => 0),
      dbGetAsync('SELECT COUNT(*) as count FROM customers').then((r) => Number(r?.count || 0)).catch(() => 0),
      dbGetAsync('SELECT COUNT(*) as count FROM suppliers').then((r) => Number(r?.count || 0)).catch(() => 0),
      dbGetAsync('SELECT COUNT(*) as count FROM transactions').then((r) => Number(r?.count || 0)).catch(() => 0),
    ]);

    res.json({
      success: true,
      mode: online ? 'ONLINE' : 'OFFLINE',
      engine: online ? 'postgresql' : 'sqlite',
      fileName: online ? 'Supabase Cloud PostgreSQL' : 'pos_tokorina2.sqlite',
      fileSizeBytes,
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
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 1b. GET: Daftar Berkas Cadangan yang Tersedia
router.get('/backups', (req, res) => {
  try {
    const online = isOnlineMode();
    const backups = getAvailableBackups(online);
    res.json({
      success: true,
      mode: online ? 'ONLINE' : 'OFFLINE',
      backupDir: online ? 'backups/online/' : 'backups/',
      backups,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 1c. DELETE: Hapus Satu Berkas Cadangan Tertentu
router.delete('/backups/:fileName', (req, res) => {
  try {
    const online = isOnlineMode();
    const safeName = path.basename(req.params.fileName || '');
    const validExt = online ? safeName.endsWith('.json') : (safeName.endsWith('.sqlite') || safeName.endsWith('.db'));
    if (!safeName || !validExt) {
      return res.status(400).json({ success: false, message: 'Nama berkas cadangan tidak valid.' });
    }
    const targetDir = online ? ONLINE_BACKUPS_DIR : BACKUPS_DIR;
    const targetPath = path.resolve(targetDir, safeName);
    if (!fs.existsSync(targetPath)) {
      return res.status(404).json({ success: false, message: `Berkas "${safeName}" tidak ditemukan.` });
    }
    fs.unlinkSync(targetPath);
    res.json({ success: true, message: `Berkas cadangan "${safeName}" berhasil dihapus.` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 1d. DELETE: Hapus Semua Berkas Cadangan di Folder Aktif
router.delete('/backups', (req, res) => {
  try {
    const online = isOnlineMode();
    const targetDir = online ? ONLINE_BACKUPS_DIR : BACKUPS_DIR;
    if (!fs.existsSync(targetDir)) {
      return res.json({ success: true, deletedCount: 0, message: 'Folder cadangan sudah kosong.' });
    }
    const files = fs.readdirSync(targetDir).filter((f) => {
      if (f.startsWith('temp_')) return false;
      return online ? f.endsWith('.json') : (f.endsWith('.sqlite') || f.endsWith('.db'));
    });
    let deletedCount = 0;
    files.forEach((f) => {
      try {
        fs.unlinkSync(path.resolve(targetDir, f));
        deletedCount++;
      } catch (_) {}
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

// 2. GET: Ekspor / Download Berkas Database (SQLite untuk Offline, JSON Snapshot untuk Online)
router.get('/export', async (req, res) => {
  try {
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const timeStr = String(now.getHours()).padStart(2, '0') + String(now.getMinutes()).padStart(2, '0');

    if (isOnlineMode()) {
      const snapshot = await exportOnlineSnapshotObject();
      const downloadName = `pos_toko_online_backup_${dateStr}_${timeStr}.json`;
      const localBackupCopy = path.resolve(ONLINE_BACKUPS_DIR, downloadName);
      const jsonText = JSON.stringify(snapshot, null, 2);
      fs.writeFileSync(localBackupCopy, jsonText, 'utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      return res.send(jsonText);
    }

    if (!fs.existsSync(DB_FILE)) {
      return res.status(404).send('Berkas database SQLite belum dibuat.');
    }
    const downloadName = `pos_toko_backup_${dateStr}_${timeStr}.sqlite`;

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

// 3. POST: Impor / Restore Database dari Berkas Upload (JSON Snapshot untuk Online, SQLite untuk Offline)
router.post('/restore', express.raw({ type: '*/*', limit: '100mb' }), async (req, res) => {
  try {
    if (!req.body || req.body.length === 0) {
      return res.status(400).json({ success: false, message: 'Tidak ada berkas database yang diunggah.' });
    }

    const headStr = req.body.slice(0, 64).toString('utf-8').trimStart();
    if (isOnlineMode() || headStr.startsWith('{')) {
      if (!isOnlineMode()) {
        return res.status(400).json({
          success: false,
          message: 'File JSON Snapshot hanya untuk Mode Online. Untuk Mode Offline gunakan file .sqlite/.db.',
        });
      }
      const snapshotObj = JSON.parse(req.body.toString('utf-8'));
      const itemCount = await restoreOnlineSnapshotObject(snapshotObj);
      return res.json({
        success: true,
        mode: 'ONLINE',
        message: `Database Online (PostgreSQL) berhasil dipulihkan! ${itemCount} produk toko siap digunakan.`,
        itemCount,
        sizeBytes: req.body.length,
      });
    }

    const tempUploadPath = path.resolve(BACKUPS_DIR, `temp_restore_${Date.now()}.sqlite`);
    fs.writeFileSync(tempUploadPath, req.body);

    const escapedTemp = tempUploadPath.replace(/\\/g, '/');

    if (fs.existsSync(DB_FILE)) {
      const autoBackupPath = path.resolve(BACKUPS_DIR, 'pos_tokorina2_safety_before_restore.sqlite');
      try { fs.copyFileSync(DB_FILE, autoBackupPath); } catch (_) {}
    }

    db.serialize(() => {
      db.run(`ATTACH DATABASE '${escapedTemp}' AS backup_db`, (err) => {
        if (err) {
          try { fs.unlinkSync(tempUploadPath); } catch (_) {}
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
          'work_shifts',
        ];
        let completed = 0;
        let hasError = null;

        tables.forEach((t) => {
          db.run(`DELETE FROM ${t}`, () => {
            db.run(`INSERT INTO ${t} SELECT * FROM backup_db.${t}`, (insErr) => {
              if (insErr && !insErr.message.includes('no such table')) {
                hasError = insErr;
              }
              completed++;
              if (completed === tables.length) {
                db.run(`DETACH DATABASE backup_db`, () => {
                  try { fs.unlinkSync(tempUploadPath); } catch (_) {}

                  db.run(`CREATE TABLE IF NOT EXISTS app_metadata (key TEXT PRIMARY KEY, value TEXT)`);
                  db.run(`INSERT OR REPLACE INTO app_metadata (key, value) VALUES ('seeded', '1')`);

                  if (hasError) {
                    return res.status(500).json({ success: false, error: hasError.message });
                  }

                  db.get('SELECT COUNT(*) as count FROM items', (rowErr, row) => {
                    const itemCount = row ? row.count : 0;
                    res.json({
                      success: true,
                      mode: 'OFFLINE',
                      message: `Database berhasil dipulihkan! ${itemCount} produk toko siap digunakan.`,
                      itemCount,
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

// 3b. POST: Pulihkan / Restore dari Berkas Cadangan yang Ada di Folder backups/ atau backups/online/
router.post('/restore-file', async (req, res) => {
  try {
    const { fileName } = req.body || {};
    if (!fileName) {
      return res.status(400).json({ success: false, message: 'Nama berkas cadangan wajib ditentukan.' });
    }

    const safeFileName = path.basename(String(fileName));
    const online = isOnlineMode();

    if (online || safeFileName.endsWith('.json')) {
      if (!online) {
        return res.status(400).json({
          success: false,
          message: 'Snapshot .json hanya dapat dipulihkan saat aplikasi berada di Mode Online.',
        });
      }
      const jsonPath = path.resolve(ONLINE_BACKUPS_DIR, safeFileName);
      if (!fs.existsSync(jsonPath)) {
        return res.status(404).json({ success: false, message: `Snapshot "${safeFileName}" tidak ditemukan di backups/online/.` });
      }
      const snapshotObj = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
      const itemCount = await restoreOnlineSnapshotObject(snapshotObj);
      return res.json({
        success: true,
        mode: 'ONLINE',
        message: `Database Online (PostgreSQL) berhasil dipulihkan dari "${safeFileName}"! ${itemCount} produk toko siap digunakan.`,
        itemCount,
      });
    }

    const backupFilePath = path.resolve(BACKUPS_DIR, safeFileName);
    if (!fs.existsSync(backupFilePath)) {
      return res.status(404).json({ success: false, message: `Berkas cadangan "${fileName}" tidak ditemukan.` });
    }

    if (fs.existsSync(DB_FILE)) {
      const autoBackupPath = path.resolve(BACKUPS_DIR, 'pos_tokorina2_safety_before_restore.sqlite');
      try { fs.copyFileSync(DB_FILE, autoBackupPath); } catch (_) {}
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
          db.run(`DELETE FROM ${t}`, () => {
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
                      mode: 'OFFLINE',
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

    if (fs.existsSync(DB_FILE)) {
      const backupPath = path.resolve(BACKUPS_DIR, `pos_tokorina2_backup_old_${Date.now()}.sqlite`);
      try { fs.copyFileSync(DB_FILE, backupPath); } catch (_) {}
    }

    if (fs.existsSync(SCHEMA_FILE)) {
      const schemaSql = fs.readFileSync(SCHEMA_FILE, 'utf-8');
      const clearTables = [
        'transaction_items', 'transactions', 'purchases', 'stock_opnames',
        'stock_transfers', 'stock_conversions', 'return_items', 'returns',
        'debt_payments', 'work_shifts', 'sync_queue', 'item_uoms',
        'items', 'customers', 'suppliers',
      ];
      db.serialize(() => {
        clearTables.forEach((tbl) => db.run(`DELETE FROM ${tbl}`, () => {}));
        db.exec(schemaSql, (err) => {
          if (err) return res.status(500).json({ success: false, error: err.message });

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
      'sync_queue',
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

    if (!isOnlineMode() && fs.existsSync(DB_FILE)) {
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
