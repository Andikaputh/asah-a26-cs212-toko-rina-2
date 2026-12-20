# Panduan Setup Toko Rina 2 — AE Handoff

20 Desember 2026. **AE HANDOFF: GO untuk development terisolasi dengan aktivasi perangkat resmi. FULL PRODUCTION RELEASE: NO-GO.** Browser verification: blocked by device activation, diterima owner sebagai prasyarat FS. Backend dan startup dapat diverifikasi tanpa menghapus lisensi.

## 1. Gambaran aplikasi

RinaInsight adalah AI Pendukung NVIDIA Nemotron/Tavily dalam entry frontend dan Express main yang sama: ringkasan, berita/bukti, rekomendasi, riwayat analisis dan notifikasi. Tidak ada iframe atau login website kedua. Model DS terlatih/RAG main tetap AI primer. Rekomendasi tidak mengubah harga, HPP, stok atau transaksi otomatis.

## 2. Kebutuhan sistem

Git, Python 3.11+, Node minimal 20.17, npm, PowerShell 5.1+. Sprint memakai Python 3.14.6 dan Node 24.19.0; parser PowerShell 5.1 lulus. Setup tidak memasang software sistem, mengubah execution policy, atau meng-upgrade lockfile. SQLite native diuji. Linux/cloud belum diverifikasi.

## 3. Clone repository

```powershell
git clone https://github.com/Andikaputh/asah-a26-cs212-toko-rina-2.git "Toko Rina 2"
Set-Location "Toko Rina 2"
```

Paket AE masih lokal, belum di-push. Ambil branch/commit handoff yang nanti dipublikasikan owner setelah review; clone remote sekarang belum tentu memuat launcher. Basis kandidat5945cb6cc92ebd211f7f34e25901f6512092f9ed. Folder lokal Toko Rina AE Handoff; tidak ada ketergantungan pada path laptop asal.

## 4. Setup dan doctor

```powershell
.\setup.ps1
.\doctor.ps1
```

Setup memasang dependensi Python/npm terkunci, memverifikasi native SQLite dan pip check, membuat ai-engineering/.env dari template hanya jika belum ada, serta menyiapkan runtime development jika belum ada. Tidak mereset DB lama. Fresh setup diuji pada folder dengan spasi. Log privat: ai-engineering/.rinainsight/setup-logs. Doctor menjelaskan dependency, port, freshness, key presence, consent, allowlist, lease dan approval produksi; tidak mencetak key/password.

## 5. Aktivasi perangkat dan login

Setelah start, buka http://127.0.0.1:5000/. Bila dialog lisensi tampil: catat ID perangkat, minta kode resmi kepada penanggung jawab lisensi FS/penyedia, masukkan kode dan aktifkan. Tidak ada kode default, bypass, atau cara menghasilkan kode dalam panduan. Tiap laptop/browser dapat memerlukan aktivasi baru. Tanpa kode, UI tetap blocked by device activation; backend dapat hidup.

Login memakai halaman asli. Runtime membuat admin,owner,kasir,pencatat dengan password acak. Default credential file: ai-engineering/.rinainsight/team-recording/application-credentials.json. Startup menampilkan lokasi absolut, URL dan runtime, tanpa password. Owner memakai role admin pada schema FS. Jangan commit/cetak credential atau kode aktivasi. Administrasi akun produksi menunggu FS.

## 6. NVIDIA NIM

Isi NVIDIA_API_KEY pada ai-engineering/.env privat. Default profile nvidia/nemotron-3.5-super-vl-120b-a12b. Kimi tetap opsi eksplisit melalui parameter -Model launcher lama atau environment proses RINA_NVIDIA_MODEL; menaruh RINA_NVIDIA_MODEL di .env tidak mengganti pemilih profile. Tidak ada pergantian model diam-diam di tengah tool conversation.

Preflight terbaru HTTP200,28token,finish stop, sekitar1,98detik. Ini konektivitas minimal, bukan analisis otonom baru lengkap. Jangan memasukkan key ke browser, screenshot atau Git.

## 7. Tavily

Isi TAVILY_API_KEY. Search/extraction live lolos; artikel alternatif digunakan setelah satu artikel gagal diekstrak. Provenance, freshness, wilayah, produk/satuan, angka dan SSRF tetap diperiksa. Tanpa biaya supplier yang sah, output numerik abstain. Harga berita bukan biaya pembelian toko.

## 8. Fonnte / WhatsApp

Konfigurasi privat: FONNTE_API_TOKEN, FONNTE_TARGET_PHONE, FONNTE_RECIPIENT_ALLOWLIST. Target wajib milik sendiri atau telah consent. Allowlist dipisahkan koma. Dispatcher/dedup persisten dipertahankan. Provider accepted/queued berbeda dari penerimaan perangkat. Sprint tidak mengirim pesan nyata.

## 9. Telegram

Konfigurasi privat: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, TELEGRAM_RECIPIENT_ALLOWLIST. Jangan menebak target atau mengirim tanpa izin. Notifikasi RinaInsight berbeda dari order bot main; polling operasional bot ditahan dalam profil AE. Tidak ada pengiriman baru pada sprint ini.

## 10. Recording tanpa API key

```powershell
.\start.ps1 -Mode recording
```

Launcher memulai frontend 5000, Express 5199, FastAPI privat 8104 dan worker terkontrol. Durasi default0: tetap tersedia sampai stop, bukan60 detik. Fixture berlabel DEVELOPMENT: retail82000naik/75000turun/78000tetap/missing-cost null, grosir terpisah. Tanpa provider atau pesan nyata. Aktivasi UI tetap wajib. Root recording pada kandidat final5945cb6 diuji dengan durasi30 detik menggunakan fixture tanpa API key; default tetap0 sampai stop. API aktual dan aliasv1 juga lolos.

## 11. Live dan scheduler

```powershell
.\start.ps1 -Mode live
```

Live standar adalah scheduled-research dry-run: snapshot/policy/preflight tervalidasi, worker otomatis, jadwal06:00 / 12:00 / 18:00 Asia/Jakarta. Root live15 detik diuji dengan key hanya pada proses, worker lease valid, lalu shutdown. Tidak ada notification key diteruskan dan tidak ada analisis live baru lengkap yang diklaim dari startup singkat. Clock-trigger analisis terkontrol diuji terpisah.

Jika provider preflight gagal, aplikasi tetap dapat hidup dengan worker nonaktif dan status kegagalan. Tidak berubah ke fixture/model lain. Default aman: NOTIFICATION_ENABLED=false, NOTIFICATION_CONSENT_CONFIRMED=false, DRY_RUN=true, SCHEDULER_ENABLED=false. Profile development menyalakan worker proses secara eksplisit; bukan izin produksi.

## 12. Dashboard dan batas profil AE

Menu Analisis Pasar AI ditambahkan pada navigasi main; session server sama. Admin/owner boleh membaca/menganalisis, kasir/pencatat ditolak server. API actual-main empat role lulus. Browser dashboard kandidat belum diverifikasi karena lisensi. Source main/DS tidak dihapus.

Transaksi, account/config/restore writes, DB administration, Radar external-provider, Telegram operasional dan LAN WebSocket host yang belum aman diblokir FS_REVIEW_REQUIRED. Lihat FS_HANDOFF.md. Ini pembatasan profile AE disposable; produksi tetap NO-GO.

## 13. Consent dan pratinjau

Recording/live standar tidak mengirim. Pengiriman development nyata memerlukan target sah, allowlist, grant privat maksimal24jam dan semua preflight. Hanya setelah benar-benar ada izin penerima:

```powershell
.\ai-engineering\scripts\rinainsight-development.ps1 -Action scheduled-authorize -Profile scheduled-live -Runtime "ai-engineering/.rinainsight/team-recording" -ConfirmRecipientConsent -ConsentReference "REFERENSI_IZIN_SAH"
.\start.ps1 -Mode live -EnableDelivery -ConfirmRecipientConsent -ConsentReference "REFERENSI_IZIN_SAH" -DurationSeconds 300
```

Perintah delivery tidak dijalankan pada sprint. Jangan mengedit expiry/dedup untuk memaksa resend. Maksimal satu digest/channel/slot. Unknown bukan bukti gagal; penerimaan perangkat harus dikonfirmasi terpisah.

## 14. Deployment

Produksi NO-GO. render.yaml, Docker, Cloudflare D1/Workers main dan model DS dipertahankan. Profile AE memakai Node lokal; bridge Cloudflare belum diaktifkan atau diverifikasi. Supporting AI privat, Express memegang session/bridge, satu worker dengan durable advisory SQLite dan lease. Jangan expose8104/service token. HTTPS/proxy, PostgreSQL, produksi auth dan inventory sign-off milik FS. Tidak ada deployment/hosting platform terverifikasi.

## 15. Troubleshooting

- Device activation: kode resmi sesuaiIDperangkat dariFS/penyedia; jangan melewati gate.
- Port5000/5199/8104 terpakai: stop instance milik Anda dengan Runtime yang benar, bukan proses orang lain.
- Runtime/policy expired: pilih runtime baru; jangan mengubah approval atau mereset DB lama.
- Provider gagal: periksa tahap di private-provider-preflight.json; perbaiki key/quota/network tanpa fake success.
- SQLite native gagal: cocokkan Node dan lockfiles; jangan force upgrade.
- FS_REVIEW_REQUIRED: operasi sengaja ditahan; bukan placeholder sukses.
- Execution policy: ikuti kebijakan organisasi; launcher tidak mengubahnya.

## 16. Shutdown dan restart

```powershell
.\stop.ps1
```

Worker drain dan melepas lease; launcher menutup proses anaknya, tidak menghapus DB. Gunakan Runtime sama pada start/doctor/stop bila memilih folder lain:

```powershell
.\start.ps1 -Mode recording -Runtime "ai-engineering/.rinainsight/demo-baru"
.\stop.ps1 -Runtime "ai-engineering/.rinainsight/demo-baru"
```

## 17. Backup dan pemulihan

Runtime/advisory/operational DB berada di luar web root dan Git-ignore. Simpan backup privat dan batasi akses. Restore pada profile AE ditahan sampai FS memverifikasi roundtrip dan izin Admin. Jangan memakai database toko untuk latihan. Tidak ada historical HPP/stock reconciliation dijalankan.

## 18. Bukti dan handoff

Baseline425 Python lulus.35 frontendAEterarah,build,API main empat role,8 kontrak Express asli,9 host/monitoring,10 unified-harness,13+29 DS/RAG lulus pada checkpoint terkait. Bootstrap terakhir8/8 lulus. CorePython tidak diubah sesudah full suite, sehingga tidak diulang. Browser: blocked by device activation sesuaiowner. Screenshot source lama bukan bukti UI kandidat baru. Fonnte/Telegram memakai tes terkontrol dan bukti historis, tanpa pengiriman baru.

Android,25kegagalan compatibility inventory/migrations,full operational browser,production security/PG/deployment didefer keFS_HANDOFF.md. Tidak ada Git integration otomatis. Owner mereview paket AE dan mengikuti MANUAL_GIT_GUIDE.md untuk publikasi manual. Jadwal deadline terlewati saat jeda kuota; finalisasi dilanjutkan atas pesan owner tanpa menambah eksperimen live.
