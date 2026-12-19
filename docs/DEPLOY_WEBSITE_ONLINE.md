# Panduan Deploy Website Online (Cloudflare Pages + Hugging Face Spaces 16GB RAM + Supabase)

Aplikasi **F.OS 26 Hybrid (RinaFlow A26-CS212)** menggunakan arsitektur gratis terbaik tanpa batas kuota jam Render:
- **Database**: **Supabase (PostgreSQL)** — sudah terisi **48 item (106 satuan Multi-UOM)** + tabel `telegram_order_drafts` & `ai_interaction_logs`.
- **Backend + AI Serving (1 Container)**: **Hugging Face Spaces (Docker Free — 2 vCPU, 16 GB RAM)** menjalankan Express POS (`PORT 7860`) + FastAPI AI (`/ai/docs`) + Bot Telegram.
- **Frontend**: **Cloudflare Pages** — gratis tanpa batas *bandwidth*, *always-on*, dan cepat di Indonesia.

---

## 1. Deploy Backend + FastAPI AI ke Hugging Face Spaces (Gratis, 16 GB RAM)
1. Buka [huggingface.co/new-space](https://huggingface.co/new-space).
2. Isi nama Space (misal `rinaflow-pos`), pilih **Space SDK: Docker** → **Blank**, lalu klik **Create Space**.
3. Hubungkan / push repo GitHub `Andikaputh/asah-a26-cs212-toko-rina-2` (branch `main`) ke Space tersebut — `Dockerfile` & `start-hf.sh` otomatis terbaca.
4. Masuk ke **Settings › Variables and secrets** pada Space dan tambahkan **Secrets**:
   - `DATABASE_URL` = link PostgreSQL Supabase
   - `TELEGRAM_BOT_TOKEN` = token `@tokorina2_order_bot`
   - `LLM_API_KEY` = API key Gemini / Groq / OpenAI
   - `GEMINI_API_KEY` = API key Gemini (untuk FastAPI `/ai/docs`)
5. Setelah status Space **Running**, catat URL publiknya (misal `https://<username>-rinaflow-pos.hf.space`).
6. *(Opsional)* Pasang **UptimeRobot** gratis ping `https://<url-hf-space>/api/v1/health` tiap 12 jam agar Space tidak pernah *sleep* (idle timeout default HF 48 jam).

## 2. Deploy Frontend Vite ke Cloudflare Pages
- Project `rinaflow-pos-tokorina2` di Cloudflare Pages (`https://rinaflow-pos-tokorina2.pages.dev`) menyajikan `fullstack/frontend/dist`.
- Set Environment Variable / rebuild dengan `VITE_ONLINE_API_URL=https://<url-hf-space>/api`.

## 3. Verifikasi Endpoint Online
- `GET https://<url-hf-space>/api/v1/health`
- `GET https://<url-hf-space>/api/v1/market-radar/llm-status`
- `GET https://<url-hf-space>/api/v1/analytics/ai-overview`
- `GET https://<url-hf-space>/ai/docs` *(Swagger UI FastAPI)*
