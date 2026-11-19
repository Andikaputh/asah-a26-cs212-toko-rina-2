const express = require('express');
const router = express.Router();
const itemRepo = require('../repositories/itemRepository');
const stockService = require('../services/stockCalculationService');

// GET: Semua item katalog & Multi-UOM
router.get('/', async (req, res) => {
  try {
    const items = await itemRepo.getAllItems();
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST: Tambah Item Baru (F2)
router.post('/', async (req, res) => {
  try {
    const newItem = await itemRepo.createItem({
      id: `ITM_${Date.now()}`,
      ...req.body,
    });
    res.json({ success: true, item: newItem });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST: Pecah Satuan Dus
router.post('/break-box', async (req, res) => {
  try {
    const { boxItemId, pieceItemId, boxQty, conversionRatio } = req.body;
    const result = await stockService.breakBoxToPieces(boxItemId, pieceItemId, boxQty, conversionRatio);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
