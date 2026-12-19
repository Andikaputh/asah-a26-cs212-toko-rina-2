/**
 * marketRadarRoutes.js [PERAN: FULLSTACK BACKEND]
 * Route tipis di Fullstack yang memanggil jembatan integration-fs-bridge.
 */

const express = require('express');
const Joi = require('joi');
const router = express.Router();
const db = require('../database/dbConnection');
const { validateBody } = require('../middleware/validateSchema');
const { getMarketRadarForFullstack } = require('../../../integration-fs-bridge/fsMarketBridge');
const { getLlmConfigStatus, analyzeMarketNewsWithLlm } = require('../../../ai-engineering/market-intelligence/llmProviderAdapter');
const { logAiInteraction } = require('../services/aiLogService');

const aiSummarySchema = Joi.object({
  period: Joi.string().trim().max(80).default('Hari Ini'),
  total_omzet: Joi.number().min(0).default(0),
  total_transactions: Joi.number().integer().min(0).default(0),
  top_items: Joi.array().items(Joi.string().max(120)).max(20).default([]),
  news_headlines: Joi.array().items(Joi.string().max(300)).max(20).default([]),
});

router.get('/', async (req, res) => {
  try {
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const result = await getMarketRadarForFullstack(db, { forceRefresh });
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/llm-status', (req, res) => {
  res.json({
    success: true,
    llm: getLlmConfigStatus(),
  });
});

const llmAnalyzeSchema = Joi.object({
  period: Joi.string().trim().max(80).default('Hari Ini'),
  news_items: Joi.array().items(Joi.object()).max(30).optional(),
});

router.post('/llm-analyze', validateBody(llmAnalyzeSchema), async (req, res) => {
  try {
    const radar = await getMarketRadarForFullstack(db, { forceRefresh: false });
    if (!radar.enabled) {
      return res.json({
        success: true,
        enabled: false,
        mode: radar.mode,
        message: radar.message,
      });
    }
    const items = await new Promise((resolve) => {
      db.all('SELECT id, name, category, base_uom, stock, buy_price, sell_price FROM items LIMIT 30', [], (e, rows) => resolve(e ? [] : (rows || [])));
    });
    const startedAt = Date.now();
    const result = await analyzeMarketNewsWithLlm({
      items,
      newsItems: req.body.news_items || radar.news || [],
      opportunities: radar.opportunities || [],
      period: req.body.period || 'Hari Ini',
    });
    logAiInteraction(db, {
      service_type: 'market_radar_llm',
      channel: 'web_admin',
      user_identifier: 'admin',
      query_text: `Analisis Radar Pasar (${req.body.period || 'Hari Ini'})`,
      intent: 'market_intelligence',
      sentiment: 'NETRAL',
      sentiment_confidence: 1,
      response_preview: result.market_summary || result.note || '',
      model_source: result.model || result.provider || 'llm_adapter',
      latency_ms: Date.now() - startedAt,
      blocked: false,
    });
    res.json({
      success: true,
      llm: getLlmConfigStatus(),
      result,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/ai-summary', validateBody(aiSummarySchema), async (req, res) => {
  const payload = req.body;
  const aiBase = (process.env.AI_FASTAPI_URL || '').trim().replace(/\/$/, '');
  if (aiBase) {
    try {
      const resp = await fetch(`${aiBase}/api/v1/market-summary`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(5000),
      });
      if (resp.ok) {
        const data = await resp.json();
        return res.json({ success: true, via: 'fastapi', ...data });
      }
    } catch (_) {}
  }

  const llmCfg = getLlmConfigStatus();
  if (llmCfg.configured) {
    const llmRes = await analyzeMarketNewsWithLlm({
      items: (payload.top_items || []).map((name) => ({ name })),
      newsItems: (payload.news_headlines || []).map((title) => ({ title, signal: 'INFO' })),
      period: payload.period,
    });
    if (llmRes.llmUsed) {
      return res.json({
        success: true,
        via: `llm_adapter:${llmRes.provider}`,
        source: llmRes.model,
        summary: llmRes.market_summary,
        ...llmRes,
      });
    }
  }

  const fallbackText = `Ringkasan ${payload.period}: Total omzet tercatat Rp ${Math.round(payload.total_omzet).toLocaleString('id-ID')} dari ${payload.total_transactions} transaksi.`;
  res.json({
    success: true,
    via: 'express_fallback',
    source: 'grounded_fallback',
    summary: fallbackText,
    llmStatus: llmCfg,
  });
});

module.exports = router;
