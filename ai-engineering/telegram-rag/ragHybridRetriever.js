/**
 * ragHybridRetriever.js [PERAN: AI ENGINEERING - STAGE 3, 4 & 5 PRODUCTION HYBRID RETRIEVER]
 * - Stage 3: Chunking & 60s TTL Index Cache (KB FAQ + Whitelisted Catalog)
 * - Stage 4: Hybrid Retrieval (Okapi BM25 + Char N-Gram Semantic Vector Cosine + Domain Expansion + RRF)
 * - Stage 5: Cross-Signal Reranker + Relevance Confidence Gate (Anti-Hallucination untuk barang tidak dijual)
 */

const fs = require('node:fs');
const path = require('node:path');
const { normalizeChatText } = require('../../data-science/telegram-nlp/textNormalizer');

const KB_PATH = path.resolve(__dirname, 'storeKnowledgeBase.json');
const INDEX_TTL_MS = 60 * 1000;
const RRF_K = 60;

// Ekspansi konsep domain UMKM Indonesia (Semantic Bridging)
const CONCEPT_EXPANSIONS = [
  { pattern: /\b(bahan\s*kue|bikin\s*kue|buat\s*kue|roti)\b/i, extra: 'tepung terigu gula pasir mentega margarin telur' },
  { pattern: /\b(minuman\s*hangat|seduh|ngopi|ngeteh)\b/i, extra: 'kopi teh celup susu kental manis gula' },
  { pattern: /\b(masak|goreng|dapur|sembako)\b/i, extra: 'minyak goreng beras gula kecap garam bumbu' },
  { pattern: /\b(cuci|mandi|bersih|sabun|laundry)\b/i, extra: 'sabun mandi deterjen rinso sunlight pewangi' },
  { pattern: /\b(cemilan|jajan|snack|ngemil)\b/i, extra: 'snack biskuit wafer keripik chiki' },
  { pattern: /\b(sarapan|mie|cepat\s*saji|laper)\b/i, extra: 'indomie mie instan telur sarden' },
];

const STOPWORDS = new Set([
  'yang', 'dan', 'atau', 'untuk', 'buat', 'dari', 'ada', 'gak', 'ga', 'tidak', 'apa', 'aja',
  'berapa', 'harga', 'stok', 'toko', 'rina', 'kak', 'pak', 'bu', 'dong', 'nih', 'ya', 'sih', 'deh',
  'kalau', 'kalo', 'beli', 'jual', 'mau', 'cari', 'punya', 'bisa', 'di', 'ke', 'ini', 'itu', 'nya',
]);

let cachedKb = null;
let cachedIndex = { signature: '', timestamp: 0, data: null };

function loadKnowledgeBase() {
  if (cachedKb) return cachedKb;
  try {
    cachedKb = JSON.parse(fs.readFileSync(KB_PATH, 'utf-8'));
  } catch (_) {
    cachedKb = [];
  }
  return cachedKb;
}

function expandDomainConcepts(text) {
  let out = String(text || '');
  for (const rule of CONCEPT_EXPANSIONS) {
    if (rule.pattern.test(out)) {
      out += ` ${rule.extra}`;
    }
  }
  return out;
}

function tokenizeClean(text) {
  return normalizeChatText(text)
    .split(/\s+/)
    .map((t) => t.replace(/[^a-z0-9]/g, ''))
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
}

function buildCharTrigramVec(text) {
  const clean = ` ${normalizeChatText(text).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()} `;
  const vec = new Map();
  if (clean.length < 3) return vec;
  for (let i = 0; i <= clean.length - 3; i++) {
    const tri = clean.slice(i, i + 3);
    vec.set(tri, (vec.get(tri) || 0) + 1);
  }
  let norm = 0;
  for (const v of vec.values()) norm += v * v;
  norm = Math.sqrt(norm) || 1;
  for (const [k, v] of vec.entries()) vec.set(k, v / norm);
  return vec;
}

function cosineSim(vecA, vecB) {
  if (!vecA.size || !vecB.size) return 0;
  let dot = 0;
  const [small, large] = vecA.size <= vecB.size ? [vecA, vecB] : [vecB, vecA];
  for (const [k, v] of small.entries()) {
    const lv = large.get(k);
    if (lv) dot += v * lv;
  }
  return dot;
}

function formatUomList(item) {
  return (item.uoms || [])
    .map((u) => `${u.uom}: Rp ${Number(u.sell_price || 0).toLocaleString('id-ID')}`)
    .join(' | ');
}

function getBaseUnitPrice(item) {
  const base = (item.uoms || []).find((u) => u.uom === item.base_uom) || (item.uoms || [])[0];
  return Number(base?.sell_price || 0);
}

function buildHybridIndex(safeCatalog) {
  const sig = `${safeCatalog.length}:${safeCatalog[0]?.id || ''}:${safeCatalog[safeCatalog.length - 1]?.id || ''}`;
  const now = Date.now();
  if (cachedIndex.data && cachedIndex.signature === sig && (now - cachedIndex.timestamp) < INDEX_TTL_MS) {
    return cachedIndex.data;
  }

  const kb = loadKnowledgeBase();
  const docs = [];

  for (const f of kb) {
    const rawText = `${f.title} ${(f.tags || []).join(' ')} ${f.content}`;
    const tokens = tokenizeClean(rawText);
    docs.push({
      kind: 'faq',
      id: f.id,
      doc: f,
      tokens,
      tf: countTf(tokens),
      len: tokens.length || 1,
      vec: buildCharTrigramVec(rawText),
      tags: f.tags || [],
    });
  }

  for (const it of safeCatalog) {
    const rawText = `${it.name} ${it.category} ${formatUomList(it)}`;
    const tokens = tokenizeClean(rawText);
    docs.push({
      kind: 'item',
      id: it.id,
      item: it,
      tokens,
      tf: countTf(tokens),
      len: tokens.length || 1,
      vec: buildCharTrigramVec(`${it.name} ${it.category}`),
    });
  }

  const df = new Map();
  let totalLen = 0;
  for (const d of docs) {
    totalLen += d.len;
    for (const tok of new Set(d.tokens)) {
      df.set(tok, (df.get(tok) || 0) + 1);
    }
  }
  const avgDl = totalLen / Math.max(1, docs.length);
  const idx = { docs, df, N: docs.length, avgDl };
  cachedIndex = { signature: sig, timestamp: now, data: idx };
  return idx;
}

function countTf(tokens) {
  const m = new Map();
  for (const t of tokens) m.set(t, (m.get(t) || 0) + 1);
  return m;
}

function bm25Score(queryTokens, docEntry, idx) {
  const k1 = 1.5;
  const b = 0.75;
  let score = 0;
  for (const qt of queryTokens) {
    // Exact or substring token match
    let freq = docEntry.tf.get(qt) || 0;
    let matchedTerm = qt;
    if (!freq && qt.length >= 4) {
      for (const [dt, f] of docEntry.tf.entries()) {
        if (dt.length >= 4 && (dt.includes(qt) || qt.includes(dt))) {
          freq += f * 0.7;
          matchedTerm = dt;
        }
      }
    }
    if (freq > 0) {
      const dfVal = idx.df.get(matchedTerm) || 1;
      const idf = Math.log(1 + (idx.N - dfVal + 0.5) / (dfVal + 0.5));
      const denom = freq + k1 * (1 - b + b * (docEntry.len / idx.avgDl));
      score += idf * ((freq * (k1 + 1)) / denom);
    }
  }
  return score;
}

function hybridRetrieveAndRerank(query, safeCatalog) {
  const idx = buildHybridIndex(safeCatalog);
  const expanded = expandDomainConcepts(query);
  const qTokens = tokenizeClean(expanded);
  const qNorm = normalizeChatText(query);
  const qVec = buildCharTrigramVec(expanded);

  const wantsCatalogOverview = /\b(jual\s*apa|ada\s*apa\s*aja|katalog|daftar\s*harga|list\s*barang|produk\s*apa)\b/i.test(qNorm);
  const wantsCheapest = /\b(termurah|paling murah|murah|hemat)\b/i.test(qNorm);
  const wantsMostExpensive = /\b(termahal|paling mahal|mahal)\b/i.test(qNorm);
  const wantsRecommended = /\b(rekomendasi|recommended|rekomen|rekom|best\s*seller|bestseller|terlaris|paling\s*laris|paling\s*laku|laris|favorit|populer|unggulan)\b/i.test(qNorm);
  const wantsReadyStock = /\b(stok banyak|ready|tersedia)\b/i.test(qNorm);

  // Sparse BM25 ranking
  const bm25Scored = idx.docs
    .map((d) => {
      let s = bm25Score(qTokens, d, idx);
      if (d.kind === 'faq' && d.tags.some((t) => !STOPWORDS.has(t) && new RegExp(`\\b${t}\\b`, 'i').test(qNorm))) s += 1.25;
      return { entry: d, bm25: s };
    })
    .sort((a, b) => b.bm25 - a.bm25);

  // Dense Vector Cosine ranking
  const vecScored = idx.docs
    .map((d) => ({ entry: d, vecSim: cosineSim(qVec, d.vec) }))
    .sort((a, b) => b.vecSim - a.vecSim);

  // Reciprocal Rank Fusion (RRF)
  const rrfMap = new Map();
  bm25Scored.forEach((r, rank) => {
    if (r.bm25 <= 0) return;
    const key = `${r.entry.kind}:${r.entry.id}`;
    rrfMap.set(key, { entry: r.entry, bm25: r.bm25, vecSim: 0, rrf: 1 / (RRF_K + rank + 1) });
  });
  vecScored.forEach((r, rank) => {
    if (r.vecSim < 0.12) return;
    const key = `${r.entry.kind}:${r.entry.id}`;
    const prev = rrfMap.get(key) || { entry: r.entry, bm25: 0, vecSim: 0, rrf: 0 };
    prev.vecSim = r.vecSim;
    prev.rrf += 1 / (RRF_K + rank + 1);
    rrfMap.set(key, prev);
  });

  const fused = Array.from(rrfMap.values()).sort((a, b) => b.rrf - a.rrf);

  const faqs = fused.filter((f) => f.entry.kind === 'faq' && (f.bm25 >= 1.5 || f.vecSim >= 0.34)).slice(0, 3).map((f) => f.entry.doc);
  let itemCandidates = fused.filter((f) => f.entry.kind === 'item');

  // Strict Relevance Gate untuk item
  let matchedItems = itemCandidates
    .filter((f) => f.bm25 >= 0.75 || f.vecSim >= 0.30)
    .slice(0, 5)
    .map((f) => f.entry.item);

  if (wantsCheapest) {
    const pool = matchedItems.length ? matchedItems : safeCatalog.filter((it) => it.stock > 0);
    matchedItems = [...pool].sort((a, b) => getBaseUnitPrice(a) - getBaseUnitPrice(b)).slice(0, 4);
  } else if (wantsMostExpensive) {
    const pool = matchedItems.length ? matchedItems : safeCatalog;
    matchedItems = [...pool].sort((a, b) => getBaseUnitPrice(b) - getBaseUnitPrice(a)).slice(0, 4);
  } else if (wantsRecommended) {
    const pool = matchedItems.length ? matchedItems : safeCatalog.filter((it) => it.stock > 0);
    matchedItems = [...pool]
      .sort((a, b) => (Number(b.sold_qty || 0) - Number(a.sold_qty || 0)) || (Number(b.stock || 0) - Number(a.stock || 0)))
      .slice(0, 5);
  } else if ((wantsReadyStock || wantsCatalogOverview) && matchedItems.length === 0) {
    matchedItems = [...safeCatalog].filter((it) => it.stock > 0).slice(0, 6);
  }

  // Confidence Gate: jika query menyebut kata benda spesifik tapi tidak ada FAQ & tidak ada item relevan -> tolak jujur
  const isPureGreeting = /^(h+a+l+o+|h+e+l+o+|h+a+i+|h+i+|ass?alamu|permisi|punten|selamat\s+(pagi|siang|sore|malam)|pagi|siang|sore|malam|terima\s*kasih|makasih)\b/i.test(qNorm);
  const isConversationalMeta =
    /\b(nanya|tanya|bertanya|ngobrol|bisa\s+bantu|kamu\s+bisa|bot\s+apa|siapa\s+kamu|fitur\s+apa|boleh\s+ga|boleh\s+gak|boleh\s+tidak)\b/i.test(qNorm) &&
    matchedItems.length === 0 &&
    !/\b(jam|buka|tutup|bayar|tunai|transfer|qris|tempo|retur|tukar|antar|kirim|alamat|lokasi)\b/i.test(qNorm);
  const confidenceGatePassed =
    isPureGreeting ||
    isConversationalMeta ||
    wantsCatalogOverview ||
    wantsCheapest ||
    wantsMostExpensive ||
    wantsRecommended ||
    wantsReadyStock ||
    faqs.length > 0 ||
    matchedItems.length > 0;

  return {
    faqs,
    items: matchedItems,
    wantsCatalogOverview,
    wantsCheapest,
    wantsMostExpensive,
    wantsRecommended,
    isPureGreeting,
    isConversationalMeta,
    confidenceGatePassed,
    indexSize: idx.N,
    topRrfScore: fused[0]?.rrf || 0,
  };
}

module.exports = {
  loadKnowledgeBase,
  formatUomList,
  hybridRetrieveAndRerank,
};
