# Rancangan draf pesanan dan konfirmasi v01

Target misi Andika: 18 November 2026, T07. Disiapkan lebih awal pada 17 November 2026. Status: spesifikasi untuk review Fajral, Azriel dan Boni; bukan kontrak final, implementasi aplikasi atau hasil API proprietary.

## Tiga objek yang tidak boleh dicampur

1. Keluaran generator: usulan barang, jumlah, satuan dan bagian yang perlu klarifikasi. Tidak mempunyai harga, order_id, otorisasi, atau bukti persetujuan manusia.
2. Draf aplikasi: backend memvalidasi usulan terhadap katalog, memberi draft_id/revisi dan status tinjauan. Draf bukan pesanan yang sudah dikirim ke kasir. Tidak menyiratkan adanya tabel draf permanen.
3. Pesanan sah: baru dibuat lewat operasi backend terpisah sesudah pengguna berwenang memeriksa dan menekan konfirmasi kirim. order_id berasal dari penyimpanan backend, bukan generator atau draft_id.

## Skema dan contoh yang bisa diperiksa

- [JSON Schema internal](../../contracts/data/generative-draft.schema.v01.json).
- [Contoh synthetic beserta harapan validasi](../../contracts/examples/generative-draft.synthetic.v01.json).
- [Katalog synthetic referensi](../../contracts/examples/catalog.synthetic.v01.csv).

Keluaran generator hanya berisi items dan clarifications. Tiap item memiliki product_id, quantity, unit; nilai yang belum jelas adalah null, bukan angka/ID tebakan. Quantity harus berupa angka positif bila ada. Field tambahan ditolak, termasuk harga, total, order_id, confirmed, dan action.

Clarifications memuat item_index berbasis nol, field dan reason_code. Untuk permintaan kosong, item_index null, field request, reason_code empty_request. Untuk item yang belum jelas, indeks harus merujuk item yang ada. Setiap field null wajib mempunyai klarifikasi yang sesuai. Pesan UI berasal dari pemetaan reason_code aplikasi, bukan instruksi bebas model.

JSON Schema memeriksa bentuk. Validasi semantik tetap diperlukan: ID harus ada pada katalog yang disetujui, satuan harus cocok, indeks klarifikasi benar, dan keluaran kosong tanpa alasan ditolak. Jangan mengonversi satuan atau menggabungkan baris barang secara diam-diam. Aturan pecahan jumlah dan konversi menunggu metadata satuan dari DS/FS.

Skema ini kontrak internal, bukan payload SDK siap pakai. Dokumentasi S4 menjelaskan structured output Gemini menggunakan subset JSON Schema dan nilai tetap perlu divalidasi. Adapter provider dan kompatibilitas model harus diuji terpisah setelah akses tersedia; hasil validasi lokal tidak membuktikan dukungan API.

## Status aplikasi yang diusulkan

| Kondisi setelah validasi | Status draf | Boleh simpan pesanan? |
| --- | --- | --- |
| Struktur salah, ID/satuan palsu atau indeks salah | rejected | Tidak |
| Ada bagian belum jelas dan alasan konsisten | needs_clarification | Tidak |
| Semua bagian lengkap dan lolos katalog | ready_for_review | Belum, pengguna harus meninjau |
| Pengguna mengubah barang/jumlah/satuan | perlu validasi ulang revisi terbaru | Tidak menggunakan persetujuan revisi lama |
| Pengguna batal atau belum menekan konfirmasi | tetap draf/dibatalkan | Tidak |
| Pengguna berwenang mengonfirmasi, backend memeriksa ulang | diteruskan ke operasi pesanan | Hanya oleh backend, bukan model |

Nama status draf bukan pengganti status transaksi FS seperti diproses/berhasil/gagal; format final perlu disepakati.

## Alur persetujuan

1. Formulir manual tetap tersedia. Memilih bantuan AI bukan persetujuan mengirim pesanan.
2. Backend memeriksa hak akses, izin data dan batas penggunaan sebelum jalur provider. Payload yang tidak dapat dipastikan aman tidak dikirim; pengguna kembali ke form manual.
3. Generator mengusulkan item saja. Backend memeriksa JSON dan katalog; raw response tidak dieksekusi sebagai perintah.
4. Frontend menampilkan draf, nama barang dari katalog, jumlah, satuan, klarifikasi dan harga/total dari backend. Harga pokok dari ekspor bukan harga jual.
5. Pengguna memperbaiki bagian belum jelas. Setiap perubahan membuat hasil tinjauan sebelumnya tidak berlaku.
6. Hanya aksi konfirmasi kirim oleh pengguna berwenang yang memanggil operasi pesanan backend. Boolean confirmed dari model/klien saja bukan otorisasi. Backend memeriksa hak pada draft/revisi terbaru, isi pesanan, serta sumber harga yang berlaku.
7. Jika harga berubah sejak tinjauan, tampilkan ulang ringkasan dan minta konfirmasi baru, bukan menerima harga model. Mekanisme harga/revisi dan batas masa tinjauan perlu review FS.
8. Setelah simpan berhasil, backend mengembalikan order_id dan kasir membaca pesanan tersimpan yang sama. Retry menggunakan mekanisme idempotency yang disepakati FS, tidak membuat pesanan ganda. Implementasi/detail kontrak FS belum ditetapkan oleh dokumen ini.

## Kasus integrasi yang masih harus diuji saat aplikasi ada

| Skenario | Harapan | Status saat ini |
| --- | --- | --- |
| Provider timeout, gagal atau batas habis | pesan jujur dan form manual, tidak auto-retry | rencana, belum runtime |
| Belum konfirmasi | tidak ada operasi simpan | rencana, belum runtime |
| Generator/klien mengaku confirmed | tidak menjadi dasar otorisasi | rencana, belum runtime |
| Revisi/harga berubah | validasi dan tinjauan ulang | rencana, belum runtime |
| Respons simpan hilang lalu retry | tidak menggandakan pesanan | rencana, belum runtime |
| Akun tidak berwenang/ID pesanan orang lain | backend menolak | rencana, belum runtime |

Contoh synthetic boleh divalidasi lokal sekarang. Pengujian lokal tersebut hanya pemeriksaan spesifikasi dan aturan referensi, bukan bukti alur di atas sudah berjalan.

## Review yang dibutuhkan

- Fajral: kode/satuan/harga yang menjadi sumber sah, batas hak akses, operasi simpan serta kontrak idempotency.
- Azriel: tampilan klarifikasi, revisi, ringkasan harga dan tombol konfirmasi yang tidak otomatis.
- Boni: adapter schema, penolakan keluaran invalid, serta pemisahan versi generator dengan model intent.
- Raddya sebagai sumber data: versi katalog, metadata satuan dan label/provenance; tidak diminta menyelesaikan seluruh dataset untuk memulai review.

Acuan: Misi_Harian_Master_v01.json, Andika 2026-11-18; tracker sheet Andika baris 5; Project Plan v03 F1/F2/A2/A3; [kesiapan provider](kesiapan-provider-dan-biaya-v01.md); [ERD usulan](../../fullstack/backend/docs/erd-dan-peran-v01.md).

S4, diperiksa 17 November 2026: `https://aistudio.google.com/docs/structured-output`.
