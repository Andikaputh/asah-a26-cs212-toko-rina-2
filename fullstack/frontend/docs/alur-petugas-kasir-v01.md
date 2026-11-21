# Alur petugas dan kasir v0.1

**Status: draf disiapkan untuk ditinjau, bukan pekerjaan yang telah diselesaikan atau disetujui anggota. Tidak ada kode aplikasi.**
Tanggal persiapan: 16 November 2026. Calon peninjau berpasangan: Azriel (frontend) dan Fajral (backend); review belum dilakukan.

## Tujuan dan batas

Proses saat ini menggunakan nota fisik lalu input ulang ke POS. Usulan prototipe menggantikan pengulangan input dalam demonstrasi: petugas mengisi sekali, kasir membaca pesanan tersimpan yang sama, lalu membuat nota. Ini bukan janji integrasi atau penggantian POS produksi.

Dika dan Boni menyepakati struktur repository, bukan seluruh rancangan alur ini. Persiapan 16–19 November 2026 tetap berupa dokumen; tidak ada coding aplikasi sebelum 20 November 2026. Host/database LAN dan deployment/database publik dummy terpisah tanpa sinkronisasi otomatis. Tambahan scope online dan AI menunggu konfirmasi PIC/mentor.

## Alur kertas usulan

```mermaid
flowchart TD
    A[Petugas memilih barang, jumlah, satuan] --> B{Validasi formulir}
    B -->|Tidak sesuai| A
    B -->|Sesuai| C[Review ringkasan dan konfirmasi kirim]
    C -->|Belum konfirmasi| A
    C -->|Konfirmasi| D[Kirim satu upaya logis ke backend]
    D --> E{Validasi, otorisasi, deduplikasi backend}
    E -->|Ditolak| F[Tampilkan sebab yang aman, jangan nyatakan tersimpan]
    E -->|Simpan terkonfirmasi| G[Tampilkan order_id dari backend]
    D -->|Timeout atau koneksi putus| H[Hasil simpan belum diketahui]
    H --> I[Periksa hasil atau retry upaya sama dengan deduplikasi]
    I --> E
    G --> J[Kasir membuka order_id yang sama dari backend]
    J --> K[Review rincian tersimpan dan konfirmasi penerbitan]
    K --> L{Backend mengizinkan dan mengonfirmasi nota}
    L -->|Ya| M[Nota dengan receipt_id dan referensi order_id]
    L -->|Tidak atau belum jelas| N[Tampilkan kendala, periksa hasil sebelum ulang]
```

Label pada diagram adalah keadaan interaksi, bukan daftar status bisnis yang telah disetujui. Endpoint, payload, metode autentikasi, dan aturan edit/batal belum ditetapkan.

## Titik pemeriksaan dan konfirmasi

| Titik | Perilaku yang diusulkan untuk ditinjau |
| --- | --- |
| Pilih barang | Gunakan katalog yang diizinkan, bukan barang atau harga buatan AI. Tampilkan keadaan katalog kosong atau gagal dimuat |
| Isi jumlah/satuan | Tolak isian kosong, jumlah yang tidak dapat dibaca atau tidak positif, serta satuan di luar pilihan barang; format desimal dan konversi menunggu konfirmasi |
| Review petugas | Tampilkan barang, jumlah, satuan, dan rincian harga hanya sesuai sumber/aturan yang disepakati; jangan mengarang nilai yang belum ada |
| Konfirmasi kirim | Pengguna memeriksa ringkasan sebelum tindakan simpan. Tahan klik berulang saat menunggu, tetapi jangan menganggapnya cukup untuk deduplikasi |
| Respons backend | Validasi ulang data serta hak akses. Nyatakan berhasil hanya setelah backend mengonfirmasi pesanan tersimpan dan mengembalikan `order_id` |
| Review kasir | Baca ulang pesanan melalui backend, cocokkan `order_id` dan seluruh item, bukan menyalin nota fisik atau membuat input baru |
| Konfirmasi nota | Minta kasir memeriksa rincian sebelum penerbitan. Nota menggunakan data tersimpan; keberhasilan harus dikonfirmasi backend |

## Pengiriman gagal dan pencegahan duplikasi

- Timeout tidak membuktikan simpan gagal. UI membedakan penolakan yang jelas dari hasil belum diketahui; jangan membuat pesanan baru secara otomatis.
- Usulan: satu pengiriman logis memakai identitas deduplikasi yang tetap untuk retry dengan isi sama. Backend perlu mengembalikan hasil pesanan yang sama bila pengiriman sebelumnya sudah tersimpan.
- `order_id` dapat belum diketahui browser ketika respons pertama hilang. Identitas deduplikasi bukan `order_id` dan bukan `receipt_id`; cara pembangkitan, penyimpanan, pengecekan hasil, serta masa berlakunya menunggu kontrak FS.
- Perubahan isi setelah pengiriman ambigu perlu keputusan rekonsiliasi, bukan retry diam-diam memakai identitas lama. Aturan edit/batal tidak ditentukan di sini.
- Kegagalan penerbitan/tampilan nota juga perlu pengecekan hasil sebelum ulang. Mencetak atau membuka tampilan lagi tidak boleh diasumsikan sama dengan menerbitkan nota baru; kebijakannya menunggu PIC.
- Putus LAN ditampilkan sebagai gangguan koneksi. Tidak ada janji simpan offline di perangkat atau sinkronisasi antrean otomatis.

## Batas otorisasi dan identitas

- Petugas diusulkan memilih, memeriksa, dan mengirim pesanan; kasir diusulkan membaca pesanan yang berhak diakses serta menerbitkan nota. Akses baca petugas dan cakupan daftar kasir belum ditetapkan.
- Backend memeriksa identitas, peran, dan izin atas setiap pesanan/nota. Mengetahui `order_id` atau membuka URL tidak memberi hak akses; pembatasan UI saja tidak memadai.
- `order_id` yang sama dipakai sepanjang alur petugas, kasir, dan referensi nota. `receipt_id` mengidentifikasi nota secara terpisah, bukan pesanan baru.
- Usulan satu pesanan memiliki minimal satu item dan nol atau satu nota belum dikonfirmasi. Banyak nota, penerbitan ulang, penggabungan, serta pemecahan pesanan bukan asumsi yang disetujui.
- Tidak ada hak tenant, cabang, admin, perubahan harga, edit, batal, atau perubahan status yang ditambahkan secara implisit. Browser hanya mengakses backend, bukan database, POS, atau provider AI langsung.

## Skenario review kertas, belum hasil pengujian

1. Pesanan dummy dengan beberapa barang: ringkasan petugas, detail kasir, dan nota harus merujuk `order_id` serta item yang sama tanpa input ulang.
2. Jumlah kosong atau satuan tidak sesuai: tunjukkan letak koreksi, jangan nyatakan simpan berhasil. Batas nilai dan format final masih perlu disepakati.
3. Klik berulang dan respons simpan hilang: telusuri retry dengan identitas sama; hasil yang diharapkan satu pesanan, belum dibuktikan oleh aplikasi.
4. Kasir tanpa izin atau akses ke ID yang tidak berhak: backend diharapkan menolak tanpa membocorkan rincian, bukan hanya menyembunyikan tombol.
5. Respons nota hilang: telusuri pengecekan hasil sebelum ulang agar tidak mengasumsikan nota kedua boleh dibuat.

## Pertanyaan untuk review

- **Azriel dan Fajral:** apakah urutan konfirmasi, pesan gagal, pemulihan hasil ambigu, dan pengikatan ID dapat dijelaskan tanpa mengandalkan fitur yang belum dibuat?
- **Fajral:** bagaimana kontrak membedakan penolakan validasi, penolakan izin, dan hasil belum diketahui? Bagaimana retry dengan isi berbeda ditangani?
- **PIC melalui Fajral:** siapa boleh melihat pesanan siapa, kapan nota diterbitkan, serta apakah koreksi, pembatalan, dan penerbitan ulang dibutuhkan? Harga, satuan, dan aturan pembulatan apa yang sah?
- **PIC/mentor:** apakah demonstrasi LAN dan publik dummy serta tambahan AI sesuai scope? Belum ada persetujuan atau review anggota yang diklaim di sini.

Rujukan: [frontend](../README.md), [aliran data](../../../docs/data-flow.md), [kontrak API](../../../contracts/api/README.md), dan [ERD serta matriks peran](../../backend/docs/erd-dan-peran-v01.md).
