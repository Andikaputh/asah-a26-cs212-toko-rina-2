# Backend

Bahan 16 November: [draf ERD dan matriks peran](docs/erd-dan-peran-v01.md), belum schema atau aturan akses final.

Pemilik awal: Fajral Huda Gustaray. Pemeriksa awal: Moh. Azriel Alfaridzin.

Backend menjadi pintu masuk untuk katalog, pesanan, status, dan nota. Backend memvalidasi data, memeriksa hak akses, menyimpan pesanan, dan memanggil layanan AI jika pengguna memilih bantuan tersebut.

## Batas tanggung jawab

- Harga dan total dihitung dari katalog serta aturan yang disepakati, bukan jawaban model.
- Data pesanan yang diterima kasir berasal dari penyimpanan yang sama dengan input petugas.
- Pengiriman ulang harus memiliki aturan idempotency yang disepakati agar tidak menggandakan pesanan.
- Akses data dan perubahan status memerlukan pemeriksaan peran pengguna.
- Tidak ada integrasi langsung dengan database IPOS produksi dalam cakupan awal.

## Susunan ketika implementasi dimulai

Gunakan `src/modules/orders` dan `src/modules/catalog` untuk kebutuhan bisnis. Tempatkan koneksi layanan model di `src/integrations/ai`, akses database di `src/db`, serta migrasi pada `migrations`. Tes berada pada folder `tests` aplikasi ini. Buat modul hanya ketika pekerjaannya dimulai.

Express, Joi, dan Knex merupakan pilihan rencana. SQLite lokal dan PostgreSQL demo harus diuji terpisah. Belum ada endpoint, database, migrasi, atau perintah menjalankan backend pada commit ini.

Acuan: [kontrak API](../../contracts/api/README.md), [format data](../../contracts/data/README.md), dan [arsitektur](../../docs/architecture.md).
