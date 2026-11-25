/**
 * qrGenerator.js
 * Standar ISO 18004 QR Code SVG Generator (100% Offline via bundled 'qrcode')
 * Digunakan untuk QR Pairing Kasir <-> HP Salesman Pencatat via Wi-Fi Direct.
 */
import QRCodeLib from 'qrcode';

export const QRCode = {
  /**
   * Menghasilkan kode SVG QR Code siap tempel ke DOM secara sinkron & standar ISO
   * @param {string} text - Teks atau JSON yang akan dienkode
   * @param {number} size - Ukuran pixel lebar & tinggi (default 220)
   * @returns {string} - String markup <svg>...</svg>
   */
  generateSVG: function (text, size = 220) {
    const payload = String(text || '');
    const qrData = QRCodeLib.create(payload, { errorCorrectionLevel: 'M' });
    const modules = qrData.modules;
    const count = modules.size;
    const quietZone = 4; // Minimal 4 modul quiet zone sesuai standar ISO agar kamera HP mudah membaca
    const totalModules = count + quietZone * 2;
    const cellSize = size / totalModules;

    let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" class="rounded-xl shadow-inner bg-white">`;
    svg += `<rect x="0" y="0" width="${size}" height="${size}" fill="#ffffff"/>`;

    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (modules.get(r, c)) {
          const x = (c + quietZone) * cellSize;
          const y = (r + quietZone) * cellSize;
          svg += `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${(cellSize + 0.15).toFixed(2)}" height="${(cellSize + 0.15).toFixed(2)}" fill="#000000"/>`;
        }
      }
    }

    svg += `</svg>`;
    return svg;
  },
};

// Tempel ke global window agar dapat dipanggil dari mana saja
if (typeof window !== 'undefined') {
  window.QRCode = QRCode;
}
