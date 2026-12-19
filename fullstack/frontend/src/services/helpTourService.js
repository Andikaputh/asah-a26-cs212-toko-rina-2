/**
 * helpTourService.js
 * Modul mandiri (read-only) untuk:
 * 1. Penomoran ulang otomatis tab sidebar yang tampil (1, 2, 3...) sesuai Matriks Hak Akses (anti-bocor tab tersembunyi).
 * 2. Tur Panduan Awal (Onboarding Spotlight Tour) saat pertama kali install/masuk, menyorot tiap tab & sub-tab yang diizinkan.
 * 3. Pusat Bantuan (? Bantuan / Panduan) lengkap untuk seluruh 7 Tab & 32 Sub-Tab (patokan Admin) + Mode HP Pencatat,
 *    yang otomatis berkurang mengikuti Matriks Hak Akses role aktif.
 */

const HELP_MODULES_CATALOG = [
  {
    id: 'master',
    rtabId: 'rtab-master',
    prefix: 'mat-m-',
    icon: '📦',
    name: 'Master Data',
    subs: [
      { id: 'item', sbtnId: 'sbtn-m-item', perm: 'mat-m-lihat', label: 'Daftar Item', desc: 'Menampilkan seluruh daftar barang di toko lengkap dengan barcode, konversi multi-satuan, HPP, harga jual, dan stok terkini.', steps: ['Cari barang lewat nama atau scan barcode pada kolom pencarian.', 'Pilih baris item lalu gunakan tombol Edit, Duplikasi, atau Hapus di bagian atas.', 'Pantau kolom Sisa Stok Fisik dan Status (Tersedia / Menipis / Habis).'], tip: 'Gunakan kolom pencarian barcode untuk melacak item grosir maupun eceran dengan cepat.' },
      { id: 'form', sbtnId: 'sbtn-m-form', perm: 'mat-m-tambah', label: 'Input Item Baru', desc: 'Form tambah/edit barang dengan sistem satuan bertingkat tanpa batas (Bal → Dus → Renceng → Pcs) dan hitung harga otomatis.', steps: ['Isi nama produk, kategori, dan barcode utama di tab Umum.', 'Di tab Satuan & Multi-UOM, klik "Tambah Satuan di Atas" (otomatis menjadi Satuan 1) atau "Tambah Satuan di Bawah" tanpa batas.', 'Saat mengisi HPP satuan atas, HPP satuan bawah otomatis dihitung proporsional.', 'Klik Simpan Item (F7) atau Simpan & Buat Baru (F8).'], tip: 'Saat mengedit item lama, Anda dapat menambah satuan baru tanpa menghapus satuan yang sudah ada.' },
      { id: 'satuan', sbtnId: 'sbtn-m-satuan', perm: 'mat-m-satuan', label: 'Satuan & UOM', desc: 'Mengelola daftar master satuan kemasan toko seperti BAL, DUS, KARTON, RENCENG, PACK, KG, dan PCS.', steps: ['Tambahkan satuan baru jika toko menjual kemasan khusus (misal SLOP, LUSIN, KARUNG).', 'Satuan yang terdaftar di sini otomatis tersedia sebagai pilihan cepat di Form Input Item.'], tip: 'Gunakan singkatan singkat dan konsisten agar cetakan struk thermal tetap rapi.' },
      { id: 'gudang', sbtnId: 'sbtn-m-gudang', perm: 'mat-m-gudang', label: 'Gudang & Rak', desc: 'Mengatur daftar lokasi penyimpanan fisik barang (misal Gudang Utama, Toko Depan, Rak A, Rak B).', steps: ['Tambahkan lokasi gudang atau rak display baru.', 'Lokasi ini dipakai pada pembelian barang masuk, transfer antar gudang, dan pantauan lokasi stok.'], tip: 'Pisahkan Gudang Belakang dan Rak Display agar mudah memantau stok isi ulang.' },
      { id: 'pelanggan', sbtnId: 'sbtn-m-pelanggan', perm: 'mat-m-pelanggan', label: 'Pelanggan', desc: 'Database pembeli tetap / warung grosir lengkap dengan tipe harga grosir dan riwayat piutang.', steps: ['Daftarkan pelanggan yang sering berbelanja grosir atau bertempo (bon).', 'Tetapkan level harga (Eceran / Grosir) agar harga otomatis menyesuaikan saat dipilih di kasir.'], tip: 'Pelanggan terdaftar otomatis muncul di monitoring Piutang Beredar & Cicilan.' },
      { id: 'supplier', sbtnId: 'sbtn-m-supplier', perm: 'mat-m-supplier', label: 'Supplier', desc: 'Database distributor / agen pemasok barang beserta kontak sales dan termin pembayaran.', steps: ['Tambahkan nama distributor agar bisa dipilih saat input Faktur Pembelian.', 'Catat kontak sales dan termin standar untuk memantau jatuh tempo hutang.'], tip: 'Memudahkan pelacakan riwayat belanja dan hutang per distributor.' }
    ]
  },
  {
    id: 'pembelian',
    rtabId: 'rtab-pembelian',
    prefix: 'mat-b-',
    icon: '🚚',
    name: 'Pembelian',
    subs: [
      { id: 'form', sbtnId: 'sbtn-b-form', perm: 'mat-b-input', label: 'Faktur Pembelian', desc: 'Mencatat barang masuk dari supplier sekaligus menambah stok gudang dan memperbarui HPP secara otomatis.', steps: ['Pilih Tanggal Faktur, Supplier, dan Gudang Tujuan.', 'Masukkan barang, Qty, Satuan beli (misal DUS), dan Harga Beli (HPP).', 'Pilih metode bayar Tunai, Transfer, atau Tempo (isi DP jika bayar sebagian), lalu Simpan.'], tip: 'Stok gudang langsung bertambah begitu faktur pembelian disimpan.' },
      { id: 'daftar', sbtnId: 'sbtn-b-daftar', perm: 'mat-b-daftar', label: 'Daftar Pembelian', desc: 'Arsip seluruh nota pembelian dari supplier, baik yang lunas maupun masih dicicil.', steps: ['Filter berdasarkan periode tanggal, status, atau nama supplier.', 'Pilih baris faktur untuk melihat detail, mengedit, atau menghapus faktur.'], tip: 'Gunakan pencarian nomor faktur (BL-...) untuk melacak nota lama dengan cepat.' },
      { id: 'bayar', sbtnId: 'sbtn-b-bayar', perm: 'mat-b-bayar', label: 'Pembayaran Hutang', desc: 'Mencatat pelunasan atau cicilan hutang toko ke supplier.', steps: ['Lihat daftar supplier belum lunas di kotak monitoring atas.', 'Klik tombol cepat "Bayar" — pembayaran langsung dialokasikan ke faktur riil sehingga status otomatis berubah menjadi LUNAS.'], tip: 'Semua bukti bayar hutang otomatis tercatat di Laporan Pembayaran Hutang.' },
      { id: 'hutang', sbtnId: 'sbtn-b-hutang', perm: 'mat-b-hutang', label: 'Status Hutang', desc: 'Daftar ringkas seluruh faktur pembelian bertempo yang belum lunas beserta tanggal jatuh temponya.', steps: ['Pantau kolom Sisa Hutang dan Jatuh Tempo agar tidak terlambat bayar ke distributor.', 'Klik Bayar langsung pada faktur yang ingin dilunasi.'], tip: 'Faktur yang sudah lunas otomatis keluar dari daftar belum lunas.' },
      { id: 'retur', sbtnId: 'sbtn-b-retur', perm: 'mat-b-retur', label: 'Retur Pembelian', desc: 'Mencatat pengembalian barang rusak / kedaluwarsa ke supplier.', steps: ['Pilih nomor faktur pembelian asal dan barang yang diretur.', 'Stok di gudang otomatis berkurang dan nilai retur otomatis memotong sisa hutang supplier.'], tip: 'Sertakan catatan alasan retur untuk memudahkan audit stok.' }
    ]
  },
  {
    id: 'penjualan',
    rtabId: 'rtab-penjualan',
    prefix: 'mat-p-',
    icon: '🛒',
    name: 'Penjualan',
    subs: [
      { id: 'kasir', sbtnId: 'sbtn-p-kasir', perm: 'mat-p-kasir', label: 'Layar Transaksi (Kasir)', desc: 'Layar utama kasir untuk melayani pembeli eceran & grosir dengan scan barcode, multi-satuan, dan cetak struk thermal.', steps: ['Scan barcode atau ketik nama barang lalu tekan Enter untuk memasukkan ke keranjang.', 'Pilih satuan jual (DUS / RENCENG / PCS) dan atur Qty sesuai pesanan.', 'Pilih Pelanggan (Umum atau Grosir).', 'Tekan F8 (Bayar) untuk Tunai, Transfer, atau Tempo (Bon), lalu cetak struk.'], tip: 'Pintasan cepat: F2 Cari Item, F4 Ubah Satuan, F6 Diskon, F7 Tahan Nota, F8 Bayar.' },
      { id: 'daftar', sbtnId: 'sbtn-p-daftar', perm: 'mat-p-daftar', label: 'Daftar Faktur Penjualan', desc: 'Riwayat seluruh transaksi penjualan lengkap dengan status Lunas/Tempo dan cetak ulang struk.', steps: ['Filter berdasarkan tanggal atau cari nomor nota (JL-...).', 'Cetak ulang struk belanja jika pembeli meminta salinan nota.'], tip: 'Status nota Tempo otomatis berubah menjadi LUNAS setelah dibayar di menu Bayar Piutang.' },
      { id: 'antrean', sbtnId: 'sbtn-p-antrean', perm: 'mat-p-antrean', label: 'Antrean Nota Sales', desc: 'Menampung daftar pesanan yang dikirim dari HP Pencatat (Sales) via Hotspot Lokal tanpa internet.', steps: ['Pastikan Hotspot Tablet Admin aktif dan HP Pencatat sudah scan QR Pairing.', 'Klik "Tarik ke Kasir" pada pesanan masuk untuk langsung memproses pembayaran tanpa ketik ulang.'], tip: 'Sangat mempercepat antrean saat toko ramai: pencatat input di lorong, kasir tinggal terima pembayaran.' },
      { id: 'bayar', sbtnId: 'sbtn-p-bayar', perm: 'mat-p-bayar', label: 'Pembayaran Piutang', desc: 'Mencatat penerimaan cicilan atau pelunasan bon/piutang dari pelanggan.', steps: ['Lihat pelanggan yang masih punya bon di panel monitoring atas.', 'Klik tombol cepat "Terima" — pembayaran langsung dialokasikan ke nomor faktur riil dan mengubah status menjadi LUNAS.'], tip: 'Tanggal pembayaran bisa disesuaikan jika pencatatan dilakukan menyusul.' },
      { id: 'piutang', sbtnId: 'sbtn-p-piutang', perm: 'mat-p-piutang', label: 'Status Piutang', desc: 'Memantau seluruh nota penjualan tempo pelanggan yang masih memiliki sisa tagihan.', steps: ['Cek sisa bon tiap pelanggan sebelum memberikan transaksi bon baru.', 'Data sinkron 100% dengan Laporan Piutang Beredar & Cicilan.'], tip: 'Membantu penagihan piutang pelanggan secara tertib.' },
      { id: 'retur', sbtnId: 'sbtn-p-retur', perm: 'mat-p-retur', label: 'Retur Penjualan', desc: 'Mencatat pengembalian barang dari pembeli (misal salah beli atau kemasan rusak).', steps: ['Pilih nomor faktur penjualan asal dan barang yang dikembalikan.', 'Stok barang otomatis kembali bertambah ke gudang dan memotong piutang atau kas.'], tip: 'Retur pada nota tempo otomatis memotong sisa bon pelanggan tersebut.' }
    ]
  },
  {
    id: 'persediaan',
    rtabId: 'rtab-persediaan',
    prefix: 'mat-s-',
    icon: '🔄',
    name: 'Persediaan',
    subs: [
      { id: 'saldo-awal', sbtnId: 'sbtn-s-saldo-awal', perm: 'mat-s-saldo', label: 'Saldo Awal Item', desc: 'Mengisi stok awal barang saat pertama kali memakai aplikasi F.OS 26.', steps: ['Pilih barang yang sudah tersedia fisiknya di toko.', 'Masukkan jumlah stok awal per satuan dan lokasi gudangnya, lalu simpan.'], tip: 'Cukup dilakukan sekali di awal penggunaan aplikasi atau saat input item lama.' },
      { id: 'lokasi', sbtnId: 'sbtn-s-lokasi', perm: 'mat-s-lokasi', label: 'Lokasi Item', desc: 'Melihat posisi stok setiap barang di masing-masing gudang dan rak toko.', steps: ['Cari nama barang untuk melihat sebaran qty antara Gudang Utama dan Rak Display Depan.'], tip: 'Membantu karyawan mengetahui posisi rak barang tanpa harus keliling mencari.' },
      { id: 'transfer', sbtnId: 'sbtn-s-transfer', perm: 'mat-s-transfer', label: 'Transfer Antar Gudang', desc: 'Memindahkan stok fisik antar lokasi (misal Gudang Utama → Rak Display Depan).', steps: ['Pilih Tanggal Transaksi dan barang — lokasi asal & qty tersedia otomatis terdeteksi sesuai posisi riil.', 'Pilih lokasi tujuan, isi jumlah pindah, lalu Simpan.'], tip: 'Tanggal pilihan langsung tercatat akurat di Laporan Pindah Antar Gudang.' },
      { id: 'mutasi-nilai', sbtnId: 'sbtn-s-mutasi-nilai', perm: 'mat-s-mutasi-nilai', label: 'Nilai & Mutasi Item', desc: 'Melihat total nilai aset persediaan toko (Qty × HPP) beserta rincian masuk, keluar, dan retur.', steps: ['Pantau total valuasi modal barang toko secara real-time.', 'Gunakan status perputaran untuk mengecek barang laris vs barang menipis.'], tip: 'Sangat membantu menghitung total aset barang setiap akhir bulan.' },
      { id: 'pecah', sbtnId: 'sbtn-s-pecah', perm: 'mat-s-pecah', label: 'Pecah / Gabung Satuan', desc: 'Mengonversi stok kemasan besar ke kecil (Pecah / KV: Dus → Renceng) atau kecil ke besar (Gabung / GB: Renceng → Dus).', steps: ['Pilih Tanggal Konversi dan Arah Konversi: "Pecah ke Bawah" atau "Gabung ke Atas".', 'Pilih barang sumber & masukkan jumlah, cek simulasi hasil stok, lalu klik Proses.'], tip: 'Mode Gabung (GB) mencatat satuan kecil berkurang dan satuan besar bertambah di laporan persediaan.' },
      { id: 'opname', sbtnId: 'sbtn-s-opname', perm: 'mat-s-opname', label: 'Stok Opname', desc: 'Menyamakan stok di aplikasi dengan hasil hitungan fisik nyata di gudang/rak.', steps: ['Hitung fisik barang di toko, lalu masukkan angka fisik sebenarnya di kolom Stok Fisik.', 'Sistem otomatis menghitung selisih (lebih/kurang) dan menyesuaikan saldo stok.'], tip: 'Lakukan stok opname berkala untuk mencegah selisih/kebocoran stok.' },
      { id: 'mutasi', sbtnId: 'sbtn-s-mutasi', perm: 'mat-s-mutasi', label: 'Log Mutasi Stok', desc: 'Catatan kartu stok kronologis setiap penambahan & pengurangan stok dari semua transaksi.', steps: ['Filter barang dan rentang tanggal untuk melacak setiap bukti (JL, BL, TRF, KV, GB).'], tip: 'Cocok untuk menelusuri penyebab jika ada stok yang terasa tidak cocok.' },
      { id: 'keluar-masuk', sbtnId: 'sbtn-s-keluar-masuk', perm: 'mat-s-keluar-masuk', label: 'Item Masuk / Keluar', desc: 'Mencatat barang masuk/keluar non-transaksi (pemakaian sendiri, sampel, barang hilang/rusak).', steps: ['Pilih Barang Masuk (+) atau Barang Keluar (-), masukkan item, qty, dan keterangan alasan.'], tip: 'Menjaga akurasi stok untuk barang yang dipakai operasional toko.' }
    ]
  },
  {
    id: 'dashboard',
    rtabId: 'rtab-dashboard',
    prefix: 'mat-d-',
    icon: '📊',
    name: 'Laba Rugi',
    subs: [
      { id: 'overview', sbtnId: 'sbtn-d-overview', perm: 'mat-d-omzet', label: 'Ringkasan Laba Rugi', desc: 'Menampilkan Omzet Penjualan, Laba Kotor (Penjualan - HPP), Piutang Beredar, dan Grafik tren penjualan.', steps: ['Pilih rentang periode (Hari Ini, 7 Hari, Bulan Ini) untuk melihat performa keuntungan toko.'], tip: 'Pantau produk terlaris untuk persiapan belanja stok berikutnya.' },
      { id: 'kas-mutasi', sbtnId: 'sbtn-d-kas-mutasi', perm: 'mat-d-mutasi', label: 'Mutasi Kas & Bank', desc: 'Melacak seluruh arus uang masuk & keluar di Kas Laci Kasir maupun Rekening Bank toko.', steps: ['Cocokkan uang tunai fisik di laci dengan saldo Kas Laci saat tutup toko.', 'Catat biaya operasional atau setoran bank di menu ini.'], tip: 'Mempermudah rekonsiliasi uang kas setiap pergantian shift.' }
    ]
  },
  {
    id: 'laporan',
    rtabId: 'rtab-laporan',
    prefix: 'mat-l-',
    icon: '📑',
    name: 'Laporan',
    subs: [
      { id: 'main', sbtnId: null, perm: null, label: 'Pusat Modul Laporan', desc: 'Kumpulan seluruh laporan siap cetak A4/PDF/Excel/CSV: Penjualan, Pembelian, Persediaan, Master Data, dan Kas & Bank.', steps: ['Pilih kategori & jenis laporan di panel kiri (atau lewat dropdown atas).', 'Atur Filter Periode Tanggal lalu klik Tampilkan.', 'Klik Cetak, PDF, Excel, atau CSV untuk mencetak atau menyimpan dokumen.'], tip: 'Panel kiri (daftar kategori) dan panel kanan (preview laporan) masing-masing bisa di-scroll terpisah.' }
    ]
  },
  {
    id: 'admin-sys',
    rtabId: 'rtab-admin-sys',
    prefix: 'mat-a-',
    icon: '⚙️',
    name: 'Pengaturan',
    subs: [
      { id: 'user', sbtnId: 'sbtn-a-user', perm: 'mat-a-user', label: 'User & Hak Akses', desc: 'Mengelola akun karyawan (Admin, Kasir, Pencatat) serta membuka/menyembunyikan tab & sub-tab lewat Matriks Hak Akses.', steps: ['Setujui pendaftaran karyawan baru pada daftar pending.', 'Atur centang pada Matriks Hak Akses — sidebar, nomor urut tab, tur awal, dan Pusat Bantuan karyawan otomatis mengikuti izin ini!'], tip: 'Lindungi fitur penting seperti Laba Rugi, Ubah Harga Kasir, dan Hapus Pembayaran.' },
      { id: 'toko', sbtnId: 'sbtn-a-toko', perm: 'mat-a-toko', label: 'Profil Toko', desc: 'Mengatur Nama Toko, Alamat, Telepon, dan pesan footer yang tercetak pada struk belanja & laporan.', steps: ['Ubah informasi toko lalu klik Simpan — langsung berubah pada header laporan & struk.'], tip: 'Tambahkan ucapan terima kasih atau keterangan retur di footer struk.' },
      { id: 'pos-opt', sbtnId: 'sbtn-a-pos-opt', perm: 'mat-a-opsi', label: 'Opsi Kasir & Printer', desc: 'Pengaturan printer thermal (58mm/80mm via USB OTG atau Bluetooth), cetak otomatis, dan kebijakan stok minus.', steps: ['Pilih koneksi printer thermal yang dipakai lalu lakukan Tes Cetak.', 'Atur apakah kasir dibolehkan menjual saat stok 0.'], tip: 'Aktifkan blokir stok minus untuk mencegah kesalahan penjualan barang kosong.' },
      { id: 'log', sbtnId: 'sbtn-a-log', perm: 'mat-a-log', label: 'Log Jam Kerja', desc: 'Riwayat jam buka/tutup shift dan ringkasan setoran tunai tiap kasir.', steps: ['Pantau log shift harian setiap kali pergantian kasir.'], tip: 'Membantu transparansi serah terima uang laci.' },
      { id: 'backup', sbtnId: 'sbtn-a-backup', perm: 'mat-a-backup', label: 'Backup & Restore DB', desc: 'Mencadangkan (Backup) & memulihkan (Restore) file database SQLite toko (pos_tokorina2.sqlite).', steps: ['Klik Backup DB setiap hari sebelum tutup toko untuk menyimpan salinan .sqlite.', 'Gunakan Restore DB bila pindah ke perangkat tablet baru.'], tip: 'File database lama 100% kompatibel saat aplikasi diperbarui ke versi baru.' }
    ]
  }
];

const PENCATAT_HELP_ITEMS = [
  { id: 'ph-qr', target: '#pencatat-wifi-status', icon: '📶', label: '1. Koneksi Hotspot & Scan QR Kasir', desc: 'Menyambungkan HP Pencatat ke Tablet Kasir Utama secara 100% offline lewat Hotspot Lokal tanpa kuota internet.', steps: ['Sambungkan Wi-Fi HP ini ke Hotspot Tablet Kasir.', 'Tekan tombol "Scan QR / Sambung ke Kasir" lalu arahkan kamera ke QR Code di Tablet Kasir.', 'Pastikan status berubah menjadi hijau "Terhubung".'], tip: 'Hotspot tanpa internet 100% diizinkan — tidak perlu kuota data.' },
  { id: 'ph-catat', target: '#role-view-pencatat input', icon: '📝', label: '2. Catat Pesanan Pembeli', desc: 'Mencari barang di lorong toko, memilih satuan (DUS / RENCENG / PCS), dan mencatat jumlah pesanan pembeli.', steps: ['Pilih atau ketik nama pelanggan/warung.', 'Cari barang lewat kolom pencarian atau scan barcode.', 'Pilih satuan dan jumlah Qty yang dipesan pembeli.'], tip: 'Stok yang tampil langsung terhubung real-time dengan Tablet Kasir.' },
  { id: 'ph-kirim', target: '#role-view-pencatat', icon: '🚀', label: '3. Kirim Nota ke Antrean Kasir', desc: 'Mengirim daftar pesanan yang sudah dicatat langsung ke menu Antrean Sales di Tablet Kasir.', steps: ['Periksa kembali rincian item & total pesanan.', 'Tekan tombol Kirim ke Kasir — nota langsung muncul di layar Tablet Kasir untuk dibayar pembeli.'], tip: 'Mempercepat antrean saat toko ramai tanpa kasir harus mengetik ulang.' }
];

let helpState = {
  initialized: false,
  tourIdx: -1,
  tourSteps: [],
  selectedHelpKey: ''
};

function getCurrentRole() {
  try {
    if (window.appState && window.appState.role) return String(window.appState.role).toLowerCase();
  } catch (_) {}
  const pencatatEl = document.getElementById('role-view-pencatat');
  if (pencatatEl && !pencatatEl.classList.contains('hidden')) return 'pencatat';
  return 'admin';
}

function getEffectivePerms(role) {
  if (role === 'admin') return null; // null = semua izin aktif
  const altKey = role === 'pencatat' ? 'sales' : (role === 'sales' ? 'pencatat' : null);
  try {
    if (window.cachedMatrixPerms) {
      if (Array.isArray(window.cachedMatrixPerms[role])) return window.cachedMatrixPerms[role];
      if (altKey && Array.isArray(window.cachedMatrixPerms[altKey])) return window.cachedMatrixPerms[altKey];
    }
    const raw = localStorage.getItem('pos_matrix_perms_' + role) || (altKey ? localStorage.getItem('pos_matrix_perms_' + altKey) : null);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (_) {}
  return null; // fallback ke cek visibilitas DOM
}

/**
 * Mengembalikan modul & sub-tab yang diizinkan untuk role aktif,
 * dengan penomoran urut dinamis mulai dari 1 (1., 2., 3...) agar tab tersembunyi tidak ketahuan!
 */
function getAllowedHelpModules(role) {
  const perms = getEffectivePerms(role);
  const filtered = [];

  HELP_MODULES_CATALOG.forEach(mod => {
    const rtabBtn = document.getElementById(mod.rtabId);
    const domVisible = rtabBtn ? (!rtabBtn.classList.contains('hidden') && rtabBtn.style.display !== 'none') : true;

    let modAllowed = role === 'admin';
    if (!modAllowed) {
      if (Array.isArray(perms)) {
        modAllowed = perms.some(p => p.startsWith(mod.prefix)) && domVisible;
      } else {
        modAllowed = domVisible;
      }
    }
    if (!modAllowed) return;

    const allowedSubs = mod.subs.filter(sub => {
      if (role === 'admin' || !sub.perm) return true;
      if (Array.isArray(perms)) return perms.includes(sub.perm);
      if (sub.sbtnId) {
        const sb = document.getElementById(sub.sbtnId);
        if (sb) return !sb.classList.contains('hidden') && sb.style.display !== 'none';
      }
      return true;
    });

    if (allowedSubs.length > 0) {
      filtered.push({
        ...mod,
        subs: allowedSubs
      });
    }
  });

  return filtered.map((m, idx) => ({
    ...m,
    displayNum: idx + 1,
    displayLabel: `${idx + 1}. ${m.name}`
  }));
}

/**
 * Urutkan ulang nomor tab di sidebar kiri (1., 2., 3...) hanya untuk tab yang tampil!
 * Contoh: jika Master & Pembelian disembunyikan untuk Kasir, Penjualan tampil sebagai "1. Penjualan" (bukan "3. Penjualan").
 */
export function renumberVisibleRibbonTabs() {
  const radarBtn = document.getElementById('rtab-radar-pasar');
  const radarVisible = radarBtn && !radarBtn.classList.contains('hidden') && radarBtn.style.display !== 'none';
  let num = radarVisible ? 2 : 1;
  HELP_MODULES_CATALOG.forEach(mod => {
    const btn = document.getElementById(mod.rtabId);
    if (!btn) return;
    const isHidden = btn.classList.contains('hidden') || btn.style.display === 'none';
    if (isHidden) return;
    const labelSpan = btn.querySelector('.sidebar-label');
    const newText = `${num}. ${mod.name}`;
    if (labelSpan) labelSpan.textContent = newText;
    btn.setAttribute('title', newText);
    num++;
  });
}

function ensureHelpDomInjected() {
  if (document.getElementById('fpos-help-modal')) return;

  const style = document.createElement('style');
  style.id = 'fpos-help-tour-styles';
  style.textContent = `
    .fpos-tour-highlight {
      position: relative !important;
      z-index: 99982 !important;
      box-shadow: 0 0 0 3px #38bdf8, 0 0 0 9999px rgba(2, 6, 23, 0.72) !important;
      border-radius: 8px !important;
    }
    html[data-theme="light"] #fpos-help-modal-card,
    html[data-theme="light"] #fpos-tour-popover {
      background-color: #ffffff !important;
      color: #0f172a !important;
      border-color: #cbd5e1 !important;
    }
    html[data-theme="light"] #fpos-help-modal-card .help-soft-box,
    html[data-theme="light"] #fpos-tour-popover .help-soft-box {
      background-color: #f8fafc !important;
      border-color: #e2e8f0 !important;
      color: #334155 !important;
    }
    html[data-theme="light"] #fpos-help-modal-card .text-white,
    html[data-theme="light"] #fpos-tour-popover .text-white {
      color: #0f172a !important;
    }
    html[data-theme="light"] #fpos-help-modal-card .bg-sky-600.text-white,
    html[data-theme="light"] #fpos-tour-popover .bg-sky-600.text-white {
      color: #ffffff !important;
    }
    html[data-theme="light"] #fpos-help-modal-card .text-slate-300,
    html[data-theme="light"] #fpos-help-modal-card .text-slate-400,
    html[data-theme="light"] #fpos-tour-popover .text-slate-300 {
      color: #475569 !important;
    }
  `;
  document.head.appendChild(style);

  const wrapper = document.createElement('div');
  wrapper.id = 'fpos-help-root';
  wrapper.innerHTML = `
    <!-- BACKDROP & POPOVER TUR PANDUAN AWAL (SPOTLIGHT TOUR) -->
    <div id="fpos-tour-backdrop" class="hidden fixed inset-0 z-[99980]" style="background: rgba(2,6,23,0.72);"></div>
    <div id="fpos-tour-popover" class="hidden fixed z-[99985] w-[370px] max-w-[92vw] bg-slate-900 border-2 border-sky-500 rounded-2xl p-4 shadow-2xl space-y-3 text-xs text-slate-100 select-none">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1.5">
          <span id="fpos-tour-step-badge" class="px-2 py-0.5 rounded bg-sky-500/20 text-sky-400 font-bold text-[10px]"></span>
          <span id="fpos-tour-group-badge" class="help-soft-box px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300 font-semibold text-[10px]"></span>
        </div>
        <button type="button" onclick="window.closeHelpTour()" class="text-slate-400 hover:text-white font-bold text-[11px] cursor-pointer">Lewati ×</button>
      </div>
      <div>
        <h3 id="fpos-tour-title" class="text-sm font-black text-white"></h3>
        <p id="fpos-tour-desc" class="text-slate-300 mt-1 leading-relaxed"></p>
        <div id="fpos-tour-tip" class="hidden mt-2 p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[11px] leading-relaxed"></div>
      </div>
      <div class="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
        <div id="fpos-tour-progress" class="h-full bg-sky-500 transition-all duration-200" style="width: 10%"></div>
      </div>
      <div class="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
        <button type="button" id="fpos-tour-skip-mod" onclick="window.skipHelpTourModule()" class="hidden text-[11px] text-amber-400 hover:underline font-bold cursor-pointer">Lompat Tab »</button>
        <label id="fpos-tour-dont-show-wrap" class="inline-flex items-center gap-1.5 text-[10px] text-slate-400 cursor-pointer">
          <input type="checkbox" id="fpos-tour-dont-show" checked class="accent-sky-500" /> Jangan tampilkan lagi
        </label>
        <div class="flex items-center gap-1.5 ml-auto">
          <button type="button" id="fpos-tour-prev" onclick="window.prevHelpTourStep()" class="help-soft-box px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-200 font-semibold cursor-pointer">Kembali</button>
          <button type="button" id="fpos-tour-next" onclick="window.nextHelpTourStep()" class="px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer">Lanjut →</button>
        </div>
      </div>
    </div>

    <!-- MODAL PUSAT BANTUAN & PANDUAN FITUR -->
    <div id="fpos-help-modal" class="hidden fixed inset-0 z-[99988] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 select-none">
      <div id="fpos-help-modal-card" class="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-4xl h-[86vh] max-h-[640px] shadow-2xl flex flex-col overflow-hidden text-slate-100">
        <div class="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div class="flex items-center gap-2.5">
            <span class="w-7 h-7 rounded-lg bg-sky-600 text-white font-black text-sm flex items-center justify-center">?</span>
            <div>
              <h2 class="text-sm font-black text-white leading-tight">Pusat Bantuan &amp; Panduan Fitur F.OS 26</h2>
              <p id="fpos-help-subtitle" class="text-[11px] text-slate-400"></p>
            </div>
          </div>
          <div class="flex items-center gap-2">
            <button type="button" onclick="window.closeHelpCenter(); window.startHelpTour(0);" class="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer">
              ▶ Ulangi Tur Awal
            </button>
            <button type="button" onclick="window.closeHelpCenter()" class="help-soft-box px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-200 text-xs font-bold cursor-pointer">
              Tutup ×
            </button>
          </div>
        </div>

        <div class="flex-1 flex flex-col sm:flex-row min-h-0 overflow-hidden">
          <div class="help-soft-box sm:w-64 max-h-44 sm:max-h-none border-b sm:border-b-0 sm:border-r border-slate-800 bg-slate-950 p-2.5 flex flex-col gap-2 shrink-0 overflow-y-auto">
            <input type="text" id="fpos-help-search" oninput="window.renderHelpCenterSidebar()" placeholder="🔍 Cari fitur / sub-menu..." class="help-soft-box w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-500" />
            <div id="fpos-help-tree" class="space-y-1.5 text-xs"></div>
          </div>
          <div id="fpos-help-detail" class="flex-1 p-4 sm:p-5 overflow-y-auto space-y-4 text-xs"></div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(wrapper);
}

/* ============================================================================
   SPOTLIGHT ONBOARDING TOUR
============================================================================ */
function clearTourHighlights() {
  document.querySelectorAll('.fpos-tour-highlight').forEach(el => el.classList.remove('fpos-tour-highlight'));
}

function buildTourStepsForActiveRole() {
  const role = getCurrentRole();
  const userName = (window.appState && window.appState.currentUser && window.appState.currentUser.nama) || (role === 'admin' ? 'Admin' : role === 'pencatat' ? 'Pencatat' : 'Kasir');

  if (role === 'pencatat') {
    const steps = [
      { target: null, group: 'Pembukaan', title: `Selamat Datang, ${userName}!`, desc: 'Mari kenali cara cepat mencatat pesanan pembeli di lorong toko dan mengirimkannya ke meja kasir.', tip: null, pos: 'center' }
    ];
    PENCATAT_HELP_ITEMS.forEach((f, idx) => {
      steps.push({ target: f.target, group: `Panduan ${idx + 1}/${PENCATAT_HELP_ITEMS.length}`, title: f.label, desc: f.desc, tip: f.tip, pos: 'bottom' });
    });
    steps.push({ target: '#btn-pencatat-help', group: 'Selesai', title: 'Tombol Bantuan (?)', desc: 'Klik tombol "? Bantuan" di pojok kanan atas kapan saja jika lupa cara mencatat pesanan atau menghubungkan QR Pairing.', tip: 'Anda sudah siap menggunakan F.OS 26!', pos: 'bottom' });
    return steps;
  }

  renumberVisibleRibbonTabs();
  const mods = getAllowedHelpModules(role);
  const totalSubs = mods.reduce((a, m) => a + m.subs.length, 0);

  const steps = [
    {
      target: null,
      group: 'Pembukaan',
      title: `Selamat Datang di F.OS 26, ${userName}!`,
      desc: `Mari kenali ${mods.length} menu utama (${totalSubs} fitur) yang tersedia untuk membantu pekerjaan toko Anda sehari-hari.`,
      tip: 'Klik Lanjut untuk melihat fungsi tiap menu & sub-menunya satu per satu.',
      pos: 'center'
    }
  ];

  mods.forEach(m => {
    steps.push({
      target: '#' + m.rtabId,
      switchRibbon: m.id,
      modId: m.id,
      group: 'Menu Utama',
      title: `${m.icon} ${m.displayLabel}`,
      desc: `Berisi ${m.subs.length} sub-menu: ${m.subs.map(s => s.label).join(', ')}. Klik Lanjut untuk penjelasan fungsi tiap sub-menunya.`,
      tip: null,
      pos: 'right'
    });

    m.subs.forEach((s, idx) => {
      steps.push({
        target: s.sbtnId ? '#' + s.sbtnId : '#subtoolbar-container',
        switchRibbon: m.id,
        modId: m.id,
        group: `${m.displayLabel} (${idx + 1}/${m.subs.length})`,
        title: s.label,
        desc: s.desc,
        tip: s.tip,
        pos: 'bottom'
      });
    });
  });

  steps.push({
    target: '#btn-sidebar-help',
    group: 'Selesai',
    title: 'Lupa Cara Pakai? Klik Bantuan (?) di Sini!',
    desc: 'Kapan saja lupa fungsi salah satu menu di atas, klik tombol "? Bantuan / Panduan" di bawah sidebar kiri ini (atau tekan F1) untuk membuka panduan lengkap atau mengulang tur ini.',
    tip: 'Tur awal selesai! Selamat bekerja.',
    pos: 'right-bottom'
  });

  return steps;
}

function positionTourPopover(step) {
  const backdrop = document.getElementById('fpos-tour-backdrop');
  const pop = document.getElementById('fpos-tour-popover');
  if (!backdrop || !pop) return;

  pop.style.top = '';
  pop.style.left = '';
  pop.style.bottom = '';
  pop.style.right = '';
  pop.style.transform = '';

  if (!step.target) {
    backdrop.style.background = 'rgba(2, 6, 23, 0.72)';
    pop.style.top = '50%';
    pop.style.left = '50%';
    pop.style.transform = 'translate(-50%, -50%)';
    return;
  }

  const el = document.querySelector(step.target);
  if (!el || el.offsetParent === null) {
    backdrop.style.background = 'rgba(2, 6, 23, 0.72)';
    pop.style.top = '50%';
    pop.style.left = '50%';
    pop.style.transform = 'translate(-50%, -50%)';
    return;
  }

  backdrop.style.background = 'transparent';
  try { el.scrollIntoView({ behavior: 'instant', inline: 'center', block: 'nearest' }); } catch (_) {}
  el.classList.add('fpos-tour-highlight');

  const r = el.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const popW = Math.min(370, vw - 24);

  if (step.pos === 'right') {
    pop.style.left = Math.min(vw - popW - 12, r.right + 14) + 'px';
    pop.style.top = Math.min(vh - 250, Math.max(12, r.top)) + 'px';
  } else if (step.pos === 'right-bottom') {
    pop.style.left = Math.min(vw - popW - 12, r.right + 14) + 'px';
    pop.style.bottom = Math.max(12, vh - r.bottom) + 'px';
  } else {
    pop.style.left = Math.min(vw - popW - 12, Math.max(12, r.left)) + 'px';
    pop.style.top = Math.min(vh - 250, r.bottom + 12) + 'px';
  }
}

function renderActiveTourStep() {
  clearTourHighlights();
  const step = helpState.tourSteps[helpState.tourIdx];
  if (!step) { closeHelpTour(); return; }

  // Buka ribbon terkait agar tombol sub-tab ada di DOM saat disorot
  if (step.switchRibbon && typeof window.switchRibbonTab === 'function') {
    try { window.switchRibbonTab(step.switchRibbon); } catch (_) {}
  }

  const backdrop = document.getElementById('fpos-tour-backdrop');
  const pop = document.getElementById('fpos-tour-popover');
  backdrop.classList.remove('hidden');
  pop.classList.remove('hidden');

  document.getElementById('fpos-tour-step-badge').textContent = `LANGKAH ${helpState.tourIdx + 1} / ${helpState.tourSteps.length}`;
  document.getElementById('fpos-tour-group-badge').textContent = step.group || '';
  document.getElementById('fpos-tour-title').textContent = step.title;
  document.getElementById('fpos-tour-desc').textContent = step.desc;

  const tipEl = document.getElementById('fpos-tour-tip');
  if (step.tip) { tipEl.textContent = '💡 ' + step.tip; tipEl.classList.remove('hidden'); }
  else { tipEl.classList.add('hidden'); }

  const pct = Math.round(((helpState.tourIdx + 1) / helpState.tourSteps.length) * 100);
  document.getElementById('fpos-tour-progress').style.width = pct + '%';

  document.getElementById('fpos-tour-prev').style.visibility = helpState.tourIdx === 0 ? 'hidden' : 'visible';
  document.getElementById('fpos-tour-next').textContent = helpState.tourIdx === helpState.tourSteps.length - 1 ? 'Selesai ✓' : 'Lanjut →';

  const skipModBtn = document.getElementById('fpos-tour-skip-mod');
  const dontShowWrap = document.getElementById('fpos-tour-dont-show-wrap');
  const mods = getAllowedHelpModules(getCurrentRole());
  if (step.modId && mods.length > 1) {
    skipModBtn.classList.remove('hidden');
    dontShowWrap.classList.add('hidden');
  } else {
    skipModBtn.classList.add('hidden');
    dontShowWrap.classList.remove('hidden');
  }

  // Beri jeda 1 frame agar DOM subtoolbar selesai di-render sebelum dihitung koordinatnya
  requestAnimationFrame(() => positionTourPopover(step));
}

export function startHelpTour(startIndex = 0) {
  ensureHelpDomInjected();
  closeHelpCenter();
  helpState.tourSteps = buildTourStepsForActiveRole();
  helpState.tourIdx = startIndex;
  renderActiveTourStep();
}

export function closeHelpTour() {
  const role = getCurrentRole();
  const dontShow = document.getElementById('fpos-tour-dont-show');
  if (!dontShow || dontShow.checked) {
    try { localStorage.setItem('fpos26_tour_seen_' + role, '1'); } catch (_) {}
  }
  helpState.tourIdx = -1;
  clearTourHighlights();
  document.getElementById('fpos-tour-backdrop')?.classList.add('hidden');
  document.getElementById('fpos-tour-popover')?.classList.add('hidden');
}

export function maybeStartFirstRunHelpTour(role) {
  if (!role || role === 'login') return;
  ensureHelpDomInjected();
  renumberVisibleRibbonTabs();
  try {
    if (localStorage.getItem('fpos26_tour_seen_' + role) === '1') return;
  } catch (_) {}
  setTimeout(() => {
    // Pastikan tidak sedang di layar login
    const loginEl = document.getElementById('role-view-login');
    if (loginEl && !loginEl.classList.contains('hidden')) return;
    startHelpTour(0);
  }, 500);
}

/* ============================================================================
   PUSAT BANTUAN MODAL (? BANTUAN)
============================================================================ */
export function openHelpCenter(preselectKey) {
  ensureHelpDomInjected();
  closeHelpTour();
  const role = getCurrentRole();
  if (preselectKey) {
    helpState.selectedHelpKey = preselectKey;
  } else if (role === 'pencatat') {
    helpState.selectedHelpKey = PENCATAT_HELP_ITEMS[0].id;
  } else {
    const mods = getAllowedHelpModules(role);
    if (mods.length > 0) {
      helpState.selectedHelpKey = mods[0].id + ':' + mods[0].subs[0].id;
    }
  }
  const modal = document.getElementById('fpos-help-modal');
  if (modal) modal.classList.remove('hidden');
  renderHelpCenterAll();
}

export function closeHelpCenter() {
  document.getElementById('fpos-help-modal')?.classList.add('hidden');
}

function renderHelpCenterAll() {
  const role = getCurrentRole();
  const sub = document.getElementById('fpos-help-subtitle');
  if (role === 'pencatat') {
    if (sub) sub.textContent = 'Panduan lengkap penggunaan Mode HP Pencatat / Sales';
  } else {
    const mods = getAllowedHelpModules(role);
    const totalSubs = mods.reduce((a, m) => a + m.subs.length, 0);
    if (sub) sub.textContent = `Menampilkan ${mods.length} Menu Utama & ${totalSubs} Sub-Fitur untuk akun Anda`;
  }
  renderHelpCenterSidebar();
  renderHelpCenterDetail();
}

function renderHelpCenterSidebar() {
  const role = getCurrentRole();
  const q = (document.getElementById('fpos-help-search')?.value || '').toLowerCase().trim();
  const tree = document.getElementById('fpos-help-tree');
  if (!tree) return;

  if (role === 'pencatat') {
    tree.innerHTML = PENCATAT_HELP_ITEMS
      .filter(f => !q || f.label.toLowerCase().includes(q) || f.desc.toLowerCase().includes(q))
      .map(f => `
        <button type="button" onclick="window.selectHelpCenterKey('${f.id}')" class="w-full text-left px-2.5 py-2 rounded-lg transition cursor-pointer ${f.id === helpState.selectedHelpKey ? 'bg-sky-600 text-white font-bold' : 'text-slate-300 hover:bg-slate-800/70'}">
          ${f.icon} ${f.label}
        </button>
      `).join('') || '<div class="p-3 text-center text-slate-500">Fitur tidak ditemukan.</div>';
    return;
  }

  const mods = getAllowedHelpModules(role);
  const html = mods.map(m => {
    const subs = m.subs.filter(s =>
      !q || m.displayLabel.toLowerCase().includes(q) || s.label.toLowerCase().includes(q) || s.desc.toLowerCase().includes(q)
    );
    if (subs.length === 0) return '';
    return `
      <div class="space-y-0.5">
        <div class="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">${m.icon} ${m.displayLabel}</div>
        ${subs.map(s => {
          const key = m.id + ':' + s.id;
          const active = key === helpState.selectedHelpKey;
          return `<button type="button" onclick="window.selectHelpCenterKey('${key}')" class="w-full text-left pl-5 pr-2.5 py-1.5 rounded-lg transition cursor-pointer ${active ? 'bg-sky-600 text-white font-bold' : 'text-slate-300 hover:bg-slate-800/70'}">${s.label}</button>`;
        }).join('')}
      </div>
    `;
  }).filter(Boolean).join('');

  tree.innerHTML = html || '<div class="p-3 text-center text-slate-500">Fitur tidak ditemukan.</div>';
}

function renderHelpCenterDetail() {
  const role = getCurrentRole();
  const detail = document.getElementById('fpos-help-detail');
  if (!detail) return;

  if (role === 'pencatat') {
    const f = PENCATAT_HELP_ITEMS.find(x => x.id === helpState.selectedHelpKey) || PENCATAT_HELP_ITEMS[0];
    detail.innerHTML = `
      <div class="space-y-4">
        <div class="pb-3 border-b border-slate-800">
          <h3 class="text-base font-black text-white">${f.icon} ${f.label}</h3>
          <p class="text-slate-300 mt-1 leading-relaxed">${f.desc}</p>
        </div>
        <div class="space-y-2">
          <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Langkah Penggunaan</div>
          <ol class="space-y-2">
            ${f.steps.map((st, i) => `<li class="help-soft-box p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-start gap-2.5 leading-relaxed"><span class="w-5 h-5 rounded-full bg-sky-500/20 text-sky-400 font-bold text-[11px] flex items-center justify-center shrink-0">${i + 1}</span><span>${st}</span></li>`).join('')}
          </ol>
        </div>
        <div class="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 leading-relaxed">
          <b>Tips:</b> ${f.tip}
        </div>
      </div>
    `;
    return;
  }

  const mods = getAllowedHelpModules(role);
  if (mods.length === 0) {
    detail.innerHTML = '<div class="p-6 text-center text-slate-400">Belum ada panduan fitur untuk akun ini.</div>';
    return;
  }
  const [mId, sId] = (helpState.selectedHelpKey || '').split(':');
  const m = mods.find(x => x.id === mId) || mods[0];
  const s = m.subs.find(x => x.id === sId) || m.subs[0];

  detail.innerHTML = `
    <div class="space-y-4">
      <div class="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-800">
        <div>
          <div class="text-[11px] font-bold text-sky-400">${m.icon} ${m.displayLabel}</div>
          <h3 class="text-base font-black text-white mt-0.5">${s.label}</h3>
          <p class="text-slate-300 mt-1 leading-relaxed">${s.desc}</p>
        </div>
        <button type="button" onclick="window.jumpToFeatureFromHelp('${m.id}', '${s.sbtnId || ''}')" class="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold shrink-0 cursor-pointer">
          Buka Menu Ini →
        </button>
      </div>
      <div class="space-y-2">
        <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Langkah Penggunaan</div>
        <ol class="space-y-2">
          ${s.steps.map((st, i) => `<li class="help-soft-box p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-start gap-2.5 leading-relaxed"><span class="w-5 h-5 rounded-full bg-sky-500/20 text-sky-400 font-bold text-[11px] flex items-center justify-center shrink-0">${i + 1}</span><span>${st}</span></li>`).join('')}
        </ol>
      </div>
      <div class="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 leading-relaxed">
        <b>Tips Praktis:</b> ${s.tip}
      </div>
    </div>
  `;
}

export function initHelpTourService() {
  if (helpState.initialized) return;
  helpState.initialized = true;
  ensureHelpDomInjected();

  window.openHelpCenter = openHelpCenter;
  window.closeHelpCenter = closeHelpCenter;
  window.startHelpTour = startHelpTour;
  window.closeHelpTour = closeHelpTour;
  window.renumberVisibleRibbonTabs = renumberVisibleRibbonTabs;
  window.maybeStartFirstRunHelpTour = maybeStartFirstRunHelpTour;
  window.renderHelpCenterSidebar = renderHelpCenterSidebar;
  window.selectHelpCenterKey = (k) => { helpState.selectedHelpKey = k; renderHelpCenterAll(); };

  window.nextHelpTourStep = () => {
    if (helpState.tourIdx < helpState.tourSteps.length - 1) {
      helpState.tourIdx++;
      renderActiveTourStep();
    } else {
      closeHelpTour();
    }
  };
  window.prevHelpTourStep = () => {
    if (helpState.tourIdx > 0) {
      helpState.tourIdx--;
      renderActiveTourStep();
    }
  };
  window.skipHelpTourModule = () => {
    const curMod = helpState.tourSteps[helpState.tourIdx]?.modId;
    for (let i = helpState.tourIdx + 1; i < helpState.tourSteps.length; i++) {
      if (helpState.tourSteps[i].modId !== curMod) {
        helpState.tourIdx = i;
        renderActiveTourStep();
        return;
      }
    }
    closeHelpTour();
  };
  window.jumpToFeatureFromHelp = (ribbonId, sbtnId) => {
    closeHelpCenter();
    if (typeof window.switchRibbonTab === 'function') window.switchRibbonTab(ribbonId);
    if (sbtnId) {
      setTimeout(() => {
        const b = document.getElementById(sbtnId);
        if (b) b.click();
      }, 60);
    }
  };

  // Pintasan keyboard F1 untuk membuka Pusat Bantuan
  document.addEventListener('keydown', (e) => {
    if (e.key === 'F1') {
      e.preventDefault();
      openHelpCenter();
    }
  });
}
