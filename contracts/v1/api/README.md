# Kontrak API FS + AE v1

Baseline teknis dari `../Keputusan_Teknis_v1.json`, ditetapkan melalui delegasi ketua pada 19 November 2026 untuk mulai coding 20 November 2026. Bukan klaim persetujuan seluruh anggota, DS, FS, AE, asesor, atau UMKM. JSON keputusan tidak diubah.

## Artefak

- `app.openapi.yaml`: OpenAPI 3.1 Express, server prefix `/api/v1`, 11 operasi persis dari keputusan.
- `ai.openapi.yaml`: OpenAPI 3.1 FastAPI internal, tiga operasi `/health`, `/predict-intent`, `/generate-draft`.
- `examples.json`: request/response yang juga disematkan di YAML. Seluruhnya **SYNTHETIC ONLY**, bukan hasil layanan, inference, provider, database, autentikasi, atau pengukuran nyata.
- `semantic-fixtures.json`: kasus positif/negatif untuk validasi referensi lokal.
- `validation-report.json`: hasil eksekusi nyata, versi validator, jumlah pemeriksaan, kegagalan, dan SHA-256 input/artifact. `checks` bukan jumlah test unit; laporan membedakan keduanya.
- `../../../tools/contracts-v1-api/`: builder dokumen, validator, helper referensi dan test. Tidak ada handler aplikasi.

## Menjalankan ulang

Dari root repository menggunakan Git Bash di Windows:

```bash
uv venv tools/contracts-v1-api/.venv --python 3.12
uv pip install --python tools/contracts-v1-api/.venv/Scripts/python.exe -r tools/contracts-v1-api/requirements.lock.txt
tools/contracts-v1-api/.venv/Scripts/python.exe tools/contracts-v1-api/build_contracts.py
tools/contracts-v1-api/.venv/Scripts/python.exe tools/contracts-v1-api/test_reference.py
tools/contracts-v1-api/.venv/Scripts/python.exe tools/contracts-v1-api/validate_contracts.py
```

Di POSIX, ganti `.venv/Scripts/python.exe` dengan `.venv/bin/python`. Environment khusus direktori tools, tidak mengubah dependency global atau Hermes. Builder hanya menulis dua YAML dan dua JSON example/fixture pada direktori API. Validator menulis `validation-report.json`, keluar 1 jika ada pemeriksaan gagal. Builder membaca JSON frozen; perubahan detail kontrak yang tidak ada dalam JSON dilakukan pada builder lalu build ulang, bukan menambal generated YAML saja.

Validator memakai `openapi-spec-validator` sungguhan dan JSON Schema Draft 2020-12 melalui `jsonschema`, dengan UUID/date-time format checking. Angka desimal dibaca sebagai `Decimal` untuk menghindari false negative `multipleOf: 0.001` akibat binary float. `quantity_milli` dan nominal menggunakan integer eksak. Jumlah dan hasil aktual lihat report, jangan menyalin jumlah lama setelah menambah fixture.

## Yang sudah ditetapkan

- Snake case pada field, ID correlation `request_id` UUID, sukses `{data, request_id}`, error `{request_id, error:{code,message}}`. FastAPI default error `detail` harus diadaptasi, bukan dikirim langsung.
- Lima intent persis keputusan. `probability` angka 0..1; `margin` angka real finite, termasuk negatif atau >1, **bukan persen**. `unavailable` mengharuskan `score:null`. JSON tidak menerima NaN/Infinity. Model tidak tersedia menghasilkan 503, jangan mengarang hasil.
- `draft_status` hanya `needs_review`, `needs_clarification`, `rejected`. Adapter sumber legacy memetakan `ready_for_review` menjadi `needs_review` secara eksplisit, kemudian schema wire v1 memvalidasi hasil canonical. Wire v1 langsung menolak status legacy. Draft bukan order atau persetujuan pengguna.
- Input order hanya lima field keputusan; item hanya `product_id, quantity, unit`. Field tak dikenal, termasuk harga, total, role, creator dan ID order dari klien ditolak 422. `client_request_id` tetap UUID yang memang wajib dari klien, `product_id` tetap referensi katalog.
- Address tidak wajib untuk pickup; wajib tidak kosong jika delivery. Alamat opsional pada pickup bila memang diisi valid. `null` bukan request address valid. String whitespace-only ditolak. Nama/alamat tidak diteruskan ke AI.
- Quantity positif maksimum 1.000.000 dan maksimum tiga tempat desimal. Server harus membaca desimal dengan aman, bukan membulatkan input presisi lebih tinggi. Unit hanya pasangan product+unit yang ada di katalog, unknown pair 422, tidak ada konversi implisit.
- Harga berasal dari katalog server dengan `source_version` dan `provenance`, kemudian snapshot immutable pada order. `quantity_milli` integer, `line_total=(unit_price*quantity_milli+500)//1000`, total jumlah setiap baris. Gunakan integer eksak/BigInt untuk perhitungan di Node, bukan perkalian floating point. Katalog bukan stok, cost price belum tentu harga jual.
- Session opaque Bearer acak 256-bit, server menyimpan SHA-256 hash, expiry 8 jam; password scrypt salted. Role dibaca server dari user/session, bukan role picker atau field client. Seed hanya opt-in synthetic, tidak untuk produksi.
- Petugas hanya order sendiri; kasir/admin baca operasional; receipt hanya kasir/admin. Receipt tanpa body, satu per order, repeated issue mengembalikan receipt dan waktu yang sama tanpa payment/stock effect.
- Idempotensi scoped authenticated creator + UUID `client_request_id`. Header `Idempotency-Key` opsional harus identik; mismatch 400. Replay payload sama 200 dengan snapshot sama, pertama 201; payload berbeda 409. Unique constraint dan transaksi atomik masih harus diimplementasikan.
- Provider Gemini `gemini-3.8-flash` dipertahankan literal sesuai keputusan. Disabled default, budget harian 0, timeout 15 detik, automatic retry 0. Akun, key, model access, izin panggilan dan biaya belum terverifikasi. Tidak ada external provider call dalam pekerjaan ini.
- `/analytics/process` dapat dan seharusnya 503 jika DS/pengukuran belum tersedia. Contoh kosong bukan pengukuran. Tidak menurunkan durasi entry atau dampak bisnis kausal dari ekspor transaksi.

## Default implementasi pelengkap yang dipilih

Rincian berikut belum ditentukan sampai level field oleh JSON frozen. Ini keputusan pelengkap kontrak v1, bukan klaim berasal dari persetujuan anggota:

1. Login `{username,password}`, token response `{access_token,token_type,expires_in,user}`. Logout response 200 `{revoked:true}`; token sudah dicabut mendapat 401 pada request ulang. ID domain opaque string maksimum 128, UUID hanya diwajibkan pada request correlation/idempotency.
2. Semua tiga role boleh membuat order dan memakai assistant; analytics khusus admin. Petugas yang meminta order milik orang lain mendapat 404 untuk menghindari bocor ID, role tidak diizinkan pada receipt/analytics mendapat 403. Tidak ada client `creator_user_id`.
3. List response `{products|orders,next_cursor}`, limit default20 maksimum100. Order keyset `created_at,order_id` descending. Cursor opaque, invalid cursor 400. Products memakai keyset pasangan `product_id,unit` ascending. Cursor akhir `null`. Tidak menjanjikan snapshot konsisten lintas polling.
4. Server IDs/waktu order dan receipt serta detail snapshot dinyatakan dalam schema. Status order awal `submitted`, setelah receipt menjadi `processed`; field order selain status tidak boleh berubah pada issue receipt.
5. Request FS draft hanya `{text}`. Backend membentuk request AE `{text,catalog}` dengan entri katalog hanya `{product_id,name,unit}`. Maksimum 1000 entri per request AE; jika katalog lebih besar backend wajib memilih subset relevan yang deterministik sebelum memanggil AI, bukan truncation diam-diam. Respons generator maksimum20 item/clarifications; `needs_review` minimal satu item, `needs_clarification` minimal satu pertanyaan, `rejected` items kosong. Setelah parsing, backend tetap memvalidasi pasangan katalog.
6. Finalisasi ketua sebelum implementasi: AE memakai `Authorization: Bearer AI_SERVICE_TOKEN` khusus antarserver pada kedua endpoint inference, bukan session user atau key Gemini. Health tetap publik tanpa rahasia. Token service belum dikonfigurasi harus gagal tertutup503; token salah401. Token tidak masuk browser. Ini sudah menjadi keputusan v1, bukan pertanyaan yang ditunda sampai deployment. OpenAPI menyatakan kewajiban, belum bukti middleware HTTP benar-benar berjalan.
7. Body JSON UTF-8 maksimal65536 byte; field tak dikenal 422, JSON malformed/unknown query/nonempty body pada operasi tanpa requestBody 400, body terlalu besar 413. Semua kode error keputusan tersedia pada response contract; handler hanya mengeluarkan yang relevan, bukan semua error pada setiap request.
8. Health `{status:ok|degraded,service:fs|ai,version:1.0.0}` adalah liveness, bukan readiness penuh. Belum ada model:503; `requires_review` sementara default konservatif true hingga threshold dipilih dan diuji berdasarkan training/validation.
9. Process analytics berisi pengukuran `scenario_id,repetition,method,duration_ms,reentry_count,field_match,errors,provenance,measured_at`, scope dan limitations. Tidak ada agregat bisnis yang direkayasa.
10. Fingerprint idempotensi dibuat setelah validasi struktur, object key tersortir, string tidak di-trim/casefold, quantity dinormalisasi ke milli, item order dipertahankan. Duplicate line boleh, hitung per baris. Scope baru jika creator atau UUID berbeda. Key disimpan selama order disimpan. Replay dicari sebelum repricing/validasi katalog terkini; gunakan snapshot lama. Validasi katalog/harga mutakhir hanya untuk pembuatan baru. Tidak menggunakan header request correlation sebagai key order.

## Bukti TDD dan batas pengujian

Siklus nyata sebelum helper ditulis: `test_quantity_milli_and_integer_money` gagal dengan assertion `price_line belum diimplementasikan` (1 test,1 failure), kemudian lulus setelah helper dibuat. Siklus berikutnya `test_semantic_fixtures` gagal dengan assertion `check_case belum diimplementasikan` (2 test,1 failure), kemudian lulus. Penambahan pemeriksaan snapshot juga dijalankan RED (empat subtest menolak jenis snapshot yang belum ada), lalu GREEN. Ini test referensi lokal, tidak menyatakan aplikasi telah mengimplementasikan algoritme tersebut.

Fixture mencakup conditional address, field harga/ID tidak diizinkan, precision/limit quantity, unknown catalog/unit, score margin/probability/null, legacy adapter, ID UUID, draft review, integer money, konsistensi snapshot, dan ekspektasi idempotency conflict/replay. Katalog synthetic berubah tidak mengubah validitas snapshot lama. Test idempotensi hanya membandingkan payload canonical dalam memori; **bukan bukti transaksi DB, replay HTTP, concurrent request safety atau autentikasi sungguhan**.

## Belum diimplementasikan atau diverifikasi

Handler Express/FastAPI, Joi adapter, error middleware, password hashing/session store, pemisahan role pada server, SQLite migration, PostgreSQL parity, unique idempotency/receipt constraints, transaksi dan race conditions, UI retry/unconfirmed, polling dua browser/LAN, model terlatih/metric, provider call dan billing, harga jual bisnis sah, DS analytics nyata, deployment dan UMKM UAT. Source frontend/backend yang sudah ada tidak disentuh. Tidak ada commit, push, deploy, Drive write, signup, kredensial, atau perubahan akun.

Tidak ada ambiguitas internal yang memblokir mulai coding kontrak pada 20 November. Gate eksternal yang belum terverifikasi tetap berlaku; keputusan teknis tidak memberi izin akun, biaya, data pribadi, atau persetujuan pihak lain.
