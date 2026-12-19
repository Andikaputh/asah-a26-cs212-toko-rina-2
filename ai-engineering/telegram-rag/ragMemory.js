/**
 * ragMemory.js [PERAN: AI ENGINEERING - STAGE 2 CONVERSATIONAL MEMORY & QUERY REWRITING]
 * Menyimpan memori obrolan per chat_id (sliding window 6 giliran, TTL 30 menit)
 * agar pertanyaan lanjutan seperti "kalau beli 3 dus jadi berapa?" atau "stoknya masih ada?"
 * otomatis ditulis ulang dengan nama produk yang sedang dibahas.
 */

const MEMORY_TTL_MS = 30 * 60 * 1000;
const MAX_TURNS = 6;
const memoryStore = new Map();

const COREF_PATTERN = /\b(nya|itu|tadi|tersebut|barangnya|produknya|harganya|stoknya|totalnya|jadinya|kalau beli|kalo beli|beli \d+|yang dus|yang pcs|yang pouch|yang karton|yang renceng)\b/i;

function getOrCreateSession(chatId) {
  const key = String(chatId || 'default');
  const now = Date.now();
  const existing = memoryStore.get(key);
  if (existing && (now - existing.updatedAt) < MEMORY_TTL_MS) {
    return existing;
  }
  const fresh = { turns: [], lastItems: [], updatedAt: now };
  memoryStore.set(key, fresh);
  return fresh;
}

function getRagHistory(chatId) {
  return getOrCreateSession(chatId).turns;
}

function rewriteQueryWithMemory(chatId, rawQuery, catalogItems = []) {
  const q = String(rawQuery || '').trim();
  const sess = getOrCreateSession(chatId);
  const lastItem = sess.lastItems && sess.lastItems[0];
  if (!lastItem) {
    return { effectiveQuery: q, rewritten: false, anchorItem: null };
  }

  const qLower = q.toLowerCase();
  // Cek apakah query sudah menyebut nama barang dari katalog secara eksplisit
  const hasExplicitProduct = (catalogItems || []).some((it) => {
    const words = String(it.name || '').toLowerCase().split(/\s+/).filter((w) => w.length >= 4);
    return words.some((w) => qLower.includes(w));
  });

  if (!hasExplicitProduct && COREF_PATTERN.test(qLower)) {
    return {
      effectiveQuery: `${q} (${lastItem.name})`,
      rewritten: true,
      anchorItem: lastItem,
    };
  }

  return { effectiveQuery: q, rewritten: false, anchorItem: null };
}

function recordRagTurn(chatId, userText, assistantText, retrievedItems = []) {
  const sess = getOrCreateSession(chatId);
  sess.turns.push({ role: 'user', text: String(userText || '').slice(0, 300) });
  sess.turns.push({ role: 'assistant', text: String(assistantText || '').slice(0, 400) });
  if (sess.turns.length > MAX_TURNS * 2) {
    sess.turns = sess.turns.slice(-MAX_TURNS * 2);
  }
  if (Array.isArray(retrievedItems) && retrievedItems.length > 0) {
    sess.lastItems = retrievedItems.slice(0, 3);
  }
  sess.updatedAt = Date.now();
  memoryStore.set(String(chatId || 'default'), sess);
}

function clearRagMemory(chatId) {
  memoryStore.delete(String(chatId || 'default'));
}

module.exports = {
  getRagHistory,
  rewriteQueryWithMemory,
  recordRagTurn,
  clearRagMemory,
};
