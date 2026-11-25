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
    res.status(err.statusCode || 500).json({ success: false, error: err.message });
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

// GET: Rincian Transaksi Spesifik beserta Items
router.get('/:invoiceNo', async (req, res) => {
  try {
    const tx = await txRepo.getTransactionByInvoice(req.params.invoiceNo);
    if (!tx) return res.status(404).json({ error: 'Transaksi tidak ditemukan' });
    res.json(tx);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE: Hapus / Batalkan Transaksi Penjualan & Kembalikan Stok Otomatis
router.delete('/:invoiceNo', async (req, res) => {
  try {
    const result = await txRepo.deleteTransaction(req.params.invoiceNo);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
