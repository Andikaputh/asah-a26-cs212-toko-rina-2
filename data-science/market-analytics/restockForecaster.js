/**
 * restockForecaster.js [PERAN: DATA SCIENCE ANALYTICS]
 * Menghitung prediksi permintaan 7 hari ke depan (Simple Exponential Smoothing / SES)
 * berdasarkan histori penjualan `transaction_items` di database (SQLite / PostgreSQL),
 * dengan baseline kecepatan kategori jika histori transaksi toko masih sedikit.
 */

function dbAllAsync(db, sql, params = []) {
  return new Promise((resolve) => {
    db.all(sql, params, (err, rows) => resolve(err ? [] : (rows || [])));
  });
}

function sesLevel(series, alpha = 0.35) {
  if (!series.length) return 0;
  let level = Number(series[0] || 0);
  for (let i = 1; i < series.length; i++) {
    level = alpha * Number(series[i] || 0) + (1 - alpha) * level;
  }
  return level;
}

function baselineDailyVelocity(item) {
  const cat = String(item.category || '').toLowerCase();
  if (cat.includes('sembako') || cat.includes('beras') || cat.includes('minyak')) return 2.8;
  if (cat.includes('minuman') || cat.includes('makanan')) return 3.2;
  if (cat.includes('rokok')) return 2.5;
  return 1.6;
}

async function generateRestockForecast(db, { limit = 15 } = {}) {
  const items = await dbAllAsync(
    db,
    'SELECT id, name, category, base_uom, stock, min_stock, buy_price, sell_price FROM items WHERE deleted_at IS NULL ORDER BY name ASC'
  );
  const txRows = await dbAllAsync(
    db,
    'SELECT ti.item_id, ti.qty, t.created_at FROM transaction_items ti JOIN transactions t ON t.id = ti.transaction_id WHERE t.deleted_at IS NULL'
  );

  const byItemDaily = new Map();
  for (const row of txRows) {
    const dayKey = String(row.created_at || '').slice(0, 10) || 'today';
    if (!byItemDaily.has(row.item_id)) byItemDaily.set(row.item_id, new Map());
    const dMap = byItemDaily.get(row.item_id);
    dMap.set(dayKey, (dMap.get(dayKey) || 0) + Number(row.qty || 0));
  }

  const forecasts = items.map((item) => {
    const dMap = byItemDaily.get(item.id);
    const stock = Number(item.stock || 0);
    const minStock = Math.max(2, Number(item.min_stock || 5));

    let dailyVelocity = 0;
    let dataSource = 'category_baseline';

    if (dMap && dMap.size >= 2) {
      const sortedDays = [...dMap.keys()].sort();
      const series = sortedDays.map((d) => dMap.get(d));
      dailyVelocity = Math.max(0.5, sesLevel(series, 0.35));
      dataSource = 'historical_ses';
    } else if (dMap && dMap.size === 1) {
      const singleQty = [...dMap.values()][0];
      dailyVelocity = Math.max(0.8, Math.min(singleQty, 12) * 0.65);
      dataSource = 'recent_sales_blend';
    } else {
      dailyVelocity = baselineDailyVelocity(item);
    }

    const forecast7d = Math.max(1, Math.round(dailyVelocity * 7));
    const daysLeft = dailyVelocity > 0 ? Number((stock / dailyVelocity).toFixed(1)) : 99;

    let urgency = 'AMAN';
    if (stock <= minStock || daysLeft <= 2.5) {
      urgency = 'KRITIS';
    } else if (stock < forecast7d || daysLeft <= 5.5) {
      urgency = 'PERLU_RESTOCK';
    }

    const recommendedRestock = Math.max(0, forecast7d + minStock - stock);

    return {
      item_id: item.id,
      name: item.name,
      category: item.category || 'Umum',
      base_uom: item.base_uom || 'PCS',
      current_stock: stock,
      min_stock: minStock,
      daily_velocity: Number(dailyVelocity.toFixed(2)),
      forecast_7d_qty: forecast7d,
      days_of_stock_left: daysLeft,
      urgency,
      recommended_restock_qty: recommendedRestock,
      estimated_restock_cost: recommendedRestock * Number(item.buy_price || 0),
      data_source: dataSource,
    };
  });

  const urgencyRank = { KRITIS: 0, PERLU_RESTOCK: 1, AMAN: 2 };
  forecasts.sort((a, b) => {
    const rankDiff = urgencyRank[a.urgency] - urgencyRank[b.urgency];
    if (rankDiff !== 0) return rankDiff;
    return a.days_of_stock_left - b.days_of_stock_left;
  });

  const summary = {
    total_items: forecasts.length,
    kritis_count: forecasts.filter((f) => f.urgency === 'KRITIS').length,
    perlu_restock_count: forecasts.filter((f) => f.urgency === 'PERLU_RESTOCK').length,
    aman_count: forecasts.filter((f) => f.urgency === 'AMAN').length,
    model: 'Simple Exponential Smoothing (alpha=0.35)',
  };

  return {
    summary,
    forecasts: forecasts.slice(0, limit),
  };
}

module.exports = {
  generateRestockForecast,
};
