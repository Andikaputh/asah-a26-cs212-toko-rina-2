/**
 * transactionRepository.js
 * Data Access Layer untuk transaksi kasir & pemotongan stok otomatis SQLite.
 */

const db = require('../database/dbConnection');

const transactionRepository = {
  createTransaction: (txData) => {
    return new Promise((resolve, reject) => {
      db.serialize(() => {
        const {
          id, invoice_no, cashier_id, customer_id, payment_method,
          subtotal, discount_percent, discount_amount, grand_total,
          cash_given, change_amount, items = []
        } = txData;

        // 1. Simpan Header Transaksi
        const txSql = `
          INSERT INTO transactions (
            id, invoice_no, cashier_id, customer_id, payment_method,
            subtotal, discount_percent, discount_amount, grand_total,
            cash_given, change_amount
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        db.run(
          txSql,
          [id, invoice_no, cashier_id, customer_id, payment_method, subtotal, discount_percent, discount_amount, grand_total, cash_given, change_amount],
          function (err) {
            if (err) return reject(err);

            // 2. Simpan Item Transaksi & Potong Stok Barang
            const itemStmt = db.prepare(`
              INSERT INTO transaction_items (
                transaction_id, item_id, item_name, uom, qty, price, subtotal, buy_price_at_sale
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `);
            const stockStmt = db.prepare('UPDATE items SET stock = stock - ? WHERE id = ?');

            items.forEach((item) => {
              itemStmt.run(
                id, item.productId || item.id, item.name, item.uom,
                item.qty, item.price, item.subtotal, item.modalPrice || 0
              );
              stockStmt.run(item.qty, item.productId || item.id);
            });

            itemStmt.finalize();
            stockStmt.finalize();
            resolve({ id, invoice_no, grand_total });
          }
        );
      });
    });
  },

  getRecentTransactions: (limit = 50) => {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT t.*, u.name as cashier_name 
        FROM transactions t
        LEFT JOIN users u ON t.cashier_id = u.id
        ORDER BY t.created_at DESC
        LIMIT ?
      `;
      db.all(sql, [limit], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  },
};

module.exports = transactionRepository;
