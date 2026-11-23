const express = require('express');
const router = express.Router();
const customerRepo = require('../repositories/customerRepository');

// GET: Semua Pelanggan
router.get('/', async (req, res) => {
  try {
    const list = await customerRepo.getAllCustomers();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST: Tambah Pelanggan Baru
router.post('/', async (req, res) => {
  try {
    const newCust = await customerRepo.createCustomer({
      id: req.body.id || `CUST_${Date.now()}`,
      name: req.body.name,
      type: req.body.type,
      phone: req.body.phone,
      credit_limit: req.body.credit_limit,
      current_debt: req.body.current_debt || 0,
    });
    res.json({ success: true, customer: newCust });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT: Update Pelanggan
router.put('/:id', async (req, res) => {
  try {
    const result = await customerRepo.updateCustomer(req.params.id, req.body);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE: Hapus Pelanggan
router.delete('/:id', async (req, res) => {
  try {
    const result = await customerRepo.deleteCustomer(req.params.id);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST: Duplikasi Pelanggan
router.post('/:id/duplicate', async (req, res) => {
  try {
    const duplicated = await customerRepo.duplicateCustomer(
      req.params.id,
      req.body.newId,
      req.body.newName
    );
    res.json({ success: true, customer: duplicated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
