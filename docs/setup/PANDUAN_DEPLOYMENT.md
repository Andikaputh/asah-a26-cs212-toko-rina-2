# Panduan Deployment dan Rollback

**NO-GO: belum ada deployment yang diotorisasi atau diverifikasi.** Jangan menjalankan start root untuk menghindari pengaman kandidat.

## Komponen dan batas kepercayaan

| Komponen | Tanggung jawab | Penyimpanan / akses |
|---|---|---|
| Frontend Concept A | Login asli, POS, operasional, AI Pendukung | Satu origin HTTPS; tanpa service token |
| Express FS | Session, izin, transaksi, API bridge | Database POS, backup privat |
| AI utama tim DS | Inferensi model terlatih | Model JSON dari main tersedia dan inferensi lokal lolos; kontrak serving gabungan masih perlu review |
| FastAPI Supporting AI | NVIDIA/Tavily, validasi dan advisory | Privat; pada dev 127.0.0.1:8104 |
| Worker APScheduler | 06/12/18 WIB, recovery, digest | advisory SQLite persisten; lease singleton |

Pertahankan render.yaml pada main: backend root fullstack/backend, AI tim root ai-engineering/fastapi-service, dan konfigurasi frontend yang sudah ada. Jangan mengganti service AI utama dengan Supporting AI. Main terbaru membawa model RinaFlow-NLP-Intent-Softmax-v2 pada pipeline Node Telegram/RAG. Model berisi 12 kelas dan 2.600 fitur; pemuatan/inferensi lokal teramati. FastAPI predict-intent legacy tetap berbeda dari serving Node ini; jangan menukar kontrak tanpa review. Main juga mempunyai PostgreSQL dan antrean Telegram yang tidak boleh hilang.

## Konfigurasi privat

Supporting AI: NVIDIA_API_KEY, RINA_NVIDIA_MODEL, TAVILY_API_KEY; pengiriman opsional memakai FONNTE_API_TOKEN, FONNTE_TARGET_PHONE, FONNTE_RECIPIENT_ALLOWLIST, TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, TELEGRAM_RECIPIENT_ALLOWLIST. Default aman: NOTIFICATION_ENABLED=false, NOTIFICATION_CONSENT_CONFIRMED=false, DRY_RUN=true, SCHEDULER_ENABLED=false. Jadwal MARKET_ANALYSIS_SCHEDULE=06:00,12:00,18:00 dan TIMEZONE=Asia/Jakarta.

FS sumber: NODE_ENV, PORT, HOST, SESSION_TTL_MINUTES, TRUST_PROXY, APP_ALLOWED_ORIGINS, COOKIE_SECURE, POS_DATABASE_PATH, POS_BACKUP_DIR, REPORT_EXPORT_DIR. Main mempunyai DB_MODE, DATABASE_URL dan AI_FASTAPI_URL. Main AI service juga membaca GEMINI_API_KEY untuk market-summary eksternal; itu bukan model self-trained. Setiap variabel harus ditinjau sesuai service, jangan menyalin semua env ke browser.

## Gate sebelum aktivasi

- Rekonsiliasi server/router/session/schema source terhadap main, termasuk Radar, Telegram dan DB mode; semua route diberi kebijakan server-side.
- PostgreSQL memakai koneksi transaksi yang sama sampai commit/rollback. pool.query per statement tidak menjamin hal ini. BEGIN IMMEDIATE dan jurnal SQLite source tidak boleh diasumsikan portabel.
- Migrasi hashed PIN, journal dan multi-UOM harus diuji pada schema SQLite dan PostgreSQL. HPP historis tidak ditulis ulang otomatis.
- DS memvalidasi artefak ai-engineering/models/rinaflow_intent_model.json, checksum, preprocessing dan kontrak inference. Model lokal berhasil dimuat, RAG security 13/13 dan benchmark 29/29 lolos pada kandidat baru. Nilai accuracy/F1 di metadata model adalah hasil evaluasi yang disertakan tim, bukan evaluasi dataset independen sprint ini. FastAPI predict-intent legacy masih berbasis aturan; FS/DS harus menetapkan kontrak canonical dan menguji alur aplikasi gabungan.
- Android: scrypt kompatibel, session expiry/revocation, default deny, izin/delegasi, redaksi HPP, reverifikasi Admin, pairing dan WebSocket terautentikasi, accounting/UOM atomik; uji APK dan perangkat.
- Frontend lengkap dan DOM lulus; stateful purchase/returns/opname/transfer/edit/backup-restore/order/pairing lulus pada database sekali pakai.
- Advisory dependency diperiksa FS. Lock main saat sprint melaporkan 10 advisory, termasuk 1 critical dan 3 high; lock source hasil hardening berbeda. Jangan force upgrade tanpa review.
- HTTPS, trusted proxy spesifik, cookie secure, origin allowlist, session invalidation, rate limiting dan deny-by-default diverifikasi.
- Runtime durable disiapkan di luar web root; backup serta pemulihan diuji, secret hosting tidak masuk log atau image.
- Singleton worker: satu replica worker, lease valid, recovery/dedup persisten, shutdown drain. Jangan menyalakan worker pada semua replica API.
- Data toko, FS authentication, inventori, DS, provider, izin penerima dan owner mendapat persetujuan nyata; development consent bukan izin produksi.

## Health, startup dan restart

Development source satu perintah: .\start.ps1 -Mode recording, atau -Mode live untuk scheduled-research. Root live memulai worker hanya setelah validasi input/preflight. Provider gagal mempertahankan app tanpa worker; pengiriman tidak beralih ke fixture. Monitor /health pada AI privat dan session endpoint FS (401 sebelum login adalah hasil yang diharapkan). UI scheduler hanya aktif dengan lease yang belum kedaluwarsa.

Untuk service hosting, gunakan supervisor terpisah untuk Express, AI utama, Supporting AI dan satu worker; mapping env/storage/health harus ditetapkan FS setelah integrasi. Launcher development bukan manifest produksi. Python worker dan SQLite diuji pada Windows. Linux/cloud dan HTTPS reverse proxy belum dites; jangan menyebut platform tertentu terverifikasi. SQLite memerlukan satu volume bersama yang mendukung locking; jangan gunakan filesystem ephemeral atau penyimpanan jaringan tanpa validasi.

## Rollback dan backup

Sebelum migrasi, ambil backup konsisten, checksum, catat schema/commit dan uji restore terpisah. Simpan artefak aplikasi lama beserta schema kompatibilitasnya. Jika migrasi gagal: nonaktifkan worker dan delivery, hentikan write aplikasi, pulihkan versi/data yang cocok sesuai rencana FS, lalu periksa saldo stok, jurnal dan transaksi. Jangan mencoba git reset atau menimpa database produksi sebagai rollback otomatis. Backup SQLite tidak boleh direstore langsung sebagai PostgreSQL.

## Review kerahasiaan integrasi main

Main market-intelligence/llmProviderAdapter.js membangun prompt Radar yang menyertakan buy_price. Sprint tidak mengirim prompt tersebut (semua key LLM dihapus dari proses tes DS). Kebijakan pelepasan HPP ke provider eksternal harus ditinjau FS/owner sebelum Radar live diaktifkan; sanitasi RinaInsight tidak otomatis melindungi modul main lain.
