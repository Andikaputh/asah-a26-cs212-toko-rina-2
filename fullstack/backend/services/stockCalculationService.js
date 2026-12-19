/**
 * stockCalculationService.js
 * Logika bisnis persediaan: Konversi pecah satuan dus & rekonsiliasi stok opname.
 */

const db = require('../database/dbConnection');
const itemRepository = require('../repositories/itemRepository');

const stockCalculationService = {
  /**
   * Pecah 1 Dus menjadi N Bungkus/Pcs eceran atau Repack Antar Item + catat riwayat konversi
   */
  breakBoxToPieces: async (boxItemId, pieceItemId, boxQty, conversionRatio, mode = 'pecah', opts = {}) => {
    const qty = parseFloat(boxQty) || 1;
    const ratio = parseFloat(conversionRatio) || 1;
    const modeLow = String(mode || 'pecah').toLowerCase();
    const isGabung = modeLow === 'gabung';
    const isRepack = modeLow === 'repack';

    const boxItem = await itemRepository.findByBarcodeOrId(boxItemId);
    if (!boxItem) {
      const e = new Error('Item kemasan besar tidak ditemukan');
      e.statusCode = 404;
      throw e;
    }
    const pieceItem = await itemRepository.findByBarcodeOrId(pieceItemId);
    if (!pieceItem) {
      const e = new Error('Item satuan kecil tidak ditemukan');
      e.statusCode = 404;
      throw e;
    }

    const pieceDelta = qty * ratio;
    let totalModalTransfer = 0;
    let newTargetBuyPrice = parseFloat(pieceItem.buy_price) || 0;
    let srcDeductBase = qty;
    let srcUomLabel = boxItem.base_uom || (isGabung ? 'PCS' : 'DUS');
    let dstUomLabel = pieceItem.base_uom || (isGabung ? 'DUS' : 'PCS');

    if (isRepack) {
      if (String(boxItem.id) === String(pieceItem.id)) {
        const e = new Error('Mode Repack Antar Item harus memilih 2 item yang berbeda!');
        e.statusCode = 400;
        throw e;
      }
      const srcRate = Math.max(1, parseFloat(opts.sourceUomRate) || 1);
      srcDeductBase = Math.round((qty * srcRate) * 1000) / 1000;
      const curSrcStock = parseFloat(boxItem.stock) || 0;
      if (curSrcStock + 1e-6 < srcDeductBase) {
        const e = new Error(`Stok sumber (${boxItem.name}) tidak mencukupi! Tersedia: ${curSrcStock}, dibutuhkan: ${srcDeductBase}.`);
        e.statusCode = 400;
        throw e;
      }
      const srcBaseHpp = Math.max(0, parseFloat(boxItem.buy_price) || 0);
      totalModalTransfer = Math.round(srcDeductBase * srcBaseHpp);
      const unitModalMasuk = pieceDelta > 0 ? (totalModalTransfer / pieceDelta) : 0;
      const oldDstStock = Math.max(0, parseFloat(pieceItem.stock) || 0);
      const oldDstHpp = Math.max(0, parseFloat(pieceItem.buy_price) || 0);
      const newDstStock = oldDstStock + pieceDelta;
      if (newDstStock > 0 && totalModalTransfer > 0) {
        newTargetBuyPrice = Math.round(((oldDstStock * oldDstHpp) + totalModalTransfer) / newDstStock);
      } else if (unitModalMasuk > 0) {
        newTargetBuyPrice = Math.round(unitModalMasuk);
      }
      await itemRepository.adjustStock(boxItem.id, -srcDeductBase);
      await itemRepository.adjustStock(pieceItem.id, pieceDelta);
      await new Promise((resolve, reject) => {
        db.run('UPDATE items SET buy_price = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [newTargetBuyPrice, pieceItem.id], (err) => {
          if (err) reject(err);
          else resolve();
        });
      });
      if (opts.sourceUom) srcUomLabel = String(opts.sourceUom).trim().toUpperCase();
      if (opts.targetUom) dstUomLabel = String(opts.targetUom).trim().toUpperCase();
    } else if (isGabung) {
      if (pieceItem.stock < pieceDelta) {
        const e = new Error(`Stok ${pieceItem.name} tidak mencukupi untuk digabung! Sisa stok: ${pieceItem.stock}, butuh: ${pieceDelta}`);
        e.statusCode = 400;
        throw e;
      }
      await itemRepository.adjustStock(pieceItem.id, -pieceDelta);
      await itemRepository.adjustStock(boxItem.id, qty);
    } else {
      if (boxItem.stock < qty) {
        const e = new Error(`Stok kemasan asal (${boxItem.name}) tidak mencukupi! Sisa stok: ${boxItem.stock}, ingin dipecah: ${qty}`);
        e.statusCode = 400;
        throw e;
      }
      await itemRepository.adjustStock(boxItem.id, -qty);
      await itemRepository.adjustStock(pieceItem.id, pieceDelta);
    }
    const pieceAddition = isGabung ? qty : pieceDelta;

    // 3. Catat log konversi barang untuk Laporan Pemecahan Barang (selaras dengan PosLocalServer.java)
    const convId = `CONV_${Date.now()}`;
    const convNo = `${isGabung ? 'GB' : 'KV'}-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`;
    const srcItem = isGabung ? pieceItem : boxItem;
    const dstItem = isGabung ? boxItem : pieceItem;
    const srcQty = isRepack ? qty : (isGabung ? pieceDelta : qty);
    const dstQty = isGabung ? qty : pieceDelta;
    await new Promise((resolve) => {
      db.run(
        `INSERT INTO stock_conversions (id, conversion_no, box_item_id, box_item_name, box_uom, piece_item_id, piece_item_name, piece_uom, box_qty, conversion_ratio, piece_added)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          convId, convNo,
          srcItem.id, srcItem.name || '-', isRepack ? srcUomLabel : (srcItem.base_uom || (isGabung ? 'PCS' : 'DUS')),
          dstItem.id, dstItem.name || '-', isRepack ? dstUomLabel : (dstItem.base_uom || (isGabung ? 'DUS' : 'PCS')),
          srcQty, ratio, dstQty
        ],
        () => resolve()
      );
    });

    const updatedBox = await itemRepository.findByBarcodeOrId(boxItem.id);
    const updatedPiece = await itemRepository.findByBarcodeOrId(pieceItem.id);

    return {
      success: true,
      conversionNo: convNo,
      deductedBox: isRepack ? srcDeductBase : qty,
      addedPieces: pieceAddition,
      totalModalTransfer,
      newTargetBuyPrice,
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
