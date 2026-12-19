/**
 * opportunityScorer.js [PERAN: DATA SCIENCE (DS)]
 * Menganalisis celah kategori & memberi skor peluang item baru yang belum dijual toko
 * berdasarkan katalog ritel cepat laku (FMCG/Sembako Indonesia) & komplementaritas stok toko.
 */

const FMCG_MARKET_CATALOG = [
  {
    id: 'REC-01',
    name: 'Indomie Goreng Original (DUS / 40 Pcs)',
    category: 'Sembako',
    base_uom: 'DUS',
    matchKeywords: ['indomie', 'mie instan', 'mi instan', 'sarimi', 'mie sedap'],
    complementsWith: ['beras', 'telur', 'minyak'],
    estBuy: 112000,
    estSell: 128000,
    unitSell: 'Rp 3.200 / pcs',
    demandLevel: 'Sangat Tinggi',
    baseScore: 92,
  },
  {
    id: 'REC-02',
    name: 'Telur Ayam Ras Curah (Kg)',
    category: 'Sembako',
    base_uom: 'KG',
    matchKeywords: ['telur'],
    complementsWith: ['beras', 'minyak', 'tepung'],
    estBuy: 26500,
    estSell: 29500,
    unitSell: 'Rp 29.500 / kg',
    demandLevel: 'Sangat Tinggi',
    baseScore: 90,
  },
  {
    id: 'REC-03',
    name: 'Air Mineral Botol 600ml (DUS / 24 Btl)',
    category: 'Minuman',
    base_uom: 'DUS',
    matchKeywords: ['aqua', 'le minerale', 'air mineral', 'vit'],
    complementsWith: ['kopi', 'teh', 'snack'],
    estBuy: 42000,
    estSell: 72000,
    unitSell: 'Rp 3.000 / btl',
    demandLevel: 'Tinggi',
    baseScore: 86,
  },
  {
    id: 'REC-04',
    name: 'Deterjen Cair Sachet (Renceng / 12 Pcs)',
    category: 'Kebutuhan Harian',
    base_uom: 'RENCENG',
    matchKeywords: ['deterjen', 'rinso', 'soklin', 'daia', 'attack'],
    complementsWith: ['sabun', 'minyak'],
    estBuy: 10000,
    estSell: 12000,
    unitSell: 'Rp 1.000 / sachet',
    demandLevel: 'Tinggi',
    baseScore: 84,
  },
  {
    id: 'REC-05',
    name: 'Biskuit / Wafer Kemasan 2000-an (Pak)',
    category: 'Snack Cepat Laku',
    base_uom: 'PAK',
    matchKeywords: ['biskuit', 'wafer', 'nabati', 'roma', 'tango'],
    complementsWith: ['kopi', 'susu', 'teh'],
    estBuy: 16500,
    estSell: 20000,
    unitSell: 'Rp 2.000 / pcs',
    demandLevel: 'Sedang - Tinggi',
    baseScore: 80,
  },
  {
    id: 'REC-06',
    name: 'Teh Celup Kotak / Teh Botol Renceng',
    category: 'Minuman',
    base_uom: 'PAK',
    matchKeywords: ['teh', 'sariwangi', 'pucuk', 'sosro'],
    complementsWith: ['gula', 'kopi'],
    estBuy: 5500,
    estSell: 7000,
    unitSell: 'Rp 7.000 / kotak',
    demandLevel: 'Tinggi',
    baseScore: 82,
  },
  {
    id: 'REC-07',
    name: 'Kecap Manis Refill Pouch 520ml',
    category: 'Sembako',
    base_uom: 'POUCH',
    matchKeywords: ['kecap', 'bango', 'sedap'],
    complementsWith: ['beras', 'minyak', 'telur'],
    estBuy: 19500,
    estSell: 23000,
    unitSell: 'Rp 23.000 / pouch',
    demandLevel: 'Tinggi',
    baseScore: 81,
  },
  {
    id: 'REC-08',
    name: 'Sabun Mandi Batang (Pak / 4 Pcs)',
    category: 'Kebutuhan Harian',
    base_uom: 'PAK',
    matchKeywords: ['sabun', 'lifebuoy', 'nuvo', 'lux', 'giv'],
    complementsWith: ['deterjen'],
    estBuy: 14000,
    estSell: 17000,
    unitSell: 'Rp 4.250 / pcs',
    demandLevel: 'Tinggi',
    baseScore: 79,
  },
];

function scoreNewItemOpportunities(items = []) {
  const safeItems = Array.isArray(items) ? items : [];
  const existingNames = safeItems.map((i) => String(i.name || '').toLowerCase());

  const opportunities = [];

  for (const cand of FMCG_MARKET_CATALOG) {
    // Pastikan item BELUM ada di database toko
    const alreadyExists = cand.matchKeywords.some((kw) =>
      existingNames.some((nm) => nm.includes(kw))
    );
    if (alreadyExists) continue;

    // Hitung skor komplementer: berapa banyak item pelengkap yang sudah dijual toko
    const complementMatches = cand.complementsWith.filter((comp) =>
      existingNames.some((nm) => nm.includes(comp))
    );
    const margin = cand.estSell - cand.estBuy;
    const marginPct = cand.estSell > 0 ? Math.round((margin / cand.estSell) * 100) : 0;
    const score = Math.min(99, cand.baseScore + complementMatches.length * 3);

    opportunities.push({
      id: cand.id,
      name: cand.name,
      category: cand.category,
      base_uom: cand.base_uom,
      estBuy: cand.estBuy,
      estSell: cand.estSell,
      margin,
      marginPct,
      unitSell: cand.unitSell,
      demandLevel: cand.demandLevel,
      opportunityScore: score,
      complementMatches,
    });
  }

  return opportunities.sort((a, b) => b.opportunityScore - a.opportunityScore).slice(0, 6);
}

module.exports = {
  scoreNewItemOpportunities,
};
