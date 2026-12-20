/**
 * policy.js
 * Daftar resmi seluruh rute /api beserta hak aksesnya. Rute yang tidak terdaftar DITOLAK.
 *
 * Nilai akses:
 *   'public'    tanpa login
 *   'user'      semua akun aktif yang sudah login
 *   'admin'     hanya administrator / pemilik (tidak dapat didelegasikan lewat Matrix)
 *   'self'      rute memeriksa sesi sendiri (modul RinaInsight: khusus admin/pemilik)
 *   [izin...]   administrator, atau akun yang memegang salah satu izin Matrix Hak Akses
 *
 * `elevated: true` mewajibkan verifikasi ulang PIN Admin dalam 5 menit terakhir.
 */
const PURCHASE_READ = ['mat-b-daftar', 'mat-b-input', 'mat-b-hutang', 'mat-b-bayar', 'mat-b-retur', 'mat-l-beli'];
const SALES_READ = ['mat-p-daftar', 'mat-p-kasir', 'mat-p-piutang', 'mat-p-bayar', 'mat-p-retur', 'mat-l-jual', 'mat-d-omzet', 'mat-d-laba'];
const DEBT = ['mat-p-piutang', 'mat-p-bayar', 'mat-b-hutang', 'mat-b-bayar', 'mat-l-piutang', 'mat-l-kas'];

const ROUTES = [
  // Read-only primary DS analytics on current main; no bot/provider activation.
  ['GET', '/analytics/restock-forecast', 'admin'],
  ['GET', '/analytics/ai-overview', 'admin'],
  ['GET', '/ai-logs', 'admin'],
  ['GET', '/ai-logs/stats', 'admin'],
  // Publik
  ['GET', '/health', 'public'],
  ['POST', '/users/login', 'public'],
  ['POST', '/users/register', 'public'],
  ['GET', '/settings', 'public'], // Tanpa sesi hanya nama toko yang dikirim.
  ['GET', '/session', 'self'],
  ['POST', '/session/logout', 'self'],

  // RinaInsight (bridge memeriksa ulang peran admin/pemilik di database pada setiap permintaan)
  ['GET', '/rinainsight/session', 'self'],
  ['POST', '/rinainsight/logout', 'self'],
  ['*', '/market-intelligence/*', 'self'],

  // Sesi & aktivitas
  ['POST', '/activity-log', 'user'],
  ['GET', '/network/pairing-info', ['mat-p-antrean', 'mat-p-kasir']],

  // Pengguna & pengaturan
  ['GET', '/users', 'admin'],
  ['PUT', '/users/:id/status', 'admin'],
  ['PUT', '/users/:id/pin', 'admin'],
  ['DELETE', '/users/:id', 'admin'],
  ['POST', '/settings/verify-admin', 'user'],
  ['POST', '/settings/admin-security', 'admin'],
  ['POST', '/settings/matrix-perms', 'admin'],
  ['POST', '/settings/profile', ['mat-a-toko']],
  ['POST', '/settings/pos-options', ['mat-a-opsi']],

  // Master data
  ['GET', '/items', 'user'],
  ['GET', '/items/conversions/history', ['mat-s-pecah', 'mat-s-mutasi', 'mat-l-stok']],
  ['GET', '/items/:id', 'user'],
  ['POST', '/items/saldo-awal', ['mat-s-saldo']],
  ['POST', '/items/break-box', ['mat-s-pecah']],
  ['POST', '/items', ['mat-m-tambah']],
  ['POST', '/items/:id/duplicate', ['mat-m-tambah']],
  ['PUT', '/items/:id', ['mat-m-edit']],
  ['DELETE', '/items/:id', ['mat-m-hapus']],
  ['GET', '/customers', 'user'],
  ['POST', '/customers', ['mat-m-pelanggan']],
  ['PUT', '/customers/:id', ['mat-m-pelanggan']],
  ['DELETE', '/customers/:id', ['mat-m-pelanggan']],
  ['POST', '/customers/:id/duplicate', ['mat-m-pelanggan']],
  ['GET', '/suppliers', ['mat-m-supplier', ...PURCHASE_READ]],
  ['POST', '/suppliers', ['mat-m-supplier']],
  ['PUT', '/suppliers/:id', ['mat-m-supplier']],
  ['DELETE', '/suppliers/:id', ['mat-m-supplier']],
  ['POST', '/suppliers/:id/duplicate', ['mat-m-supplier']],
  ['GET', '/warehouses', 'user'],
  ['POST', '/warehouses', ['mat-m-gudang']],
  ['PUT', '/warehouses/:id', ['mat-m-gudang']],
  ['DELETE', '/warehouses/:id', ['mat-m-gudang']],
  ['POST', '/warehouses/transfer', ['mat-s-transfer']],
  ['GET', '/warehouses/transfers/history', ['mat-s-transfer', 'mat-s-lokasi', 'mat-s-mutasi', 'mat-l-stok']],

  // Penjualan
  ['GET', '/transactions', SALES_READ],
  ['GET', '/transactions/:invoiceNo', SALES_READ],
  ['POST', '/transactions', ['mat-p-kasir']],
  ['DELETE', '/transactions/:invoiceNo', ['mat-p-void']],
  ['GET', '/sales-orders/pending', ['mat-p-antrean']],
  ['POST', '/sales-orders/submit', ['mat-p-antrean']],
  ['DELETE', '/sales-orders/:invoice', ['mat-p-antrean', 'mat-p-kasir']],

  // Pembelian, hutang/piutang, retur, persediaan. Rute yang memuat dua jenis dokumen
  // (beli & jual) menyaring lagi per jenis di handler-nya.
  ['GET', '/operations/purchases', PURCHASE_READ],
  ['POST', '/operations/purchases', ['mat-b-input']],
  ['DELETE', '/operations/purchases/:invoiceNo', ['mat-b-hapus', 'mat-b-edit']],
  ['GET', '/operations/debt-payments', DEBT],
  ['POST', '/operations/debt-payments', ['mat-p-bayar', 'mat-b-bayar']],
  ['DELETE', '/operations/debt-payments/:id', ['mat-p-bayar-hapus', 'mat-b-bayar-hapus']],
  ['GET', '/operations/returns', [...SALES_READ, ...PURCHASE_READ]],
  ['POST', '/operations/returns', ['mat-p-retur', 'mat-b-retur']],
  ['DELETE', '/operations/returns/:returnNo', ['mat-p-retur-hapus', 'mat-b-retur-hapus']],
  ['GET', '/operations/stock-opnames', ['mat-s-opname', 'mat-s-mutasi', 'mat-l-stok']],
  ['POST', '/operations/stock-opnames', ['mat-s-opname']],
  ['GET', '/operations/stock-adjustments', ['mat-s-keluar-masuk', 'mat-s-mutasi', 'mat-l-keluar-masuk']],
  ['POST', '/operations/stock-adjustments', ['mat-s-keluar-masuk']],
  ['DELETE', '/operations/stock-adjustments/:id', ['mat-s-keluar-masuk-hapus']],
  ['GET', '/operations/cash-transfers', ['mat-d-mutasi', 'mat-l-kas']],
  ['POST', '/operations/cash-transfers', ['mat-d-mutasi']],
  ['DELETE', '/operations/cash-transfers/:id', ['mat-d-mutasi']],

  // Laporan
  ['GET', '/reports/financial-summary', ['mat-d-laba']],
  ['GET', '/reports/daily-sales', ['mat-d-omzet', 'mat-l-jual']],
  ['GET', '/reports/inventory-valuation', ['mat-m-hpp', 'mat-s-mutasi-nilai']],
  ['POST', '/reports/export-save', ['mat-l-ekspor']],

  // Jam kerja
  ['GET', '/shifts', ['mat-a-log']],
  ['POST', '/shifts/start', 'user'],
  ['POST', '/shifts/end', 'user'],
  ['DELETE', '/shifts', 'admin'],
  ['DELETE', '/shifts/:id', 'admin'],

  // Pengelola database: berkas berisi seluruh data toko, sehingga tidak dapat didelegasikan.
  ['GET', '/database/info', 'admin'],
  ['GET', '/database/backups', 'admin'],
  ['GET', '/database/export', 'admin'],
  ['DELETE', '/database/backups/:fileName', 'admin', { elevated: true }],
  ['DELETE', '/database/backups', 'admin', { elevated: true }],
  ['POST', '/database/restore', 'admin', { elevated: true }],
  ['POST', '/database/restore-file', 'admin', { elevated: true }],
  ['POST', '/database/create-new', 'admin', { elevated: true }],
  ['POST', '/database/wipe', 'admin', { elevated: true }],
];

// Sama dengan ALL_MATRIX_CHECKBOXES / *_DEFAULT_PERMS di frontend. Server-lah yang menentukan.
const DEFAULT_PERMISSIONS = {
  kasir: ['mat-m-lihat', 'mat-m-pelanggan', 'mat-p-kasir', 'mat-p-diskon', 'mat-p-drawer', 'mat-p-daftar', 'mat-p-reprint',
    'mat-p-antrean', 'mat-p-piutang', 'mat-p-bayar', 'mat-p-retur', 'mat-s-opname', 'mat-l-jual', 'mat-l-ekspor'],
  pencatat: ['mat-m-lihat', 'mat-m-pelanggan', 'mat-p-antrean'],
};
// Khusus administrator walau dicentang di Matrix (frontend juga mengunci keduanya).
const ADMIN_ONLY_PERMISSIONS = new Set(['mat-p-rugi', 'mat-b-harga']);

const isAdministrator = role => role === 'admin' || role === 'owner';

const compiled = ROUTES.map(([method, path, access, options = {}]) => ({
  method, path, access, ...options,
  // Bagian statis lebih diutamakan daripada parameter (/items/saldo-awal vs /items/:id).
  dynamic: (path.match(/[:*]/g) || []).length,
  pattern: new RegExp('^' + path.replace(/:[^/]+/g, '[^/]+').replace('/*', '/.+') + '/?$', 'i'),
})).sort((a, b) => a.dynamic - b.dynamic);

function findRoute(method, path) {
  const verb = method === 'HEAD' ? 'GET' : method;
  return compiled.find(route => (route.method === verb || route.method === '*') && route.pattern.test(path)) || null;
}

function permissionsFor(role, matrix = {}) {
  if (isAdministrator(role)) return null; // null = seluruh izin
  const key = role === 'pencatat' ? ['sales', 'pencatat'] : [role];
  const stored = key.map(name => matrix?.[name]).find(Array.isArray);
  return new Set((stored || DEFAULT_PERMISSIONS[role] || []).filter(name => !ADMIN_ONLY_PERMISSIONS.has(name)));
}

module.exports = { ROUTES, findRoute, permissionsFor, isAdministrator, DEFAULT_PERMISSIONS };
