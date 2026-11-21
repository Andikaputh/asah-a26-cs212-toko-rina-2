# ERD konseptual dan peran v0.1

**Status: draf disiapkan untuk ditinjau, bukan pekerjaan yang telah diselesaikan atau disetujui anggota. Tidak ada kode aplikasi.**
Tanggal persiapan: 16 November 2026. Calon peninjau berpasangan: Fajral (backend) dan Azriel (frontend); review belum dilakukan.

## Dasar dan batas rancangan

- Masalah proses saat ini: nota fisik dilanjutkan dengan input ulang ke POS. Sasaran prototipe: satu input petugas, pesanan tersimpan yang sama dibaca kasir, lalu nota tanpa input ulang.
- Persetujuan Dika dan Boni baru mencakup struktur repository. ERD, hak akses, dan aturan transaksi di sini merupakan usulan, bukan keputusan PIC atau tim.
- Persiapan 16–19 November 2026 hanya dokumentasi; implementasi aplikasi tidak dimulai sebelum 20 November 2026.
- Host dan database LAN dipisahkan dari deployment publik beserta database dummy. Tidak ada sinkronisasi otomatis, akses POS produksi, atau janji integrasi maupun penggantian POS.
- Tambahan scope online dan AI masih memerlukan konfirmasi PIC/mentor. Contoh review menggunakan data dummy sampai izin data jelas.

## ERD konseptual untuk dibahas

```mermaid
erDiagram
    BARANG ||--o{ ITEM : dirujuk
    PESANAN ||--|{ ITEM : memuat
    PESANAN ||--o| NOTA : menjadi_sumber
```

Diagram ini bukan skema tabel, migrasi, atau kontrak final. Kardinalitas berikut seluruhnya asumsi yang belum dikonfirmasi.

| Entitas | Makna dan identitas konseptual | Asumsi hubungan yang perlu dikonfirmasi |
| --- | --- | --- |
| Barang | Entri katalog dengan identitas stabil; nama, satuan, dan sumber berizin perlu disepakati | Satu barang dapat dirujuk nol atau banyak item; tiap item merujuk satu barang |
| Pesanan | Satu input yang diterima backend; `order_id` menjadi referensi bersama petugas, kasir, dan nota | Satu pesanan yang dikirim memuat sedikitnya satu item; draf kosong belum dimodelkan |
| Item | Baris rincian barang, jumlah, dan satuan dalam pesanan; bentuk identitas baris belum diputuskan | Tiap item milik tepat satu pesanan; pengulangan barang dan konversi satuan belum diputuskan |
| Nota | Bukti yang bersumber dari pesanan tersimpan; `receipt_id` adalah identitas nota, berbeda dari `order_id` | Usulan nol atau satu nota per pesanan dan satu pesanan per nota; penerbitan ulang atau banyak nota belum diputuskan |

- `order_id` tetap sama dari hasil simpan, daftar/detail kasir, sampai referensi pada nota. Penerbitan nota tidak membuat pesanan baru.
- `receipt_id` bukan pengganti `order_id`. Format, pembangkitan, waktu penerbitan, dan penomoran kedua ID belum ditetapkan.
- ID upaya kirim atau kunci deduplikasi berbeda fungsi dari kedua ID bisnis tersebut; mekanisme dan masa berlakunya perlu kontrak bersama.
- Harga, total, pembulatan, salinan nilai saat transaksi, status bisnis, serta aturan edit/batal belum dibakukan. Model AI tidak menjadi sumber harga atau pemberi otorisasi.

## Usulan matriks akses, bukan izin yang sudah diberikan

“Usulan” hanya bahan review. “Belum ditetapkan” berarti tidak menjadi dasar pemberian akses sampai keputusan tercatat.

| Operasi | Petugas | Kasir | Pemeriksaan backend yang diusulkan |
| --- | --- | --- | --- |
| Membaca katalog yang diizinkan | Usulan boleh | Usulan boleh | Identitas, peran, dan lingkungan data |
| Mengirim satu pesanan dari formulir | Usulan boleh | Belum ditetapkan | Validasi item dan hak membuat; deduplikasi |
| Membaca detail pesanan | Usulan sesuai cakupan yang disepakati | Usulan untuk pekerjaan kasir | Hak pada pesanan tertentu, bukan sekadar mengetahui `order_id` |
| Membaca daftar untuk kasir | Belum ditetapkan | Usulan boleh | Batas visibilitas daftar perlu keputusan PIC |
| Menerbitkan nota dari pesanan tersimpan | Usulan tidak | Usulan boleh | Hak menerbitkan, referensi pesanan, dan cegah penerbitan ganda |
| Mengubah atau membatalkan pesanan; menerbitkan ulang nota | Belum ditetapkan | Belum ditetapkan | Jangan mengasumsikan aturan atau transisi status |
| Mengelola katalog, harga, akun, atau peran | Belum ditetapkan | Belum ditetapkan | Tidak diturunkan otomatis dari dua peran ini |

Menyembunyikan tombol bukan otorisasi. Pemeriksaan wajib berada di backend untuk setiap operasi dan objek. Belum ada rancangan tenant, pemisahan cabang, atau hak lintas pengguna yang disetujui.

## Kebutuhan data minimum untuk diajukan, belum diterima

- Untuk Raddya bersama FS: contoh katalog berizin berisi identitas barang, nama, satuan yang dipakai, dan versi/sumber; harga referensi hanya bila diperlukan serta diizinkan PIC.
- Contoh hubungan pesanan, item, dan nota yang sudah disamarkan, atau contoh dummy yang diperiksa PIC; hindari identitas pelanggan dan rincian pembayaran.
- Keterangan siapa yang memilih barang, memeriksa, dan menerbitkan nota; akses atau ekspor database POS produksi tidak diperlukan untuk review ini.
- Koordinator menangani dokumen permintaan dan bukti izin terpisah. Daftar ini bukan izin pengambilan data atau bukti data sudah tersedia.

## Pertanyaan dan bahan keputusan

1. **Fajral dan Azriel:** apakah kardinalitas, batas draf, pemetaan item, dan pemisahan `order_id`/`receipt_id` sudah mewakili alur UI tanpa input ulang?
2. **PIC melalui Fajral:** siapa boleh membaca pesanan siapa, mengirim, dan menerbitkan nota? Apakah nota tunggal, penerbitan ulang, edit, atau pembatalan diperlukan? Jangan menetapkan aturan sebelum jawaban.
3. **Fajral dan Azriel:** bagaimana backend mengenali retry dari pengiriman yang sama ketika respons hilang, termasuk saat `order_id` belum diketahui browser?
4. **PIC dan Raddya:** contoh katalog/nota apa yang boleh dipakai, bagaimana satuan dan harga dirujuk, dan siapa mengesahkan versi sumber?
5. **PIC/mentor:** apakah batas prototipe LAN serta demo online dummy dan AI dapat diterima? Persetujuan belum dicatat di dokumen ini.

## Rujukan repository

Dasar: [backend](../README.md), [arsitektur](../../../docs/architecture.md), [aliran data](../../../docs/data-flow.md), [pembagian review](../../../docs/team.md), dan [kontrak data](../../../contracts/data/README.md). Pasangan review: [alur petugas dan kasir](../../frontend/docs/alur-petugas-kasir-v01.md).
