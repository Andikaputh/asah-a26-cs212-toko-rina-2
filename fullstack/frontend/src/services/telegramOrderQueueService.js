/**
 * telegramOrderQueueService.js [PERAN: FULLSTACK FRONTEND]
 * Mengelola Tab ke-3 HP Pencatat ("3. Antrean Telegram") — HANYA aktif saat Mode Online.
 * Terhubung ke Backend Node/PostgreSQL (/api/telegram-orders) saat tersedia,
 * serta memiliki fallback lokal otomatis untuk APK Android standalone (PosLocalServer).
 */

const LOCAL_DRAFTS_KEY = 'fos26_tg_local_drafts';

function storeHeaders(extra = {}) {
  const sid = (typeof localStorage !== 'undefined' && localStorage.getItem('tokorina_active_store_id')) || 'TOKO-RINA-2';
  return { 'X-Store-Id': sid, ...extra };
}

function resolveApiBase() {
  if (typeof window !== 'undefined' && typeof window.getApiBase === 'function') {
    return window.getApiBase();
  }
  const pairedIp = typeof localStorage !== 'undefined' ? localStorage.getItem('tokorina_server_ip') : '';
  const pairedPort = (typeof localStorage !== 'undefined' && localStorage.getItem('tokorina_server_port')) || '5002';
  if (pairedIp && pairedIp.trim() !== '') return `http://${pairedIp.trim()}:${pairedPort}`;
  if (typeof window !== 'undefined' && window.location) {
    const { protocol, port } = window.location;
    if (protocol.startsWith('http') && (port === '5173' || port === '5002')) return '';
  }
  return 'http://localhost:5002';
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ---------------------------------------------------------------------------
// Fallback NLP Multi-Item + Slot-Filling Lokal (untuk APK Android standalone)
// ---------------------------------------------------------------------------
const LOCAL_TYPO_MAP = {
  msaih: 'masih', msh: 'masih', nmoor: 'nomor', nomer: 'nomor', rek: 'rekening',
  psn: 'pesan', psen: 'pesan', pesen: 'pesan', ordr: 'order', krm: 'kirim',
  mnyak: 'minyak', minyk: 'minyak', grg: 'goreng', kpi: 'kopi', kpal: 'kapal',
  gday: 'goodday', brs: 'beras', gla: 'gula', duss: 'dus', dos: 'dus', box: 'dus',
  puch: 'pouch', poch: 'pouch', rtg: 'renceng', rncng: 'renceng',
  bks: 'pcs', sct: 'pcs', krtn: 'karton', btl: 'botol', ama: 'sama', trs: 'terus',
};
const LOCAL_UOMS = {
  dus: 'DUS', dos: 'DUS', box: 'DUS', kardus: 'DUS',
  renceng: 'RENCENG', renteng: 'RENCENG', pcs: 'PCS', bungkus: 'PCS', sachet: 'PCS',
  pouch: 'POUCH', karton: 'KARTON', pack: 'PACK', pak: 'PACK', kg: 'KG', gram: 'GRAM', bal: 'BAL', botol: 'BOTOL',
};
const LOCAL_NUM_WORDS = { se: 1, satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10, selusin: 12 };
const LOCAL_STOPWORDS = new Set(['pak', 'bu', 'mas', 'mbak', 'kak', 'tolong', 'minta', 'dong', 'nih', 'ya', 'yah', 'pesan', 'order', 'beli', 'kirim', 'antar', 'untuk', 'buat', 'sama', 'dan', 'terus', 'yang', 'ada']);
let localSimSession = null;

function readLocalDrafts() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_DRAFTS_KEY) || '[]');
  } catch (_) {
    return [];
  }
}
function writeLocalDrafts(list) {
  try {
    localStorage.setItem(LOCAL_DRAFTS_KEY, JSON.stringify(list));
  } catch (_) {}
}

function normLocalText(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/(\d)([a-z]+)/gi, '$1 $2')
    .replace(/([a-z]+)(\d)/gi, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .map((w) => {
      const c = w.replace(/^[.,!?;:]+|[.,!?;:]+$/g, '');
      return LOCAL_TYPO_MAP[c] || c;
    })
    .filter(Boolean)
    .join(' ');
}

function getAvailUomsForItem(it) {
  const rawList = Array.isArray(it?.uoms) && it.uoms.length
    ? it.uoms
    : Array.isArray(it?.units) && it.units.length
      ? it.units
      : [];
  const mapped = rawList
    .map((u) => String(u.uom || u.uom_code || u.code || '').toUpperCase())
    .filter(Boolean);
  if (mapped.length) return Array.from(new Set(mapped));
  const base = String(it?.base_uom || 'PCS').toUpperCase();
  return Array.from(new Set([base, 'DUS', 'RENCENG', 'PCS']));
}

function extractLocalPriceTier(str) {
  const s = String(str || '').toLowerCase();
  if (/\bgrosir\b/.test(s)) return 'Grosir';
  if (/\becer(an)?\b/.test(s)) return 'Eceran';
  return '';
}

function extractLocalPaymentMethod(str) {
  const s = String(str || '').toLowerCase();
  if (/\b(tunai|cash|kontan)\b/.test(s)) return 'Tunai';
  if (/\b(transfer|tf|bca|bank)\b/.test(s)) return 'Transfer';
  if (/\b(qris|qr)\b/.test(s)) return 'QRIS';
  if (/\b(tempo|bon|kredit|hutang|piutang|utang)\b/.test(s)) return 'Tempo';
  return '';
}

function parseLocalClause(clause, items) {
  const norm = normLocalText(clause);
  const tokens = norm.split(' ').filter(Boolean);
  let qty = null;
  let uom = null;
  const prodTokens = [];

  for (const tok of tokens) {
    if (qty === null && /^\d+([.,]\d+)?$/.test(tok)) { qty = Number(tok.replace(',', '.')); continue; }
    if (qty === null && LOCAL_NUM_WORDS[tok] !== undefined) { qty = LOCAL_NUM_WORDS[tok]; continue; }
    if (!uom && LOCAL_UOMS[tok]) {
      if (tok === 'pak' && qty === null) continue;
      uom = LOCAL_UOMS[tok];
      continue;
    }
    if (!LOCAL_STOPWORDS.has(tok) && tok.length >= 2) prodTokens.push(tok);
  }
  if (!prodTokens.length) return null;

  const ranked = (items || [])
    .map((it) => {
      const itToks = normLocalText(it.name || '').split(' ').filter((t) => t.length >= 2 && !LOCAL_STOPWORDS.has(t));
      let hits = 0;
      for (const qt of prodTokens) {
        if (itToks.some((t) => t === qt || t.includes(qt) || qt.includes(t))) hits++;
      }
      const score = hits > 0 ? (hits / prodTokens.length) * 0.8 + (hits / Math.max(1, itToks.length)) * 0.2 : 0;
      return { item: it, score };
    })
    .filter((r) => r.score >= 0.45)
    .sort((a, b) => b.score - a.score);

  const top = ranked[0] || null;
  const second = ranked[1] || null;
  const missingSlots = [];
  let candidates = [];
  let matchedItem = top ? top.item : null;

  if (top && second && ((top.score - second.score) < 0.08 || (top.score < 0.9 && (top.score - second.score) < 0.15))) {
    candidates = ranked.slice(0, 3).map((r) => r.item);
    matchedItem = null;
    missingSlots.push('disambiguate_item');
  } else if (!top) {
    missingSlots.push('unknown_item');
  }

  if (qty === null || qty <= 0) missingSlots.push('qty');

  if (matchedItem) {
    const availUoms = getAvailUomsForItem(matchedItem);
    // Selalu tanyakan satuan bila pelanggan belum menyebut satuan secara eksplisit
    if (!uom || !availUoms.includes(uom)) {
      uom = null;
      missingSlots.push('uom');
    }
  }

  return { rawClause: clause, productQuery: prodTokens.join(' '), qty, uom, matchedItem, candidates, missingSlots };
}

function buildLocalItemPayload(p) {
  const it = p.matchedItem;
  const uomUpper = String(p.uom || it.base_uom || 'PCS').toUpperCase();
  const uRow = (it.uoms || []).find((u) => String(u.uom || u.uom_code || '').toUpperCase() === uomUpper);
  const price = Number(uRow?.price || uRow?.sell_price || it.sell_price || 0);
  const qty = Number(p.qty || 1);
  return {
    item_id: it.id,
    barcode: it.barcode || '',
    name: it.name,
    qty,
    uom: uomUpper,
    price,
    subtotal: Math.round(qty * price),
    stock_base: Number(it.stock || 0),
    base_uom: String(it.base_uom || 'PCS').toUpperCase(),
  };
}

function advanceLocalDialog() {
  const s = localSimSession;
  if (s.pendingItems.length > 0) {
    const next = s.pendingItems[0];
    if (next.missingSlots.includes('disambiguate_item')) {
      s.waitingFor = { type: 'disambiguate_item' };
      return {
        action: 'ASK_CLARIFICATION',
        replyText: `Maksudnya yang mana Kak untuk "${next.productQuery}"? Balas angkanya (atau ketik *lewati*):\n` +
          next.candidates.map((c, i) => `${i + 1}) ${c.name}`).join('\n'),
      };
    }
    if (next.missingSlots.includes('unknown_item')) {
      s.waitingFor = { type: 'unknown_item' };
      return {
        action: 'ASK_CLARIFICATION',
        replyText: `Produk "${next.productQuery}" belum ada di database toko Kak. Maksudnya barang apa ya? (atau ketik *lewati* untuk abaikan item ini)`,
      };
    }
    if (next.missingSlots.includes('qty')) {
      s.waitingFor = { type: 'qty' };
      return { action: 'ASK_CLARIFICATION', replyText: `Untuk *${next.matchedItem.name}*, mau pesan berapa jumlahnya Kak?` };
    }
    if (next.missingSlots.includes('uom')) {
      const avail = getAvailUomsForItem(next.matchedItem);
      s.waitingFor = { type: 'uom', avail };
      return { action: 'ASK_CLARIFICATION', replyText: `Untuk *${next.matchedItem.name}* (${next.qty}), mau satuan yang mana Kak? (*${avail.join(' / ')}*)` };
    }
  }

  if (!s.resolvedItems.length) {
    localSimSession = null;
    return { action: 'CANCELLED', replyText: 'Belum ada item yang berhasil dicatat. Silakan kirim pesanan baru ya Kak.' };
  }

  if (!s.customerName) {
    s.waitingFor = { type: 'customer_name' };
    const itemPreview = s.resolvedItems.map((it) => `${it.name} (${it.qty} ${it.uom})`).join(', ');
    return { action: 'ASK_CLARIFICATION', replyText: `Siap! Item tercatat: ${itemPreview}.\nAtas nama pelanggan/warung siapa pesanan ini Kak?` };
  }

  if (!s.priceTier) {
    s.waitingFor = { type: 'price_tier' };
    return { action: 'ASK_CLARIFICATION', replyText: `Siap untuk *${s.customerName}*! Tarif penjualannya pakai *Eceran* atau *Grosir* Kak?` };
  }

  if (!s.paymentMethod) {
    s.waitingFor = { type: 'payment_method' };
    return { action: 'ASK_CLARIFICATION', replyText: 'Metode pembayarannya pakai apa Kak? (*Tunai / Transfer / QRIS / Tempo*)' };
  }

  if (!s.confirmedNoMoreItems) {
    s.waitingFor = { type: 'confirm_more_items' };
    const itemListTxt = s.resolvedItems.map((it, i) => `${i + 1}. ${it.name} — ${it.qty} ${it.uom}`).join('\n');
    return {
      action: 'ASK_CLARIFICATION',
      replyText: `Pesanan saat ini:\n${itemListTxt}\n\nApakah ada yang ingin dipesan lagi Kak? (Ketik nama barang & jumlah untuk tambah, atau balas *tidak* / *cukup* untuk simpan ke draft)`,
    };
  }

  localSimSession = null;
  const list = readLocalDrafts();
  const nextId = list.length ? Math.max(...list.map((d) => Number(d.id) || 0)) + 1 : 1;
  const totalEstimate = s.resolvedItems.reduce((sum, it) => sum + Number(it.subtotal || 0), 0);
  const newDraft = {
    id: nextId,
    customer_name: s.customerName,
    price_tier: s.priceTier,
    payment_method: s.paymentMethod,
    telegram_username: 'Simulasi Pelanggan',
    raw_chat: s.rawMessages.join(' | '),
    items: s.resolvedItems,
    total_estimate: totalEstimate,
    nlp_confidence: 0.9,
    status: 'PENDING',
  };
  list.unshift(newDraft);
  writeLocalDrafts(list);
  const summaryLines = s.resolvedItems.map((it, i) => `${i + 1}. ${it.name} — ${it.qty} ${it.uom} (Rp ${it.subtotal.toLocaleString('id-ID')})`).join('\n');
  return {
    action: 'CREATE_DRAFT',
    replyText: `✅ Draft pesanan atas nama *${newDraft.customer_name}* (${s.priceTier} • ${s.paymentMethod}) masuk ke Antrean Telegram:\n${summaryLines}\nTotal Est: *Rp ${totalEstimate.toLocaleString('id-ID')}*`,
    savedDraft: newDraft,
  };
}

function runLocalFallbackNlp(text) {
  const norm = normLocalText(text);
  if (/^(batal|cancel|ulang)$/i.test(norm)) {
    localSimSession = null;
    return { action: 'CANCELLED', replyText: 'Baik Kak, pesanan dibatalkan.' };
  }

  const items = (typeof window !== 'undefined' && Array.isArray(window.cachedMasterItems)) ? window.cachedMasterItems : [];

  if (localSimSession && localSimSession.waitingFor) {
    localSimSession.rawMessages.push(text);
    const w = localSimSession.waitingFor;
    if (w.type === 'customer_name') {
      localSimSession.customerName = String(text || '').replace(/^(nama|untuk|buat|atas nama)\s+/i, '').trim() || 'Pelanggan Telegram';
      localSimSession.waitingFor = null;
      return advanceLocalDialog();
    }
    if (w.type === 'price_tier') {
      const tier = extractLocalPriceTier(text);
      if (!tier) return { action: 'ASK_CLARIFICATION', replyText: 'Pilih tarif penjualannya ya Kak: *Eceran* atau *Grosir*?' };
      localSimSession.priceTier = tier;
      localSimSession.waitingFor = null;
      return advanceLocalDialog();
    }
    if (w.type === 'payment_method') {
      const pm = extractLocalPaymentMethod(text);
      if (!pm) return { action: 'ASK_CLARIFICATION', replyText: 'Pilih metode pembayarannya ya Kak: *Tunai*, *Transfer*, *QRIS*, atau *Tempo*?' };
      localSimSession.paymentMethod = pm;
      localSimSession.waitingFor = null;
      return advanceLocalDialog();
    }
    if (w.type === 'confirm_more_items') {
      if (/^(tidak|tidak ada|gak|gak ada|ga|ga ada|nggak|nggak ada|gk|cukup|sudah|udah|selesai|pas|lanjut|oke|ok|no|tdk)$/i.test(norm)) {
        localSimSession.confirmedNoMoreItems = true;
        localSimSession.waitingFor = null;
        return advanceLocalDialog();
      }
      if (/^(ya|iya|ada|mau|tambah|nambah)$/i.test(norm)) {
        return { action: 'ASK_CLARIFICATION', replyText: 'Baik Kak, silakan ketik nama barang, jumlah, dan satuannya yang ingin ditambahkan.' };
      }
      const extraBody = String(text || '')
        .replace(/\b(?:untuk|buat|atas nama)\s+[a-zA-Z0-9 .]{2,35}/gi, '')
        .replace(/\b(grosir|eceran|ecer|tunai|cash|kontan|transfer|bca|qris|tempo|kredit|bon)\b/gi, '')
        .trim();
      const extraClauses = extraBody
        .replace(/\r?\n+/g, ' , ')
        .replace(/\s*(\+|&)\s*/g, ' , ')
        .replace(/\b(sama|dan|terus|serta|lalu|juga)\b/gi, ' , ')
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length >= 2);
      const extraParsed = extraClauses.map((c) => parseLocalClause(c, items)).filter(Boolean);
      if (!extraParsed.length) {
        return { action: 'ASK_CLARIFICATION', replyText: 'Barang tambahannya belum terbaca jelas Kak. Ketik nama barang & jumlah, atau balas *tidak* / *cukup* untuk simpan ke draft.' };
      }
      for (const p of extraParsed) {
        if (p.missingSlots.length === 0 && p.matchedItem) localSimSession.resolvedItems.push(buildLocalItemPayload(p));
        else localSimSession.pendingItems.push(p);
      }
      localSimSession.confirmedNoMoreItems = false;
      localSimSession.waitingFor = null;
      return advanceLocalDialog();
    }
    const target = localSimSession.pendingItems[0];
    if (/\b(lewati|skip|tidak jadi|gak jadi)\b/i.test(norm)) {
      localSimSession.pendingItems.shift();
      localSimSession.waitingFor = null;
      return advanceLocalDialog();
    }
    if (w.type === 'disambiguate_item') {
      const m = norm.match(/\b([1-3])\b/);
      let picked = (m && target.candidates[Number(m[1]) - 1]) || parseLocalClause(text, target.candidates)?.matchedItem;
      if (!picked) {
        return { action: 'ASK_CLARIFICATION', replyText: `Pilih nomor 1–${target.candidates.length} ya Kak (atau ketik *lewati*).` };
      }
      target.matchedItem = picked;
      target.missingSlots = target.missingSlots.filter((x) => x !== 'disambiguate_item');
      if (!target.uom && !target.missingSlots.includes('uom')) target.missingSlots.push('uom');
    } else if (w.type === 'unknown_item') {
      const re = parseLocalClause(`${target.qty || ''} ${target.uom || ''} ${text}`, items);
      if (!re || (!re.matchedItem && !re.candidates.length)) {
        return { action: 'ASK_CLARIFICATION', replyText: `Barang "${text}" belum ada di database Kak. Sebutkan nama lain atau ketik *lewati*.` };
      }
      target.matchedItem = re.matchedItem;
      target.candidates = re.candidates;
      target.missingSlots = re.missingSlots.filter((x) => x !== 'qty' || target.qty == null);
    } else if (w.type === 'qty') {
      const qm = norm.match(/\b(\d+([.,]\d+)?)\b/);
      const q = qm ? Number(qm[1].replace(',', '.')) : LOCAL_NUM_WORDS[norm.split(' ').find((t) => LOCAL_NUM_WORDS[t] !== undefined)];
      if (!q || q <= 0) return { action: 'ASK_CLARIFICATION', replyText: `Mohon isi angka jumlahnya ya Kak (contoh: *2*).` };
      target.qty = q;
      target.missingSlots = target.missingSlots.filter((x) => x !== 'qty');
    } else if (w.type === 'uom') {
      const chosen = norm.split(' ').map((t) => LOCAL_UOMS[t] || t.toUpperCase()).find((u) => w.avail.includes(u));
      if (!chosen) return { action: 'ASK_CLARIFICATION', replyText: `Pilih satuan yang tersedia: *${w.avail.join(' / ')}*` };
      target.uom = chosen;
      target.missingSlots = target.missingSlots.filter((x) => x !== 'uom');
    }

    if (target && target.missingSlots.length === 0 && target.matchedItem) {
      localSimSession.resolvedItems.push(buildLocalItemPayload(target));
      localSimSession.pendingItems.shift();
    }
    localSimSession.waitingFor = null;
    return advanceLocalDialog();
  }

  if (/\b(masih|ada|stok|rekening)\b/.test(norm) && !/\b(pesan|order|kirim|beli)\b/.test(norm)) {
    return { action: 'REPLY_ONLY', replyText: 'Pertanyaan dicatat. Ketik nama barang, jumlah, dan satuan bila ingin memesan.' };
  }

  const custMatch = String(text || '').match(/\b(?:untuk|buat|atas nama)\s+([a-zA-Z0-9 .]{2,35})/i);
  const customerName = custMatch ? custMatch[1].replace(/\b(eceran|grosir|tunai|cash|transfer|bca|qris|tempo|bon|kredit)\b/gi, '').trim() : '';
  const priceTier = extractLocalPriceTier(text);
  const paymentMethod = extractLocalPaymentMethod(text);
  const body = String(text || '')
    .replace(/\b(?:untuk|buat|atas nama)\s+[a-zA-Z0-9 .]{2,35}/gi, '')
    .replace(/\b(grosir|eceran|ecer|tunai|cash|kontan|transfer|bca|qris|tempo|kredit|bon)\b/gi, '')
    .trim();
  const clauses = body
    .replace(/\r?\n+/g, ' , ')
    .replace(/\s*(\+|&)\s*/g, ' , ')
    .replace(/\b(sama|dan|terus|serta|lalu|juga)\b/gi, ' , ')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);

  const parsedList = clauses.map((c) => parseLocalClause(c, items)).filter(Boolean);
  if (!parsedList.length) {
    return { action: 'ASK_CLARIFICATION', replyText: 'Nama barang belum terbaca jelas. Contoh: *pesan kopi 2 dus sama minyak sania 1 pouch*.' };
  }

  localSimSession = { customerName, priceTier, paymentMethod, confirmedNoMoreItems: false, rawMessages: [text], resolvedItems: [], pendingItems: [], waitingFor: null };
  for (const p of parsedList) {
    if (p.missingSlots.length === 0 && p.matchedItem) localSimSession.resolvedItems.push(buildLocalItemPayload(p));
    else localSimSession.pendingItems.push(p);
  }
  return advanceLocalDialog();
}

let state = {
  onlineMode: false,
  usingLocalFallback: false,
  drafts: [],
  botStatus: { configured: false, running: false, username: '', lastError: '' },
  simChatHistory: [
    { from: 'bot', text: 'Halo! Kirim chat pesanan pelanggan di sini (boleh ada typo atau kurang satuan/jumlah — Bot NLP akan menanyakan klarifikasi dulu sampai lengkap sebelum masuk ke draft).' },
  ],
  simChatId: 'sim-tg-' + Math.floor(1000 + Math.random() * 9000),
};

async function syncModeVisibility(explicitMode = null) {
  let isOnline = false;
  if (explicitMode) {
    isOnline = String(explicitMode).toUpperCase() === 'ONLINE';
  } else if (typeof window !== 'undefined' && window.__fposDbMode) {
    isOnline = String(window.__fposDbMode).toUpperCase() === 'ONLINE';
  } else {
    try {
      const res = await fetch(`${resolveApiBase()}/api/mode`, { headers: storeHeaders() });
      const data = await res.json();
      isOnline = data?.mode === 'ONLINE';
    } catch (_) {
      const offlineGuard = Boolean(typeof window !== 'undefined' && window.appState?.posOptions?.offlineGuardEnabled);
      isOnline = !offlineGuard;
    }
  }

  state.onlineMode = isOnline;
  const ptabTg = document.getElementById('ptab-telegram');
  const bar = document.getElementById('pencatat-tabs-bar');
  if (ptabTg && bar) {
    if (isOnline) {
      ptabTg.classList.remove('hidden');
      bar.classList.remove('grid-cols-2');
      bar.classList.add('grid-cols-3');
    } else {
      ptabTg.classList.add('hidden');
      bar.classList.remove('grid-cols-3');
      bar.classList.add('grid-cols-2');
    }
  }
  if (isOnline) {
    ensureAutoPoll();
    await refreshDrafts();
  } else {
    stopAutoPoll();
  }
}

function ensureAutoPoll() {
  if (typeof window === 'undefined' || state.pollTimer) return;
  state.pollTimer = setInterval(() => {
    if (!state.onlineMode) return;
    const panel = document.getElementById('pencatat-content-telegram');
    if (panel && !panel.classList.contains('hidden')) {
      refreshDrafts();
    }
  }, 5000);
}

function stopAutoPoll() {
  if (state.pollTimer) {
    clearInterval(state.pollTimer);
    state.pollTimer = null;
  }
}

async function refreshDrafts() {
  if (!state.onlineMode) return;
  try {
    const res = await fetch(`${resolveApiBase()}/api/telegram-orders`, { headers: storeHeaders() });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.success && data.enabled) {
      state.usingLocalFallback = false;
      state.drafts = data.drafts || [];
      state.botStatus = data.botStatus || state.botStatus;
      updateUnreadBadge();
      renderTelegramPanel();
      return;
    }
  } catch (_) {
    state.usingLocalFallback = true;
    state.drafts = readLocalDrafts();
    updateUnreadBadge();
    renderTelegramPanel();
  }
}

function updateUnreadBadge() {
  const badge = document.getElementById('ptab-telegram-badge');
  if (!badge) return;
  const pendingCount = (state.drafts || []).filter((d) => d.status === 'PENDING').length;
  if (pendingCount > 0) {
    badge.textContent = String(pendingCount);
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
}

function renderTelegramPanel() {
  const container = document.getElementById('pencatat-content-telegram');
  if (!container) return;

  const pendingDrafts = (state.drafts || []).filter((d) => d.status === 'PENDING');
  const historyDrafts = (state.drafts || []).filter((d) => d.status !== 'PENDING').slice(0, 5);

  const botBadge = state.botStatus.running
    ? `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">🟢 Bot Live (@${escapeHtml(state.botStatus.username || 'telegram')})</span>`
    : `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">${state.usingLocalFallback ? '📱 Mode APK Lokal (Perlu Server Online)' : '⚪ Bot Belum Aktif'}</span>`;

  const draftsHtml = pendingDrafts.length
    ? pendingDrafts
        .map((d) => {
          const itemsList = (d.items || [])
            .map(
              (it) =>
                `<li class="flex items-center justify-between text-[11px] py-1 border-b border-slate-800/60 last:border-0">
                  <div>
                    <span class="font-bold text-white">${escapeHtml(it.name)}</span>
                    <span class="text-slate-400"> • Stok: ${it.stock_base ?? it.stock ?? 0} ${escapeHtml(it.base_uom || it.uom || 'PCS')}</span>
                  </div>
                  <div class="font-mono text-sky-300 font-bold">${it.qty} ${escapeHtml(it.uom)} • Rp ${Number(it.subtotal || 0).toLocaleString('id-ID')}</div>
                </li>`
            )
            .join('');

          return `
            <div class="bg-slate-950 border border-sky-500/30 rounded-xl p-3 space-y-2.5">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                <div>
                  <div class="text-xs font-bold text-white">📩 ${escapeHtml(d.customer_name)} <span class="text-[10px] font-normal text-slate-400">(${escapeHtml(d.telegram_username)})</span></div>
                  <div class="text-[10px] text-slate-400 mt-0.5 italic">"${escapeHtml(d.raw_chat)}"</div>
                  <div class="flex flex-wrap gap-1 mt-1">
                    <span class="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold">Bayar: ${escapeHtml(d.payment_method || 'Tunai')}</span>
                  </div>
                </div>
                <span class="text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold">
                  CONF ${Math.round((d.nlp_confidence || 0.85) * 100)}% • PENDING
                </span>
              </div>
              <ul class="space-y-0.5">${itemsList}</ul>
              <div class="flex items-center justify-between text-xs font-bold pt-1">
                <span class="text-slate-400">Estimasi Total:</span>
                <span class="text-emerald-400 font-mono">Rp ${Number(d.total_estimate || 0).toLocaleString('id-ID')}</span>
              </div>
              <div class="grid grid-cols-3 gap-2 pt-1">
                <button type="button" onclick="window.TelegramOrderQueue.reviseDraft(${d.id})" class="bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold py-2 px-2 rounded-lg text-[11px] cursor-pointer transition">
                  ✏️ Revisi di Tab 2
                </button>
                <button type="button" onclick="window.TelegramOrderQueue.approveDraft(${d.id})" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-2 rounded-lg text-[11px] cursor-pointer transition">
                  ✅ Setujui ke Kasir
                </button>
                <button type="button" onclick="window.TelegramOrderQueue.rejectDraft(${d.id})" class="bg-rose-600/20 hover:bg-rose-600/40 text-rose-300 border border-rose-500/30 font-bold py-2 px-2 rounded-lg text-[11px] cursor-pointer transition">
                  ✕ Tolak
                </button>
              </div>
            </div>
          `;
        })
        .join('')
    : `<div class="p-5 text-center text-xs text-slate-500 bg-slate-950/60 border border-slate-800 rounded-xl">Belum ada pesanan masuk dari Bot Telegram. Pesanan pelanggan akan muncul otomatis di sini (auto-refresh 5 detik).</div>`;

  const historyHtml = historyDrafts.length
    ? `<div class="pt-2 border-t border-slate-800 space-y-1.5">
        <div class="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Riwayat Terbaru</div>
        ${historyDrafts
          .map(
            (h) => `
            <div class="flex items-center justify-between text-[11px] bg-slate-950/50 px-2.5 py-1.5 rounded-lg border border-slate-800/80">
              <span class="text-slate-300 truncate max-w-[65%]">${escapeHtml(h.customer_name)} — Rp ${Number(h.total_estimate || 0).toLocaleString('id-ID')}</span>
              <span class="font-bold text-[10px] ${(h.status === 'APPROVED' || h.status === 'PULLED') ? 'text-emerald-400' : 'text-rose-400'}">${escapeHtml(h.status)}</span>
            </div>`
          )
          .join('')}
      </div>`
    : '';

  const liveBotLink = state.botStatus.running && state.botStatus.username
    ? `<a href="https://t.me/${escapeHtml(state.botStatus.username)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 text-[11px] text-emerald-300 hover:text-emerald-200 underline font-semibold">🔗 Buka t.me/${escapeHtml(state.botStatus.username)}</a>`
    : '';

  const curRole = String(window.appState?.currentUser?.role || '').toLowerCase();
  const isAdminRole = curRole === 'admin' || curRole === 'owner' || curRole === 'superadmin';
  const botSettingsHtml = isAdminRole
    ? `
      <details ${state.botStatus.running ? '' : 'open'} class="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs">
        <summary class="cursor-pointer font-bold text-sky-300 select-none">⚙️ Koneksi Bot Telegram Live (@BotFather)</summary>
        <div class="mt-2.5 space-y-2">
          ${state.botStatus.running ? `<div class="flex flex-wrap items-center justify-between gap-2 bg-emerald-950/40 border border-emerald-500/30 rounded-lg px-2.5 py-1.5"><span class="text-[11px] text-emerald-300 font-semibold">Bot terhubung & mendengarkan pesan pelanggan secara real-time.</span>${liveBotLink}</div>` : `<div class="text-[11px] text-slate-400">Tempel HTTP API Token dari <span class="text-sky-300 font-semibold">@BotFather</span> di bawah atau isi <code class="text-amber-300">TELEGRAM_BOT_TOKEN</code> di <code class="text-amber-300">fullstack/.env</code>.</div>`}
          <input type="password" id="tg-bot-token-inp" placeholder="Masukkan HTTP API Token dari @BotFather..." class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white" />
          <div class="flex gap-2">
            <button type="button" onclick="window.TelegramOrderQueue.toggleBot('start')" class="flex-1 bg-sky-600 hover:bg-sky-500 text-white font-bold py-1.5 rounded-lg text-xs cursor-pointer">Aktifkan Bot Live</button>
            <button type="button" onclick="window.TelegramOrderQueue.toggleBot('stop')" class="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-1.5 rounded-lg text-xs cursor-pointer">Matikan Bot</button>
          </div>
          ${state.botStatus.lastError ? `<div class="text-[10px] text-rose-400">${escapeHtml(state.botStatus.lastError)}</div>` : ''}
        </div>
      </details>
    `
    : '';

  container.innerHTML = `
    <div class="space-y-3.5">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
        <div>
          <h4 class="text-sm font-bold text-white flex items-center gap-1.5">
            <span>🤖</span> Antrean Pesanan Telegram Live (NLP)
          </h4>
          <p class="text-[10px] text-slate-400">Hanya aktif di Mode Online. Chat dari Telegram dikonversi NLP otomatis setelah semua variabel lengkap.</p>
        </div>
        ${botBadge}
      </div>

      ${botSettingsHtml}

      <div class="space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-white">📋 Draft Pesanan Menunggu ACC (${pendingDrafts.length})</span>
          <button type="button" onclick="window.TelegramOrderQueue.refreshDrafts()" class="text-[11px] text-sky-400 hover:text-sky-300 cursor-pointer">🔄 Muat Ulang</button>
        </div>
        <div class="space-y-2.5">${draftsHtml}</div>
      </div>

      ${historyHtml}
    </div>
  `;
}

async function sendSimChat() {
  const inp = document.getElementById('tg-sim-input');
  const text = inp?.value?.trim();
  if (!text) return;
  inp.value = '';
  state.simChatHistory.push({ from: 'user', text });
  renderTelegramPanel();

  try {
    const res = await fetch(`${resolveApiBase()}/api/telegram-orders/simulate`, {
      method: 'POST',
      headers: storeHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ chatId: state.simChatId, senderName: 'Simulasi Pelanggan', text }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const reply = data?.result?.replyText || data?.message || 'Tidak ada respons.';
    state.simChatHistory.push({ from: 'bot', text: reply });
    if (data?.result?.action === 'CREATE_DRAFT') {
      state.simChatId = 'sim-tg-' + Math.floor(1000 + Math.random() * 9000);
      await refreshDrafts();
    } else {
      renderTelegramPanel();
    }
  } catch (_) {
    const localRes = runLocalFallbackNlp(text);
    state.simChatHistory.push({ from: 'bot', text: localRes.replyText });
    if (localRes.action === 'CREATE_DRAFT') {
      await refreshDrafts();
    } else {
      renderTelegramPanel();
    }
  }
}

function resetSimChat() {
  localSimSession = null;
  state.simChatId = 'sim-tg-' + Math.floor(1000 + Math.random() * 9000);
  state.simChatHistory = [
    { from: 'bot', text: 'Sesi chat baru dimulai. Silakan ketik pesanan pelanggan (contoh: "pesan minyak sania 2 pouch buat Pak Budi").' },
  ];
  renderTelegramPanel();
}

async function approveDraft(id) {
  const pencatatName = (typeof window !== 'undefined' && window.appState?.currentUser?.full_name) || 'Pencatat (Telegram)';
  const draft = (state.drafts || []).find((d) => Number(d.id) === Number(id));
  try {
    const res = await fetch(`${resolveApiBase()}/api/telegram-orders/${id}/approve`, {
      method: 'POST',
      headers: storeHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ pencatatName, sendToKasir: true }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.success) {
      if (typeof window !== 'undefined' && window.alert) {
        window.alert(`✅ Draft #TG-${String(id).padStart(4, '0')} disetujui & dikirim ke Antrean Kasir!`);
      }
      await refreshDrafts();
      return;
    }
  } catch (_) {
    if (draft) {
      const totalNum = Number(draft.total_estimate || 0);
      const orderPayload = {
        invoice: `TG-${String(draft.id).padStart(4, '0')}`,
        customer: draft.customer_name || 'Pelanggan Telegram',
        salesman: pencatatName,
        source: 'TELEGRAM_NLP',
        price_tier: draft.price_tier || 'Eceran',
        payment_method: draft.payment_method || 'Tunai',
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        createdAt: new Date().toISOString(),
        items: (draft.items || []).map((it) => ({
          item_id: it.item_id,
          barcode: it.barcode || '',
          name: it.name,
          qty: Number(it.qty || 1),
          satuan: String(it.uom || it.satuan || 'PCS').toUpperCase(),
          uom: String(it.uom || it.satuan || 'PCS').toUpperCase(),
          harga: Number(it.price || it.harga || 0),
          price: Number(it.price || it.harga || 0),
          subtotal: Number(it.subtotal || 0),
        })),
        itemsCount: (draft.items || []).length,
        total: totalNum,
        totalAmount: `Rp ${totalNum.toLocaleString('id-ID')}`,
      };
      await fetch(`${resolveApiBase()}/api/sales-orders/submit`, {
        method: 'POST',
        headers: storeHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ order: orderPayload }),
      }).catch(() => {});
      const list = readLocalDrafts().map((d) => (Number(d.id) === Number(id) ? { ...d, status: 'APPROVED' } : d));
      writeLocalDrafts(list);
      if (typeof window !== 'undefined' && window.alert) {
        window.alert(`✅ Draft #TG-${String(id).padStart(4, '0')} disetujui & dikirim ke Antrean Kasir!`);
      }
      await refreshDrafts();
    }
  }
}

async function rejectDraft(id) {
  try {
    const res = await fetch(`${resolveApiBase()}/api/telegram-orders/${id}/reject`, {
      method: 'POST',
      headers: storeHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ notes: 'Ditolak oleh Pencatat' }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.success) {
      await refreshDrafts();
      return;
    }
  } catch (_) {
    const list = readLocalDrafts().map((d) => (Number(d.id) === Number(id) ? { ...d, status: 'REJECTED' } : d));
    writeLocalDrafts(list);
    await refreshDrafts();
  }
}

function reviseDraft(id) {
  const draft = (state.drafts || []).find((d) => Number(d.id) === Number(id));
  if (!draft) return;
  let loaded = false;
  if (typeof window.muatDraftTelegramKeTab2 === 'function') {
    loaded = window.muatDraftTelegramKeTab2(draft);
  } else if (typeof window.switchPencatatSubTab === 'function') {
    window.switchPencatatSubTab('nota');
  }
  if (typeof window !== 'undefined' && window.alert) {
    const itemSummary = (draft.items || []).map((it) => `${it.name} (${it.qty} ${it.uom})`).join(', ');
    window.alert(
      loaded
        ? `✏️ Draft #${draft.id} untuk "${draft.customer_name}" (${itemSummary}) sudah dimuat ke Tab 2!\n\nSilakan ubah qty/satuan/item di Tab 2 lalu klik Kirim ke Kasir.`
        : `✏️ Revisi Draft #${draft.id} untuk "${draft.customer_name}":\n${itemSummary}\n\nSilakan sesuaikan item/qty di Tab 2 lalu klik Kirim ke Kasir.`
    );
  }
}

async function toggleBot(action) {
  const token = document.getElementById('tg-bot-token-inp')?.value?.trim() || '';
  try {
    const res = await fetch(`${resolveApiBase()}/api/telegram-orders/config`, {
      method: 'POST',
      headers: storeHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ action, token }),
    });
    const data = await res.json();
    if (data.status) state.botStatus = data.status;
    else if (data.message) state.botStatus.lastError = data.message;
    renderTelegramPanel();
  } catch (err) {
    state.botStatus.lastError = 'Bot Live memerlukan Backend Node/PostgreSQL Online yang aktif.';
    renderTelegramPanel();
  }
}

function attachPencatatObserver() {
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
  const pv = document.getElementById('role-view-pencatat');
  if (!pv) return;
  const obs = new MutationObserver(() => {
    if (!pv.classList.contains('hidden')) {
      syncModeVisibility();
    }
  });
  obs.observe(pv, { attributes: true, attributeFilter: ['class'] });
}

if (typeof window !== 'undefined') {
  window.TelegramOrderQueue = {
    syncModeVisibility,
    refreshDrafts,
    sendSimChat,
    resetSimChat,
    approveDraft,
    rejectDraft,
    reviseDraft,
    toggleBot,
  };

  if (typeof document !== 'undefined') {
    const boot = () => {
      attachPencatatObserver();
      syncModeVisibility();
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 400));
    } else {
      setTimeout(boot, 400);
    }
  }
}
