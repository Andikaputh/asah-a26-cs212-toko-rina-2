# Panduan Migrasi & Deploy Website Online Publik (Gratis / Free Tier)

Aplikasi **F.OS 26 Hybrid (RinaFlow A26-CS212)** sudah siap dipublikasikan menjadi Website Online yang bisa diakses dari browser laptop maupun HP, menggunakan **Supabase (PostgreSQL)** + **Render (Backend Express & AI FastAPI)** + **Cloudflare Pages (Frontend Vite)**.

## 1. Database Cloud (Supabase — Sudah Siap)
- Database PostgreSQL Supabase Anda sudah terisi **48 item (106 satuan Multi-UOM)** beserta skema fondasi (`uuid`, `store_id`, `row_version`, `telegram_order_drafts`, `ai_interaction_logs`).
- Simpan connection string `DATABASE_URL`:
  `postgresql://postgres.<ref>:<password>@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres`

## 2. Deploy Backend Express & FastAPI AI ke Render.com (Gratis)
1. Buka [Render Dashboard](https://dashboard.render.com) → **New +** → **Blueprint** → pilih repo GitHub `Andikaputh/asah-a26-cs212-toko-rina-2` (branch `main`, otomatis membaca `render.yaml`).
2. Masukkan Environment Variables yang diminta:
   - Pada `rinaflow-pos-api`: isi `DATABASE_URL` (link Supabase), `LLM_API_KEY` (dari rekan tim AI), dan opsional `TELEGRAM_BOT_TOKEN`.
   - Pada `rinaflow-ai-service`: isi `GEMINI_API_KEY` (dari rekan tim AI).
3. Setelah deploy selesai, catat URL publik backend (misal `https://rinaflow-pos-api.onrender.com`) dan Swagger AI (`https://rinaflow-ai-service.onrender.com/docs`).
4. **Tip Anti-Sleep Gratis (UptimeRobot)**: Buat monitor HTTP(S) gratis di [UptimeRobot](https://uptimerobot.com) untuk ping `https://rinaflow-pos-api.onrender.com/api/v1/health` setiap 10 menit agar Render Free Tier & Bot Telegram tetap aktif tanpa *sleep*.

## 3. Deploy Frontend Vite ke Cloudflare Pages (Rekomendasi Utama — Gratis & Unlimited Bandwidth)
1. Buka [Cloudflare Dashboard](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Pilih repo `Andikaputh/asah-a26-cs212-toko-rina-2` dan isi konfigurasi berikut:
   - **Production branch**: `main`
   - **Framework preset**: `Vite`
   - **Root directory (Path)**: `fullstack/frontend`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
3. Buka **Environment variables (Production)** dan tambahkan:
   - `VITE_ONLINE_API_URL` = `https://rinaflow-pos-api.onrender.com/api` *(sesuaikan dengan URL Render kamu)*
4. Klik **Save and Deploy**. File `public/_redirects` sudah otomatis menangani routing SPA tanpa error 404. *(Alternatif lain: Vercel / Netlify juga didukung penuh via `vercel.json` dan `netlify.toml`.)*

## 4. Verifikasi Deploy Online — Main & Side Quest 100%
Setelah backend Render dan frontend Cloudflare Pages aktif, pastikan 4 endpoint berikut merespons `200 OK`:
- `GET https://<render-api>/api/v1/health`
- `GET https://<render-api>/api/v1/market-radar/llm-status`
- `GET https://<render-api>/api/v1/analytics/ai-overview`
- `GET https://<render-ai>/docs`
