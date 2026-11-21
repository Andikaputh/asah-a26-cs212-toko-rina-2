# Keputusan implementasi v1 untuk 20 November 2026

Disiapkan 19 November 2026 atas arahan ketua Andika. Keputusan teknis di bawah ditetapkan sebagai acuan implementasi internal v1 tanpa menunggu semua anggota membalas. Ini bukan klaim semua anggota/PIC/asesor telah menyetujui, atau kontribusi anggota otomatis selesai. Project Plan sumber tidak ditulis ulang.

## 1. Satu arah produk

Selesaikan pencatatan ganda: petugas input dan review sekali, backend validasi/simpan, kasir baca ID/rincian yang sama dan membuat nota digital. Tetap berdampingan dengan IPOS yang sudah ada.

Dibekukan dari pekerjaan wajib: pembelian, utang/piutang, stock opname/mutasi, HPP/laba, forecasting/restok, OCR faktur, pembayaran, APK wajib, printer/OTG wajib serta sinkron database LAN-cloud. Itu bukan cara wajib memenuhi Side Quest FS. Source eksperimen tetap disimpan, tidak dihapus.

## 2. Stack ditetapkan

- React + Vite + Tailwind + Axios. UI petugas, kasir, nota dan panduan; dasbor proses hanya setelah data DS siap.
- Express + Joi + Knex. SQLite untuk LAN, PostgreSQL terpisah untuk demo publik. Route /api/v1.
- Python + scikit-learn + FastAPI. Bandingkan TF-IDF/Logistic Regression dengan TF-IDF/LinearSVC.
- Gemini dengan model awal gemini-3.8-flash untuk draf proprietary, berdasarkan dokumentasi model resmi yang diambil pada 19 November. Akses akun dan biaya belum dibuktikan; pemilihan ini bukan bukti key dapat memanggilnya.[1][2]
- Netlify untuk frontend, Render untuk API/FastAPI, Neon untuk PostgreSQL demo. Ini pilihan implementasi, bukan layanan yang sudah dibuat. Render free memakai disk sementara, sehingga database demo tidak boleh SQLite di disk Render.[3] Neon memiliki batas layanan free; kapasitas akun aktual tetap harus diperiksa.[4]

Nomor versi library dikunci lewat lockfile setelah instalasi dan tes nyata, bukan angka versi yang dikarang dalam keputusan ini. Tidak perlu menunggu izin provider untuk mengerjakan jalur manual lokal.

## 3. Kontrak yang dikunci

Keputusan mesin ada pada Keputusan_Teknis_v1.json. API/data canonical berada di contracts/v1 pada kandidat repo. Draf lama tetap arsip, tidak menjadi dua sumber kebenaran yang bersaing.

- Katalog memuat product_id, name, unit, unit_price, source_version, provenance. Tidak ada klaim stok real-time. Harga pokok bukan harga jual; bila sumber belum jelas, gunakan seed synthetic berlabel untuk dev.
- Pesanan: client_request_id UUID, customer_alias, delivery_required, address, items(product_id, quantity, unit). Harga/total dari browser ditolak. Satuan harus pasangan katalog eksplisit, tidak menebak konversi.
- Kuantitas positif maksimal tiga desimal. Backend memakai quantity_milli integer; nilai uang rupiah integer dan pembulatan half-up per baris, lalu jumlahkan. Snapshot harga tersimpan bersama order.
- Satu key per pembuat menghasilkan satu order; payload berbeda dengan key sama memberi conflict. Header/item ditulis dalam transaksi atomic, bukan hanya db.serialize.
- Kasir membuat satu nota per order. Operasi ulang mengembalikan nota yang sama, tidak memotong stok atau memproses pembayaran. Status bisnis submitted/processed dibedakan dari status UI draft/submitting/submitted/unconfirmed/failed.
- Server menegakkan peran petugas/kasir/admin. Pilihan peran pada prototipe bukan auth. Session Bearer opaque dengan hash token di DB dan password scrypt; akun demo hanya opt-in, bukan user toko otomatis.
- AI melayani /predict-intent dan /generate-draft di FastAPI, dipanggil Express. Lima intent tetap. score_type membedakan probability, margin dan unavailable; margin tidak diubah menjadi persen palsu.
- Nama status draf ditetapkan needs_review, needs_clarification, rejected. ready_for_review lama dipetakan eksplisit ke needs_review; tidak dipakai sebagai label intent atau review_status anotasi.
- Delapan field dataset Boni dipakai: sample_id, text, label, source_type, source_ref, group_id, review_status, split. JSONL UTF-8. Sumber illustrative tidak masuk korpus rilis; label/asal/izin/grup/manifest harus dapat diperiksa.
- Split target 60/20/20 hanya bila grup memungkinkan, seed rancangan42. Ini bukan seed dari run yang sudah terjadi. Train-only preprocessing, validation memilih, test akhir dibekukan. Target250 contoh/macro-F1 0,80 bukan data atau hasil saat ini.
- Error/AI/DS yang belum siap mengembalikan status jelas, bukan respons sukses pura-pura. Form manual tetap tersedia saat provider gagal.

## 4. Cara kerja jika anggota tidak tersedia

Pemilik area plan tetap menjadi rujukan: Fajral backend, Azriel UI, Raddya data, Ray analisis/evaluasi, Boni intent/serving, Andika generatif/koordinasi. Itu tidak membuktikan mereka sedang tersedia atau sudah menerima penugasan baru.

Andika dengan agent dapat mengerjakan paket siap berikutnya tanpa menunggu balasan internal. Catat siapa benar-benar membuat, menguji dan mereview; jangan menempelkan pekerjaan Andika/agent sebagai kontribusi orang yang tidak mengerjakan. Tidak mengubah keanggotaan, status aktif atau nilai individu program lewat dokumen teknis ini. Bila kapasitas/redistribusi peran menjadi persoalan penilaian, laporkan keadaan sebenarnya kepada mentor.

D03 Boni tetap dinilai dari bukti DS menerima kebutuhan; keputusan ketua menetapkan kontrak teknis tidak memalsukan penerimaan DS atau mengubah laporan historis. Kontrak internal bisa dipakai untuk maju sambil handoff administratif/komunikasi diselesaikan terpisah. Mockup atau kesepakatan baru tidak dibackdate untuk mengejar syarat sebelum coding.

## 5. Urutan eksekusi

**20 November:** mulai P0-03 backend dan P0-04 adapter UI dengan katalog synthetic, setelah membaca kontrak. Uji endpoint order minimum, validasi, harga server dan idempotency, lalu sambungkan dua browser. Bersamaan, siapkan registry/quality data dan protokol pengukuran, tanpa mengarang review label/angka.

**22 November:** target satu order persisten sampai daftar kasir, uji LAN dan rangka deploy bila akses tersedia. **29 November:** F1/F2 lengkap, dua model dibandingkan, jalur proprietary dan serving terhubung. **6 Desember:** seluruh20Main sudah terhubung dan memiliki bukti aktual. **7-13 Desember:** uji/perbaikan/dokumentasi/UAT sesuai izin. Demo awal14-15 masih bergantung ketersediaan PIC, jendela resmi14-20 tidak berubah.

Target tersebut bukan jaminan semua bisa selesai oleh satu orang. Bila waktu sempit, potong P2 lalu P1, bukan memalsukan Main atau memperluas POS. Main wajib20; Side43 dipetakan semuanya, tetapi tidak dijanjikan seluruhnya selesai. Sebelas Side pendukung P0 tetap kategori opsional menurut Asah.

## 6. Yang tidak diputuskan dengan menebak

1. Harga jual/satuan katalog dan izin memakai/mempublikasikan data usaha. Raw tetap privat; ekspor transaksi tidak membuktikan harga jual atau waktu input. Dev synthetic tetap jalan.
2. Akun/key provider, akses model dan izin biaya/panggilan. Default generator nonaktif dan budget0 panggilan/hari. Tidak memakai credential Hermes atau otomatis mengaktifkan billing. Tanpa panggilan proprietary nyata, Main generatif belum lulus walaupun manual berfungsi.
3. Akun/deployment dan kapasitas free tier aktual. Tidak menerima terms, membuat resource, membuka data usaha atau membayar tanpa lingkup izin yang jelas.
4. Persetujuan/ketersediaan UMKM untuk UAT/demo, dan cara program menilai kontribusi individu/shared artifact DS-AE jika pelaksana berubah. Keputusan teknis tidak dapat menggantikan itu.

## 7. Perintah yang bisa kamu pakai berikutnya

- "Jalankan P0-03 dan P0-04 dari keputusan v1: buat alur order manual persisten dengan tes, jangan deploy atau pakai data asli."
- "Lanjutkan P0-07 dan P0-08: siapkan data intent berizin dan grouped split, tampilkan bukti review, jangan pakai contoh fixture sebagai dataset."
- "Lanjutkan P0-09 dan P0-10: latih dua model dari dataset yang lolos, laporkan hasil sebenarnya dan jaga test tetap beku."
- "Kerjakan P0-11/P0-12 setelah akses provider disetujui, uji API nyata dengan data synthetic dan batas biaya yang sudah dikonfirmasi."
- "Audit20Main terhadap bukti aktual, lalu pilih P1 yang masih layak."

Pada setiap perintah, agent harus membaca versi kontrak, memeriksa kondisi Git/berkas terbaru, menguji, dan membedakan selesai teknis dengan pending akun/izin. Jangan menjalankan backend POS legacy sebagai layanan publik.

## Sumber

Sumber kebutuhan: Project Plan v03, Matriks Checklist dan Keputusan v02, Checklist Tech Stack Untuk Project Plan.docx, empat draf D03 Boni dan arahan ketua19November. Dokumen sumber tetap utuh.

Keempat sumber layanan diambil langsung dari domain resmi pada 19 November 2026. Pilihan provider/model adalah keputusan desain; akses, kuota dan biaya akun tidak disimpulkan dari dokumentasi publik. Daftar sumber eksternal di bawah dihasilkan dari ledger pengambilan sumber.

## Sources

[1] https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash
[2] https://ai.google.dev/gemini-api/docs/structured-output
[3] https://render.com/docs/free.md
[4] https://neon.com/faqs/free-plan-limits-and-quotas
