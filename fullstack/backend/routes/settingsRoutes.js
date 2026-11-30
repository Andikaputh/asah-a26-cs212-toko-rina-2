/**
 * settingsRoutes.js
 * Rute API Pengaturan Profil Toko, Struk Thermal POS & Opsi Transaksi Kasir (SQLite app_metadata).
 */

const express = require('express');
const router = express.Router();
const db = require('../database/dbConnection');

const DEFAULT_STORE_PROFILE = {
  nama: 'TOKO RINA 2',
  bidang: 'Grosir & Eceran Sembako UMKM',
  alamat: '',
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

const DEFAULT_POS_OPTIONS = {
  stokMinus: 'block',
  minHpp: true,
  maxDiskon: 10,
  pembulatan: 100,
  prefixJual: 'JL-',
  prefixBeli: 'BL-',
  prefixPiutang: 'PP-',
  prefixHutang: 'PH-',
  prefixOpname: 'OP-',
  prefixPecah: 'KV-',
};

const DEFAULT_ADMIN_SECURITY = {
  username: 'admin',
  password: 'admin',
  pin: '8888',
};

function ensureMetadataTable(cb) {
  db.run(`CREATE TABLE IF NOT EXISTS app_metadata (key TEXT PRIMARY KEY, value TEXT)`, cb);
}

// GET /api/settings - Ambil Profil Toko, Opsi Transaksi, Matrix Hak Akses, & Keamanan Admin
router.get('/', (req, res) => {
  ensureMetadataTable((err) => {
    if (err) return res.status(500).json({ success: false, error: err.message });
    db.all(
      `SELECT key, value FROM app_metadata WHERE key IN ('store_profile_json', 'pos_options_json', 'matrix_perms_json', 'admin_security_json')`,
      (qErr, rows) => {
        if (qErr) return res.status(500).json({ success: false, error: qErr.message });
        let storeProfile = { ...DEFAULT_STORE_PROFILE };
        let posOptions = { ...DEFAULT_POS_OPTIONS };
        let matrixPerms = {};
        let adminSecurity = { ...DEFAULT_ADMIN_SECURITY };
        (rows || []).forEach((r) => {
          try {
            if (r.key === 'store_profile_json' && r.value) {
              storeProfile = { ...storeProfile, ...JSON.parse(r.value) };
            } else if (r.key === 'pos_options_json' && r.value) {
              posOptions = { ...posOptions, ...JSON.parse(r.value) };
            } else if (r.key === 'matrix_perms_json' && r.value) {
              matrixPerms = JSON.parse(r.value) || {};
            } else if (r.key === 'admin_security_json' && r.value) {
              adminSecurity = { ...adminSecurity, ...JSON.parse(r.value) };
            }
          } catch (_) {}
        });
        if (storeProfile.alamat === 'Alamat Toko Belum Diatur') {
          storeProfile.alamat = '';
        }
        res.json({
          success: true,
          storeProfile,
          posOptions,
          matrixPerms,
          adminSecurity: { username: adminSecurity.username || 'admin', configured: true }
        });
      }
    );
  });
});

// POST /api/settings/matrix-perms - Simpan Matrix Hak Akses Role ke SQLite
router.post('/matrix-perms', (req, res) => {
  const { roleKey, perms, matrixPerms: fullMap } = req.body || {};
  ensureMetadataTable((err) => {
    if (err) return res.status(500).json({ success: false, error: err.message });
    db.get(`SELECT value FROM app_metadata WHERE key = 'matrix_perms_json'`, (gErr, row) => {
      let current = {};
      if (!gErr && row && row.value) {
        try { current = JSON.parse(row.value) || {}; } catch (_) {}
      }
      if (fullMap && typeof fullMap === 'object') {
        current = { ...current, ...fullMap };
      }
      if (roleKey && Array.isArray(perms)) {
        current[roleKey] = perms;
      }
      db.run(
        `INSERT OR REPLACE INTO app_metadata (key, value) VALUES ('matrix_perms_json', ?)`,
        [JSON.stringify(current)],
        (saveErr) => {
          if (saveErr) return res.status(500).json({ success: false, error: saveErr.message });
          res.json({ success: true, matrixPerms: current, message: 'Matrix hak akses berhasil disimpan ke SQLite.' });
        }
      );
    });
  });
});

// POST /api/settings/admin-security - Ganti Password Login & PIN Otorisasi Admin
router.post('/admin-security', (req, res) => {
  const { currentSecret, newPassword, newPin } = req.body || {};
  ensureMetadataTable((err) => {
    if (err) return res.status(500).json({ success: false, error: err.message });
    db.get(`SELECT value FROM app_metadata WHERE key = 'admin_security_json'`, (gErr, row) => {
      let current = { ...DEFAULT_ADMIN_SECURITY };
      if (!gErr && row && row.value) {
        try { current = { ...current, ...JSON.parse(row.value) }; } catch (_) {}
      }
      const curStr = String(currentSecret || '').trim();
      if (!curStr || (curStr !== String(current.password) && curStr !== String(current.pin))) {
        return res.status(401).json({ success: false, message: 'Password atau PIN Admin saat ini tidak sesuai!' });
      }
      const updated = {
        username: 'admin',
        password: (newPassword && String(newPassword).trim()) ? String(newPassword).trim() : current.password,
        pin: (newPin && String(newPin).trim()) ? String(newPin).trim() : current.pin,
      };
      db.run(
        `INSERT OR REPLACE INTO app_metadata (key, value) VALUES ('admin_security_json', ?)`,
        [JSON.stringify(updated)],
        (saveErr) => {
          if (saveErr) return res.status(500).json({ success: false, error: saveErr.message });
          db.run(
            `UPDATE users SET pin = ? WHERE LOWER(username) = 'admin' OR id = 'usr_admin_01'`,
            [updated.pin],
            () => {
              res.json({
                success: true,
                adminSecurity: { username: 'admin', configured: true },
                message: 'Password & PIN Admin berhasil diperbarui!'
              });
            }
          );
        }
      );
    });
  });
});

// POST /api/settings/verify-admin - Verifikasi Password/PIN Admin secara lokal tanpa kirim secret ke browser
router.post('/verify-admin', (req, res) => {
  const secret = String((req.body && req.body.secret) || '').trim();
  ensureMetadataTable((err) => {
    if (err) return res.status(500).json({ success: false, error: err.message });
    db.get(`SELECT value FROM app_metadata WHERE key = 'admin_security_json'`, (gErr, row) => {
      let current = { ...DEFAULT_ADMIN_SECURITY };
      if (!gErr && row && row.value) {
        try { current = { ...current, ...JSON.parse(row.value) }; } catch (_) {}
      }
      if (!secret || (secret !== String(current.password) && secret !== String(current.pin))) {
        return res.status(401).json({ success: false, message: 'Password atau PIN Admin salah!' });
      }
      res.json({ success: true });
    });
  });
});

// POST /api/settings/profile - Simpan Profil Toko & Pengaturan Struk
router.post('/profile', (req, res) => {
  const payload = { ...DEFAULT_STORE_PROFILE, ...(req.body || {}) };
  ensureMetadataTable((err) => {
    if (err) return res.status(500).json({ success: false, error: err.message });
    db.run(
      `INSERT OR REPLACE INTO app_metadata (key, value) VALUES ('store_profile_json', ?)`,
      [JSON.stringify(payload)],
      (saveErr) => {
        if (saveErr) return res.status(500).json({ success: false, error: saveErr.message });
        res.json({ success: true, storeProfile: payload, message: 'Profil toko & pengaturan struk tersimpan ke SQLite.' });
      }
    );
  });
});

// POST /api/settings/pos-options - Simpan Opsi Transaksi & Kasir
router.post('/pos-options', (req, res) => {
  const payload = { ...DEFAULT_POS_OPTIONS, ...(req.body || {}) };
  ensureMetadataTable((err) => {
    if (err) return res.status(500).json({ success: false, error: err.message });
    db.run(
      `INSERT OR REPLACE INTO app_metadata (key, value) VALUES ('pos_options_json', ?)`,
      [JSON.stringify(payload)],
      (saveErr) => {
        if (saveErr) return res.status(500).json({ success: false, error: saveErr.message });
        res.json({ success: true, posOptions: payload, message: 'Opsi transaksi & penomoran kasir tersimpan ke SQLite.' });
      }
    );
  });
});

module.exports = router;
