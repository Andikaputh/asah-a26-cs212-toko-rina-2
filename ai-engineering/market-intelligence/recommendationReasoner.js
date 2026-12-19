/**
 * recommendationReasoner.js [PERAN: AI ENGINEERING (AI)]
 * Menghasilkan saran aksi bisnis spesifik toko untuk setiap berita harga (restok / margin / promo)
 * serta alasan peluang laku untuk rekomendasi item baru yang belum ada di DB.
 */

function enrichNewsWithActionAdvice(classifiedNews = []) {
  return (Array.isArray(classifiedNews) ? classifiedNews : []).map((n) => {
    const item = n.matchedItem || {};
    const stock = Number(item.stock) || 0;
    const buyPrice = Number(item.buy_price) || 0;
    const sellPrice = Number(item.sell_price) || 0;
    const margin = sellPrice - buyPrice;

    let advice = '';
    if (n.trend === 'NAIK') {
      if (item.isLowStock || stock <= 3) {
        advice = `Stok ${item.name} tersisa ${stock} ${item.base_uom || 'PCS'}. Segera lakukan kulakan ke supplier sebelum harga modal naik lebih tinggi.`;
      } else {
        advice = `Pantau faktur pembelian berikutnya. Jika HPP naik dari Rp ${buyPrice.toLocaleString('id-ID')}, siapkan penyesuaian harga jual agar margin aman.`;
      }
    } else if (n.trend === 'TURUN') {
      advice = `Peluang negosiasi potongan harga grosir ke supplier. Margin saat ini Rp ${margin.toLocaleString('id-ID')} — cocok untuk promo paket agar perputaran makin cepat.`;
    } else {
      advice = `Kondisi pasokan relatif stabil. Pertahankan ritme restok normal sesuai perputaran penjualan harian toko.`;
    }

    return {
      ...n,
      advice,
    };
  });
}

function enrichOpportunitiesWithReasoning(opportunities = [], storeProfile = {}) {
  const totalItems = Number(storeProfile.totalItems) || 0;
  return (Array.isArray(opportunities) ? opportunities : []).map((opp) => {
    const compList = Array.isArray(opp.complementMatches) && opp.complementMatches.length > 0
      ? opp.complementMatches.join(', ')
      : null;

    const reason = compList
      ? `Cocok dijual bersama stok toko Anda (${compList}) untuk meningkatkan nilai belanja per struk. Estimasi margin +${opp.marginPct}% dengan permintaan pasar ${opp.demandLevel.toLowerCase()}.`
      : `Produk kebutuhan harian dengan perputaran cepat (${opp.demandLevel.toLowerCase()}) yang belum tersedia di antara ${totalItems} item toko Anda saat ini.`;

    return {
      ...opp,
      reason,
    };
  });
}

module.exports = {
  enrichNewsWithActionAdvice,
  enrichOpportunitiesWithReasoning,
};
