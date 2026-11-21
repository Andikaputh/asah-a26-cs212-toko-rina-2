# Pembaruan parent, 20 November 2026

Hasil pada DAILY_2026-11-20_HTTP.md mencatat tahap awal sebelum finalisasi parent. Status terkini kandidat:

- Vite dipin 7.3.8 setelah kompatibilitas peer plugin React 4.7.0 diperiksa di registry.
- Tiga dependency development Capacitor dikeluarkan dari manifest aktif karena tidak diimpor source dan APK bukan scope v1. Source/config legacy tidak dihapus, dan paket sebelum perubahan disimpan sebagai arsip privat. Tidak ada build native yang diklaim.
- Proxy mendukung environment server-only V1_API_TARGET untuk port backend alternatif. Default tetap 127.0.0.1:8080. Satu regresi baru menguji default dan override.
- Clean npm ci, 13 tes dan build berhasil. Build Vite 7.3.8 memproses 95 modul. Audit frontend lengkap dan --omit=dev sama-sama nol pada pemeriksaan.
- Parent mengulang Chromium dua konteks independen pada port frontend5178/API18080 sesudah perubahan dependensi. Item/total/ID order tetap sama sampai nota, tanpa input ulang. Lebar390/1024px tanpa overflow, page error0. Ini synthetic pada satu host, bukan dua perangkat fisik atau UAT.
- Node24.19.0 merupakan environment yang benar-benar diuji. Jangan menganggap Node versi lebih lama sudah divalidasi untuk keseluruhan paket.

Cara menjalankan bila8080 terpakai, dari folder frontend:

```bash
V1_API_TARGET=http://127.0.0.1:18080 npm run dev -- --host 127.0.0.1 --port 5178 --strictPort
```

Backend harus memakai V1_PORT=18080 dan allowed-origin frontend5178, dengan explicit synthetic DB setup sesuai README_V1.md. Layanan lain pada8080 tidak dihentikan. Nilai audit nol bukan jaminan tidak ada kerentanan. Tidak ada commit/push/merge/deploy.
