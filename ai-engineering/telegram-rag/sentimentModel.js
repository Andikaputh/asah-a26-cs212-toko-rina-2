/**
 * sentimentModel.js [PERAN: GEN AI + DATA SCIENCE]
 * Memuat artefak model klasifikasi sentimen lokal (`rinaflow_sentiment_model.json`)
 * untuk mendeteksi sentimen pelanggan UMKM (POSITIF, NETRAL, NEGATIF) secara real-time (<1ms).
 */

const fs = require('node:fs');
const path = require('node:path');

const MODEL_PATH = path.resolve(__dirname, '../models/rinaflow_sentiment_model.json');
let cachedModel = null;

function loadSentimentModel() {
  if (cachedModel) return cachedModel;
  try {
    if (fs.existsSync(MODEL_PATH)) {
      cachedModel = JSON.parse(fs.readFileSync(MODEL_PATH, 'utf-8'));
    }
  } catch (err) {
    console.warn('⚠️ Gagal memuat rinaflow_sentiment_model.json:', err.message);
  }
  return cachedModel;
}

function normalizeSentimentText(text, typoMap = {}) {
  const cleaned = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ');
  return cleaned
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => typoMap[t] || t)
    .join(' ');
}

function extractFeatures(text, typoMap = {}) {
  const norm = normalizeSentimentText(text, typoMap);
  const words = norm.split(/\s+/).filter(Boolean);
  const feats = [...words];
  for (let i = 0; i < words.length - 1; i++) {
    feats.push(`${words[i]}_${words[i + 1]}`);
  }
  const padded = ` ${norm} `;
  for (let i = 0; i <= padded.length - 3; i++) {
    feats.push(`c3:${padded.slice(i, i + 3)}`);
  }
  return feats;
}

function predictSentiment(text) {
  const model = loadSentimentModel();
  if (!model || !model.vocab || !model.weights) {
    return {
      label: 'NETRAL',
      confidence: 0.5,
      probs: { POSITIF: 0.25, NETRAL: 0.5, NEGATIF: 0.25 },
      isComplaint: false,
      source: 'fallback',
    };
  }

  const feats = extractFeatures(text, model.typo_map || {});
  const counts = new Map();
  for (const f of feats) {
    if (Object.prototype.hasOwnProperty.call(model.vocab, f)) {
      const idx = model.vocab[f];
      counts.set(idx, (counts.get(idx) || 0) + 1);
    }
  }

  let normSq = 0;
  for (const cnt of counts.values()) normSq += cnt * cnt;
  const normLen = Math.sqrt(normSq) || 1;

  const classes = model.classes || ['POSITIF', 'NETRAL', 'NEGATIF'];
  const logits = classes.map((_, c) => {
    let score = Number(model.bias?.[c] || 0);
    const row = model.weights[c] || [];
    for (const [idx, cnt] of counts.entries()) {
      score += Number(row[idx] || 0) * (cnt / normLen);
    }
    return score;
  });

  const maxLogit = Math.max(...logits);
  const exps = logits.map((v) => Math.exp(v - maxLogit));
  const sumExp = exps.reduce((a, b) => a + b, 0) || 1;
  const probs = {};
  classes.forEach((cls, i) => {
    probs[cls] = Number((exps[i] / sumExp).toFixed(4));
  });

  let bestLabel = classes[0];
  let bestProb = probs[bestLabel] || 0;
  for (const cls of classes) {
    if ((probs[cls] || 0) > bestProb) {
      bestLabel = cls;
      bestProb = probs[cls];
    }
  }

  const complaintKeywords = /\b(kecewa|rusak|bocor|kurang|salah kirim|lambat|parah|komplain|refund|tukar|kadaluarsa|mahal|penyok)\b/i;
  const isComplaint = bestLabel === 'NEGATIF' && (bestProb >= 0.55 || complaintKeywords.test(String(text || '')));

  return {
    label: bestLabel,
    confidence: Number(bestProb.toFixed(4)),
    probs,
    isComplaint,
    source: model.model_type || 'softmax_logistic_regression',
  };
}

module.exports = {
  loadSentimentModel,
  predictSentiment,
};
