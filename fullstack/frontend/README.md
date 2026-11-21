# Frontend

Bahan 16 November: [draf alur petugas dan kasir](docs/alur-petugas-kasir-v01.md), belum implementasi UI.

Pemilik awal: Moh. Azriel Alfaridzin. Pemeriksa awal: Fajral Huda Gustaray.

Area ini memuat tampilan pencatatan pesanan, daftar kasir, pemeriksaan rincian, dan nota. Keputusan menyimpan pesanan tetap berada di backend.

## Batas koneksi

- Panggil backend melalui alamat API yang dikonfigurasi untuk lingkungan lokal atau demo online.
- Jangan menyimpan secret provider atau kredensial database di frontend.
- Jangan memanggil layanan model langsung dari browser.
- Tampilkan keadaan kosong, sedang diproses, berhasil, dan gagal. Jangan memberi status berhasil sebelum backend mengonfirmasi.

## Susunan ketika implementasi dimulai

Gunakan `src/app` untuk komposisi aplikasi, `src/features/orders` untuk alur pesanan, dan `src/shared` untuk komponen yang benar-benar dipakai bersama. Tambahkan `tests` untuk pengujian antarmuka. Folder tersebut dibuat ketika ada kode yang memerlukannya, bukan sebagai folder kosong.

React/Vite dan Axios adalah pilihan rencana. Belum ada manifest paket, server pengembangan, atau UI yang dapat dijalankan dalam commit ini.

Acuan: [API](../../contracts/api/README.md), [aliran data](../../docs/data-flow.md), dan [cara kerja](../../docs/development.md).
