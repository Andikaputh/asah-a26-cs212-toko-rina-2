# Panduan & Status Deploy Website Online (100% Full Cloudflare — Always-On & Gratis)

Aplikasi **F.OS 26 Hybrid (RinaFlow A26-CS212)** berjalan 100% *serverless* di infrastruktur **Cloudflare** (tanpa *sleep*, tanpa kartu kredit, dan *edge latency* rendah di Indonesia):

- **Frontend (Cloudflare Pages)**: `https://rinaflow-pos-tokorina2.pages.dev`
  - Project: `rinaflow-pos-tokorina2` (dibuild dengan `VITE_ONLINE_API_URL=https://rinaflow-pos-api.rinaflow-tokorina2.workers.dev/api`).
- **Backend API + AI Serving + Telegram Webhook (Cloudflare Workers)**: `https://rinaflow-pos-api.rinaflow-tokorina2.workers.dev`
  - Script: `rinaflow-pos-api` (`fullstack/worker/src/index.js`, `fullstack/worker/wrangler.jsonc`).
  - Swagger / OpenAPI Docs: `https://rinaflow-pos-api.rinaflow-tokorina2.workers.dev/docs`
- **Database Cloud (Cloudflare D1)**: `rinaflow-pos-db` (binding `DB`, ID: `aec93352-7827-49ce-b695-e22a2ccacc66`)
  - Sudah terisi **48 item**, **106 satuan Multi-UOM**, **10 pelanggan**, **8 supplier**, **8 gudang/rak**, **3 user**, serta tabel `transactions`, `telegram_order_drafts`, dan `ai_interaction_logs`.
- **Telegram Bot 24/7 (`@tokorina2_order_bot`)**:
  - Terhubung langsung via **Webhook** ke `https://rinaflow-pos-api.rinaflow-tokorina2.workers.dev/api/telegram-webhook` (secret `TELEGRAM_BOT_TOKEN` tersimpan aman di Worker).

---

## Endpoint Verifikasi Live
- `GET https://rinaflow-pos-api.rinaflow-tokorina2.workers.dev/api/v1/health`
- `GET https://rinaflow-pos-api.rinaflow-tokorina2.workers.dev/api/v1/items` *(48 item + Multi-UOM)*
- `GET https://rinaflow-pos-api.rinaflow-tokorina2.workers.dev/api/v1/analytics/ai-overview` *(DS Restock Forecasting + Gen AI Sentiment & Logs)*
- `GET https://rinaflow-pos-api.rinaflow-tokorina2.workers.dev/docs` *(Swagger UI)*

## Menambahkan Opsional `LLM_API_KEY` (Untuk Gen AI Ringkasan Berita)
Jika rekan tim sudah menyiapkan API Key Gemini/LLM, tambahkan secret `LLM_API_KEY` pada Worker `rinaflow-pos-api` di Cloudflare Dashboard (**Workers & Pages › rinaflow-pos-api › Settings › Variables and Secrets**) atau via Wrangler:
```bash
cd fullstack/worker
npx wrangler secret put LLM_API_KEY
```
