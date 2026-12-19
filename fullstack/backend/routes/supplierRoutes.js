const express = require('express');
const router = express.Router();
const supplierRepo = require('../repositories/supplierRepository');

// GET: Semua Supplier
router.get('/', async (req, res) => {
  try {
    const list = await supplierRepo.getAllSuppliers();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST: Tambah Supplier Baru
router.post('/', async (req, res) => {
  try {
    const newSupp = await supplierRepo.createSupplier({
      id: req.body.id || `SUP_${Date.now()}`,
      name: req.body.name,
      contact_person: req.body.contact_person,
      phone: req.body.phone,
      address: req.body.address || '',
      term_days: req.body.term_days || 0,
      current_debt: req.body.current_debt || 0,
    });
    res.json({ success: true, supplier: newSupp });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT: Update Supplier
router.put('/:id', async (req, res) => {
  try {
    const result = await supplierRepo.updateSupplier(req.params.id, req.body);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE: Hapus Supplier
router.delete('/:id', async (req, res) => {
  try {
    const result = await supplierRepo.deleteSupplier(req.params.id);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST: Duplikasi Supplier
router.post('/:id/duplicate', async (req, res) => {
  try {
    const duplicated = await supplierRepo.duplicateSupplier(
      req.params.id,
      req.body.newId,
      req.body.newName
    );
    res.json({ success: true, supplier: duplicated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
