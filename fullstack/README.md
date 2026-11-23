# Toko Rina 2 — POS & Order Sync (Frontend Baru)

> **Capstone Tim A26-CS212**, Program Asah 2026 led by Dicoding supported by GoTo.  
> Solusi otomasi ritel kelontong: **Petugas mencatat pesanan sekali di HP lapangan, kasir menerima rincian instan di tablet kasir tanpa mengetik ulang, menerbitkan nota, dan memotong stok otomatis.**

---

## 🚀 Status Aplikasi Saat Ini (Frontend Baru)

Frontend telah diimplementasikan penuh berbasis **React 18 + Vite 5 + Tailwind CSS** dengan pembaruan menyeluruh pada UI/UX, sistem hak akses bertingkat, dan tata kelola toko standar iPOS 5:

- ✅ **Skema Warna Modern:** Mengadopsi palet Midnight Navy & Sage Green yang teduh, kontras, dan profesional.
- ✅ **Layout Bento & Subheader:** Mempertahankan struktur HTML asli dan subheader editorial di seluruh 7 modul tab.
- ✅ **Multi-Role Terproteksi:** Pembagian alur kerja terpisah untuk **Administrator (Owner)**, **Kasir POS (Tablet)**, dan **Salesman Pencatat (HP Mobile)**.
- ✅ **Role Matrix (Matrix Hak Akses Kelompok):** Pengaturan wewenang terperinci (19 checkbox wewenang dalam 4 modul operasional toko).
- ✅ **Audit & Kontrol Kasir:** Pencegahan stok minus, proteksi harga minimum > HPP, batas diskon kasir 10%, penomoran bukti otomatis, serta log jam kerja karyawan.

---

## 📸 Showcase Live Demo — Tampilan Gelap & Terang

Aplikasi kini dilengkapi **Fitur Tombol Gelap / Terang (Dual Theme)** yang dapat dialihkan secara instan melalui tombol toggle di pojok kanan atas layar login maupun di sidebar dashboard:

### 1. ☀️ Mode Terang (Monstera Club Theme)
> *Nuansa botanical warm cream, deep forest green, dan aksen coral salmon yang hangat dan ramah di mata kasir.*

#### Tampilan Login (Mode Terang):
![Layar Login Mode Terang](./screenshots/login-light.png)

#### Tampilan Tab 7 Pengaturan & Role Matrix (Mode Terang):
![Role Matrix Mode Terang](./screenshots/role-matrix-light.png)

---

### 2. 🌙 Mode Gelap (Nocturne Records Theme)
> *Nuansa retro vinyl charcoal black, golden yellow highlights, dan tipografi muted purple/lavender.*

#### Tampilan Login (Mode Gelap):
![Layar Login Mode Gelap](./screenshots/login-dark.png)

#### Tampilan Tab 7 Pengaturan & Role Matrix (Mode Gelap):
![Role Matrix Mode Gelap](./screenshots/role-matrix-dark.png)

---

## 🎨 Palet Desain & Panduan Warna (Visual Tokens)

| Token Warna | Nilai Hex | Fungsi / Elemen UI |
| :--- | :--- | :--- |
| **Dark Midnight Navy** | `#1a2231` | Tombol aksi utama, teks judul, border aktif, dan kontainer kontras |
| **Slate Navy** | `#333f5a` | Sidebar rail navigasi, subheader bar, dan kontainer sekunder |
| **Sage Green Accent** | `#b8d995` | Pill navigasi aktif, badge sukses, dan highlight fokus |
| **Pale Lime Cream** | `#e1f8c8` | Box total tagihan, badge konfirmasi, dan input highlight |
| **Soft Canvas** | `#f5f8f2` | Kanvas latar belakang utama (nyaman untuk mata kasir) |
| **Bento Card White** | `#ffffff` | Kartu bento, kontainer data tabel, dan dialog modal |

---

## 👥 Arsitektur 3 Role & Multi-Perangkat

Aplikasi menyesuaikan antarmuka secara otomatis berdasarkan wewenang login dan orientasi perangkat:

```
                           [ Layar Masuk / Login Portal ]
                                         │
                 ┌───────────────────────┼───────────────────────┐
                 ▼                       ▼                       ▼
      [ 👑 Administrator ]       [ 💳 Kasir POS ]     [ 📱 Salesman Pencatat ]
       Ibu Rina (Owner)           Budi Santoso              Doni Saputra
       Mode Tablet Landscape      Mode Tablet Kasir         Mode Mobile Portrait
                 │                       │                       │
       Akses Penuh 7 Tab          Layar Kasir POS           Katalog Item (Tanpa HPP)
       + Role Matrix Wewenang     + Antrean Nota Sales      + Input Bon Belanja
       + Konfigurasi Sistem       + Tab 7 Dibatasi          + Kirim via Wi-Fi Direct
```

### 1. 👑 Administrator (Tablet Landscape / Desktop)
- Memiliki kendali penuh atas 7 tab operasional toko.
- Dapat menyetujui (*approve*) atau menolak permohonan akun karyawan baru.
- Menyetel Matrix Hak Akses Kelompok (Role Matrix) untuk menentukan menu apa saja yang boleh dibuka kasir atau salesman.

### 2. 💳 Kasir POS (Tablet POS Landscape)
- Langsung masuk ke **Layar Kasir POS** (otomatis membatasi Tab 7 Pengaturan).
- Fitur transaksi cepat: Scan barcode / autocomplete, multi-satuan (Dus/Renceng/Pcs), Hold/Recall antrean nota, kalkulator bayar cepat, dan cetak struk thermal.
- Memproses **Antrean Nota Sales** yang dikirim salesman lapangan tanpa mengetik ulang.

### 3. 📱 Salesman Pencatat (HP Portrait Mobile)
- Tampilan responsif khusus layar ponsel petugas lapangan saat berkeliling gudang/toko.
- **Perlindungan Rahasia Toko:** Hanya menampilkan Nama Produk, Stok Tersedia, dan Harga Jual (Harga Pokok/HPP modal toko otomatis disembunyikan).
- Menerbitkan bon antrean pesanan dan mengirimkannya ke tablet kasir secara lokal (Wi-Fi Direct / Local LAN).

---

## 📑 7 Modul Utama Aplikasi

### Tab 1 — Master Data Barang & Kontak
- **Daftar Produk:** Manajemen barang sembako, multi-satuan (*Unit of Measure*), kode barcode, harga beli, harga eceran, dan grosir.
- **Data Kontak:** Pengelolaan data pelanggan tetap (dengan limit piutang) dan kontak supplier distributor.

### Tab 2 — Pembelian Kulakan & Hutang
- **Faktur Beli:** Pencatatan penerimaan barang masuk dari supplier distributor.
- **Hutang Usaha:** Pelunasan kas keluar untuk hutang tempo supplier serta retur pembelian.

### Tab 3 — Penjualan & Kasir POS
- **Layar Kasir:** Transaksi tunai, QRIS, transfer bank, dan nota tempo piutang.
- **Antrean Nota Sales:** Penerimaan pesanan salesman lapangan satu klik tarik ke kasir.
- **Pelunasan Piutang:** Riwayat kartu piutang pelanggan dan penerimaan cicilan bon.

### Tab 4 — Persediaan Toko
- **Konversi Multi-UOM:** Pecah satuan dari Dus karton ke Renceng / Pcs otomatis memutasi stok.
- **Stok Opname:** Berita acara audit fisik barang di rak vs sistem dengan kalkulasi selisih.
- **Kartu Stok:** Riwayat mutasi masuk, keluar, dan penyesuaian.

### Tab 5 — Dashboard Laba & Analitik
- Grafik tren penjualan mingguan/bulanan.
- Metrik omzet, HPP, laba kotor, dan rekomendasi restok cerdas barang hampir habis.

### Tab 6 — Pusat Laporan
- Lembar kerja siap cetak untuk Laporan Penjualan, Pembelian, Kas/Bank, dan Persediaan Barang.

### Tab 7 — Pengaturan Sistem (iPOS 5 Security)
Terdiri dari 5 sub-menu terintegrasi:
1. **Data User & Hak Akses:**
   - *Sub-Tab 1:* Daftar akun karyawan aktif dan kartu bento persetujuan pendaftar baru (*Approval Gateway*).
   - *Sub-Tab 2:* **Matrix Hak Akses Kelompok (Role Matrix)** — Memilih kelompok akses (Kasir POS, Salesman, Administrator) dengan 19 checklist izin pada 4 modul toko (Master Data, Pembelian, Kasir POS, Persediaan).
   - Tombol **+ Tambah User Kasir Baru (F2)** dan **Ganti PIN Admin**.
2. **Profil Toko & Struk POS:** Pengaturan nama toko, alamat, footer nota, dan koneksi printer thermal Bluetooth/USB (ESC/POS 58mm/80mm).
3. **Opsi Transaksi & Kasir:** Aturan pencegahan stok minus, proteksi harga minimum > HPP modal, pembulatan kembalian, batas diskon kasir 10%, serta format prefix nomor faktur otomatis (`JL-`, `BL-`, `PP-`, `PH-`, `OP-`, `KV-`).
4. **Log Histori Jam Kerja:** Audit presensi login kasir, jam mulai bertugas, jam pulang, total nota yang dilayani, total uang masuk, dan export ke spreadsheet Excel.
5. **Backup & Restore Database:** Ekspor dan impor file database SQLite untuk backup berkala offline.

---

## 🛠️ Panduan Menjalankan Proyek

### Prasyarat
- Node.js versi 18 atau lebih baru.
- Web Browser modern (Chrome, Edge, Firefox, Safari).

### Langkah Instalasi & Menjalankan Dev Server
```bash
# 1. Masuk ke folder frontend
cd frontend-baru

# 2. Instalasi dependensi
npm install

# 3. Jalankan server pengembangan Vite
npm run dev
```

Server lokal akan aktif di: **`http://localhost:5173/`**.

---

## 🔑 Akun Demo Cepat (Quick Demo Profiles)

Tersedia profil sekali klik pada layar login untuk pengujian cepat:

| Role | Username | PIN Akses | Keterangan & Batasan |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin` | `1234` | Akses penuh seluruh 7 tab & kontrol matrix wewenang |
| **Kasir POS** | `budi` | `1111` | Masuk ke kasir tablet, Tab 7 otomatis disembunyikan |
| **Salesman Pencatat** | `doni` | `2222` | Tampilan mobile HP, katalog item tanpa modal HPP |

---

## 📁 Struktur Berkas Proyek

```
frontend-baru/
├── package.json              # Konfigurasi dependensi (React 18, Vite, Lucide, Tailwind)
├── vite.config.js            # Konfigurasi bundler Vite
├── tailwind.config.js        # Konfigurasi tema & utilitas warna Tailwind
├── index.html                # Entry HTML dokumen
├── screenshots/              # Screenshot Live Demo (Login & Role Matrix Gelap & Terang)
│   ├── login-light.png
│   ├── login-dark.png
│   ├── role-matrix-light.png
│   └── role-matrix-dark.png
├── public/
│   ├── favicon.ico
│   └── sounds/barcode_beep.mp3 # Efek audio scan barcode kasir
└── src/
    ├── App.jsx               # Router & wrapper ThemeProvider, Auth, Cart, Sync
    ├── main.jsx              # Titik masuk React DOM
    ├── components/
    │   ├── common/           # AutocompleteSearch, QuickCashPills, StepperQty, dll.
    │   └── modals/           # PaymentModal, ReceiptPreviewModal, ShiftCloseModal, UserApprovalModal
    ├── contexts/
    │   ├── ThemeContext.jsx  # Toggle tema Gelap & Terang (Dual Theme + localStorage)
    │   ├── AuthContext.jsx   # State pengguna, wewenang role, dan approval gateway
    │   └── SyncContext.jsx   # Simulasi transmisi pesanan Wi-Fi Direct lokal
    ├── styles/
    │   ├── components.css    # Penataan tombol bento & utilitas
    │   └── ipos-theme.css    # Palet Nocturne Records (Gelap) & Monstera Club (Terang)
    └── views/
        ├── admin/
        │   ├── AdminRibbonLayout.jsx   # Layout ribbon tablet admin
        │   └── tabs/                   # 7 Folder modul operasional (01 s/d 07)
        │       └── 07_pengaturan/
        │           ├── TabPengaturanSistem.jsx # Bar 5 sub-menu
        │           ├── UserDanApproval.jsx     # Role Matrix & Daftar Akun
        │           ├── OpsiKasirTransaksi.jsx  # Validasi kasir & penomoran faktur
        │           ├── LogJamKerja.jsx         # Presensi karyawan & histori shift
        │           ├── ProfilTokoPrinter.jsx   # Konfigurasi nota & printer
        │           └── BackupRestoreData.jsx   # Cadangkan data SQLite
        ├── auth/                       # LoginView & RegisterView
        ├── cashier/                    # CashierTabletLayout khusus kasir
        └── sales/                      # SalesMobileLayout khusus HP salesman
```

---

## 📜 Lisensi & Hak Cipta
Dikembangkan untuk kebutuhan **Capstone Project Tim A26-CS212**, Asah 2026. Hak cipta dilindungi oleh tim pengembang dan Dicoding Indonesia.
