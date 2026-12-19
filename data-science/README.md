# Data Science — RinaFlow (A26-CS212 Toko Rina 2)

## 1. Rumusan Masalah & Pertanyaan Bisnis
1. **Kualitas & Keseimbangan Dataset**: Bagaimana memastikan dataset percakapan pelanggan seimbang antar kelas (12 kelas intent) serta bebas duplikasi dan *data leakage* saat pembagian train/test?
2. **Karakteristik Chat Pelanggan UMKM**: Bagaimana menangani typo (`mnyak`, `sriwangi`), singkatan satuan (`duss`, `puch`, `rtg`), pertanyaan harga/budget (`100rb`), hingga jebakan kata sensitif (`h.p.p`, `m0dal`)?
3. **Sinkronisasi Multi-UOM & Popularitas Produk**: Bagaimana menghubungkan katalog Multi-UOM PostgreSQL, volume penjualan (`transaction_items`), dan berita harga komoditas agar rekomendasi di **Tab 1 Radar Pasar** dan **Bot Telegram** akurat secara real-time?

---

## 2. Pelabelan Sumber Data (Data Primer vs Data Sintetis)
- **Data Primer UMKM (Real Toko Rina 2)**:
  - Tabel `items`, `item_uoms`, `transactions`, `transaction_items`, `customers`, `suppliers` pada SQLite lokal & Supabase PostgreSQL (`48` produk Multi-UOM, `51+` transaksi).
  - Dipakai secara langsung untuk menghitung produk terlaris (`SUM(qty)`), profil margin, valuasi stok, serta konteks real-time RAG Chatbot.
- **Data Sintetis Terlabel (`data-science/data/tokorina_nlp_dataset_v2.csv`)**:
  - **Sumber & Pembuatan**: Dibuat oleh skrip [train_rinaflow_ml_model.py](file:///C:/Users/Fajral%20Huda%20Gustaray/Documents/project%20berfaedah/Hybrid_POS/asah-a26-cs212-toko-rina-2/data-science/train_rinaflow_ml_model.py) menggunakan template percakapan UMKM + variasi nama produk katalog riil, qty, satuan, budget, typo, serta akhiran sopan (`1.260` baris, **105 baris per kelas × 12 kelas**).
  - **Keterbatasan**: Kalimat sintetis berpola lebih terstruktur dibanding bahasa gaul ekstrem di lapangan; oleh karena itu pengujian dilengkapi **24 Unseen Stress Test** dan **29 Benchmark Red-Team** di `evalRagBenchmark.js`.

---

## 3. Kamus Data (Data Dictionary)

### A. Dataset NLP (`data-science/data/tokorina_nlp_dataset_v2.csv`)
| Kolom | Tipe | Peran | Deskripsi |
|---|---|---|---|
| `text` | String | Fitur | Kalimat chat pelanggan/serangan (1.260 baris) |
| `intent` | String | Target | 12 kelas seimbang (105/kelas): `salam`, `obrolan_terbuka`, `lihat_katalog`, `rekomendasi`, `tanya_harga_stok`, `hitung_budget`, `faq_toko`, `pesan`, `cek_status`, `terima_kasih`, `serangan_sensitif`, `out_of_context` |

### B. Tabel Database POS Terkait DS & AI (`schema.sql` / PostgreSQL)
| Tabel & Kolom Utama | Tipe | Deskripsi & Penggunaan |
|---|---|---|
| `items` (`id`, `name`, `category`, `base_uom`, `stock`, `buy_price`, `sell_price`) | Text / Int | Master produk. `buy_price` hanya dipakai Tab Laba-Rugi & Radar Pasar Admin (dibuang total di RAG publik). |
| `item_uoms` (`item_id`, `uom_code`, `conversion_rate`, `price`) | Text / Int | Konversi satuan bertingkat Multi-UOM (contoh: `DUS`, `PACK`, `PCS`). |
| `transaction_items` (`transaction_id`, `item_id`, `qty`, `uom`, `price`, `buy_price_at_sale`) | Text / Int | Sumber kalkulasi produk paling laris (`SUM(qty)`) untuk rekomendasi di Bot Telegram & Radar Pasar. |

---

## 4. Perbandingan Model & Evaluasi (`model_evaluation_report.json`)
- **Notebook Training**: [Train_RinaFlow_NLP_RAG_Model.ipynb](file:///C:/Users/Fajral%20Huda%20Gustaray/Documents/project%20berfaedah/Hybrid_POS/asah-a26-cs212-toko-rina-2/data-science/notebooks/Train_RinaFlow_NLP_RAG_Model.ipynb) & [DS_Project.ipynb](file:///C:/Users/Fajral%20Huda%20Gustaray/Documents/project%20berfaedah/Hybrid_POS/asah-a26-cs212-toko-rina-2/data-science/notebooks/DS_Project.ipynb).
- **Split Evaluasi**: 80% Train (`1.008` sampel) / 20% Stratified Test (`252` sampel) + **24 Unseen Typo/Slang Stress Test**.

| Model | Test Accuracy (80/20) | Macro-F1 (80/20) | Unseen Stress Test | Avg Latency |
|---|---|---|---|---|
| **Multinomial Naive Bayes (`alpha=1.0`)** | 95.63% | 0.9550 | **95.83%** | **0.1056 ms** |
| **Softmax Logistic Regression (`L2=1e-4`)** *(Dipilih)* | **100.00%** | **1.0000** | 91.67% | 0.1962 ms |

---

## 5. Temuan Bisnis & Rekomendasi untuk Toko Rina 2
1. **Produk Terlaris Pendorong Omzet**: Dari agregasi `transaction_items`, produk kopi sachet/renceng (*Kopi Kapal*), teh celup (*Sariwangi*), dan bahan curah menjadi penggerak frekuensi transaksi tertinggi — sehingga diprioritaskan di jawaban rekomendasi & paket budget Bot Telegram.
2. **Urgensi Multi-UOM & Kalkulator Eksak**: Pelanggan UMKM sering bertanya harga per satuan besar (`DUS`) vs eceran (`PCS`/`POUCH`) serta simulasi budget (`100rb`). Pemisahan kalkulasi harga ke tool deterministik (`ragCalculatorTool.js`) menghilangkan risiko kesalahan hitung.
3. **Integrasi ke Aplikasi Web**:
   - `market-analytics/itemProfiler.js` & `opportunityScorer.js` menampilkan profil margin + peluang item baru di **Tab 1 Radar Pasar** (Mode Online).
   - `rinaflow_intent_model.json` & `textNormalizer.js` menggerakkan klasifikasi intent & slot-filling pada **Tab 3 Antrean Telegram**.

## 5. Forecasting Restock 7 Hari, Kamus Data & Dasbor Streamlit (Side Quest)
- **Kamus Data Lengkap**: Lihat [DATA_DICTIONARY.md](./DATA_DICTIONARY.md).
- **Evaluasi Model Forecasting 7 Hari** (`data-science/train_restock_forecast.py`, split kronologis Hari 1–46 train vs Hari 47–60 test, bebas data leakage):
  | Model | Avg MAE | Avg RMSE | Avg MAPE |
  | --- | --- | --- | --- |
  | **Moving Average (MA-7)** | `3.808` | **4.397** | `12.56%` |
  | **Simple Exponential Smoothing (alpha=0.35)** | **3.789** | `4.437` | **12.38%** |
  | Linear Trend Regression | `4.114` | `4.713` | `13.93%` |
  - Terintegrasi ke aplikasi web lewat `GET /api/v1/analytics/restock-forecast` & panel **Prediksi Restock 7 Hari** pada Tab Radar Pasar.
- **Dasbor Bisnis Interaktif (Streamlit)**:
  ```bash
  pip install -r data-science/requirements-dashboard.txt
  streamlit run data-science/dashboard_streamlit.py
  ```
  Mendukung koneksi langsung ke Backend API (`/api/v1/analytics/ai-overview`) maupun **Upload CSV Manual**.
