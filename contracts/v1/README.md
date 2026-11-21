# Kontrak implementasi v1: acuan canonical

Ditetapkan melalui delegasi teknis ketua Andika pada 19 November 2026 untuk implementasi mulai 20 November. Ini acuan kerja internal, bukan klaim penerimaan D03 oleh DS, persetujuan semua anggota, atau bukti aplikasi/model sudah berjalan.

## Urutan acuan

1. `Keputusan_Teknis_v1.json`: scope, stack, peran, batas dan keputusan umum.
2. `api/app.openapi.yaml` dan `api/ai.openapi.yaml`: bentuk wire API yang lengkap.
3. `data/`: bentuk data internal DS, registry, split dan log pengukuran.
4. `../../tools/contracts-v1-integration/README.md`: pemetaan eksplisit data internal ke tampilan API, dan finalisasi keamanan sebelum implementasi.

Draf terdahulu di contracts/api atau catatan lain tetap disimpan sebagai riwayat, bukan sumber canonical kedua. Jika mengubah keputusan setelah paket ini diserahkan, catat alasan/versi serta ubah generator/schema/tests bersama, jangan hanya menambal YAML hasil build.

## Finalisasi sebelum coding

- Inference FastAPI wajib `Authorization: Bearer AI_SERVICE_TOKEN` terpisah dari sesi user dan key Gemini. Health boleh publik tanpa rahasia. Token tidak dikonfigurasi: gagal tertutup503; token salah401. Nilai token tidak dibuat atau dibagikan oleh paket desain ini.
- Uang integer rupiah pada wire maksimal `9007199254740991` agar tidak kehilangan presisi di JavaScript. Kalkulasi antara menggunakan integer/BigInt; hasil melampaui batas ditolak, bukan dipotong/dibulatkan diam-diam.
- Metadata provenance DS lengkap tetap di server. Public projection hanya ringkasan asal/versi tanpa evidence_ref internal.
- Pengukuran DS menyimpan `lama/baru` dan hitungan field cocok/total. Projection API memakai `old/new`, boolean seluruh field cocok, dan `measured_at=ended_at`. Itu view ringkas; analisis tetap memakai data DS lengkap agar kecocokan parsial tidak hilang. Pending tidak boleh diproyeksikan sebagai angka nol.

Pengujian kontrak/reference bukan pengujian HTTP auth, concurrency, database, inference atau pengukuran bisnis. Tidak memakai sumber privat/provider, tidak membuat akun/biaya, tidak mengubah status anggota dan tidak mempublikasikan kode.
