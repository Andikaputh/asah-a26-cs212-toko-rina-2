# Daily frontend HTTP v1, 20 November 2026

## Hasil dan lingkup

Entry aktif `src/App.jsx` sekarang mengekspor `src/http/HttpApp.jsx`: login server, katalog HTTP, validasi draf per field, ringkasan wajib sebelum konfirmasi, POST order dengan idempotency, GET order sesudah penyimpanan, daftar order HTTP, rincian dan penerbitan nota untuk kasir/admin tanpa mengetik ulang. Tidak ada fallback katalog/pesanan dummy pada aplikasi aktif. AI dinonaktifkan dengan label jelas, alur manual tetap tersedia.

Ini pekerjaan fallback lokal dengan bantuan agent sesuai delegasi ketua, bukan klaim anggota lain mengerjakan atau meninjau hasil ini. Tidak melakukan checkout, reset, stash, commit, push, merge, pull penghapusan frontend dari main, deploy, panggilan provider atau akses data usaha asli. Perubahan kode hanya dalam `fullstack/frontend`.

### Sebelum dan sesudah

- Sebelum: App empat panel, pemilih peran simulasi, reducer memori, harga manual, order SIM lokal. Tidak ada HTTP atau persistensi server.
- Sesudah: sesi opaque Bearer dari server, peran dari `Session.user`, katalog server product+unit, harga/total server-authoritative, order persisten dibaca melalui HTTP oleh kasir. Browser tidak menyatakan antrean lokal tersinkron atau siap offline.
- `src/PrototypeApp.jsx` adalah salinan entry prototipe sebelum perubahan ini. Reducer `src/prototype/orderFlow.js` dan CSS prototipe tetap. `tests/prototype-browser-smoke.mjs` menyimpan smoke prototipe lama. Semuanya tidak diimpor ke graph aktif.
- `src/LegacyApp.jsx` dan semua view/context legacy tidak diubah oleh pekerjaan ini. `git show HEAD:fullstack/frontend/src/App.jsx | cmp - src/LegacyApp.jsx` exit 0. Empat koreksi import laporan yang sudah dirty sebelum pekerjaan ini tidak ditimpa.
- Warna mint, panel terang dan aksi gelap mengambil ide visual dari preview Azriel yang diberikan parent. Tidak menyalin klaim Wi-Fi Direct/offline, akun/PIN demo, POS, registrasi atau dashboard preview. Layout/form/formatter warisan tetap dipakai secara terbatas.

### Kontrak, sesi dan harga

Acuan dibaca: `contracts/v1/README.md`, `Keputusan_Teknis_v1.json`, `api/app.openapi.yaml`, `api/examples.json`, `api/README.md`, dan keputusan koordinasi canonical. Kontrak tidak diubah.

**Tidak ada endpoint `/me` pada kontrak canonical v1.** UI memakai `user` pada hasil `POST /auth/sessions`, bukan menambah endpoint tanpa kontrak. `DELETE /auth/sessions/current` mencabut sesi. Token hanya di memori, tidak disimpan ke localStorage/sessionStorage. Refresh meminta login kembali. Respons 401 membersihkan sesi di UI. Peran hanya `petugas`, `kasir`, `admin`; semua boleh input sesuai kontrak, hanya kasir/admin diberi aksi nota. Server tetap wajib menegakkan izin.

Payload order hanya `client_request_id,customer_alias,delivery_required,address?` dan `items[{product_id,quantity,unit}]`. Tidak ada harga, total, creator, peran atau ID order buatan klien. Validasi: alias/alamat maksimum 1000 karakter, alamat wajib bila pengiriman, 1 sampai 20 baris, pasangan katalog eksplisit, quantity positif maksimum 1000000 dan maksimum 3 angka desimal. Satuan dipilih bersama barang, bukan konversi implisit. Field yang salah memiliki pesan dan `aria-invalid`.

Ringkasan menampilkan alias, pengiriman dan semua baris sebelum tombol `Konfirmasi dan kirim pesanan`. Review tidak membuat POST. Harga katalog terlihat pada pilihan; UI tidak mengarang total final sebelum server. Tampilan uang menolak nilai negatif, pecahan dan integer tidak aman sebelum memanggil formatter rupiah warisan. Total setelah submit berasal dari GET order server, bukan perkalian float klien.

### Ketidakpastian, retry dan jaringan

- Key UUID dibuat satu kali sebelum POST dan disimpan bersama draf pending di sessionStorage tab, scoped `user_id`. Header `Idempotency-Key` identik dengan `client_request_id`.
- Timeout/network/5xx menghasilkan `unconfirmed`, bukan sukses. POST diterima tetapi GET readback gagal juga tetap `unconfirmed`. Tombol retry mengulang payload/key sama tanpa konfirmasi tambahan. Double-click berbagi satu promise POST; tidak ada automatic POST retry.
- Pending attempt dipulihkan setelah refresh dan login akun sama pada tab yang sama. Pengubahan isi semantik atau `Pesanan baru` membuat attempt baru; perubahan format quantity yang tetap bernilai sama mempertahankan key. Perubahan setelah hasil tidak pasti diberi peringatan risiko duplikasi.
- Penyimpanan retry gagal: pengiriman diblokir sebelum HTTP. Pending berisi alias/alamat sesuai draf; ini bukan penyimpanan aman untuk data pelanggan asli tanpa izin. Draf yang belum pernah dikirim masih hanya di memori, bisa hilang saat refresh. Penutupan tab/sessionStorage bersih menghilangkan pemulihan retry. Jangan membuat order baru sebelum memeriksa server jika key hilang.
- Indikator `navigator.onLine=false` hanya menyatakan laporan browser mengenai internet, tidak menutup akses LAN. Backend tidak terjangkau/timeout ditampilkan terpisah. Respons API menampilkan code dan request_id, termasuk 401/403/404/409/422/503/504. Tidak ada sukses palsu atau antrean offline.
- Daftar membaca `/orders` setiap 5 detik hanya ketika halaman Antrean kasir dan tab terlihat. Setelah 3 kegagalan pembacaan, berhenti; tersedia muat ulang manual/buka kembali halaman. Pembacaan terakhir berlabel waktu dan bukan klaim sinkron realtime. Katalog dan daftar mendukung cursor dengan aksi muat halaman berikutnya. Polling memperbarui halaman pertama daftar; halaman lanjutan bukan snapshot stabil dan dapat kembali terganti saat polling.
- Receipt POST tanpa body, selalu memakai ID order yang dibaca server. Penerbitan ulang memanggil endpoint order yang sama. UI menjelaskan bukan pembayaran, tidak mengubah stok dan tidak mengirim nota ke pelanggan. Setelah POST nota, dilakukan GET target order sebelum menampilkan sukses. Idempotensi receipt/immutability harus ditegakkan backend.

## Berkas perubahan

- Entry: `src/App.jsx`, salinan baru `src/PrototypeApp.jsx`.
- HTTP: `src/http/api.js`, `order.js`, `flow.js`, `HttpApp.jsx`, `OrderForm.jsx`.
- Tampilan: `src/styles/http.css`. CSS prototipe dan source legacy tetap.
- Dependensi: `package.json`, lockfile baru `package-lock.json`. Axios runtime; react-test-renderer hanya dev untuk pengujian perilaku React tanpa menambah browser framework.
- Vite: `vite.config.js`, `/api` proxy ke `http://127.0.0.1:8080`, bind default hanya loopback, bukan LAN publik otomatis.
- Tests: `http-order.test.mjs`, `http-api.test.mjs`, `http-flow.test.mjs`, `http-ui.test.mjs`, migrasi test default pada `plan-alignment.test.mjs`; `browser-smoke.mjs` sekarang mengekspor helper HTTP `http-browser-smoke.mjs`, helper lama disimpan `prototype-browser-smoke.mjs`.

## Perintah yang benar-benar dijalankan dan hasil

Dari `D:/Kuliah/Semester 7/Asah/Capstone Project/03_Pengembangan/Revisi_FS_Sesuai_Plan/fullstack/frontend` melalui Git Bash:

```sh
npm test
npm run build
npm install axios
npm install --save-dev react-test-renderer@18.3.1
node --test tests/http-order.test.mjs
node --test tests/http-api.test.mjs
node --test tests/http-flow.test.mjs
node --test tests/plan-alignment.test.mjs
npm test
npm run build
git diff --check -- .
git show HEAD:fullstack/frontend/src/App.jsx | cmp - src/LegacyApp.jsx
node --version
npm --version
npm ls axios react-test-renderer --depth=0
sha256sum src/LegacyApp.jsx src/PrototypeApp.jsx
npm audit --json
npm audit --omit=dev
```

Baseline sebelum implementasi: **4 tests lulus**, build **36 modules**, JS 149.63 kB. Versi aktual: Node `v24.19.0`, npm `11.17.0`, Vite `5.4.21`, Axios `1.21.1`, react-test-renderer `18.3.1`.

### TDD yang diamati

1. Test validasi baru RED karena `src/http/order.js` belum ada, kemudian GREEN setelah implementasi validasi/payload/money.
2. Test transport RED karena `src/http/api.js` belum ada, kemudian GREEN setelah Axios ke HTTP loopback nyata dengan fixture kontrak.
3. Test lifecycle RED karena `src/http/flow.js` belum ada, kemudian GREEN untuk review, lock, pending key, retry dan readback.
4. Test SSR default yang dimigrasi RED karena masih merender `Peran simulasi` dan tidak ada `Masuk ke server`, kemudian GREEN setelah entry HTTP dan form disambungkan.
5. Regresi pengetikan `1.0010` RED karena normalisasi terlalu awal menelan input invalid, kemudian GREEN dengan mempertahankan teks mentah untuk validasi.
6. Regresi format `01.001` RED karena key uncertain hilang walaupun nilai quantity sama, kemudian GREEN dengan pembandingan semantik hanya atas quantity valid.
7. Regresi POST diterima lalu GET 404 RED (`failed` padahal harus `unconfirmed`), kemudian GREEN dengan pelacakan acceptance.
8. Regresi pesan storage RED karena salah disebut backend tidak terjangkau, kemudian GREEN membedakan error lokal.
9. Regresi respons `{data:null}` RED karena sempat diterima, kemudian GREEN fail-closed.
10. Test UUID RED karena generator fallback belum ada, kemudian GREEN untuk native randomUUID, fallback getRandomValues dengan bit UUID v4, dan fail-closed tanpa sumber acak aman.

Pengujian React renderer dan timeout HTTP tambahan merupakan regression coverage yang ditambahkan setelah slice awal, bukan diklaim pernah RED. Test HTTP memakai server fixture Node loopback nyata dan Axios aktual, **bukan backend Express/SQLite final**. Fixture SYNTHETIC ONLY tidak diklaim data/respons usaha nyata.

Hasil final `npm test`:

```text
tests 12
suites 0
pass 12
fail 0
cancelled 0
skipped 0
todo 0
duration_ms 1010.8501
```

Cakupan: validasi field dan batas, payload tanpa harga, uang aman, HTTP session/token/logout/cursor/no-body receipt, kode error dan envelope, timeout aktual tanpa automatic retry dengan key sama setelah controller dibuat ulang, satu in-flight submit, readback gagal, pemulihan pending scoped akun, state server-priced, form React login/review/konfirmasi/antrean/rincian/nota tanpa input ulang. Empat test lama tetap ada: default SSR/graph dimigrasi; dua reducer prototipe dipertahankan sebagai regresi arsip; satu resolusi import legacy dipertahankan. Resolusi path tidak membuktikan named export/runtime legacy benar.

Build final:

```text
vite v5.4.21 building for production...
99 modules transformed.
dist/index.html                   1.04 kB | gzip: 0.58 kB
dist/assets/index-BNfUw0eM.css    5.74 kB | gzip: 1.85 kB
dist/assets/index-BjYKhM7W.js   222.85 kB | gzip: 74.56 kB
built in 1.15s
```

Exit 0 untuk tests, build, `git diff --check -- .`, dan perbandingan LegacyApp. SHA-256 hasil tool:

```text
LegacyApp.jsx     bccc0a183a9a4ac1bbc34152ba45a6b32815af3637d3a73d974a08e58a8bcae2
PrototypeApp.jsx  976fe6cbbadd3a58cab7f9a31ac58a0ef7fb31e034e514fa3c45e162b7e48313
```

`npm audit --json` exit 1: 7 temuan dev dependency graph, 4 moderate, 2 high, 1 critical, termasuk Vite/esbuild dan Capacitor CLI/tar. Tidak menjalankan `audit fix --force` atau upgrade major tanpa scope. `npm audit --omit=dev` exit 0, `found 0 vulnerabilities`. Ini hasil audit dependency, bukan bukti aplikasi aman produksi. Install memperingatkan postinstall esbuild belum masuk allowScripts, tetapi binary yang ada benar-benar berhasil menjalankan tests/build. Dev server tidak boleh diekspos publik.

## Handoff menjalankan backend synthetic dan UI

Bagian ini **instruksi untuk integrator**, bukan klaim semua perintah sudah dieksekusi oleh agent frontend. Saat inspeksi, implementasi backend baru berada di `fullstack/backend/v1`, bukan `src-v1`. Ekspor yang dibaca: `openDatabase,migrate,seedSynthetic` di `v1/database.cjs`, server `v1/server.cjs`; host/port dari `V1_HOST,V1_PORT`, DB wajib `V1_DB_PATH` dengan nama synthetic/test. Jika backend teammate menyediakan CLI setup final, utamakan dokumentasi backend tersebut; jangan jalankan server POS legacy.

Dari Git Bash, gunakan DB **baru** di scratch. Jangan menimpa DB yang sudah ada atau seed ulang DB nonkosong:

```sh
cd 'D:/Kuliah/Semester 7/Asah/Capstone Project/03_Pengembangan/Revisi_FS_Sesuai_Plan/fullstack/backend'
export V1_DB_PATH="$TMPDIR/frontend-http-synthetic.sqlite"
export V1_SYNTHETIC_PASSWORD='synthetic-local-test-only'
export V1_HOST=127.0.0.1
export V1_PORT=8080
node -e 'const {openDatabase,migrate,seedSynthetic}=require("./v1/database.cjs"); (async()=>{const db=openDatabase(process.env.V1_DB_PATH); try {await migrate(db); await seedSynthetic(db,{enabled:true,password:process.env.V1_SYNTHETIC_PASSWORD});} finally {await db.destroy();}})().catch(e=>{console.error(e.message);process.exitCode=1})'
node v1/server.cjs
```

Password di atas **contoh synthetic lokal saja**, bukan kredensial produksi atau rahasia bisnis. Tidak dibundel ke frontend. Seed yang diperiksa membuat username `synthetic-petugas`, `synthetic-kasir`, `synthetic-admin`, dan `synthetic-other`, memakai password synthetic yang Anda set. Jangan gunakan data/akun asli. Server dihentikan dengan Ctrl+C setelah pengujian, jangan ditinggal berjalan.

Di terminal lain:

```sh
cd 'D:/Kuliah/Semester 7/Asah/Capstone Project/03_Pengembangan/Revisi_FS_Sesuai_Plan/fullstack/frontend'
npm ci
npm test
npm run build
npm run dev -- --host 127.0.0.1 --port 5178 --strictPort
```

Buka `http://127.0.0.1:5178`. Masuk sebagai `synthetic-petugas`, buat draf synthetic dari katalog, review lalu konfirmasi. Buka browser/context lain sebagai `synthetic-kasir` menggunakan password seed yang sama, baca Antrean kasir lalu rincian/nota. Browser kedua harus membaca ID/snapshot dari HTTP server, bukan state tab pertama. Akhiri kedua server dengan Ctrl+C. Build statis memerlukan routing `/api` ke backend oleh host/reverse proxy sendiri; proxy Vite ini untuk development.

Selector aksesibel yang disediakan:

- `getByLabel('Nama pengguna', { exact: true })`, `getByLabel('Kata sandi', { exact: true })`.
- `getByRole('button', { name: 'Masuk', exact: true })`, `Keluar`.
- `getByLabel('Alias pelanggan', { exact: true })`, `Perlu pengiriman`, `getByLabel('Alamat', { exact: true })`.
- `getByLabel('Barang dan satuan 1', { exact: true })`, pilihan bernilai JSON `[product_id,unit]`; `getByLabel('Jumlah 1', { exact: true })`.
- Tombol `Tambah baris barang`, `Periksa ringkasan`, `Konfirmasi dan kirim pesanan`, `Coba ulang dengan key sama`, `Pesanan baru`.
- `getByLabel('Ringkasan konfirmasi', { exact: true })`, `getByRole('alert')` untuk error global; error per field via `aria-describedby`.
- Navigasi `Antrean kasir`, tombol `Buka rincian <order_id>`, `Terbitkan nota digital`, `Baca ulang nota yang sama`, `getByLabel('Nota server', { exact: true })`.

Helper `tests/http-browser-smoke.mjs` menerima Playwright Page, baseURL dan object `{username,password,cashierUsername,cashierPassword}` synthetic dari caller. Helper melakukan request ke backend sebenarnya, tidak route mock, dan mengembalikan ID/total/receipt serta metrik overflow 390/1024. Helper **belum dieksekusi oleh agent frontend**; parent melakukan browser independen setelah backend siap. Smoke lama hanya cocok untuk `PrototypeApp`, bukan entry aktif.

## Batas verifikasi dan pekerjaan tersisa

- Tests frontend dan HTTP fixture lulus, build aktif lulus. Belum mengklaim E2E Express/SQLite nyata, dua browser, perangkat LAN, mobile overflow hasil ukur nyata, UAT UMKM, readiness produksi atau deployment. Parent menguji browser dan backend secara independen.
- Key UUID memakai native randomUUID atau fallback getRandomValues dengan bit UUID v4 ketika randomUUID tidak tersedia. Tidak memakai Math.random. Tanpa sumber acak aman pengiriman diblokir. Perangkat LAN dan kebijakan storage tetap perlu diuji sebelum menyatakan F3 siap.
- Harga bisnis yang sah, izin data, produksi session hardening, penyimpanan receipt/transaction DB/concurrency dan database parity harus diverifikasi backend/integrator. UI tidak membuktikannya sendiri.
- Tidak mengaktifkan POS/keuangan/persediaan, payment, printer, APK, AI/provider atau analytics palsu. Temuan named export legacy sebelumnya tetap di luar graph aktif dan tidak diperbaiki di sini.
