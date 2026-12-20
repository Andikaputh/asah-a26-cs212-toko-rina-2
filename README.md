> **AE HANDOFF: GO untuk development terisolasi. PRODUKSI: NO-GO.** UI main memerlukan aktivasi perangkat resmi; browser verification blocked by device activation. [Setup/PDF](docs/setup/PANDUAN_SETUP_TOKO_RINA_2.md) · [AE report](docs/ae/rinainsight-release/FINAL_RELEASE_REPORT.md) · [FS handoff](docs/ae/rinainsight-release/FS_HANDOFF.md).

```powershell
.\setup.ps1
.\doctor.ps1
.\start.ps1 -Mode recording
# Setelah mengisi private keys untuk riset nyata:
.\start.ps1 -Mode live
.\stop.ps1
```

# Toko Rina POS (iPOS 5 Standard Android)

Aplikasi kasir dan manajemen toko **100% Offline** berbasis Android (Capacitor + WebView + SQLite & Server Lokal HTTP/WebSocket port `5001`), dirancang untuk operasional toko sembako/grosir & eceran tanpa ketergantungan internet.

---

## Fitur Utama

1. **Arsitektur 100% Offline (Tablet Kasir ↔ HP Pencatat)**
   - **Tablet Kasir / Admin (Server Lokal `127.0.0.1:5001`):** Menyimpan database SQLite (`pos_tokorina2.sqlite`) langsung di perangkat.
   - **HP Pencatat / Salesman (Client):** Terhubung ke Hotspot tablet lewat **QR Pairing** atau IP lokal untuk mengirim nota pesanan langsung ke antrean kasir.
2. **Master Data & Multi-Satuan Fleksibel**
   - Kelola Item, Pelanggan, Supplier, dan Gudang/Rak.
   - Multi-satuan (misal `DUS → RENCENG → PCS`, `DUS → POUCH`, `KARUNG → KG`) diatur langsung per item dengan HPP dan harga jual otomatis.
3. **Pembelian & Penjualan (Cash, Transfer, QRIS, Tempo/Bon)**
   - Pembelian masuk otomatis menambah stok dan menyinkronkan lokasi gudang.
   - Kasir mendukung mode Eceran/Grosir, retur penjualan & pembelian, serta pembayaran cicilan hutang/piutang bertahap.
4. **Persediaan Lengkap**
   - Saldo Awal (rumus selisih agar tidak menimpa stok pembelian), Lokasi Item per gudang, Transfer Antar Gudang, Pemecahan/Gabung Satuan (Ke Bawah & Ke Atas), Stok Opname, dan Log Mutasi Stok.
5. **Keuangan, Laba Rugi & Laporan**
   - Dashboard Laba Rugi + **Mutasi Setor Antar Kas & Bank** (Laci Tunai ↔ Bank BCA ↔ QRIS).
   - Laporan Penjualan, Pembelian, Piutang/Hutang Beredar (`+` / `-` & metode bayar), Stok Awal Hari per Tanggal, Kas & Bank (termasuk baris **Credit / Piutang**), dan ekspor ke **PDF / Print**, **Excel (.xls)**, dan **CSV**.
6. **Cetak Struk Thermal 80mm USB OTG & Backup DB**
   - Cetak langsung ESC/POS + auto-cutter lewat kabel **USB OTG** tanpa dialog.
   - **Ekspor DB (`.sqlite`)** via pemilih folder Android (Download / Flashdisk OTG), **Restore DB**, dan **Auto-Backup Mingguan Otomatis** setiap 7 hari di `backups/ (Internal Tablet Otomatis)`.

---

## Rekomendasi Perangkat untuk Dibeli (Siap Operasional Toko)

### 1. Tablet Kasir Utama (Server Lokal)
- **Samsung Galaxy Tab A9+ 5G (RAM 8 GB / Storage 128 GB, layar 11 inci, kode model SM-X216)**
  - **Penting:** Pastikan pilih varian **5G** (memiliki slot SIM & fitur **Hotspot**), **bukan** varian *Wi-Fi Only*.
  - Layar 11 inci lega untuk tabel iPOS 5, RAM 8 GB kuat menjalankan server lokal + WebView seharian, mendukung USB Type-C OTG dan Bluetooth.

### 2. HP Pencatat / Salesman (Opsional jika pakai Pencatat)
- HP Android apa saja (disarankan minimal RAM 4 GB) — sambungkan ke Wi-Fi Hotspot dari Tablet Tab A9+ 5G lalu scan **QR Pairing**.

### 3. Aksesori Meja Kasir (Full Offline OTG)
| Perangkat | Spesifikasi yang Dicari | Fungsi |
| :--- | :--- | :--- |
| **USB-C Hub with PD (Power Delivery)** | Ujung **Type-C** (ke tablet), minimal **2–3 port USB-A**, dan **1 port Type-C bertanda `PD`** | Menghubungkan printer + scanner + flashdisk sekaligus **sambil mengecas tablet** |
| **Printer Thermal 80mm USB** | Kertas **80mm**, koneksi **USB**, **Auto-Cutter**, standar **ESC/POS** *(misal Epson TM-T82X USB, Xprinter XP-N160II / XP-Q800 USB)* | Cetak struk otomatis langsung keluar & terpotong tanpa dialog |
| **Barcode Scanner** | **USB-A** (colok ke Hub) atau **Bluetooth** | Scan barcode cepat di Kasir, Pembelian, dan Master Data |
| **Keyboard** | Keyboard **USB** (colok Hub) / **Bluetooth** / **Keyboard Case Tab A9+ 11"** | Mempercepat input data & shortcut `F2` / `F7` / `F8` / `Enter` |
| **Flashdisk** | **USB-A** (colok ke Hub) atau **Type-C** | Cadangan ekspor file `.sqlite` fisik |

---

## Checklist Setup Awal Saat Tablet Baru Datang
1. Install APK **Toko Rina POS** di Tab A9+ 5G.
2. Buka **Pengaturan Android → Aplikasi → Toko Rina POS → Baterai → pilih *Tidak dibatasi (Unrestricted)*** agar server lokal (`5001`) tidak dimatikan sistem penghemat baterai saat layar mati.
3. Tes 4 hal sebelum operasional penuh:
   - Nyalakan **Hotspot** tablet → hubungkan HP Pencatat → tes **QR Pairing** & kirim nota.
   - Colok **Printer 80mm** via **USB-C Hub PD** → klik **Simpan & Cetak** → klik *Izinkan* akses USB.
   - Tes **Ekspor DB (`.sqlite`)** ke folder Download / Flashdisk dan coba **Restore**.
   - Atur **Profil Toko & Struk POS** serta **Data User & PIN** di Tab **7. Pengaturan & Sistem**.
