/**
 * stockCalculationService.js
 * Logika bisnis persediaan: Konversi pecah satuan dus & rekonsiliasi stok opname.
 */

const itemRepository = require('../repositories/itemRepository');

const stockCalculationService = {
  /**
   * Pecah 1 Dus menjadi N Bungkus/Pcs eceran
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

    const updatedBox = await itemRepository.findByBarcodeOrId(boxItem.id);
    const updatedPiece = await itemRepository.findByBarcodeOrId(pieceItem.id);

    return {
      success: true,
      deductedBox: qty,
      addedPieces: pieceAddition,
      newBoxStock: updatedBox.stock,
      newPieceStock: updatedPiece.stock,
      boxItem: updatedBox,
      pieceItem: updatedPiece,
    };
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
