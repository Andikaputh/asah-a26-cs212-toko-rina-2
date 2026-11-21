# Validator data-quality v1 untuk 20 November 2026

## Hasil dan batas

Alat lokal untuk mengecek kontrak intent, katalog dan bentuk pengukuran proses. Tidak membaca Excel mentah, tidak membuat dataset 250, tidak melatih model, tidak memanggil provider, tidak melakukan split aktual, dan tidak memberi approval atau consent. Enam JSON Schema normatif ada di `../../contracts/v1/data/`. Keputusan teknis internal Dika berbeda dari penerimaan draf Boni oleh DS yang masih belum terbukti.

Semua JSONL dalam `fixtures/` adalah **DOCUMENTATION TEST FIXTURES**, bukan training data, gold label, atau data pelanggan. Status approved dalam fixture hanya masukan hipotetis. Registry fixture selalu fixture_only, izin null, tanpa bukti review manusia. `--fixture` wajib untuk fixture intent/katalog. Output fixture tidak mengizinkan rilis.

## Menjalankan dari root proyek

Python 3.10+ dengan paket jsonschema 4.18 sampai sebelum 5. Dependensi tersebut sudah tersedia pada lingkungan saat pengujian. Paket ini tidak menginstal apa pun secara global. Jika belum tersedia, gunakan venv lokal di folder ini, lalu instal `requirements.txt` dengan persetujuan akses jaringan. Tidak ada instalasi otomatis dari validator.

```bash
PYTHONDONTWRITEBYTECODE=1 python -m unittest discover -s data-science/validation-v1/tests -v

python data-science/validation-v1/validate.py intent --profile staging --data data-science/validation-v1/fixtures/staging-positive.jsonl --registry data-science/validation-v1/fixtures/source-registry.json --fixture

python data-science/validation-v1/validate.py intent --profile release --data data-science/validation-v1/fixtures/release-positive.jsonl --registry data-science/validation-v1/fixtures/release-source-registry.json --manifest data-science/validation-v1/fixtures/release-manifest.json --fixture

python data-science/validation-v1/validate.py catalog --profile staging --data data-science/validation-v1/fixtures/catalog-positive.jsonl --registry data-science/validation-v1/fixtures/release-source-registry.json --fixture

python data-science/validation-v1/validate.py process --profile staging --data data-science/validation-v1/templates/process-pending.jsonl
```

Perintah tanpa `--fixture` atas fixture rilis wajib gagal. Untuk data aktual kelak, berikan snapshot/registry/manifest yang sungguh tersedia dan **jangan** memakai flag fixture. Exit code 0 berarti pemeriksaan yang dipilih lolos, 1 berarti data/gerbang ditolak, 2 berarti argumen CLI salah. `release_authorized=false` sengaja tetap false karena alat tidak berwenang memberikan izin. Jangan menyamakan lulus format dengan consent atau performa model.

Profil staging mengizinkan pending/null/unassigned dan approved yang belum dibekukan, tetapi bukan kelayakan training. Profil release intent memerlukan semua gerbang sumber, label, grup dan manifest. Katalog release normal menolak harga jual/izin yang belum diverifikasi. Process release menolak pending dan memerlukan record observed yang lengkap serta konsisten. Pengukuran aktual belum tersedia sehingga tidak ada fixture observed positif dengan angka rekaan.

## Struktur

- validate.py: parser JSON ketat, validasi JSON Schema dan CLI.
- quality.py: registry, integritas intent, lineage, fingerprint serta manifest.
- auxiliary.py: katalog dan struktur trial proses.
- tests/: unittest nyata, fixture mutasi negatif ditulis sementara hanya dalam folder ini lalu dihapus.
- fixtures/: contoh positif/negatif dokumentasi dan registry penanda khusus.
- templates/: registry staging kosong dan 30 sel pengukuran yang belum dilakukan.
- protokol-pengukuran-v1.md: definisi ukuran dan desain studi terkendali.
- hasil-uji-v1.json: hasil eksekusi aktual, bukan metrik model.

## Pemeriksaan yang dicakup

Delapan field, tipe/null/enum, status review, larangan illustrative rilis, asal dan versi registry, scope izin, bukti review yang terhubung hash teks, sample_id unik, satu grup satu split, komponen lineage parent, exact duplicate ternormalisasi lintas split dan konflik label, checksum byte JSONL, kesetaraan assignment penuh, versi manifest dan marker fixture. JSON rusak, kunci berulang, NaN, surrogate Unicode tunggal, baris kosong dan korpus kosong ditolak.

Fingerprint adalah NFC + rapikan whitespace + casefold, bukan detektor near-duplicate menyeluruh. Hubungan semantik, template, PII, keaslian izin dan bukti manusia tetap pekerjaan kurator. Pemeriksaan registry hanya membaca pernyataan/bukti_ref, tidak memverifikasi dokumen eksternal. Tool tidak menghitung skor/rasio studi/model dari fixture. Manifest positif dokumentasi bukan bukti seed42 sudah dipakai membagi data.

## Batas yang tetap terbuka

Belum ada korpus aktual berizin/approved, harga jual usaha sah, review near-duplicate aktual, pembagian grup, pengukuran operator, atau hasil model. Raddya/Ray/Boni tidak dicatat menerima/menyetujui paket ini. Handoff dapat dilakukan manual dengan bukti tanggal/penerima aktual; pekerjaan coding internal boleh berjalan sekarang sesuai arahan Dika. Artefak berasal dari agen atas delegasi Dika, tidak diklaim sebagai kontribusi anggota lain.
