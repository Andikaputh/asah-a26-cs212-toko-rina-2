# Full-Stack

Fajral dan Azriel mengerjakan dua aplikasi yang terpisah:

- [frontend](frontend/README.md): antarmuka yang dipakai petugas dan kasir.
- [backend](backend/README.md): API dan aturan yang menentukan apakah pesanan dapat disimpan atau diproses.

Keduanya terhubung melalui HTTP API. Frontend tidak mengimpor kode internal backend, dan backend tidak memuat komponen tampilan.

Kontrak yang melintasi batas aplikasi disimpan di [contracts/api](../contracts/api/README.md). Dependensi, environment, tes, dan cara menjalankan tiap aplikasi dikelola pada folder aplikasi masing-masing.

Pilihan dari Project Plan adalah React/Vite untuk frontend serta Express/Joi/Knex untuk backend. Versi dan paket belum dikunci pada commit struktur ini.
