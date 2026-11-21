# Rekap kesesuaian Full-Stack Toko Rina 2 v01

Tanggal audit: 19 November 2026. Untuk ketua tim, Fajral, dan Azriel.

## Ringkasan keputusan

**Belum layak menyatakan 6 Main Quest lulus.** Backend pada branch fullstack sudah berisi implementasi Express, SQLite, repository, route dan WebSocket. Masalah utama bukan backend kosong, melainkan alur F1/F2 belum tersambung dari browser ke data pesanan persisten. Tampilan kirim masih memperbarui state React lokal dan langsung memberi pesan sukses. Kasir/nota masih memakai state lokal serta jalur pembayaran POS. F3 LAN dua perangkat, demo publik mobile dan deployment nyata belum diverifikasi.

Matriks mencakup tepat **22 butir: 6 Main Quest + 16 Side Quest FS**. Rekap status statis: 2 tersedia, 12 sebagian, 8 belum terbukti. Tidak ada status ini yang berarti uji end-to-end, deploy, atau UAT sudah lulus. Side Quest tetap opsional menurut sumber Asah. Label P0 pada beberapa Side berarti prioritas implementasi pendukung keamanan/integrasi plan, bukan mengubahnya menjadi Main Quest Asah.

Tindakan paling penting: bekukan scope POS tambahan, sepakati kontrak lintas LP, lalu selesaikan satu pesanan tersimpan dari petugas ke kasir hingga nota dengan ID yang sama. Jangan menambah jumlah tab sebagai pengganti pembuktian dua fitur inti.

## Sumber dan batas audit

Catatan konteks terbaru: Dika telah menyampaikan use case approved dan klarifikasi consultation bahwa versi lokal toko serta demo online penilaian boleh dipisahkan tanpa sinkronisasi wajib. Jangan membuka lagi pertanyaan program yang sama sebagai blocker baru. Audit ini tetap membedakan keterangan tersebut dari bukti implementasi, persetujuan kontrak teknis, izin data dan izin biaya. Pernyataan historis pada draf plan tidak otomatis menggambarkan status administrasi terbaru.


1. `Checklist Tech Stack Untuk Project Plan.docx`, bagian Main Quest dan Side Quest Front End and Back End (Full-Stack). Teks butir di CSV disalin dari sumber, termasuk ejaan aslinya.
2. `02_Project_Plan/[Asah 2026] Project Plan - A26-CS212 - DRAFT Toko Rina 2 v03.docx`, draf v03. Rujukan: Ringkasan Eksekutif; Cakupan Proyek dan Hasil Kerja F1/F2/F3; Yang tidak dikerjakan; Jadwal Pengerjaan; Sumber Daya Proyek; Hubungan antarbagian aplikasi; Rencana Pengujian.
3. `02_Project_Plan/Matriks Checklist dan Keputusan - Toko Rina 2 v02.docx`, bagian 2/3 pemetaan M-FS dan S-FS serta bagian 5 kontrak awal yang masih untuk disepakati. Status lama dokumen bukan hasil audit implementasi saat ini.
4. Kode pada `03_Pengembangan/Revisi_FS_Sesuai_Plan`, branch `fix/fs-align-project-plan-2026-11-19`, baseline immutable `9ea1443c8aba80fa8222f66b184722be53211190`. Semua bukti kode di bawah mengacu `git show` baseline tersebut, bukan perubahan frontend paralel yang belum direview.

Worktree bersih saat pemeriksaan awal. `origin/fullstack` menunjuk baseline yang sama; `origin/main` masih `a3a9123834a003524666b0229643810d932de82f`. Perbandingan memakai `git diff origin/main...HEAD`, bukan menganggap kondisi backend main mewakili fullstack. Tidak dilakukan fetch, commit, push, perubahan kode, perubahan sumber DOCX, atau penulisan ke Drive.

Audit menggunakan salinan lokal supplied user sebagai rubric, tanpa penelusuran web pengganti. URL Netlify yang tertulis di README tidak dibuka. Instalasi dependensi, build FE, start server, tes browser dua perangkat, deploy dan UAT tidak dijalankan. Ada pemeriksaan statis kode serta satu probe schema SQLite in-memory, dengan batas eksplisit di bawah. Endpoint, provider dan stack dalam plan masih usulan sampai disepakati. Persetujuan use case dan tambahan LAN+online+AI belum dianggap terbukti hanya karena tertulis dalam draf.

### Makna status

- **tersedia**: artefak spesifik sudah ada dan cukup untuk klaim sempit statis, di sini konfigurasi Vite dan riwayat Git. Bukan sertifikat kelulusan runtime.
- **sebagian**: ada kode/artefak relevan, tetapi perilaku utama atau bagian syarat belum lengkap dan/atau belum diuji.
- **belum terbukti**: belum ditemukan bukti implementasi/operasi/persetujuan yang diperlukan pada sumber diperiksa. Bukan pernyataan bahwa anggota tim sama sekali tidak pernah mengerjakannya di luar snapshot.

## Perubahan main ke fullstack dan temuan inti

`git diff --stat origin/main...HEAD` menghasilkan 46 file berubah, 2.373 penambahan dan 173 penghapusan. Backend berisi `server.js`, schema SQLite, empat kelompok route/repository, WebSocket dan wrapper `src`. Frontend menambah layout petugas/kasir dan pengaturan. `package.json` backend menjalankan root `server.js`, sedangkan `src/server.js` hanya meneruskan ke root. Jangan membaca wrapper sebagai implementasi terpisah atau mengasumsikan route `src/routes/authRoutes.js` terpasang ketika root hanya memasang `/api/users`, `/api/items`, `/api/transactions`, `/api/reports`.

### F1: input/penerusan satu kali

- `SalesPosPortrait` berawal dari item hardcoded. Form memiliki nama pelanggan dan tombol hapus, belum pemilihan katalog/jumlah/satuan lengkap maupun alamat kondisional sebagaimana plan.
- `SyncContext.sendOrderToCashier` hanya `setIncomingSalesOrders` dan mengembalikan sukses. Scan FE pada baseline tidak menemukan `fetch(...)`, penggunaan/import Axios, maupun `new WebSocket(...)`. Artinya pemisahan folder belum menjadi networking alur bisnis.
- Server WS menerima `SALES_ORDER_SUBMIT` lalu broadcast, tanpa simpan `sync_queue`, ACK durable atau idempotency. `broadcastToRole` mengabaikan target role dan menyiarkan ke semua client.
- Schema `sync_queue` ada, tetapi keberadaan tabel tidak membuktikan pesanan tersimpan. Tidak ada route orders create/list/detail pada root server.

### F2: data sama dan nota tanpa input ulang

- `AntreanNotaSales` membaca state yang sama dalam satu aplikasi, bukan pesanan dari server. Penarikan memanggil `addToCart` dengan `uomCode`, tetapi objek produk tidak membawa `uomList`. Pada cabang tersebut `selectedUom` dapat undefined lalu `.code` diakses. Ini temuan statis yang perlu regresi nyata, bukan hasil tes browser.
- ID produk bisa diganti acak; pelanggan dan ID order tidak diteruskan utuh ke keranjang/nota. Tombol tarik masih bisa dipanggil lagi walau order diproses, berisiko menggandakan item.
- `handleFinishPayment` membuat objek nota dari state keranjang lalu membuka preview tanpa memanggil API transaksi. Nota digital ada sebagai komponen visual, tetapi belum bukti nota berasal dari order tersimpan yang sama.
- Backend menerima subtotal, harga, grand_total dan item dari klien. `createTransaction` tidak membungkus header/item/potong stok dalam transaksi SQL atomik; kegagalan item tidak ditangani sebagai rollback seluruh operasi. Fokus perbaikan adalah order/nota dan total otoritatif, bukan memperluas pembayaran atau stok.

### F3: LAN tanpa internet dan demo publik dummy terpisah

- Express bind `0.0.0.0`, Vite `host:true`, dan WS satu port HTTP memberi fondasi jaringan lokal. Ini bukan bukti Wi-Fi Direct, dua perangkat tersambung atau alur F1/F2 lolos saat internet mati.
- Konfigurasi mode dan tautan demo pada README belum bukti switch environment benar-benar dipakai UI. SQLite lokal belum disertai adapter PostgreSQL/Knex untuk demo sesuai plan.
- Nama/pelanggan bawaan harus diperlakukan sebagai data contoh dan diberi label. Jangan menyatakan sudah memperoleh izin publikasi data asli. Database lokal dan demo harus terpisah, tidak perlu sinkronisasi otomatis.

### Konsistensi dokumentasi, keamanan dasar dan kolaborasi

- README menyebut Joi/Knex dan banyak fitur selesai, tetapi dependensi backend belum memuat Joi/Knex. README mencantumkan port REST 5000, sedangkan root server default 8080 untuk HTTP dan WS. Tautan README FE/BE yang dirujuk tidak ada pada daftar tracked file baseline. Dokumentasi perlu diselaraskan ke bukti, bukan kode dinilai dari klaim README saja.
- `AuthContext` memakai localStorage dan default admin; root route belum menerapkan middleware otorisasi peran. `userRoutes` mengembalikan objek user dan list users; PIN disimpan plaintext pada schema/repository. Jangan mengekspos backend/data toko ke internet sebelum auth server, perlindungan kredensial, pembatasan akses dan sanitasi error diperbaiki.
- Kontrak API/data di repository secara eksplisit belum baku. Proposal endpoint, contoh field atau README bukan bukti persetujuan AE/DS sebelum pengembangan. Perjanjian baru perlu tanggal nyata; tidak boleh diberi tanggal mundur untuk mengejar syarat Side.
- Konteks dari pengguna menyebut PR 4-6 dikerjakan Fajral dan Azriel bersama meski author Hudafajral. Metadata PR live tidak diambil langsung dalam audit ini. Pembaruan terverifikasi dari parent menyatakan GitHub memiliki enam PR #1 sampai #6 berstatus closed, sedangkan commit 9ea1443 pada fullstack belum memiliki PR pada respons API yang diperiksa parent. Jangan menyamakan jumlah PR dengan cakupan seluruh commit fullstack. Pembagian PIC di laporan adalah usulan ke depan, bukan penilaian kontribusi historis berdasarkan author commit.

## Kendali scope untuk ketua

**Pertahankan** katalog minimum berizin, satuan/harga referensi, form pesanan, validasi server, ID/idempotency, antrean/detail kasir, status, nota digital, auth peran seperlunya, LAN, demo publik dummy, serta jalur draft AE/hasil DS yang relevan.

**Bekukan/tunda** pembelian/supplier/retur, utang-piutang/tempo, stock opname dan stok historis, forecasting/restok prediktif, HPP/laba-akuntansi, laporan keuangan lengkap, pembayaran, installer APK wajib, printer/ESC-POS/Bluetooth wajib dan backup OTG sebagai tuntutan produk. Item tersebut tidak otomatis dibenarkan oleh 6 Main atau 16 Side FS. Komponen yang sudah ada tidak perlu dihapus dalam audit ini; keluarkan dari jalur demo utama dan backlog P0, atau ajukan perubahan scope formal dengan biaya waktu/izin jelas. Capacitor, printer dan kemiripan iPOS bukan pengganti akses publik browser mobile.

Restok hardcoded/laporan HPP tidak boleh diklaim memenuhi integrasi hasil DS. Plan meminta analisis proses dan intent, bukan forecasting baru. AI menghasilkan draf yang harus ditinjau, tidak mengubah harga atau menyimpan/mengirim order otomatis. Manual offline menjaga bisnis, tetapi tidak menggantikan kewajiban demo proprietary AI nyata lintas LP.

## Backlog terurut per PIC, semuanya usulan untuk disepakati

### Fajral: backend, database dan penghubung PIC

1. **P0, sebelum integrasi 22 November 2026**: sepakati kontrak F1/F2 bersama Azriel serta AE/DS. Kunci field product/unit/qty/customer alias/delivery/address/status, ID dan idempotency, schema error, peran, timeout, versi serta contoh aman. Bukti persetujuan dicatat, bukan diklaim dari draf.
2. **P0, target 22 November 2026**: implementasikan order persisten dengan POST/list/detail dan validasi schema; ID server, unique key, total katalog dan transaksi DB atomik. Kasir membaca data tersimpan melalui HTTP. Gunakan polling lebih dulu agar tidak menunda integrasi.
3. **P0, target 29 November 2026**: status/nota dari order yang sama, otorisasi role server, retry dan konkurensi, rollback, error envelope aman. Lindungi kredensial; jangan menganggap login localStorage sebagai auth server.
4. **P0, mulai 22 dan lengkap 6 Desember 2026**: pisahkan config LAN/demo, DB persisten demo sesuai keputusan, origin/CORS aman, health dan deploy backend. Uji restart/restore pada data uji, jangan mengubah database POS produksi.
5. **P0 integrasi AE, target 29 November 2026**: backend client ke FastAPI/proprietary, sanitasi PII, timeout/429, validasi katalog/draf serta tidak ada auto transaksi. Boni/Andika memiliki layanan model, Fajral memiliki jalur aplikasi.
6. **P1 setelah Main aman, target 6 Desember 2026 bila kapasitas ada**: history GenAI tersanitasi dan endpoint DS proses yang sudah disepakati. Jangan menggantikannya dengan laba/restok/supplier.
7. **Dokumentasi dan bukti tiap langkah**: README route/port/env aktual, migrasi/seed dummy dan log tes aman; koordinasikan izin perangkat/data/PIC. Pemeriksa utama Azriel, dibantu Raddya untuk hitung/data dan Boni untuk idempotency/AE.

### Azriel: frontend petugas, kasir dan nota

1. **P0, target 22 November 2026**: form input nyata dari katalog backend, edit qty/unit, alias pemesan dan alamat kondisional. Sediakan API client Axios sesuai rubric; environment URL bukan hardcoded state.
2. **P0, target 22 November 2026**: ganti sukses lokal menjadi status loading/ACK/gagal/belum terkonfirmasi. Pertahankan draf ketika hasil ambigu, cegah klik ganda, retry dengan key sama. Jangan mengosongkan form setelah sukses palsu.
3. **P0, target 29 November 2026**: antrean/detail membaca server, simpan order ID dan product ID, koreksi mapping UOM, pelanggan dan total. Tarik sekali secara terkontrol; buat nota digital tanpa mewajibkan pembayaran/printer.
4. **P0, target 6 Desember 2026**: UI ponsel sederhana dan panduan dua peran. Perbaiki pipeline Tailwind, bukti build bersih dan uji 360/390 px serta tablet. Tunda tab POS luar scope.
5. **P0 integrasi AE, target 29 November 2026**: panel draf/hasil intent dengan review manusia, harga berasal dari backend. Kesalahan AI tidak memblokir form manual.
6. **P1, setelah Main aman**: tampilkan hasil DS proses berversi dengan label sumber/dummy, filter relevan. Kumpulkan mockup asli bertanggal, jangan mengklaim screenshot hasil coding sebagai mockup sebelum pengembangan.
7. **Bukti dan pemeriksaan**: rekam network trace/screenshot aman, panduan tugas dan hasil mobile. Pemeriksa Fajral, Ray untuk usability, Andika untuk status jaringan.

### Ketua/koordinasi lintas LP

Andika mengonfirmasi scope, kapasitas/PIC, perubahan online+AI dan tanggal resmi melalui kanal program; Fajral membantu PIC UMKM. Boni/Andika menyiapkan kontrak dan serving AE; Raddya/Ray menyerahkan katalog/data proses/intent berizin dan berversi. Jangan menugaskan seluruh implementasi AE/DS kepada FS. Simpan pekerjaan per artefak, review dan tes agar kontribusi kerja bersama terbaca.

## Acceptance evidence milestone plan

Semua berikut target, bukan hasil lulus. Tanggal memakai plan lokal, bukan konfirmasi terbaru penyelenggara. Menurut plan, 16-19 November adalah persiapan dan coding produksi mulai 20 November 2026 kecuali ada izin lain. Keberadaan kode sebelum periode tersebut perlu diklarifikasi administratif oleh ketua, tidak disimpulkan sebagai pelanggaran tanpa bukti aturan. Target internal 15 Desember tidak mengganti jadwal program awal 20 Desember.

### 22 November 2026: satu vertical slice dan smoke deploy

- Kontrak API/data versi pertama, contoh request/response/error, reviewer AE/DS/FE/BE serta tanggal persetujuan nyata. Mockup asli dan keputusan scope tersedia atau ditandai belum ada.
- Pada dua perangkat/browser berbeda dalam LAN: petugas membuat satu order valid, backend menyimpan, kasir membaca ID dan detail sama. Record DB aman dan network trace membuktikan jalur, bukan state bersama satu tab.
- Validasi awal input dan loading/berhasil/gagal diuji. Simpan log input/expected/actual serta versi aplikasi.
- Matikan internet, pertahankan LAN. Form-daftar kasir tetap berjalan; keterbatasan dicatat. Jangan menyebut Wi-Fi Direct berhasil hanya karena WS ada.
- Smoke deployment rangka FE+BE dan akses ponsel di luar LAN. Label dummy, isolasi DB/config dan kondisi layanan dicatat. Bila belum tersedia, status milestone belum lulus, bukan diganti screenshot lokal.
- Log build bersih disimpan; konfigurasi Vite/Tailwind dan API base URL terbukti digunakan. Fajral memegang BE/data, Azriel UI/build; pemeriksa Boni/Ray sesuai bagiannya.

### 29 November 2026: F1/F2 lengkap dan integrasi sejak dini

- Form ke DB ke kasir ke nota tanpa input ulang, order ID/product ID/qty/unit/pemesan sama. Total cocok katalog dan hitung independen Raddya. Nota dapat dibuat tanpa implementasi pembayaran/printer sebagai syarat.
- Klik ganda/retry key sama menghasilkan tepat satu pesanan. Dua pengguna bersamaan tidak tertukar. Gagal item membuat rollback konsisten.
- Putus LAN sebelum kirim dan setelah simpan sebelum respons: tidak ada sukses palsu, draf aman, pulih tanpa duplikasi. Peran tidak berhak ditolak server.
- Jalur Express ke FastAPI intent dan proprietary draft nyata terhubung. Teks tanpa PII, hasil tidak auto-simpan, kegagalan/429/timeout terlihat, form manual tetap bisa digunakan. Log aman provider dan contract test ada, mock tidak cukup.
- AE menyerahkan dua kandidat model dievaluasi pada validation dan DS memberi analisis proses awal. FS membuktikan konsumsi hasil yang relevan, bukan mengklaim pelatihan/evaluasi AE/DS telah selesai tanpa artefaknya.

### 6 Desember 2026: semua Main terhubung dan matriks bukti

- Ulang seluruh F1/F2 pada LAN internet mati dan demo publik browser ponsel di jaringan luar. Restart host/backend kedua lingkungan dan baca ulang order/nota; DB demo persisten serta terpisah dari toko.
- Bukti URL FE/BE dan serving AE aktif, commit rilis, tanggal, environment, log aktual dan screenshot/video aman. Tidak ada data pelanggan asli atau secret dalam bundle/Git/bukti.
- Semua 6 Main FS memiliki test case, hasil aktual, bukti, pemilik perbaikan dan retest independen. Kode parsial atau URL tertulis bukan kelulusan.
- Jalur AE/DS terhubung sesuai Main lintas LP, hasil evaluasi model/data diserahkan pemiliknya. Kegagalan layanan diuji, bukan hanya alur sukses.
- README/panduan awal konsisten dengan endpoint/port/config aktual, daftar keterbatasan jelas. Andika memeriksa kesiapan; Fajral/Azriel saling memeriksa, Ray/Raddya/Boni memeriksa bidang masing-masing. P1 hanya diteruskan bila jalur wajib aman, tidak membuka P2 baru.

## Matriks lengkap 22 butir

Versi CSV memisahkan setiap kolom: butir Asah, rencana plan, bukti kode, kesenjangan, status, tindakan, PIC usulan, pemeriksa usulan, tes/bukti, milestone dan commit. Path kode di bawah relatif terhadap repository audit; nomor baris mengacu baseline immutable.

### M-FS-01 | sebagian | P0

**Butir Asah:** Menyelesaikan satu masalah UMKM yang jelas untuk pengguna yang spesifik.

**Rencana plan:** Fokus input ganda petugas ke kasir, F1/F2 untuk dua pengguna spesifik; bukan pengganti POS.

**Bukti kode/artefak:** `docs/data-flow.md; fullstack/README.md:26; fullstack/frontend/src/views/sales/features/SalesPosPortrait.jsx:24`

**Kesenjangan:** README dan tampilan mengarah ke pesanan, tetapi berkembang ke POS penuh; masalah pengguna belum dibuktikan melalui UAT.

**Tindakan:** Kunci kembali problem statement dan jalur petugas-kasir-nota; bekukan modul di luar scope.

**PIC usulan:** Fajral + Azriel. **Pemeriksa usulan:** Ray; Andika.

**Tes/bukti dibutuhkan:** Skenario disetujui PIC, video tugas setara dan catatan input ulang; tanpa klaim efisiensi sebelum pengukuran.

**Milestone plan:** 22 November 2026: scope; 6 Desember 2026: bukti integrasi.

### M-FS-02 | sebagian | P0

**Butir Asah:** Memiliki minimal 2 fitur utama yang menjawab masalah tersebut.

**Rencana plan:** F1 catat dan teruskan sekali; F2 baca data sama dan buat nota digital.

**Bukti kode/artefak:** `fullstack/frontend/src/views/sales/features/SalesPosPortrait.jsx:24; fullstack/frontend/src/contexts/SyncContext.jsx:36; fullstack/frontend/src/views/admin/tabs/03_penjualan/AntreanNotaSales.jsx:16; fullstack/frontend/src/views/admin/tabs/03_penjualan/LayarKasirPos.jsx:57`

**Kesenjangan:** Dua kelompok UI ada, tetapi kirim hanya state React satu browser. Tidak ada alur order persisten dua perangkat; nota bergantung pembayaran dan state lokal.

**Tindakan:** Hubungkan form ke orders API; kasir membaca order server dan membuat nota dari snapshot yang sama tanpa pembayaran wajib.

**PIC usulan:** Fajral (API) + Azriel (UI). **Pemeriksa usulan:** Andika.

**Tes/bukti dibutuhkan:** Dua browser terpisah: satu ID, item/qty/unit/pemesan sama, nota tanpa input ulang; bukti request dan record DB aman.

**Milestone plan:** 22 November 2026: vertical slice; 29 November 2026: F1/F2 lengkap.

### M-FS-03 | sebagian | P0

**Butir Asah:** Memberikan hasil yang sesuai dengan aksi atau input pengguna.

**Rencana plan:** Harga/total dari katalog backend, validasi dan ID konsisten sampai nota.

**Bukti kode/artefak:** `fullstack/frontend/src/contexts/CartContext.jsx:21; fullstack/frontend/src/views/admin/tabs/03_penjualan/AntreanNotaSales.jsx:20; fullstack/backend/repositories/transactionRepository.js:14; fullstack/backend/database/schema.sql:92`

**Kesenjangan:** QUEUE memberi uomCode tetapi produk tanpa uomList. Cabang terpilih dapat menghasilkan undefined, lalu selectedUom.code diakses. ID produk fallback acak; pelanggan/order ID tidak diteruskan ke nota; backend menerima harga/total klien. Tidak ada idempotency.

**Tindakan:** Gunakan schema order stabil dan katalog backend; hitung uang deterministik di server; transaksi atomik, ID tetap dan unique idempotency key.

**PIC usulan:** Fajral; Azriel pemetaan payload. **Pemeriksa usulan:** Raddya.

**Tes/bukti dibutuhkan:** Kasus qty 2, unit berbeda, harga manipulatif, alamat wajib bila diantar, dua order bersamaan dan retry key sama. Cocokkan nota ke record tersimpan.

**Milestone plan:** 29 November 2026.

### M-FS-04 | sebagian | P0

**Butir Asah:** Memberi tanda yang jelas saat aksi berhasil, gagal, atau sedang diproses.

**Rencana plan:** Status proses/berhasil/gagal dan belum terkonfirmasi pada jaringan bermasalah.

**Bukti kode/artefak:** `fullstack/frontend/src/views/sales/features/SalesPosPortrait.jsx:39; fullstack/frontend/src/contexts/SyncContext.jsx:44`

**Kesenjangan:** UI menampilkan terkirim setelah update state, bukan ACK server. Tidak ada pending jaringan, timeout/retry atau status belum terkonfirmasi.

**Tindakan:** Ubah status menurut respons simpan; jangan hapus draf sebelum terkonfirmasi; retry memakai key sama; tampilkan error aman.

**PIC usulan:** Azriel; Fajral error envelope. **Pemeriksa usulan:** Andika.

**Tes/bukti dibutuhkan:** Putus LAN sebelum request dan setelah commit sebelum respons, pulihkan jaringan; tidak ada sukses palsu atau duplikasi. Screenshot tiap status.

**Milestone plan:** 22 November 2026: dasar; 29 November 2026: fault handling.

### M-FS-05 | sebagian | P0

**Butir Asah:** Mudah digunakan pelaku UMKM dengan panduan yang jelas.

**Rencana plan:** UI dua peran sederhana, mockup, panduan tugas dan UAT pengguna.

**Bukti kode/artefak:** `fullstack/frontend/src/views/sales/SalesPortraitLayout.jsx; fullstack/frontend/src/views/cashier/CashierRibbonLayout.jsx:25; fullstack/README.md:220`

**Kesenjangan:** Tampilan peran tersedia, tetapi kasir masih banyak tab POS di luar tugas; README dominan teknis, belum panduan pengguna/UAT.

**Tindakan:** Sederhanakan navigasi ke form, antrean, detail dan nota; tulis panduan petugas/kasir dengan screenshot aman.

**PIC usulan:** Azriel; Fajral akses PIC. **Pemeriksa usulan:** Ray.

**Tes/bukti dibutuhkan:** PIC/pengguna mencoba tugas tanpa diarahkan ulang; catat hambatan, kesalahan, feedback dan retest.

**Milestone plan:** 6 Desember 2026: panduan awal; 7-13 Desember 2026: UAT.

### M-FS-06 | belum terbukti | P0

**Butir Asah:** Dapat diakses publik secara online melalui browser, termasuk di ponsel.

**Rencana plan:** F3 demo publik browser mobile, lingkungan dummy terpisah dari LAN.

**Bukti kode/artefak:** `fullstack/README.md:4; fullstack/frontend/vite.config.js:16; docs/architecture.md:22`

**Kesenjangan:** URL Netlify tercantum tetapi tidak diperiksa live. host:true hanya dev LAN; backend demo, akses mobile, penyimpanan cloud dan pemisahan lingkungan belum terbukti.

**Tindakan:** Verifikasi deploy FE+BE terhubung, HTTPS dan dummy berlabel; DB terpisah; uji dari jaringan seluler.

**PIC usulan:** Fajral + Azriel. **Pemeriksa usulan:** Ray; Boni.

**Tes/bukti dibutuhkan:** URL aktif, tanggal/commit, ponsel di luar LAN dapat simpan-baca-nota; restart backend dan cek data; bukti tanpa data asli/secret.

**Milestone plan:** 22 November 2026: smoke deploy; 6 Desember 2026: lengkap.

### S-FS-01 | sebagian | P1

**Butir Asah:** Front-end dan Back-end dibangun terpisah (decoupled) dan saling terhubung memalui networking call

**Rencana plan:** React dan Express terpisah, panggilan HTTP; polling sederhana didahulukan.

**Bukti kode/artefak:** `fullstack/frontend/package.json; fullstack/backend/server.js:20; fullstack/frontend/src/contexts/SyncContext.jsx:36`

**Kesenjangan:** Folder/proses terpisah dan server WS ada, tetapi scan snapshot tidak menemukan fetch, Axios atau new WebSocket pada FE. Tidak ada networking nyata alur bisnis.

**Tindakan:** Buat API client ke backend yang disepakati; polling antrean dulu, WS hanya notifikasi bila diperlukan.

**PIC usulan:** Azriel + Fajral. **Pemeriksa usulan:** Saling review.

**Tes/bukti dibutuhkan:** Network trace dua browser menuju backend dan data respons sama; FE tidak mengimpor DB/server.

**Milestone plan:** 22 November 2026.

### S-FS-02 | tersedia | P1

**Butir Asah:** Front-end dibangun dengan module bundler (seperti Vite atau Webpack)

**Rencana plan:** Vite sebagai module bundler frontend.

**Bukti kode/artefak:** `fullstack/frontend/package.json:8; fullstack/frontend/vite.config.js:1`

**Kesenjangan:** Vite dan script build tersedia secara statis. Build snapshot belum dijalankan, tidak ada lockfile pada HEAD.

**Tindakan:** Pertahankan Vite; kunci dependensi dan rekam build bersih.

**PIC usulan:** Azriel. **Pemeriksa usulan:** Fajral.

**Tes/bukti dibutuhkan:** Install reproducible dan npm run build exit 0; simpan versi Node/npm, log dan commit. Ketersediaan konfigurasi bukan bukti build lulus.

**Milestone plan:** 22 November 2026.

### S-FS-03 | sebagian | P1

**Butir Asah:** Back-end dibangun dengan Express dan URL API sesuai konvensi (misal: /api/v1/resource)

**Rencana plan:** Express REST /api/v1/orders, products, assistant, analytics.

**Bukti kode/artefak:** `fullstack/backend/package.json:13; fullstack/backend/server.js:40; fullstack/backend/routes/transactionRoutes.js:6`

**Kesenjangan:** Express nyata dengan /api/users, items, transactions, reports. Prefix /api lazim, tetapi belum kontrak /api/v1 plan dan tidak ada orders/detail/nota.

**Tindakan:** Sediakan orders API berversi sebagai inti; dokumentasikan beda endpoint dan deprecasi yang perlu, bukan tambah fitur POS.

**PIC usulan:** Fajral. **Pemeriksa usulan:** Azriel.

**Tes/bukti dibutuhkan:** Tes route create/list/detail/status/nota dengan valid/invalid, 404 dan 403 menurut kontrak.

**Milestone plan:** 22 November 2026: dasar; 29 November 2026: lengkap.

### S-FS-04 | sebagian | P1

**Butir Asah:** Antarmuka menggunakan CSS framework dan UI component modern

**Rencana plan:** Tailwind/component kit untuk form, status dan tabel ringkas.

**Bukti kode/artefak:** `fullstack/frontend/package.json:21; fullstack/frontend/src/styles/index.css:4; fullstack/frontend/src/components/modals/ReceiptPreviewModal.jsx`

**Kesenjangan:** Tailwind terdaftar dan JSX memakai utility/components React. Konfigurasi Tailwind/PostCSS tidak ditemukan pada HEAD; hasil CSS build/render belum diverifikasi.

**Tindakan:** Pastikan pipeline CSS menghasilkan utility yang dipakai; review komponen konsisten, aksesibilitas dan lisensi.

**PIC usulan:** Azriel. **Pemeriksa usulan:** Fajral.

**Tes/bukti dibutuhkan:** Build dan inspeksi visual form/status/nota di ponsel; bukti CSS terkompilasi, fokus keyboard dan kontras.

**Milestone plan:** 22 November 2026: dasar; 6 Desember 2026: review.

### S-FS-05 | belum terbukti | P1

**Butir Asah:** Networking calls menggunakan Axios

**Rencana plan:** Axios untuk networking browser ke backend.

**Bukti kode/artefak:** `fullstack/frontend/package.json; fullstack/frontend/src/contexts/SyncContext.jsx`

**Kesenjangan:** Axios tidak terdaftar dan tidak ditemukan penggunaan Axios di snapshot FE; networking inti juga belum ada.

**Tindakan:** Gunakan satu instance Axios dengan base URL per lingkungan, timeout dan pemetaan error.

**PIC usulan:** Azriel. **Pemeriksa usulan:** Fajral.

**Tes/bukti dibutuhkan:** Network trace request nyata dan fault timeout/4xx/5xx menampilkan pesan; tidak ada secret di bundle.

**Milestone plan:** 22 November 2026.

### S-FS-06 | sebagian | P1

**Butir Asah:** Data tersimpan secara persisten.

**Rencana plan:** SQLite LAN dan PostgreSQL demo persisten, migrasi/adapter diuji.

**Bukti kode/artefak:** `fullstack/backend/database/dbConnection.js:11; fullstack/backend/database/schema.sql:92; fullstack/backend/repositories/transactionRepository.js:20; fullstack/frontend/src/contexts/SyncContext.jsx:17`

**Kesenjangan:** SQLite file dan tulis transaksi ada; sync_queue hanya schema, service WS tidak menulisnya. Order UI hilang saat reload; PostgreSQL/Knex tidak ada dalam dependensi backend.

**Tindakan:** Persist order dan item dengan transaksi DB; adapter/migrasi demo sesuai plan atau keputusan pengganti tertulis; hindari DB cloud ephemeral.

**PIC usulan:** Fajral. **Pemeriksa usulan:** Raddya; Azriel.

**Tes/bukti dibutuhkan:** Create order, restart host, reload dua browser, baca ID/detail/nota sama di LAN dan demo. Uji rollback gagal item.

**Milestone plan:** 22 November 2026: lokal; 6 Desember 2026: dua lingkungan.

### S-FS-07 | belum terbukti | P0 pendukung integrasi AE

**Butir Asah:** Layanan Gen AI diakses melalui Backend, bukan langsung dari Frontend.

**Rencana plan:** Express ke FastAPI lalu provider proprietary, key server-only.

**Bukti kode/artefak:** `contracts/api/README.md:3; fullstack/backend/server.js`

**Kesenjangan:** Kebijakan tertulis ada, belum implementasi pemanggilan GenAI/backend client atau serving AE pada snapshot. Tidak ada pemanggilan FE bukan bukti fitur terpenuhi.

**Tindakan:** Integrasikan backend ke /predict-intent dan /generate-draft; sanitasi teks, katalog whitelist, konfirmasi manusia dan kredensial server.

**PIC usulan:** Fajral + Andika/Boni; Azriel UI. **Pemeriksa usulan:** Boni; Azriel.

**Tes/bukti dibutuhkan:** Trace aman FE ke Express ke FastAPI ke provider nyata; cek bundle tanpa key, output draft tidak langsung menyimpan order.

**Milestone plan:** 29 November 2026: terhubung; 6 Desember 2026: bukti online.

### S-FS-08 | belum terbukti | P1

**Butir Asah:** Hasil tim Data Science (dasbor, prediksi, atau rekomendasi) tampil pada fitur yang relevan.

**Rencana plan:** S1 analisis waktu/input ulang/konsistensi dan hasil intent pada fitur relevan.

**Bukti kode/artefak:** `fullstack/frontend/src/views/admin/tabs/05_dashboard/RekomendasiRestokAI.jsx:10; fullstack/backend/repositories/reportRepository.js`

**Kesenjangan:** Restok hardcoded dan laporan laba/HPP bukan bukti hasil DS yang diserahkan. Tidak ada artefak DS/provenance/kontrak analisis proses atau intent tampil.

**Tindakan:** Tunda restok/forecasting/laba; integrasikan hanya keluaran DS relevan berversi dan berlabel simulasi.

**PIC usulan:** Azriel + Ray/Raddya; Fajral endpoint. **Pemeriksa usulan:** Ray; Raddya.

**Tes/bukti dibutuhkan:** Handoff DS, contoh JSON, versi sumber, filter tanggal/status dan hitung silang metrik proses; data simulasi tidak disebut dampak produksi.

**Milestone plan:** 6 Desember 2026 setelah Main aman.

### S-FS-09 | belum terbukti | P1

**Butir Asah:** Riwayat hasil layanan Gen AI tersimpan di database.

**Rencana plan:** Riwayat draft GenAI tersanitasi, status, model/version dan akses/retensi.

**Bukti kode/artefak:** `fullstack/backend/database/schema.sql; contracts/api/README.md`

**Kesenjangan:** Schema berisi transaksi dan sync_queue, bukan riwayat GenAI; tidak ada write/read history.

**Tindakan:** Tambah history hanya setelah jalur GenAI inti berjalan; sepakati retensi dan akses, tanpa PII/secret.

**PIC usulan:** Fajral + Andika. **Pemeriksa usulan:** Boni; Raddya.

**Tes/bukti dibutuhkan:** Panggilan nyata menyimpan hasil tersanitasi, dapat dibaca role berhak setelah restart dan dihapus sesuai kebijakan.

**Milestone plan:** 6 Desember 2026 bila kapasitas P1 tersedia.

### S-FS-10 | sebagian | P0 pendukung F1

**Butir Asah:** Backend memvalidasi data menggunakan schema validation (seperti Joi).

**Rencana plan:** Joi schema validation order dan payload AI, backend otoritatif.

**Bukti kode/artefak:** `fullstack/backend/package.json; fullstack/backend/routes/transactionRoutes.js:10; fullstack/backend/database/schema.sql:10`

**Kesenjangan:** Constraint SQL ada, tetapi bukan schema validation request. Tidak ada Joi/Zod/schema validator pada backend; body langsung diteruskan, id klien dapat menimpa nilai sebelum spread.

**Tindakan:** Validasi schema, whitelist field, batas ukuran, qty/unit/catalog/address; ID dan harga ditetapkan server.

**PIC usulan:** Fajral. **Pemeriksa usulan:** Azriel; Raddya.

**Tes/bukti dibutuhkan:** Tolak string qty, kosong, 0/negatif, unit asing, product ID asing, total/id manipulatif dan input berlebih dengan 4xx konsisten.

**Milestone plan:** 22 November 2026: awal; 29 November 2026: lengkap.

### S-FS-11 | sebagian | P0 pendukung reliabilitas

**Butir Asah:** Menangani kegagalan aplikasi maupun layanan Gen AI dan Data Science dengan pesan yang jelas.

**Rencana plan:** Kegagalan aplikasi, database, AE/DS jelas; fallback manual.

**Bukti kode/artefak:** `fullstack/backend/routes/transactionRoutes.js:14; fullstack/backend/services/localSocketSync.js:36; fullstack/frontend/src/views/sales/features/SalesPosPortrait.jsx:39`

**Kesenjangan:** Catch route mengirim err.message mentah; WS parsing hanya log. Error server tidak sampai UI inti; AI/DS timeout/429 belum ada.

**Tindakan:** Sepakati error envelope aman, correlation ID, batas timeout/retry; UI tetap menyimpan draft, form manual tetap jalan.

**PIC usulan:** Fajral + Azriel; Boni kegagalan AE. **Pemeriksa usulan:** Andika.

**Tes/bukti dibutuhkan:** Fault DB, invalid JSON, jaringan putus, AI timeout/429 dan keluaran DS rusak; pesan jelas tanpa detail internal, tidak ada sukses palsu.

**Milestone plan:** 29 November 2026; regresi 6 Desember 2026.

### S-FS-12 | belum terbukti | P1

**Butir Asah:** Mockup dibuat sebelum pengembangan.

**Rencana plan:** Mockup sebelum pengembangan, review pengguna.

**Bukti kode/artefak:** `docs/architecture.md; fullstack/README.md:5`

**Kesenjangan:** Preview screenshot ada, tetapi bukan bukti mockup mendahului coding. Tidak ditemukan artefak mockup/Figma bertanggal pada tracked files.

**Tindakan:** Minta artefak asli beserta tanggal/riwayat sebelum implementasi. Mockup baru boleh membantu revisi, tidak boleh diberi tanggal mundur.

**PIC usulan:** Azriel; Andika kumpulkan bukti. **Pemeriksa usulan:** Ray.

**Tes/bukti dibutuhkan:** Tautan/ekspor mockup asli bertimestamp, review dan kronologi terhadap commit awal UI. Jika tak tersedia, tulis syarat temporal belum terbukti.

**Milestone plan:** 22 November 2026: kumpulkan, bukan rekayasa bukti.

### S-FS-13 | sebagian | P1

**Butir Asah:** Antarmuka responsif dengan keputusan desain yang jelas, bukan sekadar mengikuti template umum.

**Rencana plan:** Desain responsif sesuai petugas ponsel dan kasir, alasan desain jelas.

**Bukti kode/artefak:** `fullstack/frontend/src/views/sales/SalesPortraitLayout.jsx; fullstack/frontend/src/views/admin/tabs/03_penjualan/AntreanNotaSales.jsx:37; fullstack/frontend/src/views/admin/tabs/03_penjualan/LayarKasirPos.jsx:192`

**Kesenjangan:** Layout portrait/landscape dan breakpoint ada. Lebar tetap panel kasir/overflow perlu diuji; alasan desain berbasis tugas dan bukti ponsel belum tersedia.

**Tindakan:** Tulis keputusan desain dan sederhanakan tugas; pastikan form/nota tidak terpotong dan bisa disentuh/dibaca.

**PIC usulan:** Azriel. **Pemeriksa usulan:** Ray; Fajral.

**Tes/bukti dibutuhkan:** Uji 360/390 px portrait dan tablet landscape, zoom teks, keyboard dan scroll; screenshot serta catatan keputusan, bukan hanya template.

**Milestone plan:** 6 Desember 2026.

### S-FS-14 | tersedia | P1

**Butir Asah:** Riwayat kode dikelola dengan Git dan GitHub (atau layanan sejenis).

**Rencana plan:** Git/GitHub, commit bermakna dan review lintas LP.

**Bukti kode/artefak:** `git log 9ea1443c8aba80fa8222f66b184722be53211190; origin/fullstack=9ea1443c8aba80fa8222f66b184722be53211190; origin/main=a3a9123834a003524666b0229643810d932de82f; .github/PULL_REQUEST_TEMPLATE.md`

**Kesenjangan:** Riwayat dan remote-tracking tersedia lokal. Review/metadata PR online tidak diambil; author commit tidak mewakili seluruh kontribusi.

**Tindakan:** Pertahankan PR dan catat kerja bersama, review, issue/test; jangan gunakan jumlah author sebagai penilaian tunggal.

**PIC usulan:** Fajral + Azriel; Andika koordinasi. **Pemeriksa usulan:** Saling review.

**Tes/bukti dibutuhkan:** Commit/PR dan reviewer beserta pembagian kerja. Konteks pengguna: PR 4-6 menyebut kerja bersama Fajral dan Azriel meski author Hudafajral.

**Milestone plan:** Berkelanjutan sampai 6 Desember 2026.

### S-FS-15 | belum terbukti | P0 dependensi lintas LP

**Butir Asah:** Kontrak API atau format data disepakati dengan tim Gen AI dan Data Science sebelum pengembangan.

**Rencana plan:** Kontrak API/data disepakati AE dan DS sebelum pengembangan.

**Bukti kode/artefak:** `contracts/api/README.md:5; contracts/data/README.md:5`

**Kesenjangan:** Kontrak masih kerangka/usulan dan belum ada schema/OpenAPI. Kode sudah ada; belum bukti persetujuan sebelum pengembangan. Kontrak baru tidak otomatis memenuhi syarat kronologi.

**Tindakan:** Prioritaskan kontrak versi bersama Fajral/Azriel/Boni/Andika/Raddya/Ray; rekam keputusan, tanggal, contoh dan error. Cari bukti historis bila ada.

**PIC usulan:** Fajral + Boni/Andika + Raddya/Ray; Azriel penerima. **Pemeriksa usulan:** Penerima lintas LP; Andika koordinasi.

**Tes/bukti dibutuhkan:** Dokumen versi, persetujuan bernama/bertanggal, contoh valid/invalid dan contract test; bedakan usulan dari disepakati.

**Milestone plan:** 22 November 2026 sebelum integrasi berikutnya.

### S-FS-16 | belum terbukti | P1

**Butir Asah:** Aplikasi di-deploy ke layanan gratis atau free tier (seperti Netlify, Render, Neon, atau Cloudflare Pages).

**Rencana plan:** Deploy free tier teruji, batas compute/idle/persistensi/biaya dicatat.

**Bukti kode/artefak:** `fullstack/README.md:4; docs/architecture.md:22`

**Kesenjangan:** Tautan Netlify hanya klaim README. Tidak ada bukti akun/tier/limit/deploy backend atau DB online. Plan kandidat Render/Neon berbeda provider FE; bisa direvisi dengan keputusan.

**Tindakan:** Verifikasi actual free tier dan arsitektur demo; dokumentasikan provider, quota/cold start/retention dan persetujuan biaya bila ada.

**PIC usulan:** Fajral (BE/DB) + Azriel (FE); Boni serving. **Pemeriksa usulan:** Andika; Ray.

**Tes/bukti dibutuhkan:** URL, deploy log/commit, konfigurasi aman dan bukti tier tanpa billing rahasia; uji simpan setelah restart dan akses dari ponsel luar LAN.

**Milestone plan:** 22 November 2026: smoke; 6 Desember 2026: lengkap.

## Pemeriksaan yang benar-benar dilakukan

- Membaca tiga DOCX lokal dengan ZIP/XML tanpa instalasi paket.
- Membaca status/branch/commit dan diff main...HEAD serta seluruh file teks tracked relevan dari baseline immutable melalui git show. Worktree bersih pada awal; perubahan frontend oleh agent lain setelah itu tidak dijadikan hasil audit baseline ini.
- Memeriksa entrypoint aktif, dependencies, route/repository/schema, WS, konteks FE, form, antrean, kasir, nota, auth, CSS, README serta kontrak AE/DS.
- Memindai seluruh snapshot FE untuk pemanggilan fetch, Axios dan instansiasi WebSocket: tidak ditemukan. Ini bukti statis pada snapshot, bukan observasi paket jaringan runtime.
- Menjalankan schema.sql baseline melalui sqlite3 Python pada database :memory:. Schema dapat diparse dan sync_queue terbentuk. Tidak menjalankan backend Node, tidak membuka database aplikasi dan tidak menguji persistensi pesanan atau integrasi dua perangkat. Hasil probe ini tidak memenuhi S-FS-06.
- Memverifikasi CSV dengan csv.DictReader: tepat 22 data row, 6 Main, 16 Side, ID unik dan urut M-FS-01..06 serta S-FS-01..16, kolom wajib terisi, teks butir sama dengan sumber DOCX. Markdown memuat seluruh ID yang sama. Encoding UTF-8.

## Yang masih belum diverifikasi

Build/run aplikasi, perilaku UI nyata, jalur LAN dua perangkat, live URL, provider/tier/biaya, auth runtime, migrasi dua DB, persistence/restart, panggilan proprietary, kontrak yang disepakati, kronologi mockup, hasil AE/DS, izin data dan UAT. Seluruhnya membutuhkan artefak aktual; jangan mengubah label menjadi lulus sebelum pemeriksa melihat buktinya.

## Lokasi hasil

- `02_Project_Plan/Rekap_FS_dan_Revisi_2026-11-19/Rekap_Kesesuaian_FS_v01.md`
- `02_Project_Plan/Rekap_FS_dan_Revisi_2026-11-19/Matriks_22_Checklist_FS_v01.csv`

Tidak ada kode, branch, commit, remote atau dokumen sumber yang diubah oleh audit ini.
