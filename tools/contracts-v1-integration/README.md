# Boundary DS ke API dan keamanan AE

Finalisasi ketua pada 19 November 2026, sebelum implementasi 20 November. Tidak membuat HTTP handler atau mengganti kontrak data DS dengan bentuk tampilan web.

## Pemetaan yang dikunci

`projections.py` memeriksa skema DS sebelum mengubah bentuk dan skema wire sesudahnya. Registry dan izin lengkap tetap perlu divalidasi oleh alat data-quality serta diverifikasi kurator. Projection bukan release loader dan tidak memberikan consent.

- `catalog_to_api`: data DS memiliki provenance object yang merujuk registry. View FS memakai ringkasan source_type/source_version. Evidence_ref tidak dibocorkan. Pasangan product/unit dan harga tidak diubah. Metadata fixture ditolak pada mode normal; `fixture=True` hanya menghasilkan label SYNTHETIC ONLY, bukan harga/izin sah.
- `process_to_api`: pending ditolak, bukan diganti nol. Method `lama` dipetakan `old`, `baru` ke `new`; boolean field_match berarti matched==expected. Simpan hitungan lengkap DS untuk analisis parsial. measured_at mengambil ended_at. Selisih waktu harus cocok dengan duration_ms. Scope harus disebutkan, bukan ditebak sebagai pengukuran produksi.
- Schema/API/katalog membatasi nominal integer JSON ke 9007199254740991. Semua perhitungan antara uang memakai integer/BigInt; overflow hasil final ditolak.

## Keamanan service

FastAPI `/predict-intent` dan `/generate-draft` wajib service bearer di OpenAPI. AI_SERVICE_TOKEN terpisah dari sesi pengguna dan key provider, server-only. Health tetap publik tanpa rahasia. Middleware nyata harus ditulis dan diuji pada paket implementasi; token unset harus503 dan token invalid401. Jangan mengekspos endpoint sebelum kontrol itu bekerja.

## Uji ulang dari root repository

```bash
tools/contracts-v1-api/.venv/Scripts/python.exe tools/contracts-v1-api/build_contracts.py
tools/contracts-v1-api/.venv/Scripts/python.exe tools/contracts-v1-api/validate_contracts.py
tools/contracts-v1-api/.venv/Scripts/python.exe tools/contracts-v1-integration/test_boundary.py
tools/contracts-v1-api/.venv/Scripts/python.exe -m unittest discover -s data-science/validation-v1/tests -v
```

Pakai dependency terkunci pada tools/contracts-v1-api/requirements.lock.txt jika perlu membuat ulang environment; jangan menginstal ke Python global/Hermes. Contoh terminal Windows di atas relatif terhadap repository.

Regresi parent diamati RED sebelum perubahan: kebutuhan service bearer, mapper yang belum ada, dan batas wire. Setelah finalisasi, seluruh tes boundary lulus. Numeric observation di test hanyalah object hipotetis in-memory bertanda DOCUMENTATION TEST FIXTURE; template30trial tetap pending/null dan tidak ada hasil ukur nyata yang dibuat.

Batas: reference/shape checks, bukan auth runtime, data izin asli, penemuan seluruh PII/near-duplicate, split/training, model quality atau provider call. Tidak menjadikan mode fixture sebagai jalan meluluskan data aktual.
