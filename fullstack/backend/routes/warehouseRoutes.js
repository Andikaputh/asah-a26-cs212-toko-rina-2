/**
 * warehouseRoutes.js
 * API routes untuk Master Gudang, Lokasi Rak, & Transfer Stok Antar Gudang.
 */

const express = require('express');
const router = express.Router();
const whRepo = require('../repositories/warehouseRepository');

// GET: Semua gudang & lokasi
router.get('/', async (req, res) => {
  try {
    const list = await whRepo.getAll();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST: Tambah Gudang Baru
router.post('/', async (req, res) => {
  try {
    const created = await whRepo.create(req.body);
    res.json({ success: true, warehouse: created });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT: Update Gudang
router.put('/:id', async (req, res) => {
  try {
    const result = await whRepo.update(req.params.id, req.body);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE: Hapus Gudang
router.delete('/:id', async (req, res) => {
  try {
    const result = await whRepo.delete(req.params.id);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST: Buat Transfer Stok Antar Gudang
router.post('/transfer', async (req, res) => {
  try {
    const transfer = await whRepo.createTransfer(req.body);
    res.json({ success: true, transfer });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET: Histori Transfer Stok Antar Gudang
router.get('/transfers/history', async (req, res) => {
  try {
    const list = await whRepo.getAllTransfers();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE: Hapus Riwayat Transfer Stok Antar Gudang
router.delete('/transfers/:id', async (req, res) => {
  try {
    const db = require('../database/dbConnection');
    const id = req.params.id;
    db.run('DELETE FROM stock_transfers WHERE id = ? OR transfer_no = ?', [id, id], function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true, deleted: this.changes || 0, message: 'Riwayat transfer berhasil dihapus.' });
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
