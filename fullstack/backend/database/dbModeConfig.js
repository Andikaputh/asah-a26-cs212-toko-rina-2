/**
 * dbModeConfig.js
 * Pengelola konfigurasi mode database persisten: OFFLINE (SQLite) <-> ONLINE (PostgreSQL).
 */

const fs = require('fs');
const path = require('path');

const CONFIG_FILE = path.resolve(__dirname, 'db_mode.json');

function normalizeMode(mode) {
  return String(mode || '').trim().toUpperCase() === 'ONLINE' ? 'ONLINE' : 'OFFLINE';
}

function getDbModeConfig() {
  const envMode = normalizeMode(process.env.DB_MODE || 'OFFLINE');
  const envUrl = String(process.env.DATABASE_URL || '').trim();

  if (fs.existsSync(CONFIG_FILE)) {
    try {
      const raw = fs.readFileSync(CONFIG_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      return {
        mode: normalizeMode(parsed.mode || envMode),
        postgresUrl: String(parsed.postgresUrl !== undefined ? parsed.postgresUrl : envUrl).trim(),
        updatedAt: parsed.updatedAt || null,
      };
    } catch (err) {
      console.warn('⚠️ Gagal membaca db_mode.json, menggunakan default OFFLINE:', err.message);
    }
  }

  return {
    mode: envMode,
    postgresUrl: envUrl,
    updatedAt: null,
  };
}

function saveDbModeConfig({ mode, postgresUrl }) {
  const current = getDbModeConfig();
  const next = {
    mode: normalizeMode(mode !== undefined ? mode : current.mode),
    postgresUrl: String(postgresUrl !== undefined ? postgresUrl : current.postgresUrl).trim(),
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(next, null, 2), 'utf-8');
  return next;
}

function maskPostgresUrl(url) {
  const raw = String(url || '').trim();
  if (!raw) return '';
  try {
    const u = new URL(raw);
    if (u.password) {
      u.password = '****';
    }
    return u.toString();
  } catch (_) {
    return raw.replace(/:([^:@/]+)@/, ':****@');
  }
}

module.exports = {
  CONFIG_FILE,
  getDbModeConfig,
  saveDbModeConfig,
  maskPostgresUrl,
};
