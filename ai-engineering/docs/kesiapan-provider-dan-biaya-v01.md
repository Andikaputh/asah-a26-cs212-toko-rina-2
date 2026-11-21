# Kesiapan Gemini API, akses dan biaya v01

Misi Andika: 17 November 2026, T07. Status: catatan kesiapan disiapkan, menunggu konfirmasi akun, biaya, data dan scope. Bukan bukti akun/API sudah berjalan.

## Status nyata

| Bagian | Status dan bukti |
| --- | --- |
| Kandidat provider | Gemini API, sesuai Project Plan v03 bagian Sumber Daya Proyek. Tidak mengganti provider sepihak |
| Cara memperoleh akses | Dokumentasi resmi AI Studio dan pengelolaan key diperiksa pada 17 November, sumber S1 |
| Pemilik akun/proyek khusus capstone | Belum dikonfirmasi. Usulan: Andika sebagai pengelola teknis; bukan penunjukan penanggung biaya |
| Hak proyek, key, akses wilayah dan model | Belum diverifikasi pada akun. Tidak mencari/menyalin key Hermes atau akun anggota |
| Model tertentu dan SDK | Belum dipilih/dikunci. Periksa ketersediaan, dukungan schema dan tier pada proyek yang disetujui sebelum memilih |
| Billing dan pihak yang membayar | Belum dikonfirmasi; tidak ada persetujuan mengaktifkan billing, menautkan kartu atau top-up |
| Batas biaya yang disetujui | Belum ada persetujuan. Kebijakan kerja sementara: tidak mengeluarkan biaya dan tidak menjalankan request provider |
| Data yang boleh dikirim | Untuk usulan uji pertama: contoh synthetic saja. Pemakaian katalog usaha ke layanan luar menunggu izin spesifik |
| Scope online dan proprietary | Masih menunggu konfirmasi PIC/mentor, bukan persetujuan otomatis dari penggunaan AI oleh anggota |
| Panggilan proprietary proyek | Belum dilakukan; tidak ada keluaran model atau metrik biaya yang dapat diklaim |

## Jalur akses setelah persetujuan

1. Tentukan pemilik Google account dan Cloud project khusus capstone. Pemilik akun sendiri meninjau persyaratan dan izin akses. Jangan memakai proyek kuliah/produksi lain tanpa persetujuan.
2. Periksa Projects, API Keys, dan Billing Tier di AI Studio. Dokumentasi S1 menjelaskan keterkaitan key dengan Cloud project dan alur proyek baru/lama. Login/accept terms dapat menimbulkan pembuatan proyek/key; tidak dilakukan otomatis dalam persiapan ini.
3. Pemilik akun mencatat nama/ID proyek, tier, model yang tersedia, serta tanggal pemeriksaan tanpa menyertakan key, saldo pribadi atau informasi kartu dalam laporan bersama.
4. Setelah izin akses/data jelas, simpan key hanya pada konfigurasi server lokal/deployment yang disetujui, bukan frontend, chat, screenshot, Git atau dokumen ini. Kunci dibagi lewat mekanisme secret resmi bila memang diperlukan; jangan meminta anggota menempelkan nilainya di grup.
5. Uji pertama proprietary memakai contoh synthetic sesudah akses dan anggaran disetujui. Rekam keberhasilan/kegagalan nyata, model, waktu dan penggunaan token tanpa payload mentah. Jangan menyebut contoh buatan sebagai hasil API.

## Rancangan kontrol pemakaian, belum diterapkan

Sebelum persetujuan: jalur provider nonaktif, jumlah request yang diizinkan nol. Ini kebijakan kerja, bukan fitur aplikasi yang sudah diimplementasikan.

Usulan setelah disetujui: maksimal 20 request per hari untuk seluruh proyek, satu request aktif pada satu waktu, input pengguna 1.000 karakter, konteks maksimal 20 barang, output maksimal 1.024 token, timeout 15 detik, tanpa retry otomatis. Nilai ini pagar uji awal untuk direview Boni/Fajral, bukan kuota provider atau aturan bisnis final. Counter bersama dan reservasi sebelum request perlu dirancang agar beberapa instance tidak melewati batas.

Bila pembatasan/pencatatan belum bekerja, jangan membuka generator ke demo publik. Saat batas tercapai, pakai formulir manual. Anggaran paid baru ditetapkan eksplisit oleh pemilik billing; tidak ada upgrade otomatis atau pergantian provider diam-diam.

S2 membedakan tier dan menjelaskan kontrol spending, termasuk potensi keterlambatan pencatatan. Jangan menganggap notifikasi budget atau cap sebagai jaminan tagihan nol. Tidak ada janji free tier tersedia untuk semua model/akun.

## Batas data

S3 menyatakan layanan unpaid dapat memakai input/output untuk peningkatan layanan dan melibatkan peninjau manusia, serta melarang pengiriman informasi sensitif/rahasia/pribadi. Karena itu uji awal hanya data buatan. Beralih ke paid bukan izin mengirim data usaha atau pelanggan secara otomatis.

Teks bebas bisa mengandung identitas walau kolom identitas sudah dipisah. Sampai mekanisme pemeriksaan/penolakan payload ditetapkan, jangan mengirim free text pelanggan asli. Raw Excel, nama/alamat/telepon, piutang, harga pokok, kredensial dan riwayat usaha tidak dikirim. Log sementara hanya metadata teknis minimum, tanpa prompt/response mentah; kebijakan retensi dan akses masih perlu disepakati.

## Keputusan terbuka dan pemilik tindak lanjut

- Andika: memilih akun/proyek yang memang berhak dipakai; menyatakan apakah ada izin anggaran. Belum ada bukti akun proyek tersedia.
- Fajral: mengonfirmasi izin data dan menghubungkan konfirmasi scope UMKM/mentor; tidak otomatis menjadi pembayar.
- Boni: review batas request, schema, integrasi dan cara mencatat pemakaian. Ini permintaan review, bukan review yang telah terjadi.
- Pemilik billing yang ditunjuk: satu-satunya pihak yang dapat menyetujui biaya akunnya. Belum ditunjuk.

Kriteria misi yang dipenuhi oleh dokumen: status akses/biaya tertulis dan keputusan terbuka ditandai. Akses live, persetujuan dan implementasi masih terbuka.

## Sumber

- Jadwal: Misi_Harian_Master_v01.json, Andika, 2026-11-17, T07; tracker sheet Andika baris 4 dibaca saja.
- Project Plan v03: Sumber Daya Proyek, Gemini API proprietary; Cakupan A2/A3.
- S1, diperiksa 17 November 2026: `https://aistudio.google.com/docs/api-key`
- S2, diperiksa 17 November 2026: `https://aistudio.google.com/docs/billing`
- S3, diperiksa 17 November 2026: `https://aistudio.google.com/docs/terms`
- [Batas bantuan sebelumnya](batas-bantuan-ai-v01.md).
