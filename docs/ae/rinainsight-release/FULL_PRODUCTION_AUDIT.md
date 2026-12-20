# Final Release Report — Toko Rina 2 / RinaInsight

**Keputusan: NO-GO untuk integrasi/push ke main atau deployment.** Ini checkpoint yang diuji, bukan penyelesaian seluruh Phase 7A–7D. Source operasional lama dan paket rekonsiliasi main adalah dua konteks pengujian berbeda.

## Referensi dan direktori

- Kandidat final: `E:\Capstone\Toko Rina Release Candidate 346166a`.
- Branch kandidat: `main`; HEAD/base `346166afe72c2d10c0268e106183c1ebf3f61029` (PR #13, merge 19 Desember 2026 23:54:51 WIB).
- Kandidat awal `E:\Capstone\Toko Rina Release Candidate` berbasis `18ce120` dipertahankan sebagai arsip pemeriksaan, bukan kandidat final.
- Worktree sumber tetap `C:\Users\BS-Windows\.codex\worktrees\rinainsight\Capstone-Project-ASAH-Toko-Rina`, branch `feat/ae-rinainsight-agent`, HEAD `8ef43be4dc66f7502dde189b0a52be268f896c3e`.
- Repository: https://github.com/Andikaputh/asah-a26-cs212-toko-rina-2 . Tidak ada commit, add, merge, rebase, push, PR, tag atau deployment otomatis.

Main berubah saat sprint berlangsung: pemeriksaan awal mendapatkan 18ce120, pemeriksaan ulang menemukan 346166a. Kandidat baru dibuat dengan clone fresh pada commit baru. Fetch pembanding hanya dilakukan pada kandidat lama; referensi Git worktree sumber tidak di-fetch atau diubah.

## Apa yang benar-benar selesai

1. Inspeksi main dan pemetaan tiga arah berbasis merge-base historis: 403 file nonoverlap awal dan 43 overlap. Empat belas perubahan tracked FS yang belum dapat diintegrasikan dengan aman dikembalikan ke isi main **hanya pada kandidat buatan sprint**, lalu dimasukkan ke patch review. Tidak ada pending work sumber yang dibuang.
2. Kandidat terbaru mempertahankan semua tracked source main. Diff tracked kandidat hanya README dan .gitignore; Supporting AI/tests/dokumen ditambahkan tanpa mengaktifkan bridge produksi atau menimpa entry point main. `integration-proposals.patch` mencakup 45 path terhadap main terbaru dan **tidak boleh diterapkan secara menyeluruh**: patch masih mencakup penggantian source yang memerlukan rekonsiliasi fitur FS/DS.
3. Main terbaru membawa model terlatih `ai-engineering/models/rinaflow_intent_model.json` dan pipeline Node Telegram/RAG. Model berhasil dimuat dan menjalankan inferensi lokal; seluruh file DS/main baru dipertahankan. Temuan lama “artefak belum tersedia” tidak lagi berlaku untuk 346166a.
4. Empat launcher root PowerShell dibuat: setup, doctor, start recording/live, stop. Setup fresh berhasil di dua direktori bernama dengan spasi, memakai lockfiles tanpa upgrade versi. Config template hanya dibuat jika .env belum ada; tidak ada .env sumber ditimpa.
5. Bug onboarding diperbaiki: seeder mencari purchases DDL di migrations.js canonical, dengan fallback untuk checkout lama yang masih menyimpannya di dbConnection.js. Seeder tidak membuka database toko dan menolak overwrite runtime yang sudah ada.
6. Perbaikan ketersediaan saat outage: start tetap dapat mempertahankan aplikasi ketika provider preflight gagal, dengan worker/delivery nonaktif, tanpa model/provider fixture pengganti. Worker/preflight command tetap fail-closed. Jalur ini diuji dengan preflight terkontrol; bukan uji outage provider sungguhan pada aplikasi hosting.
7. Recording source benar-benar dijalankan satu perintah, tetap tersedia lebih dari 60 detik, memakai runtime baru, login asli, rekomendasi backend fixture, pratinjau, serta logout. Stop melalui launcher berhasil dan lease dilepas.
8. Clock-trigger CronTrigger nyata diuji pada menit berikutnya, bukan hanya DateTrigger demonstrate-now. Analisis terkontrol tersimpan dan jadwal dipulihkan ke 06/12/18 Asia/Jakarta; worker berhenti.
9. Preflight live NVIDIA/Tavily sekali berhasil tanpa pesan nyata. Delapan kontrak Express asli diuji lewat HTTP AI terkontrol dan semuanya lolos, termasuk kasus yang sebelumnya di-skip karena tidak ada service.
10. Panduan setup Indonesia 18 bagian, recording lima menit, deployment/rollback, matriks fitur, Git manual, dan PDF tujuh halaman dibuat. PDF dibuka, teks diperiksa dan seluruh halaman dirender/diinspeksi; tidak ditemukan clipping keluar halaman.

## Hasil pengujian — jangan digabungkan lintas konteks

| Konteks | Pemeriksaan | Hasil teramati |
|---|---|---|
| Kandidat final 346166a | Full Python / environment baru dari lock | **425 passed**, 1 deprecation warning; 81,51 detik |
| Kandidat final | Main DS/RAG security | **13/13 passed**, tanpa key/API eksternal |
| Kandidat final | Main RAG benchmark | **29/29 passed**; rata-rata retrieval 5,65 ms pada mesin ini |
| Kandidat final | Model Node lokal | loaded=true; 12 kelas, 2.600 fitur; contoh intent tanya_harga_stok confidence 0,73; cold inference sekitar 4,44 ms |
| Kandidat final | Delapan Express contracts asli, termasuk actual controlled HTTP | **8/8 passed**, 0 skip |
| Kandidat final | Host + monitoring contracts | **9 passed**; terpisah dari server main |
| Kandidat final | Unified adapter contracts pada isolated harness | **10 passed**; tidak berarti entry point main sudah memasang adapter |
| Kandidat final | Frontend regressions | **37 passed, 1 failed**: bootstrap main belum memasang development adapter RinaInsight |
| Kandidat final | Vite production build | **Passed**; warning chunk >500 kB tetap ada |
| Kandidat final | DOM checker baseline 60c2a0d, tidak diubah | **Failed**: 19 static IDs, 11 resolved static references, 3 static dan 2 dynamic handlers tidak cocok |
| Kandidat final | Inventory + migrations compatibility, disposable SQLite | **17 passed, 25 failed dari 42**; lihat rincian di bawah |
| Kandidat final | npm ci, locked pip deps, native SQLite, pip check | **Passed**; lockfile tetap |
| Kandidat final 346166a | Wheel build isolated + pip check | **Passed**; initial --no-build-isolation gagal karena setuptools tidak ada; build isolation sesuai pyproject berhasil |
| Source RinaInsight | Full backend aggregate | **111 passed, 1 skipped**; skip actual HTTP kemudian diverifikasi melalui 8/8 kontrak pada kandidat |
| Source RinaInsight | Full frontend | **55 passed**, 0 failed |
| Source RinaInsight | Focused schema / scheduler / startup | 31 passed + 1 failed pada mock test baru; mock socket diperbaiki, **3/3 startup passed**; suite final kandidat 425 mencakup perbaikan ini |
| Source RinaInsight | Browser | login admin, navigasi operasional, pairing dialog, recording fixture, preview, logout diamati; bukan seluruh stateful workflow |
| Android kandidat awal | assembleDebug | **Failed**, Gradle 8.2.1/JDK24: Unsupported class file major version 68 |
| Root scripts | Syntax | PowerShell 7 dan Windows PowerShell **5.1.26100.10248 parsed successfully**; setup/start/stop source dan candidate fail-closed diuji |

Metadata accuracy/F1 model berasal artefak evaluasi tim. Sprint ini tidak mengulang training atau mengevaluasi ulang dataset independen; jangan menyebut nilai metadata sebagai hasil eksperimen baru.

## Inventori dan keamanan — blocker kritis

Kasus asli pada kandidat final **145 − (1 DUS × 20) = 125 lolos**. Namun itu tidak mengesahkan seluruh implementasi main. Compatibility suite menemukan kegagalan frozen conversion/history, faktor/satuan/qty invalid, deduplikasi pengiriman transaksi, pembatalan dan retur, atomic rollback, competing file-backed sales, negative-stock policy, invoice edit, dan penolakan total/piutang dari browser. Admin initialization juga tidak kompatibel. Beberapa kegagalan menunjukkan kontrak source/main belum dipadukan, bukan satu akar masalah yang sama.

Jangan menyalin source transactionRepository secara utuh untuk membuat test hijau. FS harus mempertahankan fitur main dan memasukkan validasi server-side, journal/dedup, accounting serta transaksi atomik. Source memakai BEGIN IMMEDIATE/SQLite connection per mutation, sedangkan pgAdapter main memakai pool.query per statement; PostgreSQL memerlukan transaksi dengan satu client sampai commit/rollback. Tidak ada migrasi produksi atau rekonsiliasi stok/HPP historis yang dilakukan.

Security Express source dan session frontend harus digabungkan dengan route main baru: Radar Pasar, DB mode, Telegram order queue dan kontrak DS/FS. Default-deny tanpa daftar route main akan mematikan fitur; menghapus default-deny bukan solusi. Main server belum mereuse seluruh source security dan bridge. Hanya menguji harness adapter tidak membuktikan server main aman.

Main Radar llmProviderAdapter membangun prompt yang memuat buy_price. Tidak ada prompt itu dikirim selama uji (key LLM dihapus dari proses DS test). FS/owner wajib menetapkan kebijakan kerahasiaan HPP untuk modul main ini; sanitasi RinaInsight tidak otomatis berlaku pada semua provider main.

## Android

Scope security Android sudah diotorisasi owner, tetapi implementasi lengkap **belum selesai**. PosLocalServer adalah server Java/SQLite/WebSocket independen dengan login plaintext, tanpa session/token kompatibel dan gate route default-deny. Port mencakup credential hash scrypt kompatibel, session expiry/revocation, role/delegasi dari akun aktif, HPP redaction, admin re-verification, secure pairing/WebSocket, serta UOM/accounting atomik. Patch token-only akan memberi kesan aman palsu; tidak diterapkan.

SDK tersedia tetapi JDK24 tidak kompatibel dengan wrapper Gradle8.2.1 pada percobaan build. Toolchain sistem tidak di-upgrade/diganti otomatis. Tidak ada APK berhasil dibangun, test emulator, perangkat fisik, atau LAN pairing fisik yang dapat diklaim.

## Browser dan operasional

Pada source, admin membuka purchase history, purchase return history, stock opname, stock transfer, user management, backup/restore screen, sales history/edit entry, field-order queue, dan QR pairing dialog. Ini bukti discoverability/view rendering. Purchase save, kedua jenis return stateful, stock opname write, transfer write, invoice replacement melalui browser, backup/restore roundtrip, dan dua-client phone pairing **belum diverifikasi lengkap dalam sprint ini**. API source mempunyai accounting/inventory tests, tetapi hasil itu tidak menggantikan browser atau kandidat terintegrasi.

Responsive fix terdahulu pada 360/390/768/820/1024/1366/1920 dipertahankan pada source dan tersedia sebagai proposal Concept A. Main shell kandidat belum direkonsiliasi; jangan menganggap bukti responsive source berlaku otomatis pada kandidat. Screenshot evidence berlabel source/recording, bukan gambar kandidat yang sudah terintegrasi.

## Live provider, scheduler dan pesan

Preflight 19 Desember 23:51 WIB: Nemotron nvidia/nemotron-3.5-super-vl-120b-a12b, HTTP200, finish stop, 28 total tokens, sekitar 1,814 detik. Tavily search berhasil; extraction source pertama EXTRACTION_UNAVAILABLE, source berikutnya valid, total tahap Tavily sekitar 14,87 detik. Tidak mengganti model. Ini preflight minimal, bukan analisis otonom live baru lengkap. Analisis live sebelumnya pada source dipertahankan dan ditampilkan sebelum recording runtime diganti.

Clock-trigger, lease, persistence, duplicate-worker, recovery dan channel dedup diuji terkontrol/fake transports. Recording memperlihatkan retail naik 82.000, turun 75.000, tetap 78.000, missing-cost null, dan tarif grosir terpisah. Nilai berasal backend fixture berlabel development, bukan berita atau biaya supplier nyata.

Status akhir worker: **inactive**, lease recording dilepas. Jadwal normal **06:00 / 12:00 / 18:00 Asia/Jakarta**, tidak ada next run aktif. Semua service uji sementara dihentikan. Notifikasi WhatsApp/Telegram nyata: **0**, tidak ada klaim penerimaan baru dan tidak perlu konfirmasi penerima untuk pesan yang tidak dikirim. Default tetap false/false/true/false untuk NOTIFICATION_ENABLED / NOTIFICATION_CONSENT_CONFIRMED / DRY_RUN / SCHEDULER_ENABLED. .env tidak diubah.

## Dependency dan secret scan

Audit npm aktual lock main: 10 advisory (1 critical, 3 high, 4 moderate, 2 low), termasuk tar pada rantai sqlite3. Audit lock source: 1 high, 0 critical. Tidak ada force upgrade; penggabungan package/lock harus mempertahankan pg/joi dan memverifikasi SQLite native/Node>=20.17.

Scan pola secret dilakukan pada file teks Git-visible kandidat; tidak ada provider key, bot token, private key, database/runtime/.env/node_modules yang ditemukan sebagai file untuk Git. Temuan nomor sintetis hanya fixture test. Ini bukan pembuktian sempurna bebas secret: seluruh sejarah Git dan platform hosting belum diaudit; screenshot diperiksa sebagai data development. Scan final dan checksum dicatat pada evidence.

## Perintah dan batas penggunaan

```powershell
.\setup.ps1
.\doctor.ps1
.\start.ps1 -Mode recording
.\start.ps1 -Mode live
.\stop.ps1
```

Perintah root tersedia. Setup kandidat berhasil tetapi menahan inisialisasi aplikasi. Doctor melaporkan dependency/runtime/port/consent serta NO-GO; start kandidat menolak karena rekonsiliasi belum selesai. Pada **source worktree**, recording diuji satu perintah dan dapat dijalankan sampai stop. Default runtime ai-engineering/.rinainsight/team-recording; credential file lokal application-credentials.json tidak dicetak/di-commit. URL source development saat dijalankan adalah http://127.0.0.1:5000/; checkpoint akhir menghentikan stack uji, sehingga tidak ada kandidat aktif yang dapat diklaim.

Live tanpa EnableDelivery adalah scheduled-research dry-run. Delivery memerlukan grant privat valid, allowlist, consent dan semua preflight; produksi tetap diblokir. Tidak ada scheduled-live delivery diaktifkan pada sprint ini. Lihat panduan setup untuk parameter Runtime dan renewal yang sah, bukan pengeditan expiry.

## Artefak dan perubahan source sprint

- setup.ps1, start.ps1, stop.ps1, doctor.ps1 dan ai-engineering/.env.example baru.
- ai-engineering/src/tokorina_ai/market_intelligence/fs_development.py: canonical DDL discovery untuk development seed.
- scheduled_profiles.py: provider-failure application availability dengan worker off.
- tests/test_release_startup.py dan test_release_clock.py baru; tidak ada baseline test diubah untuk meloloskan hasil.
- docs/setup: Markdown 18 bagian, PDF, recording dan deployment.
- docs/ae/rinainsight-release: report, matrix, manual Git, candidate manifest, patch review, scan dan evidence.
- CLAUDE_HANDOFF.md sumber ditambah checkpoint final; penelitian lama dan pending changes tetap ada.

Untuk candidate diff lengkap gunakan git status --short dan candidate-manifest.json. Jangan menganggap seluruh pending work sumber milik sprint ini atau stage semuanya.

## Langkah berikutnya dan manual Git

1. FS merekonsiliasi auth/server/database/repositories dengan main 346166a, menjaga PostgreSQL, Radar, Telegram dan deployment. Tuntaskan 25 kegagalan inventory/migration, full accounting/permission suite, serta semua DOM/frontend failures tanpa mock placeholder.
2. Selesaikan Android security port dan toolchain build; jalankan conformance APK dan pairing perangkat.
3. DS/FS memastikan Node primary model terbaru menjadi jalur canonical yang benar, sementara RinaInsight tetap Supporting. FastAPI intent legacy berbasis aturan tidak boleh dianggap sama dengan model Node terlatih.
4. Jalankan seluruh stateful browser cases pada integrated candidate, validasi single-login/roles, backup-restore, print/export dan responsive; uji deployment HTTPS/private services/durable storage/single worker.
5. Ulangi clean setup dan recording **pada kandidat yang telah benar-benar digabungkan**, lalu owner menandatangani GO. Jangan hanya mengubah status manifest menjadi GO.
6. Baru setelah itu owner melakukan staging terpilih/commit/push atau PR sesuai MANUAL_GIT_GUIDE.md. Tidak ada izin push sekarang yang dapat mengatasi failed gate.

Pisahkan commit inventori/security FS, AI provider, dan onboarding/dokumentasi. Instruksi staging interaktif menjaga pending contributor work. Tidak ada otomatis contributor attribution atau Co-authored-by.

## Verifikasi perlindungan akhir

repository-protection.json mengonfirmasi HEAD/index/stash sumber dan .env lama sama dengan baseline; index sumber/kandidat kosong. Tidak ada pre-existing pending file hilang atau berubah di luar perubahan yang diotorisasi. Baseline tidak mencakup hash retrospektif semua ignored database: runtime takeover-live tetap disimpan, tetapi login browser dapat menambah audit/shift normal pada runtime disposable tersebut. Tidak ada database toko nyata dibuka. Remote main diperiksa lagi pada 20 Desember sekitar 00:19 WIB dan tetap346166a. Scan final mencakup680file teks Git-visible; hanya nomor fixture sintetis terdeteksi.
