const express = require('express');
const router = express.Router();
const txRepo = require('../repositories/transactionRepository');

// POST: Checkout Kasir POS
router.post('/', async (req, res) => {
  try {
    const result = await txRepo.createTransaction({
      id: `TX_${Date.now()}`,
      ...req.body,
    });
    res.json({ success: true, transaction: result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET: Riwayat Bon Transaksi
router.get('/', async (req, res) => {
  try {
    const txs = await txRepo.getRecentTransactions();
    res.json(txs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
