/**
 * activityLogger.js
 * Middleware Real-Time Activity Logger untuk Terminal Backend Toko Rina 2 POS.
 * Menampilkan setiap aktivitas pengguna secara visual, berwarna, dan mudah dibaca di terminal.
 */

// ANSI Color Codes untuk Terminal Windows & Linux
const C = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  gray: '\x1b[90m',
  green: '\x1b[32m',
  brightGreen: '\x1b[92m',
  yellow: '\x1b[33m',
  brightYellow: '\x1b[93m',
  blue: '\x1b[34m',
  brightBlue: '\x1b[94m',
  magenta: '\x1b[35m',
  brightMagenta: '\x1b[95m',
  cyan: '\x1b[36m',
  brightCyan: '\x1b[96m',
  red: '\x1b[31m',
  brightRed: '\x1b[91m',
};

function formatRupiah(num) {
  return Number(num || 0).toLocaleString('id-ID');
}

function parseClientAction(req) {
  const method = req.method;
  const url = req.originalUrl || req.url;
  const path = url.split('?')[0];
  const body = req.body || {};

  // 1. Aktivitas Langsung dari Frontend UI
  if (path === '/api/activity-log') {
    return {
      icon: '🖱️',
      tag: 'UI EVENT',
      title: body.action || 'Aksi Pengguna',
      details: `${C.bold}${body.user || 'Admin Toko'}${C.reset} ➔ ${body.details || '-'}`,
      color: C.brightCyan,
    };
  }

  // 1.5. Modul Pengelola Database (iPOS 5 Style)
  if (path.startsWith('/api/database')) {
    if (path.endsWith('/export')) {
      return {
        icon: '📥',
        tag: 'EKSPOR DATABASE',
        title: 'Download Berkas SQLite',
        details: `Mengunduh berkas cadangan ${C.brightGreen}pos_tokorina2.sqlite${C.reset} untuk cadangan Flashdisk / Pindah Laptop`,
        color: C.brightGreen,
      };
    }
    if (path.endsWith('/restore')) {
      return {
        icon: '📤',
        tag: 'RESTORE DATABASE',
        title: 'Pulihkan Berkas SQLite',
        details: `Memulihkan database toko dari berkas cadangan luar (${req.headers['content-length'] ? Math.round(req.headers['content-length'] / 1024) + ' KB' : 'sukses'})`,
        color: C.brightYellow,
      };
    }
    if (path.endsWith('/wipe')) {
      return {
        icon: '🗑️',
        tag: 'HAPUS DATABASE',
        title: 'Kosongkan Data Toko',
        details: `${C.brightRed}${C.bold}MENGOSONGKAN SELURUH DATA BARANG, PELANGGAN, SUPPLIER & TRANSAKSI${C.reset} (Uji coba restore)`,
        color: C.brightRed,
      };
    }
    if (path.endsWith('/create-new')) {
      return {
        icon: '✨',
        tag: 'DATABASE BARU',
        title: 'Buat Database Baru',
        details: `Membuat database toko baru & reset pembukuan bersih`,
        color: C.brightCyan,
      };
    }
    return {
      icon: '💾',
      tag: 'STATUS DATABASE',
      title: 'Info Database SQLite',
      details: `Pengecekan ukuran berkas & jumlah data SQLite lokal`,
      color: C.gray,
    };
  }

  // 2. Modul Master Data: ITEM / PRODUK
  if (path.startsWith('/api/items')) {
    if (path.endsWith('/duplicate') && method === 'POST') {
      const id = path.split('/')[3];
      return {
        icon: '📑',
        tag: 'DUPLIKASI ITEM',
        title: 'Duplikasi Item Produk',
        details: `Barcode Asal: ${C.bold}${id}${C.reset} ➔ Barcode Baru: ${C.brightGreen}${body.newBarcode || '-'}${C.reset} ("${body.newName || '-'}")`,
        color: C.brightYellow,
      };
    }
    if (path.endsWith('/break-box') && method === 'POST') {
      return {
        icon: '📦',
        tag: 'PECAH SATUAN',
        title: 'Pecah Kemasan Dus ke Eceran',
        details: `Dus: ${body.boxItemId} (${body.boxQty} Dus) ➔ Pecah ke: ${body.pieceItemId} (Rasio: ${body.conversionRatio})`,
        color: C.brightMagenta,
      };
    }
    if (method === 'POST') {
      return {
        icon: '➕',
        tag: 'TAMBAH ITEM',
        title: 'Input Item Produk Baru',
        details: `"${C.bold}${body.name || '-'}${C.reset}" | Barcode: ${C.cyan}${body.barcode || '-'}${C.reset} | Satuan: ${body.base_uom || 'PCS'} | Stok: ${C.brightGreen}${body.stock ?? 0}${C.reset} | HPP: Rp ${formatRupiah(body.buy_price)} | Jual: Rp ${formatRupiah(body.sell_price)}`,
        color: C.brightGreen,
      };
    }
    if (method === 'PUT') {
      const id = path.split('/')[3];
      return {
        icon: '✏️',
        tag: 'EDIT ITEM',
        title: 'Perbarui Data Item',
        details: `Barcode: ${C.cyan}${id}${C.reset} ➔ Nama: "${C.bold}${body.name || '-'}${C.reset}" | Stok: ${body.stock ?? '-'} | Jual: Rp ${formatRupiah(body.sell_price)}`,
        color: C.brightYellow,
      };
    }
    if (method === 'DELETE') {
      const id = path.split('/')[3];
      return {
        icon: '⛔',
        tag: 'HAPUS ITEM',
        title: 'Hapus Item dari Database',
        details: `Barcode/ID: ${C.brightRed}${id}${C.reset} telah dihapus permanen`,
        color: C.brightRed,
      };
    }
    if (method === 'GET') {
      return {
        icon: '🔍',
        tag: 'DATA ITEM',
        title: 'Ambil Katalog Barang',
        details: `Sinkronisasi katalog produk toko & multi-satuan`,
        color: C.gray,
      };
    }
  }

  // 3. Modul Master Data: PELANGGAN
  if (path.startsWith('/api/customers')) {
    if (path.endsWith('/duplicate') && method === 'POST') {
      const id = path.split('/')[3];
      return {
        icon: '📑',
        tag: 'DUPLIKASI PELANGGAN',
        title: 'Duplikasi Profil Pelanggan',
        details: `ID Asal: ${id} ➔ ID Baru: ${C.brightGreen}${body.newId || '-'}${C.reset} ("${body.newName || '-'}")`,
        color: C.brightYellow,
      };
    }
    if (method === 'POST') {
      return {
        icon: '👤',
        tag: 'TAMBAH PELANGGAN',
        title: 'Daftar Pelanggan Baru',
        details: `"${C.bold}${body.name || '-'}${C.reset}" (${body.id || '-'}) | Tipe: ${body.type || 'Grosir'} | Telp: ${body.phone || '-'} | Plafon Piutang: Rp ${formatRupiah(body.credit_limit)}`,
        color: C.brightGreen,
      };
    }
    if (method === 'PUT') {
      const id = path.split('/')[3];
      return {
        icon: '✏️',
        tag: 'EDIT PELANGGAN',
        title: 'Perbarui Data Pelanggan',
        details: `ID: ${C.cyan}${id}${C.reset} ➔ Nama: "${C.bold}${body.name || '-'}${C.reset}" | Plafon: Rp ${formatRupiah(body.credit_limit)}`,
        color: C.brightYellow,
      };
    }
    if (method === 'DELETE') {
      const id = path.split('/')[3];
      return {
        icon: '⛔',
        tag: 'HAPUS PELANGGAN',
        title: 'Hapus Kontak Pelanggan',
        details: `ID: ${C.brightRed}${id}${C.reset} telah dihapus dari sistem`,
        color: C.brightRed,
      };
    }
    if (method === 'GET') {
      return {
        icon: '👥',
        tag: 'DATA PELANGGAN',
        title: 'Ambil Data Pelanggan',
        details: `Sinkronisasi kontak pelanggan & piutang berjalan`,
        color: C.gray,
      };
    }
  }

  // 4. Modul Master Data: SUPPLIER
  if (path.startsWith('/api/suppliers')) {
    if (path.endsWith('/duplicate') && method === 'POST') {
      const id = path.split('/')[3];
      return {
        icon: '📑',
        tag: 'DUPLIKASI SUPPLIER',
        title: 'Duplikasi Rekanan Supplier',
        details: `ID Asal: ${id} ➔ ID Baru: ${C.brightGreen}${body.newId || '-'}${C.reset} ("${body.newName || '-'}")`,
        color: C.brightYellow,
      };
    }
    if (method === 'POST') {
      return {
        icon: '🏭',
        tag: 'TAMBAH SUPPLIER',
        title: 'Input Distributor Baru',
        details: `"${C.bold}${body.name || '-'}${C.reset}" (${body.id || '-'}) | Sales: ${body.contact_person || '-'} | Telp: ${body.phone || '-'} | Tempo: ${body.term_days || 0} Hari`,
        color: C.brightGreen,
      };
    }
    if (method === 'PUT') {
      const id = path.split('/')[3];
      return {
        icon: '✏️',
        tag: 'EDIT SUPPLIER',
        title: 'Perbarui Data Supplier',
        details: `ID: ${C.cyan}${id}${C.reset} ➔ Nama: "${C.bold}${body.name || '-'}${C.reset}" | Sales: ${body.contact_person || '-'}`,
        color: C.brightYellow,
      };
    }
    if (method === 'DELETE') {
      const id = path.split('/')[3];
      return {
        icon: '⛔',
        tag: 'HAPUS SUPPLIER',
        title: 'Hapus Data Supplier',
        details: `ID: ${C.brightRed}${id}${C.reset} telah dihapus dari sistem`,
        color: C.brightRed,
      };
    }
    if (method === 'GET') {
      return {
        icon: '🏢',
        tag: 'DATA SUPPLIER',
        title: 'Ambil Data Supplier',
        details: `Sinkronisasi distributor rekanan & termin tempo`,
        color: C.gray,
      };
    }
  }

  // 5. Transaksi Kasir POS
  if (path.startsWith('/api/transactions')) {
    if (method === 'POST') {
      return {
        icon: '🛒',
        tag: 'TRANSAKSI POS',
        title: 'Pembayaran Kasir Sukses',
        details: `Bon: ${C.bold}${body.id || 'TX-NEW'}${C.reset} | Total: ${C.brightGreen}Rp ${formatRupiah(body.total_amount || body.total)}${C.reset} | Bayar: ${body.payment_method || 'TUNAI'} | Kasir: ${body.cashier_id || 'Kasir 1'}`,
        color: C.brightGreen,
      };
    }
    if (method === 'GET') {
      return {
        icon: '🧾',
        tag: 'RIWAYAT TRANSAKSI',
        title: 'Ambil Data Penjualan',
        details: `Memuat riwayat transaksi kasir hari ini`,
        color: C.gray,
      };
    }
  }

  // 6. User Login & Karyawan
  if (path.startsWith('/api/users')) {
    if (path.endsWith('/login') && method === 'POST') {
      return {
        icon: '🔑',
        tag: 'AUTH LOGIN',
        title: 'Percobaan Login Akun',
        details: `Username: "${C.bold}${body.username || '-'}${C.reset}" verifikasi PIN sistem`,
        color: C.brightCyan,
      };
    }
    if (path.endsWith('/register') && method === 'POST') {
      return {
        icon: '📝',
        tag: 'REGISTRASI USER',
        title: 'Pendaftaran Akun Baru',
        details: `Nama: "${body.name || '-'}" | Username: ${body.username || '-'} | Role: ${body.role || 'kasir'}`,
        color: C.brightYellow,
      };
    }
    if (method === 'GET') {
      return {
        icon: '🔐',
        tag: 'HAK AKSES',
        title: 'Ambil Daftar Akun Karyawan',
        details: `Memuat profil kasir, salesman, & approval`,
        color: C.gray,
      };
    }
  }

  // 7. Laporan & Keuangan
  if (path.startsWith('/api/reports')) {
    return {
      icon: '📊',
      tag: 'LAPORAN',
      title: 'Akses Laporan Finansial',
      details: `Memuat laba kotor, HPP, & monitoring restok barang`,
      color: C.cyan,
    };
  }

  // Default Fallback
  return {
    icon: '⚡',
    tag: method,
    title: `${method} ${path}`,
    details: Object.keys(body).length > 0 ? JSON.stringify(body).slice(0, 100) : 'Akses API sistem',
    color: C.cyan,
  };
}

/**
 * Express Middleware Function
 */
function activityLoggerMiddleware(req, res, next) {
  // Abaikan OPTIONS (CORS preflight) agar tidak mengotori log terminal
  if (req.method === 'OPTIONS') {
    return next();
  }

  const startTime = Date.now();
  const clientIp = (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '127.0.0.1').replace('::ffff:', '');

  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const statusCode = res.statusCode;
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const info = parseClientAction(req);

    // Format badge status HTTP
    let statusBadge = `${C.green}[${statusCode} OK]${C.reset}`;
    if (statusCode >= 400 && statusCode < 500) {
      statusBadge = `${C.brightYellow}[${statusCode} PERINGATAN]${C.reset}`;
    } else if (statusCode >= 500) {
      statusBadge = `${C.brightRed}[${statusCode} GAGAL]${C.reset}`;
    }

    const tagBadge = `${info.color}${C.bold}[${info.tag}]${C.reset}`;
    const timingBadge = `${C.gray}(${duration}ms)${C.reset}`;
    const ipBadge = `${C.dim}• IP: ${clientIp}${C.reset}`;

    // Cetak log ke terminal terminal backend
    console.log(
      `${C.gray}[${timeStr}]${C.reset} ${statusBadge} ${info.icon} ${tagBadge} ${info.details} ${timingBadge} ${ipBadge}`
    );
  });

  next();
}

module.exports = {
  activityLoggerMiddleware,
  C,
};
