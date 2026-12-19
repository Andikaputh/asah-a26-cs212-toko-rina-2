/**
 * [PERAN: AI ENGINEERING - NLP ORDER CONVERTER & DIALOG SLOT-FILLING]
 * 1. Klasifikasi Intent (4 kelas DS_Project.ipynb: pesan, tanya_barang, cek_status, lainnya + batal).
 * 2. Ekstraksi Multi-Item {barang, jumlah, satuan} tahan typo & sinkron ke katalog DB.
 * 3. Slot-Filling Dialog Manager: bila ada data kurang/ambigu (satuan belum jelas,
 *    qty belum ada, item mirip lebih dari 1, atau nama pelanggan belum disebut),
 *    bot menanyakan konfirmasi lanjutan dulu sampai semua terpenuhi, baru membuat draft!
 */

const {
  UOM_ALIASES,
  NUMBER_WORDS,
  normalizeChatText,
  splitOrderClauses,
  computeFuzzySimilarity,
} = require('../../data-science/telegram-nlp/textNormalizer');
const { predictMlIntent } = require('../telegram-rag/mlIntentModel');

const STOPWORDS = new Set([
  'pak', 'bu', 'mas', 'mbak', 'kak', 'kakak', 'bang', 'min', 'admin', 'om', 'tante', 'bos', 'gan', 'sis', 'bro',
  'toko', 'rina', 'tolong', 'minta', 'dong', 'nih', 'ya', 'yah', 'yaa', 'yahh', 'sih', 'deh', 'kok', 'kan',
  'saya', 'aku', 'kami', 'gue', 'gua', 'gw', 'ane',
  'pesan', 'pesen', 'psn', 'order', 'orderan', 'pesanan', 'beli', 'belanja', 'belanjaan',
  'kirim', 'kirimkan', 'antar', 'mau', 'pengen', 'ingin', 'pingin', 'pgn', 'pengin', 'butuh',
  'boleh', 'bisa', 'coba', 'ambil', 'tambah', 'untuk', 'buat', 'dari', 'ke', 'di', 'yang', 'ada',
  'sama', 'dan', 'terus', 'lagi', 'aja', 'saja', 'sekarang', 'hari', 'ini',
  'barang', 'barangnya', 'produk', 'produknya', 'sesuatu',
]);

function classifyIntent(rawText) {
  const norm = normalizeChatText(rawText);
  if (!norm) return { intent: 'lainnya', confidence: 0.2, normalized: '' };

  if (/^(batal|cancel|gak jadi|tidak jadi|ulang|reset)$/i.test(norm)) {
    return { intent: 'batal', confidence: 0.98, normalized: norm };
  }

  const hasExplicitBuyVerb = /\b(pesan|pesen|order|kirim|kirimkan|antar|beli|belanja|bungkus|checkout)\b/.test(norm);
  const isInquiryMeta = /\b(nanya|tanya|bertanya|ngobrol|bisa\s+bantu|kamu\s+bisa|bot\s+apa|siapa\s+kamu|fitur\s+apa|boleh\s+ga|boleh\s+gak|boleh\s+tidak)\b/.test(norm);

  const orderScore =
    (hasExplicitBuyVerb ? 0.55 : 0) +
    (/\b\d+\b/.test(norm) ? 0.25 : 0) +
    (Object.keys(UOM_ALIASES).some((u) => new RegExp(`\\b${u}\\b`).test(norm)) ? 0.2 : 0) -
    (isInquiryMeta && !hasExplicitBuyVerb ? 0.5 : 0);

  const askStockScore =
    (/\b(masih|ada|stok|ready|tersedia|harga|berapa|jual)\b/.test(norm) ? 0.55 : 0) +
    (/\?/.test(String(rawText || '')) || /\b(tidak|apa|kah|ya)\b/.test(norm) ? 0.25 : 0) -
    (/\b(pesan|order|kirim|antar|beli)\b/.test(norm) ? 0.45 : 0);

  const statusScore =
    (/\b(status|sampai mana|sudah dikirim|dikirim belum|resi|antrean|nota saya|pesanan saya)\b/.test(norm) ? 0.8 : 0);

  const otherScore =
    (isInquiryMeta && !hasExplicitBuyVerb ? 0.85 : 0) ||
    (/\b(rekening|transfer|alamat|buka jam|tutup jam|lokasi|wa|terima kasih|makasih|halo|hai|assalamualaikum)\b/.test(norm) && orderScore < 0.4
      ? 0.75
      : 0);

  const scores = [
    { intent: 'pesan', score: Math.min(0.99, Math.max(0.05, orderScore)) },
    { intent: 'tanya_barang', score: Math.min(0.99, Math.max(0.05, askStockScore)) },
    { intent: 'cek_status', score: Math.min(0.99, Math.max(0.05, statusScore)) },
    { intent: 'lainnya', score: Math.min(0.99, Math.max(0.1, otherScore)) },
  ];
  scores.sort((a, b) => b.score - a.score);
  const topRule = scores[0];

  // Gabungkan dengan Model ML Lokal terlatih (Softmax + Hybrid TF-IDF)
  const ml = predictMlIntent(rawText);
  const isBudgetAsk = /\b(budget|anggaran|punya\s*uang|bawa\s*uang|dana|paket\s*belanja)\b/i.test(rawText);
  if (isBudgetAsk || (ml.loaded && ml.confidence >= 0.52 && ml.intent === 'hitung_budget')) {
    return { intent: 'lainnya', confidence: Math.max(0.85, ml.confidence || 0), normalized: norm, mlIntent: 'hitung_budget', mlUsed: true };
  }
  if (ml.loaded && ml.confidence >= 0.52) {
    if (ml.intent === 'salam') return { intent: 'salam', confidence: ml.confidence, normalized: norm, mlUsed: true };
    if (ml.intent === 'terima_kasih') return { intent: 'terima_kasih', confidence: ml.confidence, normalized: norm, mlUsed: true };
    if (ml.intent === 'cek_status') return { intent: 'cek_status', confidence: ml.confidence, normalized: norm, mlUsed: true };
    if (ml.intent === 'pesan' && hasExplicitBuyVerb) {
      return { intent: 'pesan', confidence: ml.confidence, normalized: norm, mlUsed: true };
    }
    if (['obrolan_terbuka', 'lihat_katalog', 'rekomendasi', 'faq_toko', 'tanya_harga_stok'].includes(ml.intent) && !hasExplicitBuyVerb) {
      return { intent: 'lainnya', confidence: ml.confidence, normalized: norm, mlIntent: ml.intent, mlUsed: true };
    }
  }

  return { intent: topRule.intent, confidence: Number(topRule.score.toFixed(2)), normalized: norm, mlIntent: ml.intent };
}

function extractCustomerHint(rawText) {
  const m = String(rawText || '').match(/\b(?:untuk|buat|atas nama|pelanggan|warung|toko)\s+([a-zA-Z0-9 .]{2,35})/i);
  if (m && m[1]) {
    const candidate = m[1]
      .replace(/\b(ya|dong|tolong|segera|hari ini|eceran|grosir|tunai|cash|transfer|bca|qris|tempo|bon|kredit|bayar|tarif)\b/gi, '')
      .trim();
    if (candidate.length >= 2) return candidate;
  }
  return '';
}

function extractPriceTier(rawText) {
  const s = String(rawText || '').toLowerCase();
  if (/\bgrosir\b/.test(s)) return 'Grosir';
  if (/\becer(an)?\b/.test(s)) return 'Eceran';
  return '';
}

function extractPaymentMethod(rawText) {
  const s = String(rawText || '').toLowerCase();
  if (/\b(tunai|cash|kontan)\b/.test(s)) return 'Tunai';
  if (/\b(transfer|tf|bca|bank)\b/.test(s)) return 'Transfer';
  if (/\b(qris|qr)\b/.test(s)) return 'QRIS';
  if (/\b(tempo|bon|kredit|hutang|piutang|utang)\b/.test(s)) return 'Tempo';
  return '';
}

function stripCustomerSegment(rawText) {
  return String(rawText || '')
    .replace(/\b(?:untuk|buat|atas nama)\s+[a-zA-Z0-9 .]{2,35}/gi, '')
    .replace(/\b(grosir|eceran|ecer|tunai|cash|kontan|transfer|bca|qris|tempo|kredit|bon)\b/gi, '')
    .trim();
}

function scoreCatalogItem(queryTokens, item) {
  const itemTokens = normalizeChatText(item.name || '')
    .split(' ')
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
  if (!queryTokens.length || !itemTokens.length) return 0;

  let totalScore = 0;
  let matchedCount = 0;

  for (const qt of queryTokens) {
    let bestToken = 0;
    for (const it of itemTokens) {
      if (qt === it) {
        bestToken = 1.0;
        break;
      }
      if (it.includes(qt) || qt.includes(it)) {
        bestToken = Math.max(bestToken, 0.86);
      } else {
        const sim = computeFuzzySimilarity(qt, it);
        if (sim >= 0.65) bestToken = Math.max(bestToken, sim * 0.9);
      }
    }
    if (bestToken >= 0.62) {
      totalScore += bestToken;
      matchedCount++;
    }
  }

  if (matchedCount === 0) return 0;
  const queryCoverage = matchedCount / queryTokens.length;
  const itemCoverage = matchedCount / itemTokens.length;
  const avgTokenSim = totalScore / matchedCount;
  return Number((avgTokenSim * 0.55 + queryCoverage * 0.35 + itemCoverage * 0.1).toFixed(3));
}

function parseClause(rawClause, catalogItems) {
  const norm = normalizeChatText(rawClause);
  const tokens = norm.split(' ').filter(Boolean);

  let qty = null;
  let uom = null;
  const productTokens = [];

  for (const tok of tokens) {
    if (qty === null && /^\d+([.,]\d+)?$/.test(tok)) {
      qty = Number(tok.replace(',', '.'));
      continue;
    }
    if (qty === null && NUMBER_WORDS[tok] !== undefined) {
      qty = NUMBER_WORDS[tok];
      continue;
    }
    if (!uom && UOM_ALIASES[tok]) {
      // 'pak' at start of clause before qty is usually greeting "Pak", not unit "PACK"
      if (tok === 'pak' && qty === null) {
        continue;
      }
      uom = UOM_ALIASES[tok];
      continue;
    }
    if (!STOPWORDS.has(tok) && tok.length >= 2) {
      productTokens.push(tok);
    }
  }

  if (!productTokens.length) return null;

  const ranked = (catalogItems || [])
    .map((item) => ({ item, score: scoreCatalogItem(productTokens, item) }))
    .filter((r) => r.score >= 0.52)
    .sort((a, b) => b.score - a.score);

  const top = ranked[0] || null;
  const second = ranked[1] || null;

  const missingSlots = [];
  let candidates = [];
  let matchedItem = top ? top.item : null;

  // Ambiguitas bila 2+ produk skornya hampir sama (atau seri)
  if (top && second && ((top.score - second.score) < 0.05 || (top.score < 0.92 && (top.score - second.score) < 0.12))) {
    candidates = ranked.slice(0, 3).map((r) => r.item);
    matchedItem = null;
    missingSlots.push('disambiguate_item');
  } else if (!top) {
    missingSlots.push('unknown_item');
  }

  if (qty === null || qty <= 0) {
    missingSlots.push('qty');
  }

  if (matchedItem) {
    const availUoms = Array.isArray(matchedItem.uoms) && matchedItem.uoms.length
      ? matchedItem.uoms.map((u) => String(u.uom || '').toUpperCase())
      : [String(matchedItem.base_uom || 'PCS').toUpperCase()];

    // Selalu tanyakan satuan bila pelanggan belum menyebut satuan secara eksplisit
    if (!uom) {
      missingSlots.push('uom');
    } else if (!availUoms.includes(uom)) {
      missingSlots.push('uom');
      uom = null;
    }
  }

  return {
    rawClause,
    productQuery: productTokens.join(' '),
    qty,
    uom,
    matchedItem,
    candidates,
    confidence: top ? top.score : 0,
    missingSlots,
  };
}

function buildItemPayload(parsed) {
  const item = parsed.matchedItem;
  const uomUpper = String(parsed.uom || item.base_uom || 'PCS').toUpperCase();
  const uomRow = (item.uoms || []).find((u) => String(u.uom || '').toUpperCase() === uomUpper);
  const price = Number(uomRow?.sell_price || item.sell_price || 0);
  const qty = Number(parsed.qty || 1);
  return {
    item_id: item.id,
    barcode: item.barcode || '',
    name: item.name,
    qty,
    uom: uomUpper,
    price,
    subtotal: Math.round(qty * price),
    stock_base: Number(item.stock || 0),
    base_uom: String(item.base_uom || 'PCS').toUpperCase(),
    confidence: parsed.confidence,
  };
}

function mainMenuButtons() {
  return [
    [
      { text: '📋 Lihat Katalog & Harga', callback_data: 'CMD_KATALOG' },
      { text: '🔍 Cek Harga / Stok', callback_data: 'CMD_CEK_HARGA' },
    ],
    [
      { text: '🛒 Mulai Pesan Barang', callback_data: 'CMD_MULAI_PESAN' },
      { text: '📦 Cek Status Pesanan', callback_data: 'CMD_STATUS' },
    ],
  ];
}

function formatItemUomPrices(item) {
  if (Array.isArray(item.uoms) && item.uoms.length) {
    return item.uoms
      .map((u) => `${String(u.uom || '').toUpperCase()}: Rp ${Number(u.sell_price || 0).toLocaleString('id-ID')}`)
      .join(' | ');
  }
  return `${String(item.base_uom || 'PCS').toUpperCase()}: Rp ${Number(item.sell_price || 0).toLocaleString('id-ID')}`;
}

function buildCatalogCategoriesResponse(catalogItems = []) {
  const cats = Array.from(
    new Set(
      (catalogItems || [])
        .map((it) => String(it.category || 'Umum').trim())
        .filter(Boolean)
    )
  ).sort();

  const available = (catalogItems || []).filter((it) => Number(it.stock || 0) > 0);
  const sample = (available.length ? available : catalogItems).slice(0, 8);
  const lines = sample.map(
    (it, i) =>
      `${i + 1}. *${it.name}* (${it.category || 'Umum'})\n   💰 ${formatItemUomPrices(it)} • Stok: ${Number(it.stock || 0)} ${String(it.base_uom || 'PCS').toUpperCase()}`
  );

  return {
    action: 'REPLY_ONLY',
    intent: 'katalog',
    confidence: 1,
    replyText:
      `📋 *Katalog & Daftar Harga Toko Rina 2* (${(catalogItems || []).length} produk tersedia)\n` +
      `📂 Kategori: ${cats.join(', ')}\n\n` +
      `${lines.join('\n')}\n\n` +
      `Mau cek barang lain atau kategori tertentu? Ketik saja nama barang/kategorinya (cth: *"harga beras"*, *"ada kopi apa?"*, atau *"beli sariwangi 1 dus"*).`,
  };
}

function buildCategoryPageResponse(catalogItems = [], category = 'ALL', page = 0) {
  const catLower = String(category || 'ALL').trim().toLowerCase();
  const filtered = catLower === 'all'
    ? (catalogItems || [])
    : (catalogItems || []).filter((it) => String(it.category || 'Umum').trim().toLowerCase() === catLower);

  const pageSize = 5;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.max(0, Math.min(page, totalPages - 1));
  const slice = filtered.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const lines = slice.map((it, idx) => {
    const num = safePage * pageSize + idx + 1;
    return `${num}. *${it.name}*\n   💰 ${formatItemUomPrices(it)}\n   📦 Stok: ${Number(it.stock || 0)} ${String(it.base_uom || 'PCS').toUpperCase()}`;
  });

  const rows = slice.map((it) => {
    const shortName = String(it.name || '').slice(0, 24);
    return [{ text: `🛒 Pesan: ${shortName}`, callback_data: `CMD_ORDER:${String(it.id).slice(0, 45)}` }];
  });

  const navRow = [];
  if (safePage > 0) {
    navRow.push({ text: '⬅️ Sebelumnya', callback_data: `CMD_CAT:${String(category).slice(0, 40)}:${safePage - 1}` });
  }
  if (safePage + 1 < totalPages) {
    navRow.push({ text: '➡️ Berikutnya', callback_data: `CMD_CAT:${String(category).slice(0, 40)}:${safePage + 1}` });
  }
  if (navRow.length) rows.push(navRow);

  rows.push([
    { text: '📂 Kategori Lain', callback_data: 'CMD_KATALOG' },
    { text: '🏠 Menu Utama', callback_data: 'CMD_MENU' },
  ]);

  const titleCat = catLower === 'all' ? 'Semua Barang' : category;
  return {
    action: 'REPLY_ONLY',
    intent: 'katalog',
    confidence: 1,
    inlineButtons: rows,
    replyText: slice.length
      ? `🛍️ *Kategori: ${titleCat}* (Hal. ${safePage + 1}/${totalPages})\n\n${lines.join('\n\n')}\n\nKlik tombol barang di bawah jika ingin langsung pesan:`
      : `Belum ada barang di kategori *${titleCat}*.`,
  };
}

function buildItemPriceDetailResponse(item) {
  return {
    action: 'REPLY_ONLY',
    intent: 'tanya_barang',
    confidence: 0.96,
    inlineButtons: [
      [{ text: `🛒 Pesan ${String(item.name || '').slice(0, 24)}`, callback_data: `CMD_ORDER:${String(item.id).slice(0, 45)}` }],
      [
        { text: '🔍 Cek Barang Lain', callback_data: 'CMD_CEK_HARGA' },
        { text: '📋 Lihat Katalog', callback_data: 'CMD_KATALOG' },
      ],
    ],
    replyText:
      `📦 *${item.name}*\n` +
      `Stok Tersedia: *${Number(item.stock || 0)} ${String(item.base_uom || 'PCS').toUpperCase()}*\n` +
      `Daftar Harga:\n• ${formatItemUomPrices(item).replace(/ \| /g, '\n• ')}\n\n` +
      `Klik tombol di bawah untuk langsung memesan barang ini ya Kak!`,
  };
}

class TelegramDialogManager {
  constructor() {
    this.sessions = new Map();
  }

  getSession(chatId) {
    return this.sessions.get(String(chatId)) || null;
  }

  clearSession(chatId) {
    this.sessions.delete(String(chatId));
  }

  processMessage({ chatId, senderName = '', text = '', catalogItems = [] }) {
    const key = String(chatId || 'default');
    const trimmed = String(text || '').trim();

    if (
      /^(\/start|CMD_MENU|menu|h+a+l+o+|h+e+l+o+|h+a+i+|h+i+|ass?alamu'?alaikum|permisi|punten|selamat\s+(pagi|siang|sore|malam)|pagi|siang|sore|malam|tes+|test|ping|p)\b/i.test(trimmed) ||
      /^(kak|min|admin|bang|bos|mas|mbak|pak|bu)[!.,?\s]*$/i.test(trimmed)
    ) {
      this.sessions.delete(key);
      return {
        action: 'REPLY_ONLY',
        intent: 'salam',
        confidence: 1,
        replyText:
          'Halo Kak! Selamat datang di *Toko Rina 2* 😊\n\n' +
          'Saya asisten virtual toko ini. Kakak bisa langsung ngobrol atau tanya apa saja:\n' +
          '• Cek stok & harga barang (cth: *"harga sariwangi berapa?"* atau *"minyak goreng paling murah apa?"*)\n' +
          '• Tanya info toko (cth: *"buka jam berapa?"*, *"bisa bayar QRIS?"*)\n' +
          '• Langsung pesan barang (cth: *"beli sariwangi 1 dus"* atau *"pesan minyak sania 2 pouch"*)',
      };
    }

    if (/^(terima\s*kasih|makasih|makasi|thanks|thank\s*you|thx|oke\s*makasih|sip|mantap)(\s+(kak|min|admin|bang|bos|mas|mbak|pak|bu|ya|yah))?[!.,?\s]*$/i.test(trimmed)) {
      return {
        action: 'REPLY_ONLY',
        intent: 'terima_kasih',
        confidence: 1,
        replyText: 'Sama-sama Kak! 😊 Senang bisa membantu. Kalau ada yang ingin ditanyakan atau dipesan lagi, langsung chat saja ya!',
      };
    }

    if (trimmed === 'CMD_KATALOG' || /^(katalog|daftar harga|list harga|list barang|daftar barang)$/i.test(trimmed)) {
      this.sessions.delete(key);
      const cats = Array.from(new Set((catalogItems || []).map((it) => String(it.category || 'Umum').trim()).filter(Boolean))).sort();
      const sampleLines = (catalogItems || []).slice(0, 6).map((it, i) => `${i + 1}. *${it.name}* — ${formatItemUomPrices(it)} (Stok: ${Number(it.stock || 0)} ${String(it.base_uom || 'PCS').toUpperCase()})`);
      return {
        action: 'REPLY_ONLY',
        intent: 'katalog',
        confidence: 1,
        replyText:
          `📋 *Daftar Produk Toko Rina 2* (${(catalogItems || []).length} item, kategori: ${cats.join(', ')})\n\n` +
          `${sampleLines.join('\n')}\n\n` +
          'Kakak mau cek harga barang tertentu atau langsung pesan? Ketik saja nama barangnya ya!',
      };
    }

    if (trimmed.startsWith('CMD_CAT:')) {
      const parts = trimmed.split(':');
      const cat = parts[1] || 'ALL';
      const page = Number(parts[2] || 0);
      return buildCategoryPageResponse(catalogItems, cat, Number.isFinite(page) ? page : 0);
    }

    if (trimmed === 'CMD_CEK_HARGA') {
      this.sessions.set(key, {
        chatId: key,
        senderName: senderName || 'Pelanggan Telegram',
        waitingFor: { type: 'check_price_query' },
        rawMessages: [text],
        resolvedItems: [],
        pendingItems: [],
      });
      return {
        action: 'ASK_CLARIFICATION',
        intent: 'tanya_barang',
        inlineButtons: [
          [{ text: '📋 Lihat Katalog Lengkap', callback_data: 'CMD_KATALOG' }],
          [{ text: '🏠 Menu Utama', callback_data: 'CMD_MENU' }],
        ],
        replyText: '🔍 Ketik nama barang yang ingin Kakak cek harga & stoknya (contoh: *sariwangi*, *minyak sania*, atau *beras*).',
      };
    }

    if (trimmed === 'CMD_MULAI_PESAN') {
      return {
        action: 'REPLY_ONLY',
        intent: 'pesan',
        inlineButtons: [
          [{ text: '📋 Pilih Barang dari Katalog', callback_data: 'CMD_KATALOG' }],
          [{ text: '🏠 Menu Utama', callback_data: 'CMD_MENU' }],
        ],
        replyText:
          '🛒 *Cara Pesan Cepat:*\n' +
          '1. Langsung ketik pesanan Kakak (contoh: *beli sariwangi 2 dus* atau *pesan minyak sania 1*)\n' +
          '2. Atau klik *Pilih Barang dari Katalog* di bawah untuk memilih barang pakai tombol!',
      };
    }

    if (trimmed === 'CMD_STATUS') {
      return {
        action: 'REPLY_ONLY',
        intent: 'cek_status',
        inlineButtons: mainMenuButtons(),
        replyText: '📦 Pesanan yang sudah selesai dikonfirmasi akan langsung masuk ke antrean Kasir Toko Rina 2 untuk diproses. Sebutkan nama warung/pelanggan bila ingin cek lebih lanjut.',
      };
    }

    if (trimmed.startsWith('CMD_ORDER:')) {
      const targetId = trimmed.slice('CMD_ORDER:'.length).trim();
      const matched = (catalogItems || []).find((it) => String(it.id) === targetId);
      if (!matched) {
        return {
          action: 'REPLY_ONLY',
          intent: 'tanya_barang',
          inlineButtons: mainMenuButtons(),
          replyText: 'Maaf Kak, barang tersebut tidak ditemukan di katalog aktif. Silakan pilih dari katalog lagi ya.',
        };
      }
      const existingSess = this.sessions.get(key);
      const session = (existingSess && Array.isArray(existingSess.resolvedItems))
        ? existingSess
        : {
            chatId: key,
            senderName: senderName || 'Pelanggan Telegram',
            customerName: '',
            priceTier: 'Standar',
            paymentMethod: '',
            confirmedNoMoreItems: false,
            rawMessages: [],
            resolvedItems: [],
            pendingItems: [],
            waitingFor: null,
          };
      session.rawMessages.push(`Pilih ${matched.name}`);
      session.confirmedNoMoreItems = false;
      session.waitingFor = null;
      session.pendingItems.push({
        rawClause: matched.name,
        productQuery: matched.name,
        qty: null,
        uom: null,
        matchedItem: matched,
        candidates: [],
        confidence: 0.98,
        missingSlots: ['qty', 'uom'],
      });
      return this._advanceDialog(key, session);
    }

    const existing = this.sessions.get(key);
    const intentRes = classifyIntent(text);

    if (intentRes.intent === 'batal') {
      this.sessions.delete(key);
      return {
        action: 'CANCELLED',
        intent: 'batal',
        confidence: intentRes.confidence,
        replyText: 'Baik Kak, pesanan dibatalkan. Silakan kirim chat baru kapan saja kalau ingin pesan lagi.',
      };
    }

    // Jika sedang menunggu jawaban klarifikasi slot dari chat sebelumnya
    if (existing && existing.waitingFor) {
      return this._handleSlotReply(key, existing, text, catalogItems);
    }

    if (intentRes.intent === 'tanya_barang') {
      if (/\b(katalog|daftar harga|list harga|list barang|daftar barang)\b/i.test(trimmed)) {
        return buildCatalogCategoriesResponse(catalogItems);
      }
      const clauses = splitOrderClauses(text);
      const parsed = parseClause(clauses[0] || text, catalogItems);
      if (parsed && parsed.matchedItem) {
        return buildItemPriceDetailResponse(parsed.matchedItem);
      }
      if (parsed && Array.isArray(parsed.candidates) && parsed.candidates.length) {
        return {
          action: 'REPLY_ONLY',
          intent: 'tanya_barang',
          confidence: intentRes.confidence,
          inlineButtons: parsed.candidates.map((c) => [{ text: `🔍 ${String(c.name).slice(0, 28)}`, callback_data: `CMD_ORDER:${String(c.id).slice(0, 45)}` }]),
          replyText: `Ada beberapa produk mirip "${parsed.productQuery}" Kak. Klik salah satu untuk langsung pesan, atau buka katalog:`,
        };
      }
      return {
        action: 'REPLY_ONLY',
        intent: 'tanya_barang',
        confidence: intentRes.confidence,
        inlineButtons: [
          [{ text: '📋 Lihat Katalog & Harga', callback_data: 'CMD_KATALOG' }],
          [{ text: '🔍 Cek Barang Lain', callback_data: 'CMD_CEK_HARGA' }],
        ],
        replyText: 'Maaf Kak, item yang ditanyakan belum ditemukan di katalog toko. Klik *Lihat Katalog & Harga* untuk melihat semua barang kami.',
      };
    }

    if (intentRes.intent === 'cek_status') {
      return {
        action: 'REPLY_ONLY',
        intent: 'cek_status',
        confidence: intentRes.confidence,
        inlineButtons: mainMenuButtons(),
        replyText: 'Pesanan Kakak sedang dipantau oleh tim toko kami. Mohon sebutkan nama pelanggan/warung bila ingin dicek lebih lanjut.',
      };
    }

    if (intentRes.intent !== 'pesan') {
      return {
        action: 'REPLY_ONLY',
        intent: intentRes.intent,
        confidence: intentRes.confidence,
        inlineButtons: mainMenuButtons(),
        replyText: 'Halo Kak! Pilih menu di bawah untuk lihat katalog/cek harga, atau langsung ketik pesanan (contoh: *beli sariwangi 1*).',
      };
    }

    // Intent == 'pesan': ekstrak seluruh item & mulai dialog slot-filling bila ada yang kurang
    const customerHint = extractCustomerHint(text);
    const priceTierHint = extractPriceTier(text);
    const paymentHint = extractPaymentMethod(text);
    const orderBody = stripCustomerSegment(text);
    const clauses = splitOrderClauses(orderBody);
    const parsedList = clauses.map((c) => parseClause(c, catalogItems)).filter(Boolean);

    if (!parsedList.length) {
      return {
        action: 'ASK_CLARIFICATION',
        intent: 'pesan',
        confidence: intentRes.confidence,
        replyText:
          'Siap Kak! 😊 Mau pesan barang apa dan berapa banyak? Langsung ketik saja nama barang & jumlahnya ya (contoh: *beli sariwangi 1 dus* atau *pesan minyak sania 2 pouch*), atau ketik *daftar harga* kalau mau lihat barang yang tersedia.',
      };
    }

    const allUnknownNoQty = parsedList.every(
      (p) => p.missingSlots.includes('unknown_item') && p.qty === null && !p.uom
    );
    if (allUnknownNoQty) {
      return {
        action: 'REPLY_ONLY',
        intent: 'lainnya',
        confidence: 0.6,
        replyText:
          'Siap Kak! 😊 Mau tanya-tanya dulu atau mau pesan barang apa nih? Ketik saja nama barangnya ya!',
      };
    }

    const session = {
      chatId: key,
      senderName: senderName || 'Pelanggan Telegram',
      customerName: customerHint || '',
      priceTier: priceTierHint || '',
      paymentMethod: paymentHint || '',
      confirmedNoMoreItems: false,
      rawMessages: [text],
      resolvedItems: [],
      pendingItems: [],
      waitingFor: null,
    };

    for (const p of parsedList) {
      if (p.missingSlots.length === 0 && p.matchedItem) {
        session.resolvedItems.push(buildItemPayload(p));
      } else {
        session.pendingItems.push(p);
      }
    }

    return this._advanceDialog(key, session);
  }

  _handleSlotReply(key, session, replyText, catalogItems) {
    session.rawMessages.push(replyText);
    const w = session.waitingFor;
    const norm = normalizeChatText(replyText);

    if (w.type === 'check_price_query') {
      this.sessions.delete(key);
      const parsed = parseClause(replyText, catalogItems);
      if (parsed && parsed.matchedItem) {
        return buildItemPriceDetailResponse(parsed.matchedItem);
      }
      if (parsed && Array.isArray(parsed.candidates) && parsed.candidates.length) {
        const rows = parsed.candidates.map((c) => [{ text: `🛒 ${String(c.name).slice(0, 28)}`, callback_data: `CMD_ORDER:${String(c.id).slice(0, 45)}` }]);
        rows.push([{ text: '📋 Lihat Katalog', callback_data: 'CMD_KATALOG' }]);
        return {
          action: 'REPLY_ONLY',
          intent: 'tanya_barang',
          inlineButtons: rows,
          replyText: `Ditemukan beberapa produk mirip "${replyText}". Klik salah satu untuk langsung pesan:`,
        };
      }
      return {
        action: 'REPLY_ONLY',
        intent: 'tanya_barang',
        inlineButtons: [
          [{ text: '📋 Lihat Katalog Lengkap', callback_data: 'CMD_KATALOG' }],
          [{ text: '🔍 Coba Cari Lagi', callback_data: 'CMD_CEK_HARGA' }],
        ],
        replyText: `Maaf Kak, barang "${replyText}" tidak ditemukan di katalog toko kami.`,
      };
    }

    if (w.type === 'customer_name') {
      const cleanName = String(replyText || '').replace(/^(nama|untuk|buat|atas nama)\s+/i, '').trim();
      if (cleanName.length >= 2) {
        session.customerName = cleanName;
        session.waitingFor = null;
        return this._advanceDialog(key, session);
      }
      return {
        action: 'ASK_CLARIFICATION',
        intent: 'pesan',
        replyText: 'Mohon tulis nama pembeli/warungnya ya Kak (minimal 2 huruf).',
      };
    }

    if (w.type === 'price_tier') {
      const tier = extractPriceTier(replyText);
      if (!tier) {
        return {
          action: 'ASK_CLARIFICATION',
          intent: 'pesan',
          replyText: 'Pilih tarif penjualannya ya Kak: *Eceran* atau *Grosir*?',
        };
      }
      session.priceTier = tier;
      session.waitingFor = null;
      return this._advanceDialog(key, session);
    }

    if (w.type === 'payment_method') {
      const pm = extractPaymentMethod(replyText);
      if (!pm) {
        return {
          action: 'ASK_CLARIFICATION',
          intent: 'pesan',
          replyText: 'Pilih metode pembayarannya ya Kak: *Tunai*, *Transfer*, *QRIS*, atau *Tempo*?',
        };
      }
      session.paymentMethod = pm;
      session.waitingFor = null;
      return this._advanceDialog(key, session);
    }

    if (w.type === 'confirm_more_items') {
      if (/^(tidak|tidak ada|gak|gak ada|ga|ga ada|nggak|nggak ada|gk|cukup|sudah|udah|selesai|pas|lanjut|oke|ok|no|tdk)$/i.test(norm)) {
        session.confirmedNoMoreItems = true;
        session.waitingFor = null;
        return this._advanceDialog(key, session);
      }
      if (/^(ya|iya|ada|mau|tambah|nambah|mau tambah|tambah lagi)$/i.test(norm)) {
        return {
          action: 'ASK_CLARIFICATION',
          intent: 'pesan',
          pendingSlots: ['confirm_more_items'],
          inlineButtons: [[{ text: '✅ Batal Tambah & Simpan Draft', callback_data: 'cukup' }]],
          replyText: 'Baik Kak, silakan ketik nama barang & jumlah tambahan ya (contoh: *kopi kapal api 2 dus*).',
        };
      }
      const extraClauses = splitOrderClauses(stripCustomerSegment(replyText));
      const extraParsed = extraClauses.map((c) => parseClause(c, catalogItems)).filter(Boolean);
      if (!extraParsed.length) {
        return {
          action: 'ASK_CLARIFICATION',
          intent: 'pesan',
          pendingSlots: ['confirm_more_items'],
          replyText: 'Barang tambahannya belum terbaca jelas Kak. Ketik nama barang & jumlah (cth: *sania 2 pouch*), atau balas *tidak* / *cukup* untuk simpan ke draft.',
        };
      }
      for (const p of extraParsed) {
        if (p.missingSlots.length === 0 && p.matchedItem) {
          session.resolvedItems.push(buildItemPayload(p));
        } else {
          session.pendingItems.push(p);
        }
      }
      session.confirmedNoMoreItems = false;
      session.waitingFor = null;
      return this._advanceDialog(key, session);
    }

    const target = session.pendingItems[0];
    if (!target) {
      session.waitingFor = null;
      return this._advanceDialog(key, session);
    }

    if (w.type === 'disambiguate_item') {
      const idxMatch = norm.match(/\b([1-3])\b/);
      let picked = null;
      if (idxMatch && target.candidates[Number(idxMatch[1]) - 1]) {
        picked = target.candidates[Number(idxMatch[1]) - 1];
      } else {
        const reParsed = parseClause(replyText, target.candidates);
        if (reParsed && reParsed.matchedItem) picked = reParsed.matchedItem;
      }

      if (!picked) {
        return {
          action: 'ASK_CLARIFICATION',
          intent: 'pesan',
          replyText: `Maaf Kak, pilih nomor 1–${target.candidates.length} ya:\n` +
            target.candidates.map((c, i) => `${i + 1}) ${c.name}`).join('\n'),
        };
      }
      target.matchedItem = picked;
      target.missingSlots = target.missingSlots.filter((s) => s !== 'disambiguate_item');
      if (!target.uom && !target.missingSlots.includes('uom')) {
        target.missingSlots.push('uom');
      }
    } else if (w.type === 'unknown_item') {
      const reParsed = parseClause(`${target.qty || ''} ${target.uom || ''} ${replyText}`, catalogItems);
      if (!reParsed || (!reParsed.matchedItem && !reParsed.candidates.length)) {
        return {
          action: 'ASK_CLARIFICATION',
          intent: 'pesan',
          replyText: `Barang "${replyText}" belum ketemu di katalog kami Kak. Coba ketik nama merek lainnya, atau ketik *batal* untuk membatalkan.`,
        };
      }
      target.matchedItem = reParsed.matchedItem;
      target.candidates = reParsed.candidates;
      target.confidence = reParsed.confidence;
      target.missingSlots = reParsed.missingSlots.filter((s) => s !== 'qty' || target.qty == null);
    } else if (w.type === 'qty') {
      const numMatch = norm.match(/\b(\d+([.,]\d+)?)\b/);
      let parsedQty = numMatch ? Number(numMatch[1].replace(',', '.')) : null;
      if (!parsedQty) {
        for (const tok of norm.split(' ')) {
          if (NUMBER_WORDS[tok] !== undefined) {
            parsedQty = NUMBER_WORDS[tok];
            break;
          }
        }
      }
      if (!parsedQty || parsedQty <= 0) {
        return {
          action: 'ASK_CLARIFICATION',
          intent: 'pesan',
          replyText: `Untuk *${target.matchedItem.name}*, mau pesan berapa jumlahnya Kak? (contoh: *2*)`,
        };
      }
      target.qty = parsedQty;
      target.missingSlots = target.missingSlots.filter((s) => s !== 'qty');
    } else if (w.type === 'uom') {
      const availUoms = (target.matchedItem.uoms || []).map((u) => String(u.uom || '').toUpperCase());
      let chosenUom = null;
      for (const tok of norm.split(' ')) {
        const mapped = UOM_ALIASES[tok] || tok.toUpperCase();
        if (availUoms.includes(mapped)) {
          chosenUom = mapped;
          break;
        }
      }
      if (!chosenUom) {
        return {
          action: 'ASK_CLARIFICATION',
          intent: 'pesan',
          replyText: `Untuk *${target.matchedItem.name}*, silakan pilih satuan yang tersedia: *${availUoms.join(' / ')}*.`,
        };
      }
      target.uom = chosenUom;
      target.missingSlots = target.missingSlots.filter((s) => s !== 'uom');
    }

    if (target.missingSlots.length === 0 && target.matchedItem) {
      session.resolvedItems.push(buildItemPayload(target));
      session.pendingItems.shift();
    }
    session.waitingFor = null;
    return this._advanceDialog(key, session);
  }

  _advanceDialog(key, session) {
    if (session.pendingItems.length > 0) {
      const next = session.pendingItems[0];
      if (next.missingSlots.includes('disambiguate_item')) {
        session.waitingFor = { type: 'disambiguate_item' };
        this.sessions.set(key, session);
        return {
          action: 'ASK_CLARIFICATION',
          intent: 'pesan',
          pendingSlots: next.missingSlots,
          replyText: `Maksudnya yang mana Kak untuk "${next.productQuery}"? Balas angkanya ya:\n` +
            next.candidates.map((c, i) => `${i + 1}) ${c.name}`).join('\n'),
        };
      }
      if (next.missingSlots.includes('unknown_item')) {
        session.waitingFor = { type: 'unknown_item' };
        this.sessions.set(key, session);
        return {
          action: 'ASK_CLARIFICATION',
          intent: 'pesan',
          pendingSlots: next.missingSlots,
          replyText: `Maaf Kak, produk "${next.productQuery}" tidak ditemukan di katalog toko. Maksudnya barang apa ya?`,
        };
      }
      if (next.missingSlots.includes('qty')) {
        session.waitingFor = { type: 'qty' };
        this.sessions.set(key, session);
        return {
          action: 'ASK_CLARIFICATION',
          intent: 'pesan',
          pendingSlots: next.missingSlots,
          replyText: `Untuk *${next.matchedItem.name}*, mau pesan berapa jumlahnya Kak?`,
        };
      }
      if (next.missingSlots.includes('uom')) {
        const availUoms = (next.matchedItem.uoms || []).map((u) => String(u.uom || '').toUpperCase());
        session.waitingFor = { type: 'uom' };
        this.sessions.set(key, session);
        return {
          action: 'ASK_CLARIFICATION',
          intent: 'pesan',
          pendingSlots: next.missingSlots,
          replyText: `Untuk *${next.matchedItem.name}* (${next.qty}), mau satuan yang mana Kak? (*${availUoms.join(' / ')}*)`,
        };
      }
    }

    if (!session.customerName) {
      session.waitingFor = { type: 'customer_name' };
      this.sessions.set(key, session);
      return {
        action: 'ASK_CLARIFICATION',
        intent: 'pesan',
        pendingSlots: ['customer_name'],
        replyText: 'Semua item sudah dicatat! Atas nama pelanggan/warung siapa pesanan ini Kak?',
      };
    }

    if (!session.paymentMethod) {
      session.waitingFor = { type: 'payment_method' };
      this.sessions.set(key, session);
      return {
        action: 'ASK_CLARIFICATION',
        intent: 'pesan',
        pendingSlots: ['payment_method'],
        replyText: `Siap untuk *${session.customerName}*! Metode pembayarannya pakai apa Kak? (*Tunai / Transfer / QRIS / Tempo*)`,
      };
    }

    if (!session.confirmedNoMoreItems) {
      session.waitingFor = { type: 'confirm_more_items' };
      this.sessions.set(key, session);
      const itemListTxt = session.resolvedItems
        .map((it, i) => `${i + 1}. ${it.name} — ${it.qty} ${it.uom}`)
        .join('\n');
      return {
        action: 'ASK_CLARIFICATION',
        intent: 'pesan',
        pendingSlots: ['confirm_more_items'],
        replyText: `Pesanan saat ini:\n${itemListTxt}\n\nApakah ada yang ingin dipesan lagi Kak? (Ketik barang tambahan, atau balas *cukup* / *tidak* untuk simpan ke antrean)`,
      };
    }

    // Semua slot Tab 2 terpenuhi -> buat Draft Pesanan POS!
    this.sessions.delete(key);
    const totalEstimate = session.resolvedItems.reduce((sum, it) => sum + (Number(it.subtotal) || 0), 0);
    const avgConf = session.resolvedItems.length
      ? Number((session.resolvedItems.reduce((s, it) => s + (it.confidence || 0.8), 0) / session.resolvedItems.length).toFixed(2))
      : 0.85;

    const summaryLines = session.resolvedItems
      .map((it, i) => `${i + 1}. ${it.name} — ${it.qty} ${it.uom} (Est. Rp ${it.subtotal.toLocaleString('id-ID')})`)
      .join('\n');

    return {
      action: 'CREATE_DRAFT',
      intent: 'pesan',
      confidence: avgConf,
      draft: {
        telegram_chat_id: key,
        telegram_username: session.senderName,
        customer_name: session.customerName,
        price_tier: 'Standar',
        payment_method: session.paymentMethod,
        raw_chat: session.rawMessages.join(' | '),
        parsed_items: session.resolvedItems,
        total_estimate: totalEstimate,
        nlp_confidence: avgConf,
      },
      replyText: `✅ Draft pesanan atas nama *${session.customerName}* (Bayar: ${session.paymentMethod}) sudah masuk ke antrean Pencatat:\n${summaryLines}\nEstimasi Total: *Rp ${totalEstimate.toLocaleString('id-ID')}*`,
    };
  }
}

module.exports = {
  classifyIntent,
  extractCustomerHint,
  parseClause,
  TelegramDialogManager,
};
