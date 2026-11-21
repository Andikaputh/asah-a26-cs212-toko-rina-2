# Permintaan data minimum

Tanggal: 16 November 2026. Status: draf Raddya untuk ditinjau bersama Ray dan Fajral. Belum dikirim ke PIC dan belum memperoleh izin baru. Menyiapkan T04, bukan klaim data sudah tersedia.

## Data yang diminta melalui Fajral

| Kebutuhan | Contoh bentuk yang cukup untuk review awal | Hal yang dikonfirmasi |
| --- | --- | --- |
| Katalog barang | Contoh kecil berisi kode/nama barang serta satuan yang benar | Sumber, alias, pemilik data, dan kapan diperbarui |
| Harga/satuan | Contoh aturan harga yang boleh dipakai pada prototype | Boleh dipakai internal atau publik; tidak menebak konversi satuan |
| Struktur pesanan/nota | Kolom dari contoh yang telah disamarkan | Kolom wajib, alamat hanya bila diantar, serta siapa memeriksa |
| Proses petugas ke kasir | Walkthrough tanpa merekam data pelanggan | Titik input ulang, langkah verifikasi, dan batas kerja kasir |
| Contoh teks permintaan | Kalimat tanpa nama/alamat/nomor pelanggan | Asli atau synthetic, izin penggunaan, serta definisi label |
| Ketersediaan uji | Izin tugas simulasi pada perangkat/jaringan yang sesuai | Siapa bersedia mencoba dan bagaimana feedback dicatat |

Tidak perlu meminta ekspor seluruh transaksi, kredensial POS, database produksi, atau data pribadi pelanggan untuk checkpoint ini.

## Izin dipisahkan

Tanyakan secara terpisah apakah data boleh dipakai untuk desain internal, training/evaluasi model, penilaian capstone, demo publik, dan publikasi di repository. Izin untuk satu tujuan tidak otomatis mencakup tujuan lain.

Catat siapa yang berwenang memberi izin, jenis data, tujuan, batas penyamaran, tempat penyimpanan, serta tanggal/bukti persetujuan. Jangan memasukkan kontak pribadi atau dokumen bukti izin sensitif ke repo publik.

## Jika sumber asli belum jelas

Gunakan [katalog synthetic](../../contracts/examples/catalog.synthetic.v01.csv) untuk membahas bentuk data. Seluruh nama, satuan, dan harga di sana dibuat khusus sebagai ilustrasi. Contoh itu bukan katalog resmi, bukan ukuran manfaat usaha, dan bukan dasar membakukan satuan toko.

Daftar status sumber berada di [inventaris](inventaris-sumber-v01.csv). Status yang belum terverifikasi harus diperbarui dari bukti, bukan dugaan bahwa toko tidak memiliki datanya.

## Pertanyaan review

Raddya memeriksa apakah kolom permintaan cukup untuk pipeline. Ray memeriksa kebutuhan pengukuran. Fajral mengonfirmasi data minimum dan jalur izin dengan PIC yang berwenang. Tidak ada tenggat respons PIC atau kesediaan mencoba yang diasumsikan sudah disetujui.
