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

const STOPWORDS = new Set([
  'pak', 'bu', 'mas', 'mbak', 'kak', 'bang', 'min', 'admin', 'toko', 'rina',
  'tolong', 'minta', 'dong', 'nih', 'ya', 'yah', 'saya', 'aku', 'kami',
  'pesan', 'order', 'beli', 'kirim', 'kirimkan', 'antar', 'mau', 'butuh',
  'ambil', 'tambah', 'untuk', 'buat', 'dari', 'ke', 'di', 'yang', 'ada',
  'sama', 'dan', 'terus', 'lagi', 'aja', 'saja', 'sekarang', 'hari', 'ini',
]);

function classifyIntent(rawText) {
  const norm = normalizeChatText(rawText);
  if (!norm) return { intent: 'lainnya', confidence: 0.2, normalized: '' };

  if (/^(batal|cancel|gak jadi|tidak jadi|ulang|reset)$/i.test(norm)) {
    return { intent: 'batal', confidence: 0.98, normalized: norm };
  }

  const orderScore =
    (/\b(pesan|order|kirim|kirimkan|antar|beli|ambil|butuh|mau)\b/.test(norm) ? 0.5 : 0) +
    (/\b\d+\b/.test(norm) ? 0.25 : 0) +
    (Object.keys(UOM_ALIASES).some((u) => new RegExp(`\\b${u}\\b`).test(norm)) ? 0.2 : 0);

  const askStockScore =
    (/\b(masih|ada|stok|ready|tersedia|harga|berapa|jual)\b/.test(norm) ? 0.55 : 0) +
    (/\?/.test(String(rawText || '')) || /\b(tidak|apa|kah|ya)\b/.test(norm) ? 0.25 : 0) -
    (/\b(pesan|order|kirim|antar|beli)\b/.test(norm) ? 0.45 : 0);

  const statusScore =
    (/\b(status|sampai mana|sudah dikirim|dikirim belum|resi|antrean|nota saya|pesanan saya)\b/.test(norm) ? 0.8 : 0);

  const otherScore =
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
  return { intent: scores[0].intent, confidence: Number(scores[0].score.toFixed(2)), normalized: norm };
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
      const clauses = splitOrderClauses(text);
      const parsed = parseClause(clauses[0] || text, catalogItems);
      if (parsed && parsed.matchedItem) {
        const it = parsed.matchedItem;
        const priceInfo = (it.uoms || []).length
          ? it.uoms.map((u) => `${u.uom}: Rp ${Number(u.sell_price || 0).toLocaleString('id-ID')}`).join(' | ')
          : `${it.base_uom}: Rp ${Number(it.sell_price || 0).toLocaleString('id-ID')}`;
        return {
          action: 'REPLY_ONLY',
          intent: 'tanya_barang',
          confidence: intentRes.confidence,
          replyText: `Stok *${it.name}* saat ini tersedia *${it.stock} ${it.base_uom}*.\nHarga: ${priceInfo}.\nJika ingin pesan, ketik saja jumlah dan satuannya ya Kak.`,
        };
      }
      return {
        action: 'REPLY_ONLY',
        intent: 'tanya_barang',
        confidence: intentRes.confidence,
        replyText: 'Maaf Kak, item yang ditanyakan belum ditemukan di katalog toko. Bisa sebutkan nama merek/produk yang lebih spesifik?',
      };
    }

    if (intentRes.intent === 'cek_status') {
      return {
        action: 'REPLY_ONLY',
        intent: 'cek_status',
        confidence: intentRes.confidence,
        replyText: 'Pesanan Kakak sedang dipantau oleh tim toko kami. Mohon sebutkan nama pelanggan/warung bila ingin dicek lebih lanjut.',
      };
    }

    if (intentRes.intent !== 'pesan') {
      return {
        action: 'REPLY_ONLY',
        intent: intentRes.intent,
        confidence: intentRes.confidence,
        replyText: 'Halo Kak! Untuk memesan barang, cukup ketik nama barang, jumlah, dan satuannya ya (contoh: *pesan minyak sania 2 pouch dan kopi kapal api 1 dus*).',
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
        replyText: 'Saya menangkap Kakak ingin memesan, tapi nama barangnya belum terbaca jelas. Bisa sebutkan nama barang, jumlah, dan satuannya? Contoh: *kopi kapal api 2 dus*.',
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
      if (/^(ya|iya|ada|mau|tambah|nambah)$/i.test(norm)) {
        return {
          action: 'ASK_CLARIFICATION',
          intent: 'pesan',
          pendingSlots: ['confirm_more_items'],
          replyText: 'Baik Kak, silakan ketik nama barang, jumlah, dan satuannya yang ingin ditambahkan.',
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
          replyText: `Maksudnya yang mana Kak untuk "${next.productQuery}"? Balas angkanya:\n` +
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

    if (!session.priceTier) {
      session.waitingFor = { type: 'price_tier' };
      this.sessions.set(key, session);
      return {
        action: 'ASK_CLARIFICATION',
        intent: 'pesan',
        pendingSlots: ['price_tier'],
        replyText: `Siap untuk *${session.customerName}*! Tarif penjualannya pakai *Eceran* atau *Grosir* Kak?`,
      };
    }

    if (!session.paymentMethod) {
      session.waitingFor = { type: 'payment_method' };
      this.sessions.set(key, session);
      return {
        action: 'ASK_CLARIFICATION',
        intent: 'pesan',
        pendingSlots: ['payment_method'],
        replyText: 'Metode pembayarannya pakai apa Kak? (*Tunai / Transfer / QRIS / Tempo*)',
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
        replyText: `Pesanan saat ini:\n${itemListTxt}\n\nApakah ada yang ingin dipesan lagi Kak? (Ketik nama barang & jumlah untuk tambah, atau balas *tidak* / *cukup* untuk simpan ke draft)`,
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
        price_tier: session.priceTier,
        payment_method: session.paymentMethod,
        raw_chat: session.rawMessages.join(' | '),
        parsed_items: session.resolvedItems,
        total_estimate: totalEstimate,
        nlp_confidence: avgConf,
      },
      replyText: `✅ Draft pesanan atas nama *${session.customerName}* (${session.priceTier} • ${session.paymentMethod}) sudah masuk ke antrean Pencatat:\n${summaryLines}\nEstimasi Total: *Rp ${totalEstimate.toLocaleString('id-ID')}*`,
    };
  }
}

module.exports = {
  classifyIntent,
  extractCustomerHint,
  parseClause,
  TelegramDialogManager,
};
