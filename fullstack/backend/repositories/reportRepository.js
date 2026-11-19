/**
 * reportRepository.js
 * Data Access Layer untuk perhitungan metrik finansial DS & 19 Laporan SQLite.
 */

const db = require('../database/dbConnection');

const reportRepository = {
  getFinancialSummary: () => {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT 
          COALESCE(SUM(t.grand_total), 0) as total_omset,
          COALESCE(SUM(ti.buy_price_at_sale * ti.qty), 0) as total_hpp,
          COUNT(DISTINCT t.id) as total_transactions
        FROM transactions t
        LEFT JOIN transaction_items ti ON t.id = ti.transaction_id
      `;
      db.get(sql, [], (err, row) => {
        if (err) reject(err);
        else {
          const total_omset = row.total_omset || 0;
          const total_hpp = row.total_hpp || 0;
          const gross_profit = total_omset - total_hpp;
          const margin_percent = total_omset > 0 ? ((gross_profit / total_omset) * 100).toFixed(1) : 0;

          resolve({
            total_omset,
            total_hpp,
            gross_profit,
            margin_percent: Number(margin_percent),
            total_transactions: row.total_transactions || 0,
          });
        }
      });
    });
  },

  getDailySalesReport: () => {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT 
          DATE(created_at) as sale_date,
          COUNT(id) as count,
          SUM(grand_total) as daily_total
        FROM transactions
        GROUP BY DATE(created_at)
        ORDER BY sale_date DESC
        LIMIT 30
      `;
      db.all(sql, [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  },

  getInventoryValuation: () => {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT 
          SUM(stock * buy_price) as total_asset_value,
          COUNT(id) as total_sku,
          SUM(stock) as total_units
        FROM items
      `;
      db.get(sql, [], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },
};

module.exports = reportRepository;
