/**
 * llmProviderAdapter.js [PERAN: AI ENGINEERING - WADAH API LLM RADAR PASAR]
 * Adapter plug-and-play untuk menyambungkan API Key LLM dari tim AI Engineering
 * ke fitur Radar Harga & Peluang Pasar (AI #1).
 *
 * Mendukung provider:
 *  - gemini (default, Google Gemini REST API)
 *  - openai (OpenAI /v1/chat/completions)
 *  - groq   (Groq OpenAI-compatible endpoint)
 *  - custom (Base URL OpenAI-compatible kustom via LLM_BASE_URL)
 */

function resolveLlmConfig() {
  const provider = String(process.env.LLM_PROVIDER || 'gemini').trim().toLowerCase();
  const apiKey = String(
    process.env.LLM_API_KEY ||
    process.env.GEMINI_API_KEY ||
    process.env.OPENAI_API_KEY ||
    process.env.GROQ_API_KEY ||
    ''
  ).trim();

  let defaultModel = 'gemini-2.0-flash';
  if (provider === 'openai') defaultModel = 'gpt-4o-mini';
  else if (provider === 'groq') defaultModel = 'llama-3.3-70b-versatile';

  const model = String(process.env.LLM_MODEL || defaultModel).trim();
  const baseUrl = String(process.env.LLM_BASE_URL || '').trim().replace(/\/$/, '');

  return {
    provider,
    apiKey,
    model,
    baseUrl,
    configured: Boolean(apiKey),
  };
}

function getLlmConfigStatus() {
  const cfg = resolveLlmConfig();
  const masked = cfg.apiKey
    ? `${cfg.apiKey.slice(0, 4)}...${cfg.apiKey.slice(-4)}`
    : '';
  return {
    configured: cfg.configured,
    provider: cfg.provider,
    model: cfg.model,
    baseUrlConfigured: Boolean(cfg.baseUrl),
    apiKeyMasked: masked,
    status: cfg.configured ? 'READY' : 'AWAITING_API_KEY',
  };
}

function buildGroundedPrompt({ items = [], newsItems = [], opportunities = [], period = 'Hari Ini' }) {
  const itemLines = (items || [])
    .slice(0, 12)
    .map((it) => `- ${it.name} (Stok: ${it.stock ?? 0} ${it.base_uom || 'PCS'}, Beli: Rp ${Number(it.buy_price || 0).toLocaleString('id-ID')}, Jual: Rp ${Number(it.sell_price || 0).toLocaleString('id-ID')})`)
    .join('\n');

  const newsLines = (newsItems || [])
    .slice(0, 8)
    .map((n) => `- [${n.signal || 'INFO'}] ${n.title || n.headline || '-'} (${n.matchedItemName || n.commodity || 'Umum'})`)
    .join('\n');

  const oppLines = (opportunities || [])
    .slice(0, 6)
    .map((o) => `- ${o.name || o.title} (${o.category || 'UMKM'})`)
    .join('\n');

  return [
    'Anda adalah asisten AI analis harga dan stok toko sembako UMKM (Toko Rina 2).',
    'Jawab HANYA dalam format JSON valid tanpa markdown fence dengan struktur:',
    '{"market_summary":"ringkasan 2-3 kalimat","price_alerts":["maks 3 poin dampak harga ke stok toko"],"opportunity_tips":["maks 3 poin saran barang baru / restock"]}',
    'DILARANG mengarang angka di luar data berikut.',
    `Periode: ${period}`,
    `Sampel Stok Toko:\n${itemLines || '- Belum ada item'}`,
    `Berita Pasar Terkait:\n${newsLines || '- Belum ada berita live'}`,
    `Kandidat Peluang Item Baru:\n${oppLines || '- Tidak ada'}`,
  ].join('\n\n');
}

function parseJsonSafe(rawText) {
  const cleaned = String(rawText || '')
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch (_) {
    return {
      market_summary: cleaned,
      price_alerts: [],
      opportunity_tips: [],
    };
  }
}

async function analyzeMarketNewsWithLlm({ items = [], newsItems = [], opportunities = [], period = 'Hari Ini' } = {}) {
  const cfg = resolveLlmConfig();
  const fallbackSummary = `Terpantau ${items.length} produk toko dan ${newsItems.length} sinyal berita pasar (${opportunities.length} peluang item baru).`;

  if (!cfg.configured) {
    return {
      llmUsed: false,
      status: 'AWAITING_API_KEY',
      provider: cfg.provider,
      model: cfg.model,
      market_summary: fallbackSummary,
      price_alerts: [],
      opportunity_tips: [],
      note: 'Wadah API LLM siap. Isi LLM_API_KEY / GEMINI_API_KEY / OPENAI_API_KEY di fullstack/.env untuk mengaktifkan analisis AI live.',
    };
  }

  const prompt = buildGroundedPrompt({ items, newsItems, opportunities, period });

  try {
    let rawText = '';
    if (cfg.provider === 'gemini' && !cfg.baseUrl) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        signal: AbortSignal.timeout(15000),
      });
      if (!resp.ok) {
        throw new Error(`Gemini HTTP ${resp.status}`);
      }
      const data = await resp.json();
      rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } else {
      const endpointBase = cfg.baseUrl || (cfg.provider === 'groq' ? 'https://api.groq.com/openai/v1' : 'https://api.openai.com/v1');
      const resp = await fetch(`${endpointBase}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cfg.apiKey}`,
        },
        body: JSON.stringify({
          model: cfg.model,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.2,
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (!resp.ok) {
        throw new Error(`${cfg.provider.toUpperCase()} HTTP ${resp.status}`);
      }
      const data = await resp.json();
      rawText = data?.choices?.[0]?.message?.content || '';
    }

    const parsed = parseJsonSafe(rawText);
    return {
      llmUsed: true,
      status: 'OK',
      provider: cfg.provider,
      model: cfg.model,
      market_summary: parsed.market_summary || fallbackSummary,
      price_alerts: Array.isArray(parsed.price_alerts) ? parsed.price_alerts : [],
      opportunity_tips: Array.isArray(parsed.opportunity_tips) ? parsed.opportunity_tips : [],
    };
  } catch (err) {
    return {
      llmUsed: false,
      status: 'LLM_ERROR',
      provider: cfg.provider,
      model: cfg.model,
      market_summary: fallbackSummary,
      price_alerts: [],
      opportunity_tips: [],
      note: `Fallback aktif (${err.message}).`,
    };
  }
}

module.exports = {
  resolveLlmConfig,
  getLlmConfigStatus,
  analyzeMarketNewsWithLlm,
};
