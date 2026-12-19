/**
 * [JEMBATAN 2: (DS + AI) <-> FULLSTACK (SQLite / PostgreSQL + Telegram Bot)]
 * - Hanya aktif saat Mode Online (PostgreSQL). Di Mode Offline, Tab 3 & Bot nonaktif.
 * - Menyimpan draft pesanan tervalidasi ke tabel `telegram_order_drafts` (SQLite & PostgreSQL).
 * - Mendukung Bot Telegram live (long-polling getUpdates + sendMessage) maupun Simulator Chat.
 */

const crypto = require('node:crypto');
const { processTelegramChat } = require('../integration-ds-ai/telegram-nlp/telegramNlpPipeline');
const { checkRateLimit, inspectIncomingGuardrails } = require('../ai-engineering/telegram-rag/ragGuardrails');
const { answerWithStoreRag } = require('../ai-engineering/telegram-rag/ragEngine');
const { predictSentiment } = require('../ai-engineering/telegram-rag/sentimentModel');
const { logAiInteraction } = require('../fullstack/backend/services/aiLogService');

function dbAllAsync(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows || [])));
  });
}

function dbGetAsync(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => (err ? reject(err) : resolve(row || null)));
  });
}

function dbRunAsync(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ lastID: this?.lastID, changes: this?.changes });
    });
  });
}

let tableEnsuredEngine = null;

async function ensureTelegramDraftTable(db) {
  const modeStatus = typeof db.getModeStatus === 'function' ? db.getModeStatus() : { mode: 'OFFLINE', engine: 'sqlite' };
  if (tableEnsuredEngine === modeStatus.engine) return;

  if (modeStatus.engine === 'postgresql') {
    await dbRunAsync(
      db,
      `CREATE TABLE IF NOT EXISTS telegram_order_drafts (
        id SERIAL PRIMARY KEY,
        uuid TEXT UNIQUE,
        store_id TEXT,
        telegram_chat_id TEXT,
        telegram_username TEXT,
        customer_name TEXT,
        price_tier TEXT DEFAULT 'Eceran',
        payment_method TEXT DEFAULT 'Tunai',
        raw_chat TEXT,
        parsed_items_json TEXT,
        total_estimate INTEGER DEFAULT 0,
        nlp_confidence REAL DEFAULT 0,
        status TEXT DEFAULT 'PENDING',
        notes TEXT DEFAULT '',
        created_at TEXT,
        updated_at TEXT,
        deleted_at TEXT,
        row_version INTEGER DEFAULT 1
      )`
    );
    await dbRunAsync(db, `ALTER TABLE telegram_order_drafts ADD COLUMN IF NOT EXISTS price_tier TEXT DEFAULT 'Eceran'`);
    await dbRunAsync(db, `ALTER TABLE telegram_order_drafts ADD COLUMN IF NOT EXISTS payment_method TEXT DEFAULT 'Tunai'`);
  } else {
    await dbRunAsync(
      db,
      `CREATE TABLE IF NOT EXISTS telegram_order_drafts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        uuid TEXT UNIQUE,
        store_id TEXT,
        telegram_chat_id TEXT,
        telegram_username TEXT,
        customer_name TEXT,
        price_tier TEXT DEFAULT 'Eceran',
        payment_method TEXT DEFAULT 'Tunai',
        raw_chat TEXT,
        parsed_items_json TEXT,
        total_estimate INTEGER DEFAULT 0,
        nlp_confidence REAL DEFAULT 0,
        status TEXT DEFAULT 'PENDING',
        notes TEXT DEFAULT '',
        created_at TEXT,
        updated_at TEXT,
        deleted_at TEXT,
        row_version INTEGER DEFAULT 1
      )`
    );
    try { await dbRunAsync(db, `ALTER TABLE telegram_order_drafts ADD COLUMN price_tier TEXT DEFAULT 'Eceran'`); } catch (_) {}
    try { await dbRunAsync(db, `ALTER TABLE telegram_order_drafts ADD COLUMN payment_method TEXT DEFAULT 'Tunai'`); } catch (_) {}
  }
  tableEnsuredEngine = modeStatus.engine;
}

async function fetchLiveCatalog(db) {
  const items = await dbAllAsync(
    db,
    'SELECT id, barcode, name, category, base_uom, stock, sell_price FROM items ORDER BY name ASC'
  );
  const uoms = await dbAllAsync(
    db,
    'SELECT item_id, uom_code, conversion_rate, price, barcode FROM item_uoms ORDER BY conversion_rate DESC'
  );
  const soldMap = new Map();
  try {
    const soldRows = await dbAllAsync(
      db,
      'SELECT item_id, COALESCE(SUM(qty), 0) AS sold_qty FROM transaction_items GROUP BY item_id'
    );
    for (const s of soldRows) {
      soldMap.set(s.item_id, Number(s.sold_qty || 0));
    }
  } catch (_) {}
  const uomMap = new Map();
  for (const u of uoms) {
    if (!uomMap.has(u.item_id)) uomMap.set(u.item_id, []);
    uomMap.get(u.item_id).push({
      uom: String(u.uom_code || '').toUpperCase(),
      conversion: Number(u.conversion_rate || 1),
      sell_price: Number(u.price || 0),
      barcode: u.barcode || '',
    });
  }
  return items.map((it) => {
    const list = uomMap.get(it.id) || [];
    if (!list.length) {
      list.push({
        uom: String(it.base_uom || 'PCS').toUpperCase(),
        conversion: 1,
        sell_price: Number(it.sell_price || 0),
        barcode: it.barcode || '',
      });
    }
    return {
      ...it,
      sold_qty: soldMap.get(it.id) || 0,
      uoms: list,
    };
  });
}

async function queryFastApiIntent(text, senderName) {
  const aiBase = (process.env.AI_FASTAPI_URL || '').trim().replace(/\/$/, '');
  if (!aiBase) return null;
  try {
    const resp = await fetch(`${aiBase}/api/v1/predict-intent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, sender_name: senderName }),
      signal: AbortSignal.timeout(4000),
    });
    if (!resp.ok) return null;
    return await resp.json();
  } catch (_) {
    return null;
  }
}

async function handleTelegramIncoming({ db, chatId, senderName, text }) {
  const modeStatus = typeof db.getModeStatus === 'function' ? db.getModeStatus() : { mode: 'OFFLINE', engine: 'sqlite' };
  if (modeStatus.mode !== 'ONLINE') {
    return {
      enabled: false,
      mode: modeStatus.mode,
      action: 'DISABLED_OFFLINE',
      replyText: 'Antrean Bot Telegram hanya aktif saat toko berjalan di Mode Online.',
    };
  }

  const startedAt = Date.now();
  const sentiment = predictSentiment(text);

  const rateCheck = checkRateLimit(chatId);
  if (!rateCheck.allowed) {
    logAiInteraction(db, {
      service_type: 'telegram_rag',
      channel: 'telegram',
      user_identifier: senderName || chatId,
      query_text: text,
      intent: 'rate_limited',
      sentiment: sentiment.label,
      sentiment_confidence: sentiment.confidence,
      response_preview: rateCheck.replyText,
      model_source: 'guardrail_rate_limit',
      latency_ms: Date.now() - startedAt,
      blocked: true,
    });
    return {
      enabled: true,
      mode: modeStatus.mode,
      engine: modeStatus.engine,
      action: 'GUARDRAIL_BLOCKED',
      blocked: true,
      sentiment,
      reason: rateCheck.reason,
      replyText: rateCheck.replyText,
    };
  }

  const guardCheck = inspectIncomingGuardrails(text);
  if (guardCheck.blocked) {
    logAiInteraction(db, {
      service_type: 'telegram_rag',
      channel: 'telegram',
      user_identifier: senderName || chatId,
      query_text: text,
      intent: 'guardrail_blocked',
      sentiment: sentiment.label,
      sentiment_confidence: sentiment.confidence,
      response_preview: guardCheck.replyText,
      model_source: 'guardrail_security',
      latency_ms: Date.now() - startedAt,
      blocked: true,
    });
    return {
      enabled: true,
      mode: modeStatus.mode,
      engine: modeStatus.engine,
      action: 'GUARDRAIL_BLOCKED',
      blocked: true,
      sentiment,
      reason: guardCheck.reason,
      replyText: guardCheck.replyText,
    };
  }

  const fastApiRes = await queryFastApiIntent(text, senderName);
  if (fastApiRes && fastApiRes.out_of_context) {
    logAiInteraction(db, {
      service_type: 'telegram_rag',
      channel: 'telegram',
      user_identifier: senderName || chatId,
      query_text: text,
      intent: 'out_of_context',
      sentiment: sentiment.label,
      sentiment_confidence: sentiment.confidence,
      response_preview: fastApiRes.reply_suggestion,
      model_source: 'fastapi_guardrail',
      latency_ms: Date.now() - startedAt,
      blocked: true,
    });
    return {
      enabled: true,
      mode: modeStatus.mode,
      engine: modeStatus.engine,
      action: 'OUT_OF_CONTEXT',
      intent: 'out_of_context',
      blocked: true,
      sentiment,
      fastApiUsed: true,
      replyText: fastApiRes.reply_suggestion,
    };
  }

  await ensureTelegramDraftTable(db);
  const catalogItems = await fetchLiveCatalog(db);
  let nlpResult = processTelegramChat({ chatId, senderName, text, catalogItems });

  const isMenuCmd = /^(\/start|CMD_|menu|h+a+l+o+|h+e+l+o+|h+a+i+|ass?alamu|permisi|katalog|daftar harga|list harga)/i.test(String(text || '').trim());
  if (
    !isMenuCmd &&
    nlpResult.intent !== 'salam' &&
    nlpResult.intent !== 'terima_kasih' &&
    nlpResult.action === 'REPLY_ONLY' &&
    (nlpResult.intent === 'lainnya' || nlpResult.intent === 'tanya_barang')
  ) {
    const ragRes = await answerWithStoreRag({ chatId, text, catalogItems });
    nlpResult = { ...nlpResult, ...ragRes };
  }

  nlpResult.fastApiUsed = Boolean(fastApiRes);
  nlpResult.sentiment = sentiment;

  if (sentiment.label === 'NEGATIF' && sentiment.isComplaint && nlpResult.action !== 'CREATE_DRAFT') {
    nlpResult.replyText = `${nlpResult.replyText || ''}\n\n🙏 Mohon maaf atas ketidaknyamanan yang Kakak alami. Keluhan ini sudah kami tandai prioritas untuk diteruskan langsung ke Pemilik Toko Rina 2 agar segera ditindaklanjuti.`.trim();
  }

  logAiInteraction(db, {
    service_type: nlpResult.action === 'CREATE_DRAFT' ? 'telegram_order_nlp' : 'telegram_rag',
    channel: 'telegram',
    user_identifier: senderName || chatId,
    query_text: text,
    intent: nlpResult.intent || nlpResult.action || '',
    sentiment: sentiment.label,
    sentiment_confidence: sentiment.confidence,
    response_preview: nlpResult.replyText || '',
    model_source: nlpResult.ragUsed ? 'hybrid_rag_v2' : 'nlp_pipeline_v2',
    latency_ms: Date.now() - startedAt,
    blocked: Boolean(nlpResult.blocked),
  });

  if (nlpResult.action === 'CREATE_DRAFT' && nlpResult.draft) {
    const d = nlpResult.draft;
    const nowIso = new Date().toISOString();
    const uuid = crypto.randomUUID();
    let storeId = 'default-store';
    try {
      const meta = await dbGetAsync(db, "SELECT value FROM app_metadata WHERE key = 'store_id'");
      if (meta?.value) storeId = meta.value;
    } catch (_) {}

    await dbRunAsync(
      db,
      `INSERT INTO telegram_order_drafts
        (uuid, store_id, telegram_chat_id, telegram_username, customer_name, price_tier, payment_method, raw_chat, parsed_items_json, total_estimate, nlp_confidence, status, notes, created_at, updated_at, row_version)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', '', ?, ?, 1)`,
      [
        uuid,
        storeId,
        String(d.telegram_chat_id || chatId || ''),
        String(d.telegram_username || senderName || 'Pelanggan'),
        String(d.customer_name || 'Pelanggan Telegram'),
        String(d.price_tier || 'Eceran'),
        String(d.payment_method || 'Tunai'),
        String(d.raw_chat || text || ''),
        JSON.stringify(d.parsed_items || []),
        Math.round(Number(d.total_estimate) || 0),
        Number(d.nlp_confidence || 0.85),
        nowIso,
        nowIso,
      ]
    );

    const inserted = await dbGetAsync(db, 'SELECT * FROM telegram_order_drafts WHERE uuid = ?', [uuid]);
    return {
      enabled: true,
      mode: modeStatus.mode,
      engine: modeStatus.engine,
      ...nlpResult,
      savedDraft: inserted ? formatDraftRow(inserted) : null,
    };
  }

  return {
    enabled: true,
    mode: modeStatus.mode,
    engine: modeStatus.engine,
    ...nlpResult,
  };
}

function formatDraftRow(row) {
  let items = [];
  try {
    items = JSON.parse(row.parsed_items_json || '[]');
  } catch (_) {}
  return {
    id: row.id,
    uuid: row.uuid,
    telegram_chat_id: row.telegram_chat_id,
    telegram_username: row.telegram_username,
    customer_name: row.customer_name,
    price_tier: row.price_tier || 'Eceran',
    payment_method: row.payment_method || 'Tunai',
    raw_chat: row.raw_chat,
    items,
    total_estimate: Number(row.total_estimate || 0),
    nlp_confidence: Number(row.nlp_confidence || 0),
    status: row.status || 'PENDING',
    notes: row.notes || '',
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function buildKasirOrderPayloadFromDraft(draft, pencatatName = 'Pencatat (Telegram NLP)') {
  const cleanInv = `TG-${String(draft.id).padStart(4, '0')}`;
  const totalNum = Number(draft.total_estimate || 0);
  const dt = new Date(draft.updated_at || draft.created_at || Date.now());
  const timestamp = Number.isNaN(dt.getTime())
    ? ''
    : dt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

  const items = (draft.items || []).map((it) => {
    const qty = Number(it.qty || 1);
    const unitPrice = Number(it.price || it.harga || 0);
    const uom = String(it.uom || it.satuan || 'PCS').toUpperCase();
    return {
      item_id: it.item_id,
      barcode: it.barcode || '',
      name: it.name,
      qty,
      satuan: uom,
      uom,
      harga: unitPrice,
      price: unitPrice,
      subtotal: Number(it.subtotal || qty * unitPrice),
    };
  });

  return {
    invoice: cleanInv,
    customer: draft.customer_name || 'Pelanggan Telegram',
    salesman: pencatatName,
    source: 'TELEGRAM_NLP',
    price_tier: draft.price_tier || 'Eceran',
    payment_method: draft.payment_method || 'Tunai',
    timestamp,
    createdAt: draft.updated_at || new Date().toISOString(),
    items,
    itemsCount: items.length,
    total: totalNum,
    totalAmount: `Rp ${totalNum.toLocaleString('id-ID')}`,
  };
}

async function listApprovedTelegramOrdersForKasir(db) {
  const modeStatus = typeof db.getModeStatus === 'function' ? db.getModeStatus() : { mode: 'OFFLINE', engine: 'sqlite' };
  if (modeStatus.mode !== 'ONLINE') return [];
  await ensureTelegramDraftTable(db);
  const rows = await dbAllAsync(
    db,
    "SELECT * FROM telegram_order_drafts WHERE status = 'APPROVED' AND deleted_at IS NULL ORDER BY id DESC LIMIT 50"
  );
  return rows.map((r) => buildKasirOrderPayloadFromDraft(formatDraftRow(r)));
}

async function markTelegramOrderPulledByInvoice(db, invoice) {
  const m = String(invoice || '').trim().match(/^#?TG-(\d+)$/i);
  if (!m) return false;
  const draftId = Number(m[1]);
  if (!Number.isFinite(draftId) || draftId <= 0) return false;
  await ensureTelegramDraftTable(db);
  const nowIso = new Date().toISOString();
  await dbRunAsync(
    db,
    "UPDATE telegram_order_drafts SET status = 'PULLED', updated_at = ?, row_version = COALESCE(row_version, 1) + 1 WHERE id = ? AND status = 'APPROVED'",
    [nowIso, draftId]
  );
  return true;
}

async function listTelegramDrafts(db, { status = 'ALL' } = {}) {
  const modeStatus = typeof db.getModeStatus === 'function' ? db.getModeStatus() : { mode: 'OFFLINE', engine: 'sqlite' };
  if (modeStatus.mode !== 'ONLINE') {
    return { enabled: false, mode: modeStatus.mode, engine: modeStatus.engine, drafts: [] };
  }
  await ensureTelegramDraftTable(db);
  const rows = status && status !== 'ALL'
    ? await dbAllAsync(db, 'SELECT * FROM telegram_order_drafts WHERE status = ? AND deleted_at IS NULL ORDER BY id DESC LIMIT 100', [status])
    : await dbAllAsync(db, 'SELECT * FROM telegram_order_drafts WHERE deleted_at IS NULL ORDER BY id DESC LIMIT 100');
  return {
    enabled: true,
    mode: modeStatus.mode,
    engine: modeStatus.engine,
    drafts: rows.map(formatDraftRow),
  };
}

async function getDraftById(db, id) {
  await ensureTelegramDraftTable(db);
  const row = await dbGetAsync(db, 'SELECT * FROM telegram_order_drafts WHERE id = ? AND deleted_at IS NULL', [Number(id)]);
  return row ? formatDraftRow(row) : null;
}

async function updateDraftStatus(db, id, status, notes = '') {
  await ensureTelegramDraftTable(db);
  const nowIso = new Date().toISOString();
  await dbRunAsync(
    db,
    'UPDATE telegram_order_drafts SET status = ?, notes = ?, updated_at = ?, row_version = COALESCE(row_version, 1) + 1 WHERE id = ?',
    [String(status).toUpperCase(), String(notes || ''), nowIso, Number(id)]
  );
  return getDraftById(db, id);
}

// ---------------------------------------------------------------------------
// Live Telegram Bot Long-Polling (hanya aktif saat Mode Online + Token diisi)
// ---------------------------------------------------------------------------
let botState = {
  token: process.env.TELEGRAM_BOT_TOKEN || '',
  running: false,
  offset: 0,
  lastError: '',
  username: '',
  timer: null,
};

async function sendTelegramReply(token, chatId, text) {
  if (!token || !chatId || String(chatId).startsWith('sim-')) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'Markdown' }),
    });
  } catch (_) {}
}

async function answerCallbackQuery(token, callbackQueryId) {
  if (!token || !callbackQueryId) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ callback_query_id: callbackQueryId }),
    });
  } catch (_) {}
}

async function pollOnce(db) {
  if (!botState.running || !botState.token) return;
  const modeStatus = typeof db.getModeStatus === 'function' ? db.getModeStatus() : { mode: 'OFFLINE' };
  if (modeStatus.mode !== 'ONLINE') {
    stopTelegramBotPolling();
    return;
  }

  try {
    const url = `https://api.telegram.org/bot${botState.token}/getUpdates?timeout=10&offset=${botState.offset}`;
    const res = await fetch(url);
    const data = await res.json();
    if (!data.ok) {
      botState.lastError = data.description || 'Telegram API error';
    } else {
      botState.lastError = '';
      for (const upd of (data.result || [])) {
        botState.offset = Math.max(botState.offset, upd.update_id + 1);
        if (upd.callback_query) {
          const cq = upd.callback_query;
          await answerCallbackQuery(botState.token, cq.id);
          const chatId = cq.message?.chat?.id;
          const cbText = String(cq.data || '').trim();
          if (!chatId || !cbText) continue;
          const sender = [cq.from?.first_name, cq.from?.last_name].filter(Boolean).join(' ') || cq.from?.username || 'Pelanggan';
          const handled = await handleTelegramIncoming({ db, chatId, senderName: sender, text: cbText });
          if (handled.replyText) {
            await sendTelegramReply(botState.token, chatId, handled.replyText, handled.inlineButtons);
          }
          continue;
        }
        const msg = upd.message;
        if (!msg || !msg.text) continue;
        const chatId = msg.chat?.id;
        const sender = [msg.from?.first_name, msg.from?.last_name].filter(Boolean).join(' ') || msg.from?.username || 'Pelanggan';
        const handled = await handleTelegramIncoming({ db, chatId, senderName: sender, text: msg.text });
        if (handled.replyText) {
          await sendTelegramReply(botState.token, chatId, handled.replyText, handled.inlineButtons);
        }
      }
    }
  } catch (err) {
    botState.lastError = err.message;
  }

  if (botState.running) {
    botState.timer = setTimeout(() => pollOnce(db), 2500);
  }
}

async function startTelegramBotPolling(db, token) {
  stopTelegramBotPolling();
  const cleanToken = String(token || botState.token || '').trim();
  if (!cleanToken) return { success: false, message: 'Token Bot Telegram belum diisi.' };
  const modeStatus = typeof db.getModeStatus === 'function' ? db.getModeStatus() : { mode: 'OFFLINE' };
  if (modeStatus.mode !== 'ONLINE') {
    return { success: false, message: 'Bot Telegram hanya dapat diaktifkan pada Mode Online.' };
  }

  botState.token = cleanToken;
  try {
    const meRes = await fetch(`https://api.telegram.org/bot${cleanToken}/getMe`);
    const meJson = await meRes.json();
    if (!meJson.ok) {
      botState.lastError = meJson.description || 'Token tidak valid';
      return { success: false, message: botState.lastError };
    }
    botState.username = meJson.result?.username || '';
  } catch (err) {
    botState.lastError = err.message;
    return { success: false, message: `Gagal terhubung ke Telegram: ${err.message}` };
  }

  botState.running = true;
  botState.lastError = '';
  pollOnce(db);
  return { success: true, status: getBotStatus() };
}

function stopTelegramBotPolling() {
  botState.running = false;
  if (botState.timer) {
    clearTimeout(botState.timer);
    botState.timer = null;
  }
  return { success: true, status: getBotStatus() };
}

function getBotStatus() {
  return {
    configured: Boolean(botState.token),
    running: botState.running,
    username: botState.username,
    lastError: botState.lastError,
  };
}

module.exports = {
  ensureTelegramDraftTable,
  fetchLiveCatalog,
  handleTelegramIncoming,
  listTelegramDrafts,
  getDraftById,
  updateDraftStatus,
  buildKasirOrderPayloadFromDraft,
  listApprovedTelegramOrdersForKasir,
  markTelegramOrderPulledByInvoice,
  startTelegramBotPolling,
  stopTelegramBotPolling,
  getBotStatus,
};
