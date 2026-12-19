# Data Science — RinaFlow (A26-CS212 Toko Rina 2)

## 1. Rumusan Masalah & Pertanyaan Bisnis
1. **Kualitas & Keseimbangan Dataset**: Apakah terdapat nilai kosong/duplikat pada `intent_toko_rina_sintetis.csv` dan bagaimana sebaran antar kelas (`pesan`, `tanya_barang`, `cek_status`, `lainnya`)?
2. **Karakteristik Chat Pelanggan UMKM**: Pola panjang kalimat, bigram dominan, serta typo/singkatan satuan (`duss`, `puch`, `rtg`, `bks`) apa yang paling memengaruhi kesalahan klasifikasi?
3. **Sinkronisasi Multi-UOM & Fluktuasi Harga**: Bagaimana memetakan kata produk & satuan chat pelanggan ke katalog Multi-UOM POS serta memfilter berita kenaikan/penurunan harga komoditas yang relevan dengan stok toko?

## 2. Artefak & Kamus Data (Data Dictionary)
- **Notebook EDA**: `data-science/notebooks/DS_Project.ipynb` (41 cell EDA lengkap + baseline `TF-IDF + LogisticRegression`).
- **Normalizer & Kamus Typo**: `data-science/telegram-nlp/textNormalizer.js` (`TYPO_SLANG_MAP`, `UOM_ALIASES`, `NUMBER_WORDS`, `levenshteinDistance`).
- **Katalog Sinkronisasi Lintas Role**: `fullstack/backend/database/seedCapstoneCatalog.js` (22 item UMKM Multi-UOM yang disinkronkan ke SQLite & PostgreSQL).

| Kolom Dataset (`intent_toko_rina_sintetis.csv`) | Tipe | Peran | Deskripsi |
|---|---|---|---|
| `id` | Integer | Meta | Nomor urut baris (2.000 baris total) |
| `teks` | String | Fitur | Pesan chat pelanggan (bersih, singkatan, salah ketik) |
| `label` | String | Target | 4 kelas seimbang (500/kelas): `pesan`, `tanya_barang`, `cek_status`, `lainnya` |
| `subtopik` | String | Opsional | Rincian intent (`pesanan`, `pembayaran`), terisi sebagian |
| `barang`, `jumlah`, `satuan` | String | Ground Truth | Entitas item, qty, dan satuan untuk ekstraksi slot |
| `template_id` | String | Meta | ID pola pembuat kalimat (dipakai untuk split anti-leakage) |
| `split` | String | Meta | Pembagian `train`, `val`, `test` |

## 3. Temuan Utama & Rekomendasi Bisnis
- **Keterbatasan Data Sintetis**: Kalimat dibuat dari template sehingga lebih rapi daripada chat manusia nyata; evaluasi akhir perlu diuji pada chat pelanggan riil dan dilengkapi dialog klarifikasi (*slot-filling*) bila satuan/qty belum disebut.
- **Overlap Kelas**: Kesalahan terbesar baseline (`macro-F1 = 0.76`) terjadi antara `lainnya` dan `cek_status` (33 pesan) serta antara `pesan` dan `tanya_barang`.
- **Integrasi ke Aplikasi Web**:
  - `textNormalizer.js` dipakai langsung oleh pipeline NLP Telegram (`integration-ds-ai/telegram-nlp/telegramNlpPipeline.js`).
  - `market-analytics/itemProfiler.js` menyusun profil Multi-UOM & margin stok untuk ditampilkan di **Tab 1 Radar Pasar** (Mode Online).
