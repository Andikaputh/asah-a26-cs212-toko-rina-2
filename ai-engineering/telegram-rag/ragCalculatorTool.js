/**
 * ragCalculatorTool.js [PERAN: AI ENGINEERING - STAGE 6 DETERMINISTIC CALCULATOR TOOL]
 * Menghitung perkiraan harga total secara eksak (qty * harga_satuan) dan cek kecukupan stok
 * ketika pelanggan bertanya seperti "kalau beli 3 dus totalnya berapa?".
 */

const { normalizeChatText } = require('../../data-science/telegram-nlp/textNormalizer');

const CALC_INTENT_RE = /\b(total|totalnya|jadi\s*berapa|jadinya|hitung|kalau\s*beli|kalo\s*beli|pesan\s*\d+|beli\s*\d+)\b/i;

const UOM_MAP = {
  dus: 'DUS',
  dos: 'DUS',
  box: 'DUS',
  kardus: 'DUS',
  pouch: 'POUCH',
  renceng: 'RENCENG',
  renteng: 'RENCENG',
  pcs: 'PCS',
  bungkus: 'PCS',
  sachet: 'PCS',
  karton: 'KARTON',
  pack: 'PACK',
  pak: 'PACK',
  kg: 'KG',
  bal: 'BAL',
  botol: 'BOTOL',
};

function runDeterministicPriceCalculator(query, retrievedItems = []) {
  if (!retrievedItems.length) return { used: false };
  const norm = normalizeChatText(query);
  if (!CALC_INTENT_RE.test(norm)) return { used: false };

  const qtyMatch = norm.match(/\b(\d+(?:[.,]\d+)?)\b/);
  if (!qtyMatch) return { used: false };
  const qty = Number(qtyMatch[1].replace(',', '.'));
  if (!Number.isFinite(qty) || qty <= 0) return { used: false };

  const item = retrievedItems[0];
  let requestedUom = null;
  for (const tok of norm.split(/\s+/)) {
    const mapped = UOM_MAP[tok] || tok.toUpperCase();
    if ((item.uoms || []).some((u) => u.uom === mapped)) {
      requestedUom = mapped;
      break;
    }
  }

  const uomRow = requestedUom
    ? item.uoms.find((u) => u.uom === requestedUom)
    : (item.uoms[0] || { uom: item.base_uom, sell_price: 0 });

  const unitPrice = Number(uomRow.sell_price || 0);
  const subtotal = Math.round(qty * unitPrice);

  return {
    used: true,
    itemName: item.name,
    qty,
    uom: uomRow.uom,
    unitPrice,
    subtotal,
    stockBase: item.stock,
    baseUom: item.base_uom,
    summaryLine: `🧮 Hitungan Pasti: ${qty} ${uomRow.uom} *${item.name}* × Rp ${unitPrice.toLocaleString('id-ID')} = *Rp ${subtotal.toLocaleString('id-ID')}* (Stok toko: ${item.stock} ${item.base_uom}).`,
  };
}

function parseBudgetRupiah(text) {
  const raw = String(text || '').toLowerCase();
  // Match "100rb", "100 ribu", "100k", "100.000", "100000"
  const mRb = raw.match(/\b(\d+(?:[.,]\d+)?)\s*(rb|ribu|k)\b/i);
  if (mRb) {
    return Math.round(Number(mRb[1].replace(',', '.')) * 1000);
  }
  const mFull = raw.match(/\b(\d{1,3}(?:\.\d{3})+|\d{5,8})\b/);
  if (mFull) {
    return Number(mFull[1].replace(/\./g, ''));
  }
  return 0;
}

function runBudgetRecommendationSolver(query, safeCatalog = []) {
  const budget = parseBudgetRupiah(query);
  if (!budget || budget < 1000) return { used: false };

  const inStock = (safeCatalog || [])
    .filter((it) => Number(it.stock || 0) > 0)
    .map((it) => {
      const sortedUoms = [...(it.uoms || [])].filter((u) => Number(u.sell_price || 0) > 0 && Number(u.sell_price || 0) <= budget);
      // Pilih satuan yang paling masuk akal agar bisa mendapat variasi produk (prioritaskan satuan dasar atau <= 60% budget)
      const baseUom = sortedUoms.find((u) => u.uom === it.base_uom) || sortedUoms.sort((a, b) => a.sell_price - b.sell_price)[0];
      return baseUom ? { item: it, uom: baseUom.uom, price: Number(baseUom.sell_price) } : null;
    })
    .filter(Boolean)
    .sort((a, b) => (Number(b.item.sold_qty || 0) - Number(a.item.sold_qty || 0)) || (a.price - b.price));

  let remaining = budget;
  const picks = [];
  for (const cand of inStock) {
    if (picks.length >= 5) break;
    if (cand.price <= remaining) {
      const maxQty = Math.min(2, Math.floor(remaining / cand.price));
      const qty = Math.max(1, maxQty);
      const subtotal = qty * cand.price;
      picks.push({
        name: cand.item.name,
        qty,
        uom: cand.uom,
        unitPrice: cand.price,
        subtotal,
      });
      remaining -= subtotal;
    }
  }

  if (!picks.length) return { used: false };
  const totalSpent = budget - remaining;
  const lines = picks.map(
    (p, i) => `${i + 1}. ${p.qty} ${p.uom} *${p.name}* (@ Rp ${p.unitPrice.toLocaleString('id-ID')}) = Rp ${p.subtotal.toLocaleString('id-ID')}`
  );

  return {
    used: true,
    budget,
    totalSpent,
    remaining,
    picks,
    replyText:
      `💡 *Rekomendasi Paket Belanja Budget Rp ${budget.toLocaleString('id-ID')}:*\n\n` +
      `${lines.join('\n')}\n\n` +
      `💰 Total Estimasi: *Rp ${totalSpent.toLocaleString('id-ID')}* (Sisa: Rp ${remaining.toLocaleString('id-ID')})\n` +
      `Kalau cocok, langsung ketik barang yang mau dipesan ya Kak!`,
  };
}

module.exports = {
  runDeterministicPriceCalculator,
  runBudgetRecommendationSolver,
};
