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

// GET: Histori Pemecahan / Konversi Satuan Barang (Harus di atas /:id)
router.get('/conversions/history', async (req, res) => {
  try {
    const rows = await stockService.getConversionsHistory();
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET: Satu item berdasarkan barcode atau id
router.get('/:id', async (req, res) => {
  try {
    const item = await itemRepo.findByBarcodeOrId(req.params.id);
    if (!item) {
      return res.status(404).json({ error: 'Item tidak ditemukan' });
    }
    res.json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST: Tambah Item Baru (F2)
router.post('/', async (req, res) => {
  try {
    const newItem = await itemRepo.createItem({
      id: req.body.id || `ITM_${Date.now()}`,
      barcode: req.body.barcode || ("899" + Math.floor(100000000 + Math.random() * 900000000)),
      name: req.body.name,
      category: req.body.category,
      base_uom: req.body.base_uom,
      stock: req.body.stock,
      buy_price: req.body.buy_price,
      sell_price: req.body.sell_price,
      min_stock: req.body.min_stock,
      max_stock: req.body.max_stock,
      uomList: req.body.uomList || [],
    });
    res.json({ success: true, item: newItem });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT: Update Data Item (Edit)
router.put('/:id', async (req, res) => {
  try {
    const result = await itemRepo.updateItem(req.params.id, req.body);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE: Hapus Item
router.delete('/:id', async (req, res) => {
  try {
    const result = await itemRepo.deleteItem(req.params.id);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST: Duplikasi Item
router.post('/:id/duplicate', async (req, res) => {
  try {
    const duplicated = await itemRepo.duplicateItem(
      req.params.id,
      req.body.newBarcode,
      req.body.newName
    );
    res.json({ success: true, item: duplicated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST: Batch Saldo Awal Item (iPOS 5)
router.post('/saldo-awal', async (req, res) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items)) {
      return res.status(400).json({ error: 'Data items harus berupa array' });
    }
    const result = await itemRepo.batchUpdateSaldoAwal(items);
    res.json({ success: true, count: result.count });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST: Pecah Satuan Dus
router.post('/break-box', async (req, res) => {
  try {
    const { boxItemId, pieceItemId, boxQty, conversionRatio, mode } = req.body;
    const result = await stockService.breakBoxToPieces(boxItemId, pieceItemId, boxQty, conversionRatio, mode);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
