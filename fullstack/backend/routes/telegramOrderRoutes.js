const express = require('express');
const Joi = require('joi');
const router = express.Router();
const db = require('../database/dbConnection');
const { validateBody } = require('../middleware/validateSchema');
const { recordAndBroadcastOrder } = require('../services/localSocketSync');
const {
  handleTelegramIncoming,
  listTelegramDrafts,
  getDraftById,
  updateDraftStatus,
  buildKasirOrderPayloadFromDraft,
  startTelegramBotPolling,
  stopTelegramBotPolling,
  getBotStatus,
} = require('../../../integration-fs-bridge/telegramOrderBridge');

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
