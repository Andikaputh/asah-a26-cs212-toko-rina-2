# Acuan aktif FS: pesanan tanpa input ulang

Revisi lokal 19 November 2026, berdasarkan Project Plan v03 dan checklist Asah dari ketua tim. Project Plan tidak diubah untuk membenarkan tambahan fitur di kode.

## Versi dan batas kesiapan

Audit 20 November: remote main sudah `c25bc43` dan source frontend di main dihapus; branch `origin/fullstack` tetap `9ea1443`. Kandidat lokal pada branch `fix/fs-align-project-plan-2026-11-19` mempertahankan source tim dan kini memiliki integrasi HTTP React/Axios ke backend v1 Express/Joi/Knex/SQLite. Dua konteks browser independen pada satu host sudah membaca order/nota yang sama, dengan data synthetic. Ini bukan bukti dua perangkat LAN, UAT atau deployment. Tidak ada commit, push atau merge dari revisi ini. Hasil terbaru: `backend/README_V1.md`, `frontend/docs/PARENT_UPDATE_2026-11-20.md`, serta laporan daily parent.

README POS lama disimpan identik di `docs/arsip/README_POS_9ea1443_SEBELUM_PENYELARASAN.md`. Klaim dalam arsip bukan bukti fitur berjalan atau kewajiban baru.

## Fokus wajib dari plan

- **F1:** petugas memilih barang, jumlah/satuan, alias pemesan dan alamat bila diantar; memeriksa dan mengirim sekali. Server memvalidasi serta menyimpan satu ID pesanan.
- **F2:** kasir membaca ID/rincian yang sama, memeriksa lalu membuat nota digital tanpa input ulang. Harga/total berasal dari katalog backend yang sah.
- **F3:** alur inti berjalan di dua perangkat pada LAN walau internet mati. Demo penilaian memakai browser publik termasuk ponsel, data synthetic dan database online terpisah. Tidak perlu APK atau sinkron lokal-online.

State browser, gambar preview dan socket broadcast tidak membuktikan order persisten sampai kasir. Nota digital tidak mensyaratkan pembayaran, pemotongan stok atau printer tertentu.

## Bedakan Main dan Side Quest

Enam Main FS menilai masalah/pengguna, dua fitur utama, hasil sesuai input, status aksi, kemudahan/panduan serta web publik termasuk ponsel.

Enam belas Side FS: FE/BE decoupled, bundler, Express/API konvensional, CSS framework, Axios, persistensi, GenAI lewat backend, hasil DS relevan, riwayat GenAI, validasi schema, penanganan kegagalan, mockup, responsivitas beserta alasan desain, Git/GitHub, kontrak lintas LP dan deploy free tier. Dependency saja bukan bukti pemenuhan.

**Pembelian, utang/piutang, HPP/laba, stock opname, forecasting/restok, OCR faktur, pembayaran, APK dan kewajiban printer bukan daftar Side Quest FS Asah.** Jangan mengubah tugas DS/AE menjadi forecasting/OCR hanya karena tampilan eksperimennya sudah dibuat.

Kode eksperimen disimpan, tetapi keluar dari navigasi/prioritas utama. Pembukaan kembali fitur tambahan memerlukan keputusan manfaat, kapasitas dan dampak scope setelah Main aman.

## Urutan kerja Fajral

1. Sepakati kontrak katalog/order/status/nota dengan Azriel dan penerima AE/DS. Proposal belum sama dengan disepakati.
2. Implementasikan `/api/v1/products`, `/api/v1/orders`, detail pesanan dan nota. Pesanan bukan checkout finansial lengkap.
3. Terapkan Joi, harga/total dari server, auth dan hak akses server. Jangan mempercayai role atau nilai harga dari browser.
4. Simpan order/items secara atomic, idempotency dan konflik payload. `db.serialize` saja bukan transaksi BEGIN/COMMIT/rollback.
5. Uji SQLite lokal dan PostgreSQL demo. Polling sederhana boleh didahulukan; socket tidak menggantikan database/recovery.

## Urutan kerja Azriel

1. Hubungkan katalog/form/daftar kasir/nota melalui Axios sesuai kontrak, bukan state demo yang diakui sebagai order server.
2. Bedakan draf, proses kirim, diterima server, belum terkonfirmasi dan gagal. Retry memakai key sama.
3. Uji ponsel/kasir, validasi, koreksi, panduan serta nota dari data tersimpan.
4. AI wajib ditinjau pengguna; fitur belum terhubung ditandai belum tersedia, bukan sukses palsu.
5. Jalankan build/test dan pemeriksaan silang. Kerja berpasangan boleh; catat pemilik bagian dan penerima handoff.

PR #4-#6 menyebut kerja bersama Fajral/Azriel. Akun commit bukan ukuran tunggal kontribusi.

## Gerbang PR dan target plan

Setiap PR mengacu F1/F2/F3 atau M-FS/S-FS, mencantumkan hasil build/test sebenarnya, batas belum tersedia serta penerima review. Checkbox penulis bukan bukti persetujuan penerima. Jangan unggah key, workbook mentah, database usaha atau data pelanggan.

Target tetap 22 November untuk vertical slice, 29 November untuk dua fitur bisnis dan integrasi awal, serta 6 Desember untuk seluruh Main terhubung/diuji. Side relevan dikerjakan setelah jalur wajib aman. Tidak ada deadline baru atau klaim target tercapai dari revisi ini.

Baca `frontend/docs/REVISI_SESUAI_PLAN.md` untuk hasil eksekusi dan batas simulasi revisi UI. Rekap 22 checklist memisahkan bukti, kesenjangan dan tindakan; tidak menandai Main selesai hanya karena sudah direncanakan.

Backend POS legacy tetap eksperimen yang dipertahankan, bukan entry aktif v1. Jalankan `npm run start:v1` hanya setelah explicit synthetic setup sesuai `backend/README_V1.md`. Frontend terbaru sudah HTTP, sedangkan laporan revisi UI 19 November adalah riwayat prototipe. Jangan mengekspos layanan lokal sebagai deployment publik atau memasukkan data toko nyata tanpa izin dan penilaian keamanan terpisah.
