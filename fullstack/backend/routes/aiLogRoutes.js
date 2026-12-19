/**
 * aiLogRoutes.js [PERAN: FULLSTACK + GEN AI]
 * Endpoint riwayat interaksi Gen AI (persisten SQLite & PostgreSQL).
 */

const express = require('express');
const router = express.Router();
const db = require('../database/dbConnection');
const { listAiInteractions, getAiInteractionStats } = require('../services/aiLogService');

router.get('/', async (req, res) => {
  try {
    const limit = Number(req.query.limit || 30);
    const [logs, stats] = await Promise.all([
      listAiInteractions(db, { limit }),
      getAiInteractionStats(db),
    ]);
    res.json({ success: true, stats, logs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/stats', async (req, res) => {
  try {
    const stats = await getAiInteractionStats(db);
    res.json({ success: true, stats });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
