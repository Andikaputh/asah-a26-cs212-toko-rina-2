# Panduan Integrasi API LLM (Wadah AI #1 — Radar Harga & Peluang Pasar)

Dokumen ini disiapkan untuk **tim AI Engineering** agar dapat langsung menyambungkan API Key & prompt LLM ke aplikasi **F.OS 26 (Hybrid POS)** tanpa perlu mengubah struktur Fullstack/Frontend.

---

## 1. Lokasi File Wadah LLM
1. **Adapter Utama (Node/Express):**
   - `ai-engineering/market-intelligence/llmProviderAdapter.js`
   - Sudah mendukung **Gemini** (`gemini-2.0-flash`), **OpenAI** (`gpt-4o-mini`), **Groq** (`llama-3.3-70b-versatile`), maupun **Custom OpenAI-Compatible Endpoint** (`LLM_BASE_URL`).
2. **Jembatan ke Data Toko (PostgreSQL/SQLite):**
   - `integration-fs-bridge/fsMarketBridge.js`
   - Mengirim `items` (stok, HPP, harga jual), `newsItems` (Google News RSS), dan `opportunities` ke adapter LLM.
3. **API Endpoint Backend:**
   - `GET /api/market-radar/llm-status` → cek apakah API key sudah aktif (`READY` vs `AWAITING_API_KEY`).
   - `POST /api/market-radar/llm-analyze` → menjalankan analisis berita pasar + peluang item baru berbasis LLM.
   - `POST /api/market-radar/ai-summary` → ringkasan cepat (mendukung adapter LLM langsung atau `AI_FASTAPI_URL` di `ai-engineering/fastapi-service/main.py`).

---

## 2. Cara Menyambungkan API Key (Tinggal Isi `.env`)
Buka atau buat file `fullstack/.env` (lihat contoh di `fullstack/.env.example`), lalu isi:

```env
LLM_PROVIDER=gemini
LLM_MODEL=gemini-2.0-flash
LLM_API_KEY=AIzaSy...masukkan_api_key_anda...
```

Jika memakai **OpenAI** atau **Groq**:
```env
LLM_PROVIDER=openai
LLM_MODEL=gpt-4o-mini
LLM_API_KEY=sk-...
```
atau:
```env
LLM_PROVIDER=groq
LLM_MODEL=llama-3.3-70b-versatile
LLM_API_KEY=gsk_...
```

Jika memakai **FastAPI Python (`ai-engineering/fastapi-service/main.py`)**:
Set `GEMINI_API_KEY=...` di environment FastAPI dan set `AI_FASTAPI_URL=http://localhost:8000` di `fullstack/.env`.

---

## 3. Verifikasi Setelah API Key Dipasang
1. Restart backend (`node server.js` pada port `5002`).
2. Cek status wadah LLM:
   ```bash
   curl http://localhost:5002/api/market-radar/llm-status
   ```
   Pastikan `"status": "READY"` dan `"configured": true`.
3. Uji analisis berita pasar:
   ```bash
   curl -X POST http://localhost:5002/api/market-radar/llm-analyze \
     -H "Content-Type: application/json" \
     -d "{\"period\":\"Hari Ini\"}"
   ```
   Pastikan `"llmUsed": true` dan field `market_summary`, `price_alerts`, serta `opportunity_tips` terisi otomatis.

---

## 4. Kustomisasi Prompt & Output
Ubah fungsi `buildGroundedPrompt()` di `ai-engineering/market-intelligence/llmProviderAdapter.js` bila ingin menyesuaikan format JSON, gaya bahasa, atau aturan prediksi kenaikan/penurunan harga stok barang.

---

## 5. Aktivasi Otomatis ke Chatbot RAG Telegram (AI #2)
Begitu `LLM_API_KEY` diisi di `fullstack/.env`, modul **Hardened RAG** di `ai-engineering/telegram-rag/ragEngine.js` juga otomatis memakai LLM tersebut untuk menjawab pertanyaan pelanggan di Telegram (`@tokorina2_order_bot`) secara natural, tetap terproteksi oleh 5 lapisan guardrail di `ai-engineering/telegram-rag/ragGuardrails.js` (anti-jailbreak, anti-bocor HPP/kredensial, domain lock, dan output sanitizer).
