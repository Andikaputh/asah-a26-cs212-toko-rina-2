# Protokol pengukuran proses v1.0.0

## Desain beku, bukan observasi

Rencana dari keputusan Dika: **5 skenario sintetis yang dipasangkan x 3 repetisi x 2 metode = 30 trial per operator aktual**. Template `templates/process-pending.jsonl` berisi 30 sel rencana untuk satu slot operator yang belum diisi. Ini bukan 30 observasi dan bukan 30 operator. Tambahkan paket lengkap baru hanya untuk operator lain yang benar-benar menjalankan trial. Operator_ref tetap null sampai orang aktual tersedia; jangan memakai nama anggota sebagai bukti partisipasi.

Metode lama adalah alur pembanding yang benar-benar tersedia dan didokumentasikan saat run. Metode baru adalah F1/F2 sekali input lalu kasir membaca rincian yang sama dan menerbitkan nota. Jangan mengklaim ekspor transaksi membuktikan waktu input metode lama. Jika pembanding hanya simulasi manual, tulis demikian, bukan pengukuran operasional toko.

## Lima skenario terpasang yang direncanakan

| ID | Kondisi sintetis yang disamakan pada kedua metode |
| --- | --- |
| S01 | Pesanan sederhana satu pasangan produk/satuan yang eksplisit |
| S02 | Pesanan beberapa baris dengan satuan eksplisit masing-masing |
| S03 | Revisi jumlah sebelum finalisasi, rincian final sama |
| S04 | Pesanan dengan kebutuhan pengiriman dan alamat dummy aman |
| S05 | Penelusuran order yang sudah disimpan lalu penerbitan ulang nota yang sama tanpa input ulang |

Ini spesifikasi skenario yang direncanakan, bukan bukti aplikasi sudah mendukung seluruh langkah. Detail produk, harga jual sah atau katalog demo, rincian acuan dan bentuk nota harus dibekukan sebelum run nyata pada scenario_version yang sama untuk kedua metode. Tidak ada rincian pelanggan nyata pada paket ini. S05 mengukur tahap baca/nota terpasang, bukan waktu membuat order baru. Laporkan hasil per skenario agar durasi tahap berbeda tidak disamakan sembarangan.

## Definisi pencatatan

- trial_id: pengenal unik run. Satu kombinasi operator_ref, scenario_id, repetition dan method hanya satu trial. Rerun harus mempunyai catatan penyebab dan versi yang jelas, bukan mengganti hasil buruk diam-diam.
- started_at/ended_at: ISO-8601 berzona. Awal saat operator mulai menjalankan instruksi skenario, akhir saat nota siap dibaca sesuai target skenario. Catat definisi tahap yang berbeda pada provenance. Kedua metode memakai batas tahap yang sama dalam pasangan.
- duration_ms: selisih timestamp akhir-awal dalam milidetik. Alat memeriksa kecocokan hasil integer, tidak mengarang durasi dari transaksi. Gunakan stopwatch/instrumentasi yang benar-benar dijalankan; detail capture_method dan bukti aktual wajib.
- reentry_count: jumlah tindakan input ulang **field semantik yang sama** setelah sudah tercatat di tahap sebelumnya, termasuk ketik ulang/paste oleh kasir. Input pertama bukan reentry. Aksi klik review bukan reentry. Catat konvensi field per skenario sebelum run agar dua metode sebanding.
- field_match.matched/expected: jumlah field final yang sama dengan acuan skenario dan jumlah field acuan yang benar-benar diperiksa. Daftar field dan aturan kesamaan harus ada pada scenario_version/evidence_ref, misalnya product_id, jumlah, satuan, kebutuhan pengiriman dan isi nota yang relevan. expected positif pada observasi; matched tidak boleh melebihi expected. Tidak mengisi target sebagai hasil.
- errors: null bila belum diamati; daftar kosong hanya bila trial sungguh diamati tanpa error. Isi daftar dengan kode/deskripsi aman dan bukti, bukan data pribadi. Jumlah error dapat dihitung kelak dari daftar aktual, tidak diisi sekarang.
- provenance: scenario_version, capture_method, evidence_ref dan observer_ref yang benar-benar ada. Tiga nilai terakhir null dalam rencana. Status observed tanpa ukuran dan bukti ditolak.

Semua ukuran numeric hasil dalam template adalah **null**, termasuk duration_ms, reentry_count, matched dan expected. Angka repetition dan ID skenario hanyalah indeks desain. Tidak ada baris hasil observed pada paket ini.

## Pelaksanaan dan analisis kelak

Gunakan rincian acuan identik untuk pasangan lama/baru dan ketiga repetisi. Catat urutan metode aktual; seimbangkan urutan jika memungkinkan untuk mengurangi efek latihan, dan nyatakan keterbatasan bila tidak dilakukan. Jangan mengklaim randomisasi sudah dijalankan. Hanya operator yang benar-benar tersedia dicatat. Persetujuan penggunaan partisipasi/data dan izin UAT bukan otomatis diberikan oleh pembekuan teknis.

Pertahankan log mentah aman, perangkat, metode timing, operator, skenario versi, urutan dan gangguan aktual. Ringkasan kelak sebaiknya menampilkan hasil per pasangan/skenario, median/rentang serta hitungan error/field match berdasarkan observasi nyata. Paket ini tidak mengimplementasikan statistik atau dashboard hasil.

Studi terkendali/self-test bukan UAT UMKM, bukti dampak produksi, atau klaim kausal penghematan bisnis. Ekspor transaksi hanya dapat mendukung analisis yang kolomnya memang tersedia, tidak membuktikan durasi input, reentry, atau pengurangan error. Jangan menebak hasil yang belum diukur.
