const express = require('express');
const Joi = require('joi');
const router = express.Router();
const db = require('../database/dbConnection');
const { validateBody } = require('../middleware/validateSchema');
const { recordAndBroadcastOrder } = require('../services/localSocketSync');
const {
  handleTelegramIncoming,
  fetchLiveCatalog,
  listTelegramDrafts,
  getDraftById,
  updateDraftStatus,
  buildKasirOrderPayloadFromDraft,
  startTelegramBotPolling,
  stopTelegramBotPolling,
  getBotStatus,
} = require('../../../integration-fs-bridge/telegramOrderBridge');
const { checkRateLimit, inspectIncomingGuardrails } = require('../../../ai-engineering/telegram-rag/ragGuardrails');
const { loadKnowledgeBase, answerWithStoreRag } = require('../../../ai-engineering/telegram-rag/ragEngine');
const { getMlModelSummary } = require('../../../ai-engineering/telegram-rag/mlIntentModel');
const { getLlmConfigStatus } = require('../../../ai-engineering/market-intelligence/llmProviderAdapter');

// GET /api/telegram-orders
router.get('/', async (req, res) => {
  try {
    const status = req.query.status || 'ALL';
    const data = await listTelegramDrafts(db, { status });
    res.json({
      success: true,
      ...data,
      botStatus: getBotStatus(),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

const simulateSchema = Joi.object({
  chatId: Joi.alternatives().try(Joi.string().max(120), Joi.number()).default('sim-telegram-1'),
  senderName: Joi.string().trim().max(120).default('Pelanggan Telegram'),
  text: Joi.string().trim().min(1).max(1000).required(),
});

const configSchema = Joi.object({
  action: Joi.string().valid('start', 'stop').default('start'),
  token: Joi.string().allow('').max(300).default(''),
});

const ragQuerySchema = Joi.object({
  chatId: Joi.alternatives().try(Joi.string().max(120), Joi.number()).default('api-rag-test'),
  text: Joi.string().trim().min(1).max(1000).required(),
});

// POST /api/telegram-orders/rag-query (Uji langsung Hardened RAG + Guardrails)
router.post('/rag-query', validateBody(ragQuerySchema), async (req, res) => {
  try {
    const modeStatus = typeof db.getModeStatus === 'function' ? db.getModeStatus() : { mode: 'OFFLINE' };
    if (modeStatus.mode !== 'ONLINE') {
      return res.json({ success: true, enabled: false, mode: modeStatus.mode, message: 'RAG Chatbot hanya aktif pada Mode Online.' });
    }
    const { chatId, text } = req.body;
    const rateCheck = checkRateLimit(chatId);
    if (!rateCheck.allowed) {
      return res.json({ success: true, enabled: true, blocked: true, reason: rateCheck.reason, replyText: rateCheck.replyText });
    }
    const guardCheck = inspectIncomingGuardrails(text);
    if (guardCheck.blocked) {
      return res.json({ success: true, enabled: true, blocked: true, reason: guardCheck.reason, replyText: guardCheck.replyText });
    }
    const catalogItems = await fetchLiveCatalog(db);
    const ragRes = await answerWithStoreRag({ chatId, text, catalogItems });
    res.json({ success: true, enabled: true, blocked: false, ...ragRes });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/telegram-orders/rag-metrics
router.get('/rag-metrics', (req, res) => {
  const kb = loadKnowledgeBase();
  res.json({
    success: true,
    architecture: '9-stage-production-rag',
    stages: [
      '1. Anti-Evasion Security & Policy Gateway',
      '2. Multi-Turn Conversational Memory & Query Rewriting',
      '3. Structured Chunking & 60s TTL Live Index',
      '4. Hybrid Retrieval (Okapi BM25 + Char-Trigram Vector Cosine + RRF)',
      '5. Cross-Signal Reranker & Relevance Confidence Gate',
      '6. Deterministic Price Calculator Tool',
      '7. XML-Isolated Grounded Prompting',
      '8. Post-Generation Faithfulness & Safety Verifier',
      '9. Automated 25-Case Red-Team & RAGAS Benchmark',
    ],
    knowledgeBaseDocs: kb.length,
    mlModel: getMlModelSummary(),
    llm: getLlmConfigStatus(),
    botStatus: getBotStatus(),
  });
});

// POST /api/telegram-orders/simulate
router.post('/simulate', validateBody(simulateSchema), async (req, res) => {
  try {
    const { chatId, senderName, text } = req.body;
    const result = await handleTelegramIncoming({ db, chatId, senderName, text });
    res.json({ success: true, result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/telegram-orders/:id/approve
router.post('/:id/approve', async (req, res) => {
  try {
    const draft = await getDraftById(db, req.params.id);
    if (!draft) {
      return res.status(404).json({ success: false, message: 'Draft pesanan tidak ditemukan.' });
    }

    const updated = await updateDraftStatus(db, draft.id, 'APPROVED', req.body?.notes || 'Disetujui Pencatat ke Antrean Kasir');
    const pencatatName = req.body?.pencatatName || 'Pencatat (Telegram NLP)';
    const orderPayload = req.body?.orderPayload || buildKasirOrderPayloadFromDraft(updated || draft, pencatatName);

    if (req.body?.sendToKasir !== false) {
      recordAndBroadcastOrder(orderPayload);
    }

    res.json({ success: true, draft: updated, order: orderPayload });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/telegram-orders/:id/reject
router.post('/:id/reject', async (req, res) => {
  try {
    const draft = await getDraftById(db, req.params.id);
    if (!draft) {
      return res.status(404).json({ success: false, message: 'Draft pesanan tidak ditemukan.' });
    }
    const updated = await updateDraftStatus(db, draft.id, 'REJECTED', req.body?.notes || 'Ditolak oleh Pencatat');
    res.json({ success: true, draft: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/telegram-orders/config
router.get('/config', (req, res) => {
  res.json({ success: true, botStatus: getBotStatus() });
});

// POST /api/telegram-orders/config
router.post('/config', validateBody(configSchema), async (req, res) => {
  try {
    const { action, token } = req.body;
    if (action === 'stop') {
      return res.json(stopTelegramBotPolling());
    }
    const result = await startTelegramBotPolling(db, token);
    res.status(result.success ? 200 : 400).json(result);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
