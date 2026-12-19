# Panduan Migrasi & Deploy Website Online Publik (Gratis / Free Tier)

Aplikasi **F.OS 26 Hybrid (RinaFlow A26-CS212)** sudah siap dipublikasikan menjadi Website Online yang bisa diakses dari browser laptop maupun HP, menggunakan **Supabase (PostgreSQL)** + **Render (Backend Express & AI FastAPI)** + **Vercel/Netlify (Frontend Vite)**.

## 1. Database Cloud (Supabase — Sudah Siap)
- Database PostgreSQL Supabase Anda sudah terisi **48 item (106 satuan Multi-UOM)** beserta skema fondasi (`uuid`, `store_id`, `row_version`, `telegram_order_drafts`).
- Pastikan Anda menyimpan connection string `DATABASE_URL`:
  `postgresql://postgres.<ref>:<password>@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres`

## 2. Deploy Backend Express & FastAPI AI ke Render.com (Gratis)
1. Push repository `Hybrid_POS/asah-a26-cs212-toko-rina-2` ke GitHub.
2. Buka [Render Dashboard](https://dashboard.render.com) → **New +** → **Blueprint** → pilih repo GitHub Anda (otomatis membaca `render.yaml`).
3. Masukkan Environment Variables yang diminta:
   - Pada `rinaflow-pos-api`: isi `DATABASE_URL` (link Supabase), `LLM_API_KEY` (dari rekan tim AI), dan opsional `TELEGRAM_BOT_TOKEN`.
   - Pada `rinaflow-ai-service`: isi `GEMINI_API_KEY` (dari rekan tim AI).
4. Setelah deploy selesai, catat URL publik backend (misal `https://rinaflow-pos-api.onrender.com`) dan Swagger AI (`https://rinaflow-ai-service.onrender.com/docs`).

## 3. Deploy Frontend Vite ke Vercel atau Netlify (Gratis)
1. Buka [Vercel](https://vercel.com) atau [Netlify](https://app.netlify.com) → **Import Git Repository**.
2. Set **Root Directory** ke `fullstack/frontend` (konfigurasi `vercel.json` dan `netlify.toml` sudah otomatis terbaca).
3. Tambahkan Environment Variable:
   - `VITE_ONLINE_API_URL` = `https://rinaflow-pos-api.onrender.com/api`
4. Klik **Deploy**. Website POS Online Anda siap diakses publik dari browser laptop maupun HP!

## 4. Verifikasi Deploy Online — Main Quest 100%
Setelah backend Render dan frontend Vercel/Netlify aktif, pastikan 4 endpoint berikut merespons normal:
- `GET https://<render-api>/api/health`
- `GET https://<render-api>/api/market-radar/llm-status`
- `GET https://<render-api>/api/telegram-orders/rag-metrics`
- `GET https://<render-ai>/docs`
