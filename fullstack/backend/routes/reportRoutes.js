const express = require('express');
const router = express.Router();
const reportRepo = require('../repositories/reportRepository');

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
