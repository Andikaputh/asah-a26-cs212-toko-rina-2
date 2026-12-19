/**
 * modeRoutes.js
 * Endpoint manajemen Mode Database (OFFLINE SQLite <-> ONLINE PostgreSQL)
 * serta Ekspor/Impor JSON Snapshot & PostgreSQL SQL Dump.
 */

const express = require('express');
const router = express.Router();
const db = require('../database/dbConnection');
const { getDbModeConfig } = require('../database/dbModeConfig');
const { testPgConnection } = require('../database/pgAdapter');
const { exportJsonSnapshot, importJsonSnapshot, exportPostgresSqlDump } = require('../database/dbExportImport');
const { startTelegramBotPolling, stopTelegramBotPolling } = require('../../../integration-fs-bridge/telegramOrderBridge');

// GET: Status mode database aktif saat ini
router.get('/', (req, res) => {
  try {
    res.json({ success: true, ...db.getModeStatus() });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST: Tes koneksi PostgreSQL tanpa mengubah mode aktif
router.post('/test-postgres', async (req, res) => {
  try {
    const rawUrl = (req.body && req.body.postgresUrl) || getDbModeConfig().postgresUrl;
    const info = await testPgConnection(rawUrl);
    res.json({ success: true, ...info });
  } catch (err) {
    res.status(400).json({ success: false, message: `Koneksi PostgreSQL gagal: ${err.message}` });
  }
});

// POST: Pindah mode live OFFLINE <-> ONLINE (PostgreSQL)
router.post('/switch', async (req, res) => {
  try {
    const { mode, postgresUrl } = req.body || {};
    const status = await db.switchMode(mode, postgresUrl);
    if (status.mode === 'ONLINE' && process.env.TELEGRAM_BOT_TOKEN) {
      startTelegramBotPolling(db, process.env.TELEGRAM_BOT_TOKEN).catch(() => {});
    } else if (status.mode !== 'ONLINE') {
      stopTelegramBotPolling();
    }
    res.json({ success: true, ...status });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// GET: Ekspor JSON Snapshot (berfungsi di SQLite maupun PostgreSQL)
router.get('/export-json', async (req, res) => {
  try {
    const status = db.getModeStatus();
    const snapshot = await exportJsonSnapshot(db, status);
    const stamp = new Date().toISOString().slice(0, 10);
    const filename = `pos_snapshot_${status.engine}_${stamp}.json`;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(JSON.stringify(snapshot, null, 2));
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST: Impor / Restore / Migrasi JSON Snapshot ke engine aktif
router.post('/import-json', express.json({ limit: '50mb' }), async (req, res) => {
  try {
    const restoredCounts = await importJsonSnapshot(db, req.body);
    res.json({
      success: true,
      engine: db.getModeStatus().engine,
      restoredCounts,
    });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// GET: Ekspor PostgreSQL SQL Dump (.sql)
router.get('/export-sql', async (req, res) => {
  try {
    const sqlDump = await exportPostgresSqlDump(db);
    const stamp = new Date().toISOString().slice(0, 10);
    const filename = `pos_postgres_dump_${stamp}.sql`;
    res.setHeader('Content-Type', 'application/sql; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(sqlDump);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
