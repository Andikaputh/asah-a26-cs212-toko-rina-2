/**
 * mlIntentModel.js [PERAN: AI ENGINEERING - INFERENSI MODEL ML LOKAL (< 2 ms)]
 * Memuat bobot model terlatih `ai-engineering/models/rinaflow_intent_model.json`
 * (Multinomial Logistic Regression / Softmax + Hybrid Word 1-2 gram & Char 3-4 gram TF-IDF)
 * dan menjalankan inferensi 100% lokal tanpa memanggil API eksternal.
 */

const fs = require('node:fs');
const path = require('node:path');

const MODEL_PATH = path.resolve(__dirname, '../models/rinaflow_intent_model.json');
let loadedModel = null;

function getMlModel() {
  if (loadedModel) return loadedModel;
  try {
    loadedModel = JSON.parse(fs.readFileSync(MODEL_PATH, 'utf-8'));
  } catch (_) {
    loadedModel = null;
  }
  return loadedModel;
}

function extractFeatures(text) {
  const clean = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s?]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const feats = [];
  const words = clean ? clean.split(' ') : [];
  for (const w of words) {
    if (w.length >= 1) feats.push(`w:${w}`);
  }
  for (let i = 0; i < words.length - 1; i++) {
    feats.push(`w2:${words[i]}_${words[i + 1]}`);
  }

  const padded = ` ${clean} `;
  for (const n of [3, 4]) {
    for (let i = 0; i <= padded.length - n; i++) {
      feats.push(`c${n}:${padded.slice(i, i + n)}`);
    }
  }
  return feats;
}

function softmax(logits) {
  const m = Math.max(...logits);
  const exps = logits.map((z) => Math.exp(z - m));
  const sum = exps.reduce((a, b) => a + b, 0) || 1;
  return exps.map((e) => e / sum);
}

function predictMlIntent(text) {
  const t0 = performance.now ? performance.now() : Date.now();
  const model = getMlModel();
  if (!model || !model.vocab || !model.weights) {
    return {
      loaded: false,
      intent: 'lainnya',
      confidence: 0,
      top3: [],
      latencyMs: 0,
    };
  }

  const tf = new Map();
  for (const f of extractFeatures(text)) {
    tf.set(f, (tf.get(f) || 0) + 1);
  }

  const vec = [];
  let normSq = 0;
  for (const [feat, count] of tf.entries()) {
    const idx = model.vocab[feat];
    if (idx !== undefined) {
      const val = (1.0 + Math.log(count)) * model.idf[idx];
      vec.push([idx, val]);
      normSq += val * val;
    }
  }

  if (normSq > 0) {
    const invNorm = 1.0 / Math.sqrt(normSq);
    for (let i = 0; i < vec.length; i++) {
      vec[i][1] *= invNorm;
    }
  }

  const numClasses = model.classes.length;
  const logits = new Array(numClasses);
  for (let c = 0; c < numClasses; c++) {
    let z = model.bias[c] || 0;
    const rowW = model.weights[c];
    for (let i = 0; i < vec.length; i++) {
      z += rowW[vec[i][0]] * vec[i][1];
    }
    logits[c] = z;
  }

  const probs = softmax(logits);
  const ranked = model.classes
    .map((cname, idx) => ({ intent: cname, prob: Number(probs[idx].toFixed(4)) }))
    .sort((a, b) => b.prob - a.prob);

  const latencyMs = Number(((performance.now ? performance.now() : Date.now()) - t0).toFixed(2));
  return {
    loaded: true,
    intent: ranked[0].intent,
    confidence: ranked[0].prob,
    top3: ranked.slice(0, 3),
    latencyMs,
  };
}

function getMlModelSummary() {
  const m = getMlModel();
  if (!m) return { loaded: false };
  return {
    loaded: true,
    modelName: m.model_name,
    algorithm: m.algorithm,
    classesCount: m.classes?.length || 0,
    classes: m.classes || [],
    vocabSize: m.vocab_size,
    datasetSize: m.dataset_size,
    testAccuracy: m.metrics?.test_accuracy,
    macroF1: m.metrics?.macro_f1,
    trainedAt: m.trained_at,
  };
}

module.exports = {
  predictMlIntent,
  getMlModelSummary,
};
