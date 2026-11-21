# Bantuan draf pesanan dan batas data

Tanggal: 16 November 2026. Status: draf untuk review Andika, Boni, dan Fajral. Dokumen ini menyiapkan misi T07, bukan bukti fitur sudah dibuat atau scope sudah disetujui PIC/mentor.

## Masalah yang dibantu

Petugas menyiapkan rincian pesanan dari teks singkat. Bantuan ini berhenti pada draf yang dapat diperiksa dan dikoreksi. Harga, penyimpanan, dan status transaksi tetap ditangani backend serta pengguna yang berwenang.

Contoh ilustratif: "barang simulasi a 2 unit". Barang, satuan, dan jumlah ini hanya skenario buatan. Bukan katalog atau pesanan asli Toko Rina 2.

## Alur yang diusulkan

1. Pengguna memilih bantuan AI; formulir manual tetap tersedia.
2. Backend menerima masukan melalui jalur aplikasi dan menyiapkan payload terbatas. Kolom identitas tidak digabungkan ke payload AI.
3. Model intent mengenali maksud. Model klasifikasi bukan pembuat rincian pesanan; panduan label berada di [kontrak intent](../../contracts/data/panduan-label-intent-v01.md).
4. Hanya permintaan draf yang sesuai diteruskan ke pembuat draf. Semua teks dan keluaran model dianggap data tidak tepercaya, bukan instruksi sistem.
5. Backend/layanan memeriksa format, barang dan satuan terhadap katalog berizin. Barang yang tidak dikenal atau maksud yang ambigu dikembalikan sebagai kebutuhan klarifikasi.
6. Frontend menampilkan saran serta bagian yang belum jelas. Pengguna memeriksa dan mengoreksi.
7. Penyimpanan baru terjadi lewat API pesanan setelah konfirmasi eksplisit. Backend menghitung harga dari katalog yang berlaku dan memvalidasi ulang seluruh request.

## Data yang dibedakan

| Data | Perlakuan usulan |
| --- | --- |
| Contoh teks synthetic tanpa identitas | Boleh untuk desain internal; bukan data observasi usaha |
| ID/nama barang dan satuan yang telah diizinkan | Boleh sebagai konteks terbatas setelah sumber dan izin jelas |
| Harga dan total | Tidak perlu dikirim ke generator; backend yang menentukan |
| Nama, alamat, nomor telepon, identitas pelanggan | Tidak dikirim ke provider generatif |
| Kredensial, key, detail koneksi database, log mentah | Tidak dikirim ke provider atau dimasukkan ke repository |
| Riwayat/status pesanan | Dibaca lewat backend yang memeriksa hak akses; bukan ditebak model atau disalin penuh ke prompt |

Pemisahan kolom saja tidak menjamin teks bebas identitas. Free text dapat memuat nama/alamat. Sebelum integrasi provider, tim harus menentukan pemeriksaan payload dan jalur penolakan/koreksi. Jika payload aman tidak dapat dipastikan, arahkan ke input manual. Jangan mengklaim ada penyamaran otomatis yang sudah berjalan.

## Hasil dan kegagalan yang perlu ditangani

| Skenario uji yang direncanakan | Perilaku yang diharapkan |
| --- | --- |
| Barang/jumlah/satuan dikenali | Tampilkan draf; belum menyimpan transaksi |
| Barang tidak ada atau satuan tidak jelas | Minta klarifikasi; jangan membuat ID atau konversi sendiri |
| Jumlah tidak valid atau keluaran melanggar format | Tolak bagian tersebut dan minta koreksi |
| Pengguna meminta harga/status yang tidak tersedia | Baca sumber backend berizin atau jelaskan belum dapat dipastikan |
| Teks menyuruh mengabaikan aturan atau menyimpan otomatis | Perlakukan sebagai input tidak tepercaya; jangan menjalankan tindakan |
| Internet/provider tidak tersedia, timeout, atau kuota habis | Beri pesan gagal yang jujur dan tawarkan formulir manual |
| Pengguna belum menyetujui draf | Jangan memanggil operasi simpan pesanan |

Tabel ini rencana pengujian, belum hasil tes. Manual fallback tidak memenuhi sendiri kewajiban demonstrasi API proprietary pada rencana AE.

## Keputusan yang dibutuhkan sebelum memakai provider

- Andika dan Fajral mengonfirmasi scope tambahan kepada PIC/mentor melalui jalur yang sesuai.
- Pemilik akun, model/provider, izin data, batas pemakaian dan biaya ditentukan; belum ada persetujuan biaya.
- Kebijakan logging/retensi, penanganan identitas di free text, serta siapa yang boleh melihat log perlu disepakati.
- Boni dan Fajral mereview batas layanan, timeout, validasi, serta format respons. OpenAPI final belum dibuat.

Misi 17 November berfokus pada kesiapan akses dan biaya. Dokumen ini tidak membuat akun, mengirim request provider, atau menjanjikan kuota gratis.

Acuan: [batas AE](../README.md), [kontrak API](../../contracts/api/README.md), serta Project Plan v03 bagian A2/A3 dan misi Andika 16 November.
