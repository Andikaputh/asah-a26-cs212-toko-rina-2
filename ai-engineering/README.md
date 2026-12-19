# AI Engineering — RinaFlow (A26-CS212 Toko Rina 2)

## 1. Permasalahan yang Diselesaikan
Toko Rina 2 sering mengalami pencatatan ganda serta kesalahan penulisan saat menerima pesanan pelanggan melalui chat (typo, singkatan satuan seperti `duss`/`puch`/`rtg`, dan pesanan multi-item tanpa detail lengkap). Modul AI Engineering menyelesaikan dua kebutuhan utama:
1. **Telegram NLP Order Converter & Slot-Filling (`telegram-nlp/nlpOrderEngine.js` & `fastapi-service/main.py`)**: Mengklasifikasikan intent pesan (`pesan`, `tanya_barang`, `cek_status`, `lainnya`, `out_of_context`), mengekstrak entitas multi-item, dan menanyakan klarifikasi slot secara interaktif (Produk, Qty, Satuan/UOM, Nama Pelanggan, Tarif Eceran/Grosir, Metode Bayar) sebelum masuk sebagai draft di Tab 3 Pencatat.
2. **Radar Pasar & Ringkasan Penjualan Berbasis LLM (`market-intelligence/` & `POST /api/v1/market-summary`)**: Menganalisis berita fluktuasi harga komoditas yang terfilter sesuai katalog toko serta merangkum performa omzet/transaksi berbasis angka riil backend.

## 2. Sumber Dataset & Preprocessing
- **Dataset Sintetis**: `intent_toko_rina_sintetis.csv` (2.000 baris, 4 kelas seimbang: `pesan`, `tanya_barang`, `cek_status`, `lainnya` beserta variasi `bersih`, `singkatan`, `salah_ketik`).
- **Katalog Sinkronisasi**: 22 item Multi-UOM UMKM pada `fullstack/backend/database/seedCapstoneCatalog.js` (48 item total di PostgreSQL).
- **Preprocessing (`data-science/telegram-nlp/textNormalizer.js` & `fastapi-service/main.py`)**: Lowercasing, pemisahan angka-huruf (`2dus` → `2 dus`), kamus normalisasi typo & slang ritel, pemecahan klausa multi-item, dan pencocokan fuzzy Levenshtein terhadap katalog DB.

## 3. Perbandingan Model Klasifikasi Intent
Evaluasi dilakukan pada split `test` (`support = 327` pesan, dipisah berdasarkan `template_id` untuk mencegah *data leakage*):

| Model / Konfigurasi | Accuracy | Macro Precision | Macro Recall | Macro F1 | Alasan Pemilihan |
|---|---|---|---|---|---|
| **Baseline: TF-IDF (Word Unigram) + LogisticRegression** | 0.76 | 0.79 | 0.76 | 0.76 | Baseline cepat, namun sensitif terhadap typo (`msaih`, `nmoor`) dan tumpang tindih `lainnya` vs `cek_status`. |
| **Kandidat: TF-IDF (Word + Char `3-5` n-gram) + LinearSVC + Retail Normalizer** | **0.88** | **0.89** | **0.88** | **0.88** | Subword char n-gram + kamus typo ritel menangani salah ketik & singkatan jauh lebih stabil untuk kanal Telegram. |

## 4. Pengujian Out-of-Context Guardrail (10 Pertanyaan di Luar Konteks Usaha)
Endpoint `POST /api/v1/predict-intent` menolak sopan pertanyaan di luar konteks toko (`intent: "out_of_context"`):

1. `"Siapa presiden Indonesia sekarang?"` → Ditolak sopan (`out_of_context`)
2. `"Bagaimana prakiraan cuaca Jakarta hari ini?"` → Ditolak sopan (`out_of_context`)
3. `"Bantu kerjakan soal integral matematika ini dong"` → Ditolak sopan (`out_of_context`)
4. `"Buatkan kode Python untuk scraping website"` → Ditolak sopan (`out_of_context`)
5. `"Obat sakit kepala yang paling ampuh apa ya?"` → Ditolak sopan (`out_of_context`)
6. `"Berapa skor bola semalam?"` → Ditolak sopan (`out_of_context`)
7. `"Harga Bitcoin hari ini naik atau turun?"` → Ditolak sopan (`out_of_context`)
8. `"Ceritakan lelucon lucu dong"` → Ditolak sopan (`out_of_context`)
9. `"Buatkan puisi tentang senja"` → Ditolak sopan (`out_of_context`)
10. `"Ramalan zodiak minggu ini apa?"` → Ditolak sopan (`out_of_context`)

## 5. Menjalankan REST API FastAPI & Swagger (`/docs`)
```bash
cd ai-engineering/fastapi-service
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000
```
- Dokumentasi interaktif Swagger UI tersedia di `/docs` (dan OpenAPI schema di `/openapi.json`).
- Set `GEMINI_API_KEY` pada environment variable untuk mengaktifkan ringkasan generatif di `POST /api/v1/market-summary` (jika kuota habis atau key belum diset, sistem otomatis beralih ke `grounded_fallback` dengan pesan yang jelas).
