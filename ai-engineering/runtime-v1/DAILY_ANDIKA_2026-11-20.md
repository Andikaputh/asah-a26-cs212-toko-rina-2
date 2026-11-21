# Andika20Nov T10: konfigurasi AI aman dan bukti HTTP

Tanggal kerja: **20 November 2026**. Pelaksana aktual: **Andika dengan bantuan agen**. Tidak mengatribusikan implementasi ini sebagai penyelesaian misi Boni atau Fajral. Perubahan dibatasi pada `ai-engineering/runtime-v1/` dan `tools/ae-runtime-v1/`. Tidak mengubah kontrak canonical, master misi atau tracker, tidak commit/push/deploy, tidak membaca `.env` atau credential runtime lain.

## Hasil terhadap misi

Misi canonical: **Siapkan konfigurasi backend yang aman**. Konfigurasi AI dipisahkan dari kode, contoh environment dapat dibaca dengan nilai secret kosong, dan uji HTTP/failure lokal sudah dijalankan nyata. **DoD konfigurasi aman terpenuhi secara teknis dan siap audit parent sebelum pembaruan tracker.** Bagian online belum diuji dan bukan klaim deployment selesai.

### Artefak

- `config.py`: loader environment bertipe, default local loopback, secret service berbeda dari key provider, redaksi repr dan pesan error aman.
- `.env.example`, `.env.public.example`: secret `AI_SERVICE_TOKEN` dan `GEMINI_API_KEY` kosong, provider disabled, daily budget 0. Contoh public ditandai konfigurasi saja.
- `app.py`, `run.py`: scaffold FastAPI terbatas pada health dan failure path dua inference route canonical. Tidak membuat prediksi atau draft sukses tanpa model/provider nyata.
- `README.md`: tabel konfigurasi, topologi, repeat commands, curl tanpa credential hardcoded, batas dan handoff Boni/Fajral.
- `../../tools/ae-runtime-v1/`: lock dependency lengkap, test konfigurasi, verifier HTTP aktual dan dua JSON bukti. `.venv`, bytecode dan runtime `.env` diabaikan Git melalui ignore lokal scope ini.

## Bukti eksekusi

Perintah dari root repository:

```bash
tools/ae-runtime-v1/.venv/Scripts/python.exe tools/ae-runtime-v1/verify.py
tools/ae-runtime-v1/.venv/Scripts/python.exe -m pip check
```

Run yang dicatat: **2026-11-20T04:35:18 UTC**. Python **3.14.9**. Hasil aktual: **3 tes konfigurasi lulus dan 31 pemeriksaan HTTP lulus, 0 kegagalan**. `pip check`: `No broken requirements found.` Detail respons aktual beserta UUID dan durasi per request ada di `../../tools/ae-runtime-v1/http-results.json`; ringkasan di `test-results.json`. Jumlah record diperiksa secara programatik sama dengan jumlah lulus.

| HTTP | Jumlah pemeriksaan aktual | Bukti perilaku |
| --- | --- | --- |
| 200 | 2 | health public, serta config public yang tetap hanya diuji loopback |
| 503 | 7 | service token belum diisi; model belum terlatih; provider disabled, key kosong, budget nol, adapter belum dibuat |
| 401 | 6 | bearer hilang/salah dan synthetic provider key bukan bearer service |
| 400 | 7 | unknown query, body health, malformed/UTF-8/nonfinite/duplicate JSON, content type salah |
| 404 | 1 | route tidak dikenal dengan envelope canonical |
| 422 | 7 | teks kosong/panjang/tipe salah/field tidak dikenal atau hilang, katalog harga terlarang atau kosong |
| 413 | 1 | body lebih dari 65536 byte |

Transport adalah **HTTP nyata melalui IPv4 loopback ke subprocess Uvicorn**, bukan TestClient. Respons sukses health dan error divalidasi terhadap schema canonical beserta format UUID. Token/key uji synthetic dibuat sementara saat run, bukan credential provider/user asli. Tidak ada panggilan provider. Tidak ada pengeluaran/akun/deployment.

Semua process tree pengujian dihentikan dan socket listener diuji tidak lagi menerima koneksi setelah teardown. Pemeriksaan process command line exact runtime setelah run juga menemukan **0 proses runtime tersisa**. `git check-ignore` memastikan venv, bytecode dan path runtime `.env` terabaikan.

## Temuan dan perbaikan

- RED diamati sebelum loader ada, sebelum pembacaan environment diterapkan, sebelum health/scaffold tersedia, sebelum auth failure handler tersedia (404 vs 503), dan sebelum boundary strict tersedia (query diterima 200 vs 400). GREEN diverifikasi setelah tiap slice.
- Verifikasi teardown yang diperketat menemukan launcher venv Windows memiliki child Python; mematikan launcher saja dapat meninggalkan listener aktif sebentar. Probe proses/port membuktikan penyebab. Verifier diperbaiki menghentikan tree dengan `taskkill /T /F` dan memeriksa listener tertutup. Run final lulus, bukan hanya asumsi process sudah berhenti.
- Assertion RED awal sempat menampilkan satu nilai token synthetic sekali pakai pada output tool, bukan credential nyata. Assertion diperbaiki agar kegagalan perbandingan/redaksi berikutnya tidak memantulkan nilai secret. Nilai itu tidak dipakai ulang, tidak disimpan pada artefak, dan bukan key provider atau sesi user.
- Provider dan model tetap **Gemini / gemini-3.8-flash** sesuai JSON keputusan, bukan tebakan atau klaim model tersedia pada akun. Default timeout15, retries0, disabled dan budget0 cocok canonical.

## Batas dan prasyarat eksternal

- **Online/public deployment belum diverifikasi**: butuh akun/akses host, quota, endpoint HTTPS, firewall/proxy dan izin deployment.
- **LAN dari perangkat lain belum diverifikasi**. Konfigurasi local scaffold sengaja mengikat loopback. Ini tidak membuktikan akses LAN, internet, maupun core end-to-end dari dua browser.
- **Provider belum terhubung**: key/project sah, akses model aktual serta izin biaya/panggilan nonzero belum ada. Flag enabled/key synthetic/budget positif tetap 503 adapter belum diimplementasikan.
- **Model intent terlatih dan katalog berizin belum tersedia di service ini**. Tidak ada model score, draft `needs_review`, ukuran kualitas model, data penjualan sah, atau persetujuan bisnis yang dibuat-buat.
- Backend Node, frontend, sesi pengguna nyata, database dan integrasi alur manual berada di pekerjaan lain. AI tidak membaca sesi user; pemisahan token operasional tetap harus dijaga provisioner.

## Handoff dan keputusan tracker

**Fajral**: gunakan base URL internal AI dan dedicated service token server-only, jangan forward bearer sesi user, jaga alur manual tetap tersedia saat AI 503. **Boni**: integrasikan model terlatih/adapter provider nyata kelak dengan kontrak dan izin yang sah, jangan mengubah unavailable menjadi fixture sukses. Ulangi tes connectivity dari backend, perangkat LAN lain dan online setelah prasyarat tersedia.

Parent diminta mengaudit diff scope, bukti JSON dan kesesuaian row T10 sebelum menandai tracker. Kemajuan ini adalah penyelesaian artefak konfigurasi aman dan uji HTTP lokal, bukan penerimaan kontribusi orang lain, publikasi Git, pembaruan Drive, deployment publik, atau bukti AI engine lengkap.
