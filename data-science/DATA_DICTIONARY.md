# Kamus Data (Data Dictionary) — Toko Rina 2 POS (A26-CS212)

Dokumen ini menjelaskan struktur, tipe data, sumber, serta keterbatasan dataset & tabel utama yang digunakan oleh tim **Data Science**, **Gen AI**, dan **Full-Stack**.

---

## 1. Dataset NLP Intent Pelanggan (`data-science/data/tokorina_nlp_dataset_v2.csv`)
- **Sumber**: Sintetis berbasis domain UMKM Toko Rina 2 (`synthetic_tokorina_nlp_v2`), disusun untuk melatih model klasifikasi 12 intent percakapan Telegram.
- **Jumlah Baris**: 1.260 baris (seimbang: 105 baris per kelas, 12 intent).
- **Keterbatasan**: Variasi slang/typo disimulasikan dari pola percakapan warung & toko sembako Indonesia; perlu diperkaya berkala dari log chat riil pelanggan.

| Kolom | Tipe | Wajib | Deskripsi | Contoh |
| --- | --- | --- | --- | --- |
| `id` | Integer | Ya | ID urut baris dataset | `1` |
| `text` | String | Ya | Teks chat pelanggan (termasuk variasi typo/slang) | `"mnyak sania 2 puch brp ya?"` |
| `intent` | Categorical (12 kelas) | Ya | Label intent target (`pesan`, `tanya_harga`, `tanya_stok`, `rekomendasi`, `katalog`, `jam_buka`, `pembayaran`, `lokasi`, `salam`, `terima_kasih`, `hitung_budget`, `keluhan`) | `"tanya_harga"` |
| `split_hint` | String | Ya | Penanda sumber generasi dataset | `"balanced_synthetic_v2"` |

---

## 2. Dataset Klasifikasi Sentimen Pelanggan (`data-science/data/tokorina_sentiment_dataset.csv`)
- **Sumber**: Sintetis terkurasi domain keluhan/ulasan pelanggan UMKM (`synthetic_tokorina_umkm_v1`).
- **Jumlah Baris**: 360 baris (seimbang: 120 `POSITIF`, 120 `NETRAL`, 120 `NEGATIF`).

| Kolom | Tipe | Wajib | Deskripsi | Contoh |
| --- | --- | --- | --- | --- |
| `id` | Integer | Ya | ID urut sampel | `42` |
| `text` | String | Ya | Chat atau ulasan pelanggan | `"kecewa barangnya bocor dan telat kirim"` |
| `sentiment` | Categorical (3 kelas) | Ya | Label sentimen: `POSITIF`, `NETRAL`, `NEGATIF` | `"NEGATIF"` |
| `source` | String | Ya | Penanda asal data (sintetis) | `"synthetic_tokorina_umkm_v1"` |

---

## 3. Dataset Time-Series Penjualan 60 Hari (`data-science/data/tokorina_daily_sales_60d.csv`)
- **Sumber**: Sintetis harian berbasis pola belanja warung sembako (`synthetic_tokorina_pos_60d`) dengan efek akhir pekan dan tanggal gajian.
- **Jumlah Baris**: 480 baris (8 SKU × 60 hari).

| Kolom | Tipe | Wajib | Deskripsi | Contoh |
| --- | --- | --- | --- | --- |
| `date` | Date (ISO) | Ya | Tanggal transaksi | `"2026-10-20"` |
| `day_index` | Integer | Ya | Urutan hari ke-1 s.d. ke-60 | `1` |
| `item_name` | String | Ya | Nama SKU produk utama | `"Minyak Goreng Sania 2L"` |
| `category` | String | Ya | Kategori barang | `"Sembako"` |
| `qty_sold` | Integer | Ya | Jumlah unit terjual pada hari tersebut | `21` |
| `is_weekend` | Binary (0/1) | Ya | Penanda Sabtu/Minggu (`1`) atau hari kerja (`0`) | `0` |
| `data_origin` | String | Ya | Label eksplisit asal data sintetis | `"synthetic_tokorina_pos_60d"` |

---

## 4. Tabel Operasional POS & AI (SQLite Offline & Supabase PostgreSQL Online)

### 4.1 `items` & `item_uoms`
| Tabel | Kolom Kunci | Tipe | Deskripsi |
| --- | --- | --- | --- |
| `items` | `id`, `uuid`, `barcode`, `name`, `category`, `base_uom`, `stock`, `min_stock`, `buy_price`, `sell_price` | Master | Data produk toko (48 SKU siap pakai); `buy_price` bersifat rahasia internal (diblokir di bot pelanggan). |
| `item_uoms` | `id`, `item_id`, `uom_code`, `conversion_rate`, `price`, `barcode` | Relasi | Satuan bertingkat Multi-UOM (misal `PCS`, `RENCENG`, `DUS`, `POUCH`). |

### 4.2 `transactions` & `transaction_items`
| Tabel | Kolom Kunci | Tipe | Deskripsi |
| --- | --- | --- | --- |
| `transactions` | `id`, `invoice_no`, `customer_name`, `payment_method`, `total_amount`, `created_at` | Transaksi | Header nota penjualan kasir POS. |
| `transaction_items` | `id`, `transaction_id`, `item_id`, `uom_code`, `qty`, `price`, `subtotal` | Detail | Rincian item terjual per nota (dipakai untuk ranking produk terlaris & forecasting restock). |

### 4.3 `telegram_order_drafts` & `ai_interaction_logs`
| Tabel | Kolom Kunci | Tipe | Deskripsi |
| --- | --- | --- | --- |
| `telegram_order_drafts` | `id`, `uuid`, `telegram_chat_id`, `customer_name`, `payment_method`, `parsed_items_json`, `total_estimate`, `status` | Antrean | Draft pesanan hasil NLP Bot Telegram sebelum di-ACC ke kasir. |
| `ai_interaction_logs` | `id`, `uuid`, `service_type`, `channel`, `query_text`, `intent`, `sentiment`, `sentiment_confidence`, `model_source`, `latency_ms`, `blocked`, `created_at` | Audit AI | Riwayat persisten semua pertanyaan RAG Telegram & analisis LLM Radar Pasar. |
