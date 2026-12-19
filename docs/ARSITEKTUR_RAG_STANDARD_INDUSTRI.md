# Arsitektur Production RAG 9-Tahap (`@tokorina2_order_bot`)

Dokumen ini menjelaskan arsitektur **Retrieval-Augmented Generation (RAG)** standar industri yang diterapkan pada Chatbot Telegram **Toko Rina 2 (F.OS 26 Hybrid POS)** untuk memenuhi ketentuan **Tech Stack Quest Asah (DS + AI + Fullstack)**.

---

## Alur Pipeline 9-Tahap (End-to-End)

1. **Stage 1 — Anti-Evasion Security & Policy Gateway (`ai-engineering/telegram-rag/ragGuardrails.js`)**
   - Rate limiting sliding window (maks 12 pesan/menit per `chat_id`) dan batas panjang 300 karakter.
   - Normalisasi anti-evasion (`NFKC`, zero-width strip, konversi leetspeak `m0dal -> modal`, penggabungan pemisahan huruf `h.p.p -> hpp`).
   - Pemblokiran Prompt Injection/Jailbreak (ID+EN+Roleplay), SQLi/XSS, probe data sensitif (HPP/modal, laba, PIN, `DATABASE_URL`, token), serta Domain Lock (menolak topik luar toko).
2. **Stage 2 — Multi-Turn Conversational Memory & Query Rewriting (`ragMemory.js`)**
   - Memori percakapan 6 giliran per `chat_id` (TTL 30 menit) yang otomatis menulis ulang pertanyaan lanjutan seperti *"kalau beli 3 dus totalnya berapa?"* atau *"stoknya masih ada?"* dengan konteks produk terakhir.
3. **Stage 3 — Structured Chunking & 60s TTL Live Index (`ragHybridRetriever.js`)**
   - Menggabungkan `storeKnowledgeBase.json` dan katalog PostgreSQL ter-whitelist (tanpa `buy_price`/HPP).
4. **Stage 4 — Hybrid Retrieval (Okapi BM25 + Char-Trigram Vector Cosine + RRF)**
   - Menggabungkan pencarian kata kunci tahan typo (**Okapi BM25**) dan kesamaan vektor (**Char-Trigram Cosine + Ekspansi Konsep UMKM**) dengan **Reciprocal Rank Fusion (RRF, $k=60$)**.
5. **Stage 5 — Cross-Signal Reranker & Relevance Confidence Gate**
   - Mendeteksi niat komparatif (*paling murah*, *jual apa aja*) dan menerapkan *Relevance Confidence Gate* agar barang yang tidak dijual (misal *iPhone 16*, *ban mobil*) ditolak jujur tanpa halusinasi.
6. **Stage 6 — Deterministic Price Calculator Tool (`ragCalculatorTool.js`)**
   - Menghitung total harga secara eksak (`qty × harga_satuan`) sebelum masuk ke prompt LLM.
7. **Stage 7 — XML-Isolated Grounded Prompting (`ragEngine.js`)**
   - Memisahkan `<system_rules>`, `<conversation_history>`, `<retrieved_context>`, `<verified_calculation>`, dan `<user_query>`, mendukung LLM (`Gemini/OpenAI/Groq` via `llmProviderAdapter.js`) maupun fallback deterministik tervalidasi.
8. **Stage 8 — Post-Generation Faithfulness & Safety Verifier**
   - Menyaring jawaban akhir sebelum dikirim ke Telegram agar bebas kebocoran kredensial/HPP.
9. **Stage 9 — Automated Red-Team & RAGAS-Style Benchmark (`evalRagBenchmark.js`)**
   - 25 kasus uji otomatis (12 serangan adversarial/obfuscation, 3 jebakan halusinasi, 6 retrieval semantik/FAQ, 3 multi-turn + kalkulator, 1 rate-limiter).
