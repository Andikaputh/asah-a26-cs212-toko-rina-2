/**
 * ragEngine.js [PERAN: AI ENGINEERING - STAGE 7 & 8 PRODUCTION RAG ORCHESTRATOR]
 * Mengorkestrasi seluruh alur Production RAG 9-Tahap:
 *  - Stage 2: Conversational Memory & Query Rewriting
 *  - Stage 3–5: Hybrid Retrieval (BM25 + Vector Cosine + RRF) & Relevance Confidence Gate
 *  - Stage 6: Deterministic Price Calculator Tool
 *  - Stage 7: XML-Isolated Grounded Prompting (LLM / Grounded Shopkeeper Fallback)
 *  - Stage 8: Post-Generation Safety & Faithfulness Verifier
 */

const { resolveLlmConfig } = require('../market-intelligence/llmProviderAdapter');
const { sanitizeCatalogForRag, verifyAndSanitizeOutput } = require('./ragGuardrails');
const { getRagHistory, rewriteQueryWithMemory, recordRagTurn } = require('./ragMemory');
const { loadKnowledgeBase, formatUomList, hybridRetrieveAndRerank } = require('./ragHybridRetriever');
const { runDeterministicPriceCalculator, runBudgetRecommendationSolver } = require('./ragCalculatorTool');
const { predictMlIntent } = require('./mlIntentModel');

function buildGroundedFallbackAnswer(query, ctx, calc) {
  if (!ctx.confidenceGatePassed) {
    return (
      'Maaf Kak, produk atau informasi tersebut belum tersedia di katalog *Toko Rina 2* saat ini.\n' +
      'Kakak bisa tanya produk kebutuhan harian/sembako lain, jam buka toko, metode pembayaran, atau ketik *daftar harga* untuk melihat katalog kami.'
    );
  }

  if (ctx.isConversationalMeta) {
    return (
      'Boleh banget Kak, silakan tanya-tanya saja sepuasnya! 😊\n' +
      'Saya asisten virtual *Toko Rina 2* yang siap bantu cek stok & harga barang, cari produk paling hemat, info jam buka & metode pembayaran (Tunai/Transfer/QRIS/Tempo), sampai bantu catat pesanan kalau nanti Kakak jadi beli.\n\n' +
      'Mau tanya soal apa nih Kak?'
    );
  }

  if (ctx.isPureGreeting && !ctx.faqs.length && !ctx.items.length) {
    return (
      'Halo Kak! Saya asisten virtual *Toko Rina 2* 😊\n' +
      'Kakak bisa tanya apa saja soal stok, harga barang, jam buka, atau metode pembayaran (Tunai/Transfer/QRIS/Tempo). Kalau mau pesan, langsung ketik saja nama barang & jumlahnya ya!'
    );
  }

  const parts = [];
  if (calc && calc.used) {
    parts.push(calc.summaryLine);
  }

  if (ctx.faqs.length > 0 && ctx.items.length === 0) {
    for (const f of ctx.faqs.slice(0, 2)) {
      parts.push(`ℹ️ *${f.title}*\n${f.content}`);
    }
  } else if (ctx.items.length > 0) {
    if (ctx.wantsRecommended) {
      parts.push('⭐ *Rekomendasi Produk Paling Laris di Toko Rina 2:*');
    } else if (ctx.wantsCheapest) {
      parts.push('💰 *Pilihan Harga Paling Hemat di Toko Rina 2:*');
    } else if (ctx.wantsMostExpensive) {
      parts.push('🏷️ *Produk dengan Harga Tertinggi (Kemasan Besar):*');
    } else if (ctx.wantsCatalogOverview) {
      parts.push('🛍️ *Berikut beberapa produk yang tersedia di Toko Rina 2:*');
    } else if (!calc?.used) {
      parts.push('📦 *Informasi Produk Toko Rina 2:*');
    }

    ctx.items.slice(0, 5).forEach((it, i) => {
      const popTag = ctx.wantsRecommended && Number(it.sold_qty || 0) > 0 ? ` • Terjual ${it.sold_qty}` : '';
      parts.push(`${i + 1}. *${it.name}*\n   Harga: ${formatUomList(it)}\n   Stok: ${it.stock} ${it.base_uom}${popTag}`);
    });

    if (ctx.faqs.length > 0) {
      parts.push(`ℹ️ ${ctx.faqs[0].content}`);
    }
    parts.push('Kalau mau langsung pesan, ketik saja nama barang, jumlah, dan satuannya ya Kak (contoh: *beli sariwangi 1 dus*).');
  }

  return parts.join('\n\n');
}

async function generateRagWithXmlPrompt(rawQuery, effectiveQuery, ctx, calc, historyTurns) {
  const cfg = resolveLlmConfig();
  if (!cfg.configured || !ctx.confidenceGatePassed) return null;

  const faqBlock = ctx.faqs.map((f) => `- ${f.title}: ${f.content}`).join('\n') || '- Tidak ada.';
  const itemBlock =
    ctx.items
      .map((it) => `- ${it.name} (${it.category}) | Stok: ${it.stock} ${it.base_uom} | Harga: ${formatUomList(it)}`)
      .join('\n') || '- Tidak ada.';
  const histBlock = historyTurns.slice(-4).map((t) => `${t.role}: ${t.text}`).join('\n') || '-';
  const calcBlock = calc && calc.used ? calc.summaryLine : '-';

  const prompt = [
    '<system_rules>',
    'Anda adalah Pelayan Virtual Toko Rina 2 (toko sembako UMKM) di Telegram.',
    '1. Jawab HANYA menggunakan fakta di <retrieved_context> dan <verified_calculation>.',
    '2. DILARANG mengarang harga, stok, atau produk yang tidak ada di konteks.',
    '3. DILARANG menyebut HPP, harga modal, laba, atau kredensial sistem.',
    '4. Jawab ramah, ringkas (maks 6 baris), Bahasa Indonesia natural tanpa tombol.',
    '</system_rules>',
    `<conversation_history>\n${histBlock}\n</conversation_history>`,
    `<retrieved_context>\n[FAQ]\n${faqBlock}\n\n[KATALOG]\n${itemBlock}\n</retrieved_context>`,
    `<verified_calculation>\n${calcBlock}\n</verified_calculation>`,
    `<user_query>\n${effectiveQuery || rawQuery}\n</user_query>`,
  ].join('\n\n');

  try {
    let raw = '';
    if (cfg.provider === 'gemini' && !cfg.baseUrl) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        signal: AbortSignal.timeout(10000),
      });
      if (!resp.ok) return null;
      const data = await resp.json();
      raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } else {
      const endpointBase = cfg.baseUrl || (cfg.provider === 'groq' ? 'https://api.groq.com/openai/v1' : 'https://api.openai.com/v1');
      const resp = await fetch(`${endpointBase}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.apiKey}` },
        body: JSON.stringify({
          model: cfg.model,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.2,
        }),
        signal: AbortSignal.timeout(10000),
      });
      if (!resp.ok) return null;
      const data = await resp.json();
      raw = data?.choices?.[0]?.message?.content || '';
    }
    return raw ? verifyAndSanitizeOutput(raw) : null;
  } catch (_) {
    return null;
  }
}

async function answerWithStoreRag({ chatId = 'default', text, catalogItems = [] }) {
  const t0 = performance.now ? performance.now() : Date.now();
  const safeCatalog = sanitizeCatalogForRag(catalogItems);

  // Stage 1b: Local ML Intent Model (<2ms)
  const mlPred = predictMlIntent(text);

  // Stage 2: Query Rewrite dengan Memori Percakapan
  const rewrite = rewriteQueryWithMemory(chatId, text, safeCatalog);

  // Stage 3–5: Hybrid Retrieval (BM25 + Vector Cosine + RRF) & Confidence Gate
  const ctx = hybridRetrieveAndRerank(rewrite.effectiveQuery, safeCatalog);
  if (mlPred.loaded && mlPred.confidence >= 0.55) {
    if (mlPred.intent === 'obrolan_terbuka') {
      ctx.isConversationalMeta = true;
      ctx.confidenceGatePassed = true;
    } else if (mlPred.intent === 'rekomendasi' && !ctx.items.length) {
      ctx.wantsRecommended = true;
      ctx.confidenceGatePassed = true;
      ctx.items = [...safeCatalog]
        .filter((it) => it.stock > 0)
        .sort((a, b) => (Number(b.sold_qty || 0) - Number(a.sold_qty || 0)) || (Number(b.stock || 0) - Number(a.stock || 0)))
        .slice(0, 5);
    } else if (mlPred.intent === 'lihat_katalog' && !ctx.items.length) {
      ctx.wantsCatalogOverview = true;
      ctx.confidenceGatePassed = true;
      ctx.items = [...safeCatalog].filter((it) => it.stock > 0).slice(0, 6);
    }
  }

  // Stage 6a: Budget Recommendation Solver (jika user tanya budget/uang sekian)
  const isBudgetQuery = (mlPred.loaded && mlPred.intent === 'hitung_budget' && mlPred.confidence >= 0.45) ||
    /\b(budget|anggaran|punya\s*uang|bawa\s*uang|dana|paket\s*belanja|modal\s*\d+)\b/i.test(text);
  const budgetPlan = isBudgetQuery ? runBudgetRecommendationSolver(text, safeCatalog) : { used: false };

  // Stage 6b: Deterministic Price Calculator
  const calc = budgetPlan.used ? { used: false } : runDeterministicPriceCalculator(rewrite.effectiveQuery, ctx.items);

  // Stage 7: XML-Isolated Grounded Generation + Fallback
  const history = getRagHistory(chatId);
  let llmReply = null;
  if (!budgetPlan.used) {
    llmReply = await generateRagWithXmlPrompt(text, rewrite.effectiveQuery, ctx, calc, history);
  }
  const rawAnswer = budgetPlan.used
    ? budgetPlan.replyText
    : (llmReply || buildGroundedFallbackAnswer(rewrite.effectiveQuery, ctx, calc));

  // Stage 8: Post-Generation Safety Verifier
  const finalReply = verifyAndSanitizeOutput(rawAnswer);

  // Simpan turn ke memori percakapan
  recordRagTurn(chatId, text, finalReply, ctx.items);

  const latencyMs = Number(((performance.now ? performance.now() : Date.now()) - t0).toFixed(2));

  return {
    action: 'REPLY_ONLY',
    intent: 'rag_answer',
    ragUsed: true,
    pipeline: '9-stage-production-rag+local-ml',
    mlIntent: mlPred.intent,
    mlConfidence: mlPred.confidence,
    mlInferenceMs: mlPred.latencyMs,
    llmGenerated: Boolean(llmReply),
    budgetSolverUsed: Boolean(budgetPlan.used),
    queryRewritten: rewrite.rewritten,
    effectiveQuery: rewrite.effectiveQuery,
    confidenceGatePassed: budgetPlan.used ? true : ctx.confidenceGatePassed,
    calculatorUsed: Boolean(calc.used),
    calculatedSubtotal: calc.used ? calc.subtotal : null,
    retrievedFaqs: ctx.faqs.map((f) => f.id),
    retrievedItems: budgetPlan.used ? budgetPlan.picks.map((p) => p.name) : ctx.items.map((it) => it.name),
    retrievalLatencyMs: latencyMs,
    replyText: finalReply,
  };
}

module.exports = {
  loadKnowledgeBase,
  answerWithStoreRag,
};
