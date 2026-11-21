# Toko Rina 2

Capstone tim A26-CS212, Asah 2026 led by Dicoding supported by GoTo.

Proyek ini berfokus pada satu masalah: petugas mencatat pesanan sekali, kasir menerima rincian yang sama, lalu membuat nota tanpa mengetik ulang.

## Status repository

Status 20 November 2026: kandidat lokal sudah memakai React/Axios ke Express/Joi/Knex dan SQLite untuk order manual persisten, sesi/role server, harga server, idempotency dan nota dari order yang sama. Parent menguji dua konteks browser independen pada satu host, lebar 390/1024 px, tanpa overflow/error runtime. Lihat [panduan backend v1](fullstack/backend/README_V1.md) dan [hasil frontend](fullstack/frontend/docs/PARENT_UPDATE_2026-11-20.md). AI baru konfigurasi aman/health/failure path, bukan inference siap pakai. LAN perangkat fisik, UAT dan deployment publik belum terverifikasi. Perubahan ini belum di-commit atau dipush.

Riwayat 19 November: branch fullstack pada `9ea1443` sudah memiliki backend eksperimen dan revisi frontend masih prototipe state lokal. Pada audit 20 November, remote main berubah ke `c25bc43` yang menghapus source frontend; kandidat lokal sengaja tidak menarik penghapusan itu. Sumber legacy tetap dipertahankan.

Atas arahan ketua, **acuan implementasi mulai 20 November adalah keputusan teknis v1 di [contracts/v1](contracts/v1/Keputusan_Teknis_v1.json)** dan [runbook pemulihan](docs/coordination/KEPUTUSAN_IMPLEMENTASI_V1.md). Tidak perlu menunggu seluruh anggota membalas untuk keputusan teknis internal. Izin data, akses akun/biaya, UAT serta kontribusi aktual tetap memerlukan bukti nyata. Tidak ada publikasi/merge otomatis.

Klarifikasi program tentang versi lokal toko dan demo online penilaian terpisah sudah diteruskan Dika; tidak ada sinkronisasi database otomatis. Hal itu tidak sama dengan izin publikasi data atau persetujuan seluruh anggota atas kontrak teknis.

## Mulai dari mana?

| Area | Tanggung jawab | Pemilik awal |
| --- | --- | --- |
| [fullstack/frontend](fullstack/frontend/docs/REVISI_SESUAI_PLAN.md) | Antarmuka petugas, kasir, dan nota | Azriel |
| [fullstack/backend](fullstack/backend/) | API, pesanan, akses, dan penyimpanan | Fajral |
| [ai-engineering](ai-engineering/README.md) | Model intent, layanan model, dan bantuan draf | Andika dan Boni |
| [data-science](data-science/README.md) | Katalog, dataset, analisis, dan evaluasi | Raddya dan Ray |
| [contracts](contracts/README.md) | Kesepakatan API dan format data antarbagian | Pemilik yang mengirim dan menerima data |
| [docs](docs/README.md) | Arsitektur, cara kerja, dan keputusan tim | Seluruh tim |

Pemisahan folder mengikuti area kerja, bukan membatasi siapa yang boleh membantu. Lihat [pembagian dan pemeriksaan](docs/team.md) sebelum mengambil pekerjaan.

## Hubungan antarbagian

```text
frontend -- HTTP API --> backend -- HTTP API --> layanan model
                           |
                           +--> database

data-science -- data dan artefak berversi --> layanan model / backend
```

Frontend tidak membaca database, memuat model, atau memanggil API proprietary secara langsung. Perubahan format data dibahas melalui folder `contracts` sebelum dipakai lintas divisi.

## Bacaan awal

1. [Arsitektur dan batas sistem](docs/architecture.md).
2. [Aliran data dan serah terima](docs/data-flow.md).
3. [Cara mengerjakan perubahan](docs/development.md).
4. [Keputusan struktur repository](docs/decisions/0001-repository-layout.md).

Struktur yang dapat dibaca mesin dicatat dalam [repository-layout.json](repository-layout.json). Itu peta area dan hubungan yang direncanakan, bukan bukti integrasi sudah berjalan.

## Batas commit awal

Pada commit awal, aplikasi belum diimplementasikan. Catatan tersebut bukan status terbaru. Untuk prototipe frontend saat ini baca panduan revisinya. Backend POS legacy tidak boleh dijalankan sebagai layanan publik/data nyata sebelum dialihkan ke kontrak order, validasi, harga server dan otorisasi yang aman. Manifest/dependency untuk implementasi v1 dikunci setelah tes nyata.

Secret, data pelanggan, catatan pribadi, hasil eksperimen besar, dan konfigurasi alat pribadi tidak termasuk isi produk. Tidak ada klaim bahwa prototype sudah siap menggantikan POS toko.
