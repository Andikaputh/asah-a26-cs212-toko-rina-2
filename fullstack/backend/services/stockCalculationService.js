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
  breakBoxToPieces: async (boxItemId, pieceItemId, boxQty, conversionRatio, mode = 'pecah') => {
    const qty = parseFloat(boxQty) || 1;
    const ratio = parseFloat(conversionRatio) || 1;
    const isGabung = String(mode || 'pecah').toLowerCase() === 'gabung';

    const boxItem = await itemRepository.findByBarcodeOrId(boxItemId);
    if (!boxItem) throw new Error('Item kemasan besar tidak ditemukan');
    const pieceItem = await itemRepository.findByBarcodeOrId(pieceItemId);
    if (!pieceItem) throw new Error('Item satuan kecil tidak ditemukan');

    const pieceDelta = qty * ratio;
    if (isGabung) {
      if (pieceItem.stock < pieceDelta) {
        throw new Error(`Stok ${pieceItem.name} tidak mencukupi untuk digabung! Sisa stok: ${pieceItem.stock}, butuh: ${pieceDelta}`);
      }
      await itemRepository.adjustStock(pieceItem.id, -pieceDelta);
      await itemRepository.adjustStock(boxItem.id, qty);
    } else {
      if (boxItem.stock < qty) {
        throw new Error(`Stok kemasan asal (${boxItem.name}) tidak mencukupi! Sisa stok: ${boxItem.stock}, ingin dipecah: ${qty}`);
      }
      await itemRepository.adjustStock(boxItem.id, -qty);
      await itemRepository.adjustStock(pieceItem.id, pieceDelta);
    }
    const pieceAddition = isGabung ? qty : pieceDelta;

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
