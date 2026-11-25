/**
 * stockCalculationService.js
 * Logika bisnis persediaan: Konversi pecah satuan dus & rekonsiliasi stok opname.
 */

const db = require('../database/dbConnection');
const itemRepository = require('../repositories/itemRepository');

const stockCalculationService = {
  /**
   * Pecah 1 Dus menjadi N Bungkus/Pcs eceran + catat riwayat konversi
   */
  breakBoxToPieces: async (boxItemId, pieceItemId, boxQty, conversionRatio) => {
    const qty = parseInt(boxQty) || 1;
    const ratio = parseInt(conversionRatio) || 1;

    const boxItem = await itemRepository.findByBarcodeOrId(boxItemId);
    if (!boxItem) throw new Error('Item kemasan asal (Dus) tidak ditemukan');
    if (boxItem.stock < qty) {
      throw new Error(`Stok kemasan asal (${boxItem.name}) tidak mencukupi! Sisa stok: ${boxItem.stock}, ingin dipecah: ${qty}`);
    }

    const pieceItem = await itemRepository.findByBarcodeOrId(pieceItemId);
    if (!pieceItem) throw new Error('Item pecahan tujuan tidak ditemukan');

    // 1. Kurangi stok satuan dus
    await itemRepository.adjustStock(boxItem.id, -qty);
    // 2. Tambah stok satuan eceran
    const pieceAddition = qty * ratio;
    await itemRepository.adjustStock(pieceItem.id, pieceAddition);

    // 3. Catat log konversi barang untuk Laporan Pemecahan Barang
    const convId = `CONV_${Date.now()}`;
    const convNo = `KV-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`;
    await new Promise((resolve) => {
      db.run(
        `INSERT INTO stock_conversions (id, conversion_no, box_item_id, box_item_name, box_uom, piece_item_id, piece_item_name, piece_uom, box_qty, conversion_ratio, piece_added)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          convId, convNo,
          boxItem.id, boxItem.name || '-', boxItem.base_uom || 'DUS',
          pieceItem.id, pieceItem.name || '-', pieceItem.base_uom || 'PCS',
          qty, ratio, pieceAddition
        ],
        () => resolve()
      );
    });

    const updatedBox = await itemRepository.findByBarcodeOrId(boxItem.id);
    const updatedPiece = await itemRepository.findByBarcodeOrId(pieceItem.id);

    return {
      success: true,
      conversionNo: convNo,
      deductedBox: qty,
      addedPieces: pieceAddition,
      newBoxStock: updatedBox.stock,
      newPieceStock: updatedPiece.stock,
      boxItem: updatedBox,
      pieceItem: updatedPiece,
    };
  },

  getConversionsHistory: () => {
    return new Promise((resolve, reject) => {
      db.all('SELECT * FROM stock_conversions ORDER BY created_at DESC LIMIT 200', [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      });
    });
  },

  /**
   * Rekonsiliasi audit stok fisik vs komputer
   */
  reconcilePhysicalAudit: async (itemId, physicalCount, systemCount) => {
    const diff = physicalCount - systemCount;
    if (diff !== 0) {
      await itemRepository.adjustStock(itemId, diff);
    }
    return {
      itemId,
      diff,
      isBalanced: diff === 0,
    };
  },
};

module.exports = stockCalculationService;
