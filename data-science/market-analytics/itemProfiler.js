/**
 * itemProfiler.js [PERAN: DATA SCIENCE (DS)]
 * Mengekstrak profil item dari database toko, menghitung margin, flag stok menipis,
 * serta mengelompokkan item ke dalam kata kunci komoditas ritel Indonesia untuk pemantauan pasar.
 */

const COMMODITY_RULES = [
  { key: 'beras', label: 'Beras', keywords: ['beras', 'rice', 'ramos', 'pandan wangi', 'v113'] },
  { key: 'minyak goreng', label: 'Minyak Goreng', keywords: ['minyak', 'bimoli', 'sania', 'tropical', 'sunco', 'filma'] },
  { key: 'gula pasir', label: 'Gula Pasir', keywords: ['gula', 'gulaku', 'sugar'] },
  { key: 'kopi', label: 'Kopi Sachet / Bubuk', keywords: ['kopi', 'kapal api', 'abc', 'luwak', 'good day', 'nescafe'] },
  { key: 'tepung terigu', label: 'Tepung Terigu', keywords: ['tepung', 'terigu', 'segitiga biru', 'cakra'] },
  { key: 'susu', label: 'Susu Kental / UHT', keywords: ['susu', 'frisian flag', 'indomilk', 'dancow', 'ultra'] },
  { key: 'telur', label: 'Telur Ayam', keywords: ['telur'] },
  { key: 'mie instan', label: 'Mi Instan', keywords: ['indomie', 'mie', 'sedap', 'sarimi'] },
  { key: 'teh', label: 'Teh Celup / Botol', keywords: ['teh', 'sariwangi', 'pucuk', 'sosro'] },
  { key: 'deterjen', label: 'Deterjen & Sabun', keywords: ['deterjen', 'rinso', 'soklin', 'daia', 'sabun', 'lifebuoy'] },
  { key: 'air mineral', label: 'Air Mineral', keywords: ['aqua', 'le minerale', 'air mineral', 'vit'] },
  { key: 'kecap', label: 'Kecap & Saos', keywords: ['kecap', 'bango', 'saus', 'sambal'] },
];

function profileStoreItems(items = [], transactions = []) {
  const safeItems = Array.isArray(items) ? items : [];
  const safeTx = Array.isArray(transactions) ? transactions : [];

  const enrichedItems = safeItems.map((it) => {
    const buyPrice = Number(it.buy_price) || 0;
    const sellPrice = Number(it.sell_price) || 0;
    const stock = Number(it.stock) || 0;
    const minStock = Number(it.min_stock) || 2;
    const margin = sellPrice - buyPrice;
    const marginPct = sellPrice > 0 ? Math.round((margin / sellPrice) * 100) : 0;

    return {
      id: it.id,
      name: it.name || 'Item',
      category: it.category || 'SEMBAKO',
      base_uom: it.base_uom || 'PCS',
      stock,
      minStock,
      isLowStock: stock <= minStock,
      buy_price: buyPrice,
      sell_price: sellPrice,
      margin,
      marginPct,
      uoms: Array.isArray(it.uoms) ? it.uoms : [],
    };
  });

  // Petakan item toko ke kelompok komoditas untuk pencarian berita harga
  const commodityMap = new Map();

  for (const item of enrichedItems) {
    const lower = item.name.toLowerCase();
    for (const rule of COMMODITY_RULES) {
      if (rule.keywords.some((kw) => lower.includes(kw))) {
        if (!commodityMap.has(rule.key)) {
          commodityMap.set(rule.key, {
            commodityKey: rule.key,
            commodityLabel: rule.label,
            matchedItems: [],
          });
        }
        commodityMap.get(rule.key).matchedItems.push(item);
        break;
      }
    }
  }

  // Jika item toko tidak cocok dengan kamus di atas, ambil kata pertama/kedua dari nama item teratas
  if (commodityMap.size === 0 && enrichedItems.length > 0) {
    for (const item of enrichedItems.slice(0, 5)) {
      const words = item.name.replace(/\([^)]*\)/g, '').trim().split(/\s+/).slice(0, 2).join(' ').toLowerCase();
      if (words && !commodityMap.has(words)) {
        commodityMap.set(words, {
          commodityKey: words,
          commodityLabel: words,
          matchedItems: [item],
        });
      }
    }
  }

  const commodityProfiles = Array.from(commodityMap.values()).map((c) => {
    // Pilih item representatif (prioritas yang stoknya menipis atau harga tertinggi)
    const primary = [...c.matchedItems].sort((a, b) => (b.isLowStock ? 1 : 0) - (a.isLowStock ? 1 : 0) || b.sell_price - a.sell_price)[0];
    return {
      commodityKey: c.commodityKey,
      commodityLabel: c.commodityLabel,
      itemCount: c.matchedItems.length,
      primaryItem: primary,
    };
  });

  return {
    totalItems: enrichedItems.length,
    lowStockCount: enrichedItems.filter((i) => i.isLowStock).length,
    recentTxCount: safeTx.length,
    commodityProfiles,
    enrichedItems,
  };
}

module.exports = {
  COMMODITY_RULES,
  profileStoreItems,
};
