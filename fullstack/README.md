# Arsip rancangan eksperimen POS Toko Rina 2

> **Acuan aktif: [README_SESUAI_PROJECT_PLAN.md](README_SESUAI_PROJECT_PLAN.md).**
> Isi di bawah adalah dokumentasi eksperimen sebelum penyelarasan 19 November 2026, bukan daftar fitur wajib atau bukti integrasi berjalan. Kapabilitas POS lengkap, APK, hardware dan tugas DS/AE di sini tidak otomatis sesuai Project Plan. Salinan identik sebelum perubahan disimpan di `docs/arsip/README_POS_9ea1443_SEBELUM_PENYELARASAN.md`.


<div align="center">
  <a href="https://cheerful-longma-0f7792.netlify.app" target="_blank">
    <img src="./preview.png" alt="Live Demo POS Toko Rina 2" width="100%" />
  </a>
  <br />
  <a href="https://cheerful-longma-0f7792.netlify.app" target="_blank">
    <img src="https://img.shields.io/badge/▶_KLIK_UNTUK_COBA_LIVE_DEMO-0b1329?style=for-the-badge&logo=netlify&logoColor=white" alt="Coba Live Demo" />
  </a>
</div>

---

- [frontend](frontend/README.md): antarmuka yang dipakai petugas dan kasir.
- [backend](backend/README.md): API dan aturan yang menentukan apakah pesanan dapat disimpan atau diproses.

Keduanya terhubung melalui HTTP API dan Local Socket. Frontend tidak mengimpor kode internal backend, dan backend tidak memuat komponen tampilan.

Kontrak yang melintasi batas aplikasi disimpan di [contracts/api](../contracts/api/README.md). Dependensi, environment, tes, dan cara menjalankan tiap aplikasi dikelola pada folder aplikasi masing-masing.

Pilihan teknologi dari Project Plan adalah **React / Vite / Tailwind CSS / Capacitor** untuk frontend serta **Node.js Express / Joi / Knex / SQLite3** untuk backend.

---

## 1. Fokus Masalah & Alur Kerja Utama

Proyek Full-Stack Toko Rina 2 berfokus pada penyelesaian masalah operasional toko ritel/kelontong:

> **Petugas mencatat pesanan sekali di HP, kasir menerima rincian yang sama secara instan di tablet kasir tanpa mengetik ulang, lalu membuat nota dan memotong stok otomatis.**

### Alur Sinkronisasi Pesanan:
1. **Pencatatan Lapangan (HP Salesman):** Salesman/petugas memilih warung langganan, memilih barang, menentukan satuan (Dus vs Renceng), lalu menekan tombol **"Kirim ke Kasir (Wi-Fi Direct)"**.
2. **Transmisi Jaringan Lokal:** Pesanan dikirimkan sebagai payload JSON melalui socket LAN/Wi-Fi Direct lokal tanpa memerlukan kuota internet.
3. **Penerimaan Kasir (Tablet Kasir):** Pesanan langsung muncul di tab **"Antrean Nota Sales"** pada layar kasir tablet. Kasir cukup klik "Tarik ke Transaksi", menerima pembayaran, dan mencetak struk nota belanja via printer thermal Bluetooth.

---

## 2. Arsitektur 3 Role & Pembagian Tampilan

Aplikasi dirancang responsif mengikuti faktor bentuk perangkat (*form factor*) dan wewenang pengguna:

```
                          [ Portal Masuk: Login & Registrasi ]
                                           │
                    ┌──────────────────────┴──────────────────────┐
                    ▼                                             ▼
            [ Akun Disetujui ]                           [ Pendaftaran Baru ]
                    │                                      (Status: PENDING)
                    │                                             │
                    │                                   [ Ditolak Masuk Login ]
                    │                                             │
                    │                                   Admin Buka Tab Pengaturan
                    │                                   ➡️ Setujui & Beri Role
                    │                                             │
                    ├─────────────────────────────────────────────┘
                    │
      ┌─────────────┴─────────────────────────────┐
      ▼                                           ▼
[ TABLET KASIR 10" (LANDSCAPE) ]         [ HP SMARTPHONE (PORTRAIT) ]
- Role 1: ADMIN TOKO (7 Tab Ribbon)      • Role 3: PENCATAT / SALES (2 Fitur)
- Role 2: KASIR POS (Tab 1-6 Aktif,       - 1. Master Item (Harga Beli Di-hide)
           Tab 7 Pengaturan Tersembunyi)   - 2. Form Kasir Portrait + Tombol Sync
```

### Rincian 3 Role Pengguna:
1. **Admin Toko (Tablet Landscape):**
  - Memiliki akses penuh ke seluruh **7 Tab Ribbon iPOS 5**:
    - `Tab 1: Master Data` (Item, Barcode, Satuan Multi-UOM, Pelanggan, Supplier).
    - `Tab 2: Pembelian` (Faktur barang masuk supplier, buku hutang jatuh tempo, retur).
    - `Tab 3: Penjualan` (Layar transaksi kasir POS, antrean nota sales, riwayat faktur).
    - `Tab 4: Persediaan` (Pecah satuan Dus ➔ Renceng, audit fisik stok opname).
    - `Tab 5: Dashboard Laba Rugi` (Omset, modal HPP, margin laba bersih, grafik tren).
    - `Tab 6: Laporan` (Pusat laporan 4 kategori dropdown: 19 laporan formal siap cetak).
    - `Tab 7: Pengaturan & Sistem` (Persetujuan karyawan baru, matriks hak akses, profil toko, backup database OTG).
  - Akun superuser default: `admin` / `admin`.
2. **Kasir POS (Tablet Landscape):**
  - Dioptimalkan untuk kecepatan pelayanan meja kasir.
  - Mengakses Tab 1 s/d Tab 6. **Tab 7 (Pengaturan & Sistem) otomatis disembunyikan secara default.**
  - Fitur kasir: Scan barcode cepat, live search autocomplete dropdown, shortcut keyboard (F1 s/d F12), buka laci kas (F12), dan cetak struk printer Bluetooth thermal ESC/POS.
3. **Pencatat / Salesman (HP Smartphone Portrait):**
  - Dibatasi hanya pada **2 Fitur Operasional**:
    1. **Katalog Master Item (Read-Only):** Melihat stok barang dan harga jual riil (harga modal beli disembunyikan).
    2. **Input Penjualan Kasir (Portrait):** Input pesanan kasir vertikal dengan multi-satuan, potongan harga, hitung subtotal otomatis, dan tombol kirim Wi-Fi Direct.

---

## 3. Fitur Utama Sistem (iPOS 5 Standard UMKM)

1. **Multi-Satuan Kemasan Bertingkat (Multi-UOM):**
  - Satu barang dapat dijual dalam berbagai level kemasan (contoh: 1 DUS = 12 RENCENG = 120 PCS).
  - Penjualan eceran otomatis memotong persediaan induk melalui konversi rasio satuan.
2. **Live Search Autocomplete Dropdown:**
  - Mengetik nama barang atau barcode memunculkan daftar dropdown instan dengan harga dinamis.
3. **Stock Opname & Pemecahan Satuan Fisik:**
  - Form audit stok fisik harian untuk menghitung selisih stok komputer vs stok riil rak toko.
  - Fitur konversi manual pecah kemasan besar (Dus) menjadi kemasan siap pajang (Renceng/Pcs).
4. **Pusat Laporan Lengkap (19 Laporan):**
  - Terdiri dari 4 kategori dropdown terstruktur:
    - 🛒 **Laporan Penjualan (5 Laporan):** Harian, Bulanan, Tahunan, Per Item Barang, Piutang Pelanggan & Jatuh Tempo.
    - 🚚 **Laporan Pembelian (5 Laporan):** Harian, Bulanan, Tahunan, Rekap Faktur Supplier, Hutang Supplier Jatuh Tempo.
    - 🔄 **Laporan Persediaan (4 Laporan):** Stok Opname Fisik (Audit), Stok Awal Hari, Kartu Stok Barang, Nilai Aset Fisik Toko.
    - 🏦 **Kas & Bank (5 Akun):** Ringkasan Kas, Kas Tunai Laci Kasir, Rekening BCA, QRIS & Digital, Mutasi Setor Antar Kas.
5. **Gerbang Persetujuan Karyawan (*Approval Gateway*):**
  - Karyawan baru yang mendaftar dari layar login berstatus `pending`. Karyawan belum bisa login sampai disetujui Admin pada Tab Pengaturan.

---

## 4. Arsitektur Jaringan Dual-Mode

Sistem mendukung fleksibilitas operasional melalui konfigurasi variabel environment (`.env`):

```env
# SAKELAR MODE SISTEM
VITE_APP_MODE="OFFLINE" # Pilihan: "OFFLINE" (Toko Fisik) atau "ONLINE_DEMO" (Presentasi)

# Mode Offline LAN / Toko
VITE_LOCAL_DB_NAME="pos_toko_offline.db"
VITE_LOCAL_SYNC_PORT=8080

# Mode Online Demo (Simulasi Jarak Jauh)
VITE_ONLINE_API_URL="[https://demo-api.tokorina.com](https://demo-api.tokorina.com)"
```

- **Mode `OFFLINE` (Toko Fisik Nyata):**
  - Seluruh data disimpan di database SQLite lokal perangkat.
  - Berjalan 100% tanpa internet. Komunikasi HP ke Tablet Kasir menggunakan jaringan LAN / Wi-Fi Direct port 8080.
  - Aplikasi frontend dibungkus menjadi file installer **`pos-toko.apk`** via Capacitor.
- **Mode `ONLINE_DEMO` (Presentasi Capstone / Evaluasi Juri):**
  - Menghubungkan frontend ke backend online untuk keperluan simulasi transaksi real-time jarak jauh antar-anggota tim tanpa harus berada di satu jaringan Wi-Fi lokal yang sama.

---

## 5. Struktur Folder Kerja Full-Stack

```plaintext
pos-ipos5/
├── .env                                         # Sakelar mode: "OFFLINE" vs "ONLINE_DEMO"
├── .env.example                                 # Template environment variabel
│
├── frontend/                                    # 🖥️ ANTARMUKA PENGGUNA (REACT + VITE + CAPACITOR)
│   ├── android/                                 # Folder native Android untuk build file .APK
│   ├── public/                                  # Aset statis & audio beep scanner barcode
│   ├── src/
│   │   ├── main.jsx                             # Entry point render React DOM
│   │   ├── App.jsx                              # Routing & Role Guard (Admin / Kasir / Pencatat)
│   │   ├── assets/                              # Gambar logo toko & ikon SVG
│   │   ├── styles/                              # ipos-theme.css (Navy #0b1329), components.css, index.css
│   │   ├── config/                              # appConstants.js, keyboardShortcuts.js (F1 s/d F12)
│   │   ├── contexts/                            # AuthContext.jsx, CartContext.jsx, SyncContext.jsx
│   │   ├── utils/                               # currencyFormatter.js, dateFormatter.js, invoiceGenerator.js
│   │   ├── components/
│   │   │   ├── common/                          # HeaderBar, AutocompleteSearch, MultiUomSelector, QuickCashPills, DataTableGrid, StepperQty
│   │   │   └── modals/                          # PaymentModal, ShiftCloseModal, UserApprovalModal, ReceiptPreviewModal
│   │   └── views/
│   │       ├── auth/                            # LoginView.jsx, RegisterView.jsx (Pending Gate)
│   │       ├── admin/                           # 1. TAMPILAN TABLET LANDSCAPE (7 TAB)
│   │       │   ├── AdminRibbonLayout.jsx
│   │       │   └── tabs/
│   │       │       ├── 01_master/               # TabMasterData, DaftarItemProduk, FormInputItemBaru, SatuanMultiUom, DataPelanggan, DataSupplier
│   │       │       ├── 02_pembelian/            # TabPembelian, FormFakturBeli, DaftarFakturBeli, BayarHutangUsaha, ReturPembelian
│   │       │       ├── 03_penjualan/            # TabPenjualan, LayarKasirPos, DaftarFakturJual, AntreanNotaSales, BayarPiutangUsaha
│   │       │       ├── 04_persediaan/           # TabPersediaan, PecahSatuanDus, StokOpnameFisik, LogMutasiStok
│   │       │       ├── 05_dashboard/            # TabDashboardLaba, KartuMetrikFinansial, GrafikSalesTrend, RekomendasiRestokAI
│   │       │       ├── 06_laporan/              # TabLaporan, SelectorDropdownLaporan
│   │       │       │   └── sheets/              # LaporanPenjualan, LaporanPembelian, LaporanPersediaan, LaporanKasBank
│   │       │       └── 07_pengaturan/           # TabPengaturanSistem, UserDanApproval, ProfilTokoStruk, OpsiKasirTransaksi, LogJamKerja, BackupRestoreOtg
│   │       ├── cashier/                         # 2. TAMPILAN KASIR TABLET (6 TAB)
│   │       │   ├── CashierRibbonLayout.jsx
│   │       │   ├── CashierPosScreen.jsx
│   │       │   └── IncomingOrdersTab.jsx
│   │       └── sales/                           # 3. TAMPILAN PENCATAT HP (PORTRAIT 2 FITUR)
│   │           ├── SalesPortraitLayout.jsx
│   │           └── features/
│   │               ├── MasterItemReadOnly.jsx
│   │               └── SalesPosPortrait.jsx
│   ├── capacitor.config.json
│   ├── package.json
│   └── vite.config.js
│
└── backend/                                     # ⚙️ SERVER REST API & SOCKET (NODE.JS EXPRESS)
    ├── database/
    │   ├── pos_toko.db                          # File fisik SQLite lokal
    │   ├── schema.sql                           # Skema tabel SQLite (barang, faktur, stok, user)
    │   └── dbConnection.js                      # Adapter koneksi Knex / SQLite3
    ├── src/
    │   ├── repositories/                        # Abstraksi query database:
    │   │   ├── itemRepository.js                # CRUD data barang & rasio kemasan
    │   │   ├── transactionRepository.js         # Transaksi penjualan & potong stok
    │   │   ├── stockRepository.js               # Eksekusi pecah satuan & stok opname
    │   │   ├── userRepository.js                # Autentikasi user & status persetujuan
    │   │   └── reportRepository.js              # Agregasi omset, HPP, & laba rugi
    │   ├── routes/                              # Jalur endpoint HTTP:
    │   │   ├── itemRoutes.js                    # Endpoint /api/items
    │   │   ├── transactionRoutes.js             # Endpoint /api/transactions
    │   │   ├── authRoutes.js                    # Endpoint /api/auth
    │   │   └── reportRoutes.js                  # Endpoint /api/reports
    │   ├── services/
    │   │   ├── localSocketSync.js               # Socket listener Wi-Fi Direct penerima bon HP
    │   │   ├── thermalPrinterService.js         # Driver cetak struk ESC/POS Bluetooth
    │   │   └── otgBackupService.js              # Utilitas backup database ke Flashdisk
    │   └── server.js                            # Inisialisasi Express & middleware
    └── package.json
```

---

## 6. Kolaborasi Lintas Divisi

- **Dengan Data Science (Raddya & Ray):**
  - Penyusunan rumus agregasi HPP (*Weighted Average Cost*), margin laba bersih, dan analisis produk *Fast vs Slow Moving* di Tab 5 Dashboard.
  - Penyediaan dan penataan data 19 format laporan di Tab 6 Pusat Laporan.
- **Dengan AI Engineering (Andika & Boni):**
  - Integrasi pencarian pintar barang pada komponen `AutocompleteSearch.jsx`.
  - Integrasi scan faktur supplier (OCR) pada `FormFakturBeli.jsx`.
  - Widget rekomendasi restok cerdas pada Tab 5 Dashboard.

---

## 7. Panduan Menjalankan & Build

### 1. Persiapan Dependensi
```bash
# Masuk ke folder backend
cd backend
npm install

# Masuk ke folder frontend
cd ../frontend
npm install
```

### 2. Menjalankan Mode Pengembangan (Local Dev)
```bash
# Terminal 1: Jalankan Backend Server
cd backend
npm run dev
# Server aktif di http://localhost:5000 (REST API) & port 8080 (Wi-Fi Socket)

# Terminal 2: Jalankan Frontend
cd frontend
npm run dev
# Buka http://localhost:5173 di browser
```

### 3. Build File APK Android Offline (Tablet & HP)
```bash
cd frontend
npm run build
npx cap sync
npx cap open android
# Android Studio akan terbuka ➔ Build ➔ Build Bundle(s) / APK(s) ➔ Build APK.
# File pos-toko.apk siap didistribusikan via Google Drive!
```