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

// DELETE: Hapus Riwayat Pecah / Gabung / Repack Satuan & Kembalikan Stok
router.delete('/conversions/:id', async (req, res) => {
  const db = require('../database/dbConnection');
  const id = req.params.id;
  db.get('SELECT * FROM stock_conversions WHERE id = ? OR conversion_no = ? LIMIT 1', [id, id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Riwayat konversi/repack tidak ditemukan' });
    const boxId = row.box_item_id;
    const pieceId = row.piece_item_id;
    const boxQty = Math.abs(parseFloat(row.box_qty) || 0);
    const pieceAdded = Math.abs(parseFloat(row.piece_added) || 0);
    const resolveRate = (itemId, uomCode) => new Promise((resolve) => {
      if (!itemId || !uomCode) return resolve(1);
      db.get('SELECT base_uom FROM items WHERE id = ? LIMIT 1', [itemId], (e1, itRow) => {
        if (!e1 && itRow && String(itRow.base_uom || '').toUpperCase() === String(uomCode).toUpperCase()) return resolve(1);
        db.get('SELECT conversion_rate FROM item_uoms WHERE item_id = ? AND UPPER(uom_code) = UPPER(?) LIMIT 1', [itemId, uomCode], (e2, uRow) => {
          resolve((!e2 && uRow && parseFloat(uRow.conversion_rate) > 0) ? parseFloat(uRow.conversion_rate) : 1);
        });
      });
    });
    Promise.all([resolveRate(boxId, row.box_uom), resolveRate(pieceId, row.piece_uom)]).then(([boxRate, pieceRate]) => {
      const revertAdd = Math.max(0, Math.round(boxQty * boxRate));
      const revertSub = Math.max(0, Math.round(pieceAdded * pieceRate));
      db.serialize(() => {
        if (boxId && revertAdd > 0) {
          db.run('UPDATE items SET stock = stock + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [revertAdd, boxId]);
        }
        if (pieceId && revertSub > 0) {
          db.run('UPDATE items SET stock = MAX(0, stock - ?), updated_at = CURRENT_TIMESTAMP WHERE id = ?', [revertSub, pieceId]);
        }
        db.run('DELETE FROM stock_conversions WHERE id = ?', [row.id], (delErr) => {
          if (delErr) return res.status(500).json({ error: delErr.message });
          res.json({ success: true, message: 'Riwayat pecah/repack dihapus & stok dikembalikan.' });
        });
      });
    });
  });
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
      warehouse_id: req.body.warehouse_id || 'WH_01',
      uomList: req.body.uomList || [],
    });
    res.json({ success: true, item: newItem });
  } catch (err) {
    const msg = String(err && err.message ? err.message : '');
    if (msg.includes('UNIQUE constraint failed') && msg.includes('barcode')) {
      return res.status(400).json({ error: 'Barcode sudah digunakan oleh item lain. Gunakan barcode berbeda atau kosongkan untuk auto-generate.' });
    }
    res.status(500).json({ error: err.message });
  }
});

// PUT: Update Data Item (Edit)
router.put('/:id', async (req, res) => {
  try {
    const result = await itemRepo.updateItem(req.params.id, req.body);
    res.json(result);
  } catch (err) {
    const msg = String(err && err.message ? err.message : '');
    if (msg.includes('UNIQUE constraint failed') && msg.includes('barcode')) {
      return res.status(400).json({ error: 'Barcode sudah digunakan oleh item lain. Gunakan barcode berbeda.' });
    }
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

// POST: Pecah Satuan Dus / Repack Antar Item
router.post('/break-box', async (req, res) => {
  try {
    const { boxItemId, pieceItemId, boxQty, conversionRatio, mode, sourceUom, sourceUomRate, targetUom, date } = req.body;
    const result = await stockService.breakBoxToPieces(boxItemId, pieceItemId, boxQty, conversionRatio, mode, {
      sourceUom,
      sourceUomRate,
      targetUom,
      date
    });
    res.json(result);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
});

module.exports = router;
