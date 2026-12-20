# FS_HANDOFF

FULL PRODUCTION RELEASE: NO-GO. Scope akhir owner adalah handoff AE development, bukan sertifikasi produksi.

## Lisensi perangkat

Browser kandidat tertahan pada dialog aktivasi main: **blocked by device activation**. Owner tidak memiliki kode dan memerintahkan mempertahankan sistem lisensi. Tidak ada bypass, penghapusan gate atau perubahan mekanisme lisensi. Tidak ada mekanisme pengujian resmi lain yang terverifikasi.

FS/penanggung jawab lisensi perlu menyediakan kode resmi per ID perangkat. Teammate membuka aplikasi, mencatat ID yang tampil, meminta kode melalui prosedur resmi, memasukkan kode di dialog, lalu login menggunakan credential development lokal. Kode dan password tidak boleh masuk Git/video. Laptop atau browser lain dapat membutuhkan aktivasi tersendiri.

## Guard profil AE

mainApplication.cjs memasang session server-side dan default-deny API. Database wajib marker disposable dan terpisah dari toko. Server hanya bind localhost. Transaksi/account/config/restore write diblokir409 FS_REVIEW_REQUIRED, kecuali analisis RinaInsight berizin. DB administration, Radar external-provider, Telegram operasional, polling bot dan LAN WebSocket hosting ditahan. Jangan menghapus guard untuk demo. Hash/PIN/password tidak ikut respons user list. Login/logout memakai createSecurity, bukan role localStorage.

## Tugas FS yang didefer

1. Android PosLocalServer security/API compatibility dan toolchain; Gradle8.2.1/JDK24 gagal class version68. Tidak ada APK/perangkat fisik yang lolos sprint.
2. Auth/permissions produksi, seluruh route main, PostgreSQL/migrations dan transaksi satu client sampai commit/rollback. BEGIN IMMEDIATE SQLite tidak otomatis kompatibel dengan pool.query.
3. Compatibility inventory/migrations:17/42pass,25fail.145−20=125lolos, tetapi dedup, frozen conversion, rollback, returns/cancel, competing sales dan admin-init masih perlu rekonsiliasi. Perbaikan accounting/security sumber tetap dipertahankan di worktree asli dan patch review; jangan menerapkan patch wholesale.
4. Stateful browser purchase/returns/opname/transfer/invoice/backup-restore/field orders/pairing, print/export dan responsive pada app gabungan.
5. Historical HPP/stock reconciliation tidak dijalankan. Review pengiriman buy_price ke provider Radar main, advisory dependency, HTTPS/proxy, durable storage dan deployment/owner approvals.

## Primary DS AI

Model RinaFlow-NLP-Intent-Softmax-v2 JSON dan seluruh DS/RAG main 5945cb6 dipertahankan. Loader/inference lokal berhasil; security13/13 dan benchmark29/29pass. FastAPI intent legacy berbeda dari Node ML serving; FS/DS perlu menentukan kontrak canonical. AE tidak mengganti model primer atau men-training ulang.


Basis final diperbarui ke main 5945cb6 setelah jeda: DS sentiment/restock, Axios/v1 dan Cloudflare D1 dipertahankan. Profile AE tetap local Node/disposable; Cloudflare/produksi tidak diaktifkan atau diverifikasi.


Cloudflare D1/Workers dan Docker terbaru dipertahankan tanpa modifikasi. Handoff AE ini memakai Express Node lokal; bridge RinaInsight di Cloudflare belum diaktifkan/diverifikasi. Patch FS yang disertakan adalah review historis terhadap346166a, bukan patch siap diterapkan ke5945cb6.
