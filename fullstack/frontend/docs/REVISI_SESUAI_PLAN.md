# Revisi frontend terbatas sesuai Project Plan

> Catatan historis prototipe 19 November 2026. Entry aktif kini memakai HTTP v1; lihat `DAILY_2026-11-20_HTTP.md` untuk perubahan, perintah, hasil uji dan batas verifikasi terbaru. Source prototipe di bawah tetap disimpan sebagai `src/PrototypeApp.jsx`.

Tanggal: 19 November 2026. Branch kerja: `fix/fs-align-project-plan-2026-11-19`.

## Hasil dan batas ruang lingkup

Entry aktif sekarang memusatkan latihan pada **Petugas input pesanan -> Kasir membaca pesanan yang sama -> pratinjau nota digital**, ditambah Panduan. Ini **prototipe lokal**, bukan aplikasi operasional atau integrasi FS yang selesai.

- Tidak ada login otomatis, akun baru, PIN, registrasi atau approval pada pengalaman aktif. Pilih peran hanya mensimulasikan Petugas/Kasir, bukan autentikasi atau batas keamanan.
- Draf, antrean dan pilihan nota menggunakan satu reducer React di memori tab browser yang sama. Ganti peran tidak mengganti sumber pesanan. Refresh menghapus semuanya, termasuk peran. Tidak ada localStorage baru, database, sinkron lintas tab/perangkat, atau koneksi backend.
- Data awal kosong. Nama barang, satuan, jumlah dan harga diisi manual untuk latihan, tanpa katalog, akun atau pelanggan rekaan. Jangan masukkan data UMKM/pelanggan asli.
- Kasir dapat membaca rincian dan menampilkan nota dengan item/total yang sama. Nota dilabeli simulasi, bukan bukti pembayaran, belum diverifikasi, tidak dikirim dan tidak disimpan ke server. Tidak ada tombol kirim/pembayaran palsu.
- Kesalahan berasal dari validasi aktual: peran tidak sesuai, draf kosong, nama/satuan kosong, jumlah/harga bukan bilangan bulat positif, batas integer aman, atau pesanan tidak ditemukan. Tidak ada spinner, delay, status online maupun loading API rekaan karena belum ada operasi asinkron.
- Panduan menjelaskan langkah manual dan anjuran tetap memakai pencatatan toko yang disepakati selama integrasi belum tersedia.

## Implemented / reused / deferred

| Bagian | Keputusan |
| --- | --- |
| `src/App.jsx` | Entry prototipe terbatas dengan empat navigasi: Input pesanan, Antrean kasir, Nota digital, Panduan. |
| `src/prototype/orderFlow.js` | State murni untuk draf multi-item, antrean lokal ber-ID `SIM-*`, role simulator, validasi, pilihan nota. Tidak memanggil endpoint transaksi finansial lama. |
| `src/LegacyApp.jsx` | Salinan persis App lama, diverifikasi dengan `git show HEAD:fullstack/frontend/src/App.jsx \| cmp - src/LegacyApp.jsx`. Tidak diimpor oleh entry aktif dan tidak memiliki tautan aktivasi. |
| Semua view/context lama | Dipertahankan sebagai karya eksperimental tidak aktif. AuthContext lama, termasuk perilaku default admin, dan SyncContext dummy tidak masuk dependency graph entry aktif. Jangan mengaktifkan ulang tanpa audit autentikasi dan kejujuran status. |
| Empat `06_laporan/sheets/Laporan*.jsx` | Hanya membetulkan kedalaman import `utils/currencyFormatter` dan `config/appConstants`: empat menjadi lima `../`. Tidak mengubah data/fitur laporan. |
| Identitas visual | Menggunakan nama Toko Rina 2, formatter rupiah dan tema lama. Dasar navy `#0b1329`, panel `#111e38`, input `#080e1e`, aksen `#38bdf8`, peringatan `#f59e0b`, teks `#f8fafc`. Tetap stack Inter/sans-serif yang sudah ada, tanpa font/aset baru. Header + status jujur + navigasi alur + panel kiri-rata; form menyesuaikan ponsel/tablet. |
| Pembelian, hutang/piutang, persediaan penuh, keuangan, restok | Tidak ada pada navigasi aktif. Kode lama tidak dihapus. |
| AI/DS | Fitur/metrik yang belum tersambung tidak ditampilkan. Tidak membuat prediksi, akurasi atau data AI/DS palsu. Kontrak DS/AE tidak disentuh. |
| APK, Wi-Fi Direct, printer/scanner/OTG | Tidak menjadi prasyarat alur aktif. Tidak diimplementasikan dalam revisi ini. |
| API, persistensi, autentikasi server, nota resmi, pengiriman | Ditunda untuk pekerjaan tim sesuai kontrak yang disepakati, bukan diklaim selesai. |

## Verifikasi nyata

Lingkungan yang dipakai: Node `v24.19.0`, npm `11.17.0`, Vite terpasang `5.4.21`. Memakai `node_modules` yang sudah ada. Tidak install/upgrade paket, tidak menambah Axios atau dependency lain. Perubahan package hanya menambah script `test`. Test SSR memakai esbuild yang sudah tersedia melalui Vite.

### TDD

Sebelum mengubah kode produksi, regression test import dijalankan dan **RED (1 gagal)**: delapan import pada empat lembar laporan tidak dapat di-resolve. Setelah koreksi path: **GREEN (1 lulus)**.

Slice berikutnya masing-masing diamati RED sebelum implementasi:

1. Entry aktif masih mengimpor layout admin/AuthProvider/SyncProvider; kemudian GREEN dengan entry empat menu, tanpa sesi implisit, dan status simulasi yang dirender melalui SSR.
2. Model alur lokal belum tersedia; kemudian GREEN untuk Petugas -> antrean -> Kasir -> nota dengan objek pesanan yang sama dan total 24000 dari input latihan.
3. Peran invalid belum menghasilkan error; kemudian GREEN untuk validasi aktual dan error yang dapat ditindaklanjuti.
4. Browser nyata menunjukkan RED `Input pesanan belum menyediakan formulir barang manual`; setelah wiring formulir/reducer, alur nyata GREEN.

`npm test` (sama dengan `node --test tests/*.test.mjs`):

```text
 tests 4
 pass 4
 fail 0
 cancelled 0
 skipped 0
 todo 0
```

Empat test mencakup dependency graph/SSR navigasi dan status jujur, role awal null dan alur satu sumber data, validasi dan kesalahan, serta resolusi seluruh import relatif source yang dipertahankan. Ini bukan empat suite integrasi backend.

### Build

Build awal benar-benar gagal: `Could not resolve "../../../../utils/currencyFormatter"` dari `LaporanKasBank.jsx`.

`npm run build` setelah revisi:

```text
vite v5.4.21 building for production...
36 modules transformed.
dist/index.html                   1.04 kB | gzip: 0.58 kB
dist/assets/index-BSjNRvgo.css    3.53 kB | gzip: 1.31 kB
dist/assets/index-CFw7Blos.js   149.63 kB | gzip: 48.15 kB
built in 789ms
```

Exit code 0. `git diff --check` juga exit code 0. Output build hanya mencakup graph aktif, bukan pembuktian semua fitur eksperimental bisa dijalankan.

### Browser nyata

`tests/browser-smoke.mjs` mengekspor fungsi yang menerima Playwright `Page`; dapat dipanggil dari runner Playwright yang tersedia, tanpa menambah dependency frontend. Jalankan server lokal terlebih dahulu:

```sh
npm run dev -- --host 127.0.0.1 --port 5178 --strictPort
```

Contoh dari runner yang sudah memiliki Playwright:

```js
import browserSmoke from './tests/browser-smoke.mjs';
await browserSmoke(page, 'http://127.0.0.1:5178');
```

Script ini sudah dieksekusi di browser nyata melalui tool Playwright. Hasil:

- Draf kosong menampilkan error aktual.
- Barang latihan: 2 pcs x Rp 12.000 -> antrean Kasir -> nota simulasi SIM-1, total Rp 24.000 yang sama.
- Refresh mengembalikan pilihan peran kosong dan antrean kosong.
- `pageErrors: []`, `fetchOrXHR: []` sepanjang smoke alur.
- Viewport 390 x 844: document width 390, tidak ada horizontal overflow.
- Viewport 1024 x 768: document width 1024, tidak ada horizontal overflow.
- Tinggi target tombol navigasi 47.59375 px pada kedua viewport, di atas 44 px.
- Screenshot tablet diperiksa: navy/cyan lama dipertahankan, status simulasi terbaca, form dan tombol tidak terpotong.

## Keterbatasan / temuan yang sengaja tidak diambil alih

- Belum ada uji kontrak atau end-to-end server, perangkat nyata, autentikasi/otorisasi, payment, database atau pengiriman nota. Pergantian peran bukan pengamanan.
- Belum ada ubah/hapus item draf, katalog, dukungan kuantitas pecahan, atau arsip pesanan. Untuk mengulang dari nol, refresh tab sesuai peringatan kehilangan data. Harga/jumlah pada prototipe dibatasi bilangan bulat positif.
- Saat eksplorasi bundling entry lama, ditemukan `ProfilTokoStruk.jsx` mengimpor `APP_CONSTANTS` yang tidak diekspor `appConstants.js`. Tidak diperbaiki karena fitur pengaturan itu kini tidak terjangkau dan berada di luar koreksi alur terbatas. Jangan menganggap `LegacyApp` siap diaktifkan hanya karena build aktif lulus.
- Test resolusi import relatif hanya memastikan target path ada; tidak menjamin named export dan perilaku semua modul legacy benar.
- Backend dan file shared/root tidak diedit oleh pekerjaan frontend ini. Tidak ada akses data UMKM mentah, commit, push, merge atau deploy.

## Handoff tim, bukan mengambil seluruh backlog

Pembagian berikut usulan pekerjaan lanjutan, bukan penetapan ulang ownership Project Plan. Sesuaikan dengan pembagian Azriel/Fajral yang sudah disepakati.

- **Fajral (backend/API/database):** sepakati serta implementasikan kontrak order/item, ID/status, otorisasi per peran, validasi, idempotency dan penyimpanan persisten. Jangan menyamakan endpoint transaksi keuangan lama dengan endpoint order tanpa kontrak yang cocok. Tulis integration test di server.
- **Azriel (frontend/UI/nota):** gunakan panel/form/panduan ini sebagai titik uji alur; setelah kontrak tersedia, sambungkan satu adapter data bersama dan status loading/error nyata. Ganti simulator peran dengan autentikasi server yang benar; nota mengambil data order tersimpan yang sama. Tulis contract/browser test bersama Fajral.
- **Keduanya:** verifikasi kebutuhan langsung terhadap Project Plan bersama parent/reviewer sebelum menambah scope. AI/DS/AE hanya disambungkan memakai kontrak tim yang disepakati, bukan direkayasa dalam revisi frontend ini.
