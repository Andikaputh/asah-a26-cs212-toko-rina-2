/**
 * aiLogService.js [PERAN: FULLSTACK + GEN AI]
 * Menyimpan & mengambil riwayat interaksi layanan Gen AI (Telegram RAG & LLM Radar Pasar)
 * secara persisten di SQLite (Offline) dan PostgreSQL Supabase (Online).
 */

const crypto = require('node:crypto');

function dbAllAsync(db, sql, params = []) {
  return new Promise((resolve) => {
    db.all(sql, params, (err, rows) => resolve(err ? [] : (rows || [])));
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

let ensuredEngine = null;

async function ensureAiLogsTable(db) {
  const modeStatus = typeof db.getModeStatus === 'function' ? db.getModeStatus() : { engine: 'sqlite' };
  if (ensuredEngine === modeStatus.engine) return;

  if (modeStatus.engine === 'postgresql') {
    await dbRunAsync(
      db,
      `CREATE TABLE IF NOT EXISTS ai_interaction_logs (
        id SERIAL PRIMARY KEY,
        uuid TEXT UNIQUE,
        service_type TEXT NOT NULL,
        channel TEXT DEFAULT 'web',
        user_identifier TEXT DEFAULT 'anon',
        query_text TEXT,
        intent TEXT DEFAULT '',
        sentiment TEXT DEFAULT 'NETRAL',
        sentiment_confidence REAL DEFAULT 0,
        response_preview TEXT,
        model_source TEXT DEFAULT '',
        latency_ms REAL DEFAULT 0,
        blocked INTEGER DEFAULT 0,
        created_at TEXT
      )`
    );
  } else {
    await dbRunAsync(
      db,
      `CREATE TABLE IF NOT EXISTS ai_interaction_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        uuid TEXT UNIQUE,
        service_type TEXT NOT NULL,
        channel TEXT DEFAULT 'web',
        user_identifier TEXT DEFAULT 'anon',
        query_text TEXT,
        intent TEXT DEFAULT '',
        sentiment TEXT DEFAULT 'NETRAL',
        sentiment_confidence REAL DEFAULT 0,
        response_preview TEXT,
        model_source TEXT DEFAULT '',
        latency_ms REAL DEFAULT 0,
        blocked INTEGER DEFAULT 0,
        created_at TEXT
      )`
    );
  }
  ensuredEngine = modeStatus.engine;
}

async function logAiInteraction(db, payload = {}) {
  try {
    await ensureAiLogsTable(db);
    const uuid = crypto.randomUUID();
    const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    await dbRunAsync(
      db,
      `INSERT INTO ai_interaction_logs (
        uuid, service_type, channel, user_identifier, query_text,
        intent, sentiment, sentiment_confidence, response_preview,
        model_source, latency_ms, blocked, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        uuid,
        String(payload.service_type || 'telegram_rag').slice(0, 60),
        String(payload.channel || 'telegram').slice(0, 40),
        String(payload.user_identifier || 'pelanggan').slice(0, 80),
        String(payload.query_text || '').slice(0, 500),
        String(payload.intent || '').slice(0, 60),
        String(payload.sentiment || 'NETRAL').slice(0, 20),
        Number(payload.sentiment_confidence || 0),
        String(payload.response_preview || '').slice(0, 500),
        String(payload.model_source || '').slice(0, 80),
        Number(payload.latency_ms || 0),
        payload.blocked ? 1 : 0,
        now,
      ]
    );
  } catch (err) {
    console.warn('⚠️ [AI Log] Gagal menyimpan riwayat AI:', err.message);
  }
}

async function listAiInteractions(db, { limit = 30 } = {}) {
  await ensureAiLogsTable(db);
  const safeLimit = Math.max(1, Math.min(200, Number(limit) || 30));
  return dbAllAsync(
    db,
    `SELECT id, uuid, service_type, channel, user_identifier, query_text, intent, sentiment, sentiment_confidence, response_preview, model_source, latency_ms, blocked, created_at
     FROM ai_interaction_logs ORDER BY id DESC LIMIT ?`,
    [safeLimit]
  );
}

async function getAiInteractionStats(db) {
  await ensureAiLogsTable(db);
  const rows = await dbAllAsync(
    db,
    `SELECT service_type, sentiment, blocked, latency_ms FROM ai_interaction_logs ORDER BY id DESC LIMIT 500`
  );
  const sentimentCounts = { POSITIF: 0, NETRAL: 0, NEGATIF: 0 };
  const serviceCounts = {};
  let blockedCount = 0;
  let totalLatency = 0;
  for (const r of rows) {
    const s = String(r.sentiment || 'NETRAL').toUpperCase();
    sentimentCounts[s] = (sentimentCounts[s] || 0) + 1;
    const st = String(r.service_type || 'other');
    serviceCounts[st] = (serviceCounts[st] || 0) + 1;
    if (Number(r.blocked) === 1) blockedCount += 1;
    totalLatency += Number(r.latency_ms || 0);
  }
  return {
    total_logged: rows.length,
    blocked_count: blockedCount,
    avg_latency_ms: rows.length ? Number((totalLatency / rows.length).toFixed(2)) : 0,
    sentiment_distribution: sentimentCounts,
    service_breakdown: serviceCounts,
  };
}

module.exports = {
  ensureAiLogsTable,
  logAiInteraction,
  listAiInteractions,
  getAiInteractionStats,
};
