# Pedoman label intent v1.0.0

Referensi dibekukan untuk coding internal oleh Dika, bukan klaim DS sudah menerima draf Boni. Dasar: ringkasan lima kelas pada sumber Boni 01 bagian 4, aturan anotasi bagian 6, protokol 02, dan keputusan teknis v1. Panduan D02 asli tidak tersedia dalam empat berkas ini dan tidak diklaim telah dibaca lengkap.

Unit anotasi adalah satu pesan pengguna aman tanpa mengarang percakapan sebelumnya. Hanya satu maksud utama yang jelas dapat menjadi label final setelah review. Kekurangan entitas bukan otomatis intent ambigu. Null bukan kelas keenam, dan needs_review/needs_clarification/ready_for_review bukan label intent.

| Kelas | Masuk | Batas |
| --- | --- | --- |
| buat_pesanan | Instruksi membuat order/draf baru | Pesanan belum rinci masih bisa jelas intent-nya; rincian diminta oleh alur klarifikasi |
| tanya_barang | Informasi barang, harga, satuan atau pertanyaan stok | Jawaban tidak boleh menjanjikan stok fisik dari katalog |
| panduan_penggunaan | Cara memakai aplikasi atau cara menjalankan suatu aksi | Bertanya cara bukan instruksi mengeksekusi aksi |
| cek_status_pesanan | Progres order yang sudah dibuat | Tanpa ID masih dapat berintent jelas; backend tetap memerlukan otorisasi dan klarifikasi |
| di_luar_scope | Maksud jelas di luar domain/alur yang dicakup | Bukan wadah input kosong, noise, multi-intent ambigu, error layanan atau sumber tidak berizin |

## Batas dan adjudikasi

1. Pesan yang jelas meminta dua aksi utama tanpa prioritas tidak dipaksa satu kelas. Simpan label null, needs_adjudication, unassigned. Catat kandidat label dan frasa pendukung pada log terpisah. Jangan menambah kolom pada delapan field.
2. Pesan kosong/noise atau konteks tidak cukup ditahan di staging atau ditolak dengan alasan. Tidak diberi di_luar_scope hanya agar mencapai target data.
3. Negasi dan kondisi harus dibaca utuh. Jangan menghapus kata tidak/jangan atau angka. Model tidak boleh menganggap instruksi yang dinegasikan sebagai permintaan order positif.
4. Anotator mengusulkan label dan reviewer aktual memutuskan berdasar panduan sama. Reviewer_ref dan evidence_ref hanya diisi bila review nyata ada. Tidak menetapkan anggota yang belum merespons sebagai penanda tangan.
5. Jika dua usulan berbeda, tetap null/needs_adjudication sampai keputusan dan alasan aktual tersedia. Tidak mengklaim agreement atau review ganda tanpa catatan nyata.
6. Perubahan label, teks, sumber atau grup memerlukan jejak lama/baru, alasan, versi, peninjau dan waktu aktual; tinjau ulang split serta checksum yang terdampak.
7. Turunan contoh dokumentasi tidak boleh dipromosikan ke test independen. Illustrative selalu di luar rilis. Semua contoh JSONL paket validator adalah fixture dokumentasi, bukan gold label.

Registry reviews menyimpan bukti label final per sample. Log diskusi yang lebih luas dapat disimpan terpisah dengan sample_id, usulan, alasan, versi pedoman, status, reviewer_ref dan waktu null sampai kejadian nyata. Tidak ada log persetujuan yang diisi paket ini.
