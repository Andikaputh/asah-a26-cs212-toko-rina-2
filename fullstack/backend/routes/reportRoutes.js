const express = require('express');
const fs = require('fs');
const path = require('path');
const os = require('os');
const router = express.Router();
const reportRepo = require('../repositories/reportRepository');

// POST: Simpan berkas ekspor laporan (.xls / .csv)
router.post('/export-save', (req, res) => {
  try {
    const rawName = (req.body && req.body.filename) ? String(req.body.filename) : `Laporan_${Date.now()}.csv`;
    const safeName = path.basename(rawName).replace(/[^a-zA-Z0-9._-]/g, '_');
    const content = (req.body && req.body.content) ? String(req.body.content) : '';
    const dlDir = path.join(os.homedir(), 'Downloads');
    if (!fs.existsSync(dlDir)) fs.mkdirSync(dlDir, { recursive: true });
    const outPath = path.join(dlDir, safeName);
    fs.writeFileSync(outPath, content, 'utf8');
    res.json({ success: true, filename: safeName, path: outPath });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET: Ringkasan Metrik Finansial Dashboard (Omset, HPP, Margin)
router.get('/financial-summary', async (req, res) => {
  try {
    const summary = await reportRepo.getFinancialSummary();
    res.json(summary);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET: Rekapitulasi Penjualan Harian
router.get('/daily-sales', async (req, res) => {
  try {
    const report = await reportRepo.getDailySalesReport();
    res.json(report);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET: Valuasi Aset Stok
router.get('/inventory-valuation', async (req, res) => {
  try {
    const valuation = await reportRepo.getInventoryValuation();
    res.json(valuation);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
