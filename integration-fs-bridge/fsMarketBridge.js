/**
 * fsMarketBridge.js [JEMBATAN 2: (DS + AI) <-> FULLSTACK]
 * Menghubungkan pipeline DS+AI dengan database Fullstack (SQLite/PostgreSQL),
 * menerapkan guard Mode Online, serta cache 15 menit agar tampilan tetap responsif.
 */

const { runMarketRadarPipeline } = require('../integration-ds-ai/marketPipeline');
const { getLlmConfigStatus, analyzeMarketNewsWithLlm } = require('../ai-engineering/market-intelligence/llmProviderAdapter');

const CACHE_TTL_MS = 15 * 60 * 1000;
let radarCache = {
  engine: null,
  timestamp: 0,
  payload: null,
};

function dbAllAsync(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
}

async function getMarketRadarForFullstack(db, { forceRefresh = false } = {}) {
  const modeStatus = typeof db.getModeStatus === 'function'
    ? db.getModeStatus()
    : { mode: 'OFFLINE', engine: 'sqlite' };

  // Tab Radar Pasar hanya aktif ketika toko menggunakan Mode Online
  if (modeStatus.mode !== 'ONLINE') {
    return {
      enabled: false,
      mode: modeStatus.mode,
      engine: modeStatus.engine,
      message: 'Radar Harga & Peluang Pasar hanya aktif pada Mode Online.',
    };
  }

  const now = Date.now();
  if (
    !forceRefresh &&
    radarCache.payload &&
    radarCache.engine === modeStatus.engine &&
    (now - radarCache.timestamp) < CACHE_TTL_MS
  ) {
    return {
      ...radarCache.payload,
      cached: true,
    };
  }

  const items = await dbAllAsync(db, 'SELECT id, name, category, base_uom, stock, min_stock, buy_price, sell_price FROM items');
  const uoms = await dbAllAsync(db, 'SELECT item_id, uom_code AS code, conversion_rate AS conversion, price, barcode, buy_price FROM item_uoms ORDER BY conversion_rate DESC');
  const uomMap = new Map();
  for (const u of uoms) {
    if (!uomMap.has(u.item_id)) uomMap.set(u.item_id, []);
    uomMap.get(u.item_id).push(u);
  }
  const itemsWithUoms = items.map((it) => ({ ...it, uoms: uomMap.get(it.id) || [] }));
  const transactions = await dbAllAsync(db, 'SELECT id, grand_total, created_at FROM transactions ORDER BY created_at DESC LIMIT 100');

  const pipelineResult = await runMarketRadarPipeline({ items: itemsWithUoms, transactions });
  const llmStatus = getLlmConfigStatus();
  let llmInsight = null;
  if (llmStatus.configured) {
    llmInsight = await analyzeMarketNewsWithLlm({
      items: itemsWithUoms,
      newsItems: pipelineResult.news || [],
      opportunities: pipelineResult.opportunities || [],
      period: 'Hari Ini',
    });
  }

  const fullPayload = {
    enabled: true,
    mode: modeStatus.mode,
    engine: modeStatus.engine,
    cached: false,
    bridge: 'integration-fs-bridge/fsMarketBridge',
    llmStatus,
    llmInsight,
    ...pipelineResult,
  };

  radarCache = {
    engine: modeStatus.engine,
    timestamp: now,
    payload: fullPayload,
  };

  return fullPayload;
}

module.exports = {
  getMarketRadarForFullstack,
};
