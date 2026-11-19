/**
 * thermalPrinterService.js
 * Utilitas format perintah cetak ESC/POS untuk printer thermal Bluetooth / USB OTG (58mm & 80mm).
 */

const ThermalPrinterService = {
  // ESC/POS Commands
  CMD: {
    INIT: '\x1b\x40',
    ALIGN_LEFT: '\x1b\x61\x00',
    ALIGN_CENTER: '\x1b\x61\x01',
    ALIGN_RIGHT: '\x1b\x61\x02',
    BOLD_ON: '\x1b\x45\x01',
    BOLD_OFF: '\x1b\x45\x00',
    DOUBLE_HEIGHT: '\x1b\x21\x10',
    NORMAL: '\x1b\x21\x00',
    CUT: '\x1d\x56\x41\x03',
    DRAWER_KICK: '\x1b\x70\x00\x19\xfa', // Pulsa buka laci kas RJ11
  },

  // Susun payload struk nota belanja
  buildReceiptData: (transaction, storeConfig = {}) => {
    const width = storeConfig.paperWidth === '80mm' ? 48 : 32;
    const divider = '-'.repeat(width);

    let raw = '';
    raw += ThermalPrinterService.CMD.INIT;

    // Header Toko
    raw += ThermalPrinterService.CMD.ALIGN_CENTER;
    raw += ThermalPrinterService.CMD.BOLD_ON;
    raw += `${storeConfig.storeName || 'TOKO RINA 2'}\n`;
    raw += ThermalPrinterService.CMD.BOLD_OFF;
    raw += `${storeConfig.address || 'Pasar Sentral No. 45'}\n`;
    raw += `Telp: ${storeConfig.phone || '0812-3456-7890'}\n`;
    raw += `${divider}\n`;

    // Info Faktur & Kasir
    raw += ThermalPrinterService.CMD.ALIGN_LEFT;
    raw += `No. Bon : ${transaction.invoiceNumber}\n`;
    raw += `Tanggal : ${transaction.date || new Date().toLocaleDateString('id-ID')}\n`;
    raw += `Kasir   : ${transaction.cashierName || 'Kasir 1'}\n`;
    raw += `${divider}\n`;

    // Daftar Item
    transaction.items.forEach((item) => {
      const lineTotal = (item.qty * item.price).toLocaleString('id-ID');
      raw += `${item.name}\n`;
      const qtyPrice = `${item.qty} ${item.satuan || 'PCS'} x ${item.price.toLocaleString('id-ID')}`;
      const spaces = ' '.repeat(Math.max(1, width - qtyPrice.length - lineTotal.length));
      raw += `${qtyPrice}${spaces}${lineTotal}\n`;
    });

    raw += `${divider}\n`;

    // Total & Pembayaran
    raw += ThermalPrinterService.CMD.ALIGN_RIGHT;
    raw += `SUBTOTAL : Rp ${transaction.subtotal?.toLocaleString('id-ID')}\n`;
    if (transaction.discount > 0) {
      raw += `DISKON   : Rp -${transaction.discount?.toLocaleString('id-ID')}\n`;
    }
    raw += ThermalPrinterService.CMD.BOLD_ON;
    raw += `TOTAL    : Rp ${transaction.grandTotal?.toLocaleString('id-ID')}\n`;
    raw += ThermalPrinterService.CMD.BOLD_OFF;
    raw += `BAYAR    : Rp ${transaction.cashReceived?.toLocaleString('id-ID')}\n`;
    raw += `KEMBALI  : Rp ${transaction.change?.toLocaleString('id-ID')}\n`;
    raw += `${divider}\n`;

    // Footer
    raw += ThermalPrinterService.CMD.ALIGN_CENTER;
    raw += `${storeConfig.receiptFooter || 'Terima kasih atas kunjungan Anda!'}\n\n\n\n`;

    // Perintah tambahan
    if (storeConfig.kickDrawer) raw += ThermalPrinterService.CMD.DRAWER_KICK;
    if (storeConfig.autoCut) raw += ThermalPrinterService.CMD.CUT;

    return raw;
  }
};

module.exports = ThermalPrinterService;
