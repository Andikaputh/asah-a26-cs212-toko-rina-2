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
    // 1. Kurangi stok satuan dus
    await itemRepository.adjustStock(boxItemId, -boxQty);
    // 2. Tambah stok satuan eceran
    const pieceAddition = boxQty * conversionRatio;
    await itemRepository.adjustStock(pieceItemId, pieceAddition);

    return {
      success: true,
      deductedBox: boxQty,
      addedPieces: pieceAddition,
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
