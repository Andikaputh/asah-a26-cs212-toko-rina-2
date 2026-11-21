# AI runtime v1: konfigurasi aman dan scaffold terbatas

Pengerjaan 20 November 2026 oleh Andika dengan bantuan agen. Bukan bukti penyelesaian misi Boni/Fajral. Sumber normatif: `../../contracts/v1/Keputusan_Teknis_v1.json`, `api/ai.openapi.yaml`, contoh API, dan boundary DS ke API. Tidak mengubah sumber normatif.

## Batas implementasi

- FastAPI/Uvicorn menjalankan HTTP nyata: `GET /health`, `POST /predict-intent`, `POST /generate-draft`.
- Health 200 hanya liveness proses dengan `{data:{status:"ok",service:"ai",version:"1.0.0"},request_id:UUID}`. Tidak menjanjikan readiness model, katalog, provider, backend atau database.
- Token service tidak diisi: inference 503 `service_unavailable`. Token hilang/salah ketika service sudah dikonfigurasi: 401 `unauthorized` dengan `WWW-Authenticate: Bearer`.
- Model intent belum tersedia: 503. Provider disabled/key kosong/budget nol/adapter belum dibuat: 503 dengan pesan aman yang membedakan penyebab. Tidak menghasilkan label, skor, `model_version`, `needs_review`, atau draft sukses buatan.
- Tidak ada training/model loader, SDK provider, network client provider, order write, harga, stok, sinkronisasi, atau fallback prediksi. Flag enabled dan budget positif bukan izin panggilan: adapter tetap belum diimplementasikan dan tetap 503.
- Body dibatasi 65536 byte selama streaming. Query tidak dikenal, body pada health, malformed/duplicate/nonfinite JSON dan UTF-8 tidak valid ditolak. Validasi field memakai skema canonical, bukan skema baru. Bentuk error FastAPI diadaptasi menjadi envelope canonical, tidak memantulkan input.
- Bukan hardening produksi lengkap. Rate limiting, timeout request masuk, deployment TLS/reverse proxy, observability produksi dan validasi adapter aktual perlu pekerjaan tersendiri.

## Konfigurasi terpisah

`config.py` hanya mengambil mapping environment bertipe melalui `Settings.from_env`. `run.py` memasok environment proses. Tidak ada pencarian/pembacaan otomatis `.env`, key Hermes, user session, atau credential file lain. File contoh harus diekspor secara eksplisit oleh operator atau diisi lewat secret manager server. Jangan menaruh konfigurasi rahasia di frontend, `VITE_*`, URL atau Git.

| Variabel | Tipe/aturan | Default |
| --- | --- | --- |
| `AI_TOPOLOGY` | `local` atau `public` | `local` |
| `AI_HOST` | `127.0.0.1` atau `0.0.0.0`, local wajib loopback | `127.0.0.1` |
| `AI_PORT` | integer 1..65535 | `8011` |
| `AI_PUBLIC_BASE_URL` | kosong untuk local; HTTPS tanpa user/password/query/fragment untuk public | kosong |
| `AI_SERVICE_TOKEN` | kosong atau lowercase hex 64 karakter hasil generator acak 256-bit | kosong |
| `GEMINI_API_KEY` | secret server tersendiri, tidak boleh sama dengan service token | kosong |
| `AI_PROVIDER` | tepat identifier canonical, bukan bukti akses | `Gemini` |
| `AI_PROVIDER_MODEL` | tepat identifier canonical, belum diverifikasi ke akun/provider | `gemini-3.8-flash` |
| `AI_PROVIDER_ENABLED` | boolean literal `true` / `false` | `false` |
| `AI_PROVIDER_DAILY_BUDGET` | integer >= 0; belum ada implementasi pemakaian budget | `0` |

Timeout provider 15 detik dan retry otomatis 0 adalah konstanta keputusan. Belum dipakai untuk call nyata karena adapter belum ada. Format token memeriksa bentuk, bukan membuktikan entropi. Gunakan generator acak, bukan isi token manual berulang. `repr(Settings)` tidak menyertakan kedua secret. Error konfigurasi tidak memuat nilainya.

Token AI harus dibuat khusus komunikasi backend ke AI, berbeda dari sesi pengguna backend dan key provider. AI tidak membaca database sesi user dan tidak menerima role dari client. Larangan penggunaan ulang sesi user merupakan tanggung jawab provisioner; pengujian ini tidak membaca/memakai sesi pengguna nyata.

### Topologi

- `.env.example`: backend dan AI pada mesin sama, backend memanggil `http://127.0.0.1:8011`. Browser memanggil backend, bukan AI langsung. Core LAN offline tidak bergantung internet/provider. Scaffold sengaja belum membuka bind LAN. Akses AI dari perangkat LAN lain memerlukan review konfigurasi/firewall tersendiri dan belum diuji.
- `.env.public.example`: rancangan deployment terpisah dengan data synthetic, secret store sendiri dan HTTPS. Domain `.invalid` bukan endpoint. `AI_PUBLIC_BASE_URL` hanya metadata konfigurasi, tidak membuat TLS, deploy, akun, DNS, firewall, forwarding atau internet tersedia. Public config diuji parsing serta HTTP loopback saja.
- Tidak ada LAN-cloud database sync. Provider internet tidak boleh menjadi syarat sukses core manual offline.

## Jalankan ulang dari root repository, Git Bash Windows

Python yang diuji: 3.14.9. Semua dependency terkunci dari environment terisolasi aktual pada `tools/ae-runtime-v1/requirements.lock.txt`, termasuk FastAPI/Uvicorn dan validator. Tidak menginstal ke Python global/Hermes.

```bash
python -m venv tools/ae-runtime-v1/.venv
tools/ae-runtime-v1/.venv/Scripts/python.exe -m pip install -r tools/ae-runtime-v1/requirements.lock.txt
tools/ae-runtime-v1/.venv/Scripts/python.exe tools/ae-runtime-v1/verify.py
```

`verify.py` menguji contoh secret kosong, default canonical, parsing invalid, redaksi secret serta HTTP nyata pada subprocess Uvicorn dan port loopback dinamis. Credential uji dibuat acak saat runtime, bukan key provider asli. Environment child disusun dari allowlist variabel OS plus konfigurasi uji, bukan credential shell pengguna. Respons aktual disimpan dalam `tools/ae-runtime-v1/http-results.json`, ringkasan dalam `test-results.json`. Skema respons divalidasi dengan JSON Schema dan format UUID canonical. Tidak memakai TestClient. Script menghentikan process tree Windows lalu menguji listener sudah tertutup. File hasil lama dihapus saat pengujian baru dimulai agar kegagalan tidak meninggalkan laporan hijau usang.

### Menjalankan manual dan contoh curl tanpa hardcoded credential

Default aman dengan environment AI yang belum diisi: health 200, inference 503. Untuk menjalankan manual, dari shell khusus server yang tidak mengandung konfigurasi AI lain:

```bash
export AI_TOPOLOGY=local AI_HOST=127.0.0.1 AI_PORT=8011
export AI_PUBLIC_BASE_URL= AI_PROVIDER_ENABLED=false AI_PROVIDER_DAILY_BUDGET=0 GEMINI_API_KEY=
export AI_SERVICE_TOKEN="$(tools/ae-runtime-v1/.venv/Scripts/python.exe -c 'import secrets; print(secrets.token_hex(32))')"
tools/ae-runtime-v1/.venv/Scripts/python.exe ai-engineering/runtime-v1/run.py
```

Jangan echo token atau menyalin credential lewat chat/log. Bagikan service token hanya lewat secret store backend dan AI. Terminal pemanggil yang sah menggunakan nilai environment service yang sama melalui secret store, bukan sesi user.

```bash
curl -i http://127.0.0.1:8011/health
curl -i -H 'Content-Type: application/json' \
  -d '{"text":"SYNTHETIC ONLY saya ingin pesan semen"}' \
  http://127.0.0.1:8011/predict-intent
curl -i -H "Authorization: Bearer ${AI_SERVICE_TOKEN:?set service token securely}" \
  -H 'Content-Type: application/json' \
  -d '{"text":"SYNTHETIC ONLY saya ingin pesan semen"}' \
  http://127.0.0.1:8011/predict-intent
```

Ekspektasi dengan token server sudah diisi: health 200; curl tanpa token 401; curl token benar 503 model belum tersedia. Hindari shell tracing/verbose HTTP yang membocorkan header. Header curl bisa terlihat pada process arguments lokal; gunakan tooling secret-safe untuk operasional produksi. Hentikan service manual dengan Ctrl+C, lalu unset token di shell khusus. Smoke otomatis tidak membutuhkan setup manual ini.

## Handoff Boni dan Fajral

- **Fajral**: pasang base URL AI pada environment backend server, simpan `AI_SERVICE_TOKEN` terpisah dari sesi opaque user. Jangan forward bearer user ke AI. Map status 401/503 secara jujur, pertahankan alur manual jika AI unavailable. Backend integration belum diuji oleh paket ini.
- **Boni**: gunakan contract input teks dan katalog sanitized saja. Integrasi model terlatih berversi serta adapter Gemini memerlukan data/artefak sah, akses model aktual, izin biaya/panggilan, validasi output dan timeout/budget nyata. Jangan mengganti 503 menjadi fixture sukses.
- **Bersama**: ulangi health/auth smoke setelah backend terhubung; tes perangkat LAN lain dan deployment publik hanya setelah host, firewall, akun, endpoint HTTPS dan izin tersedia. Catat bukti aktual terpisah. Paket ini tidak mengklaim online/LAN lintas perangkat lulus.
