/**
 * debtReturnRepository.js
 * Data Access Layer untuk Pembayaran Hutang/Piutang & Retur Pembelian/Penjualan SQLite.
 */

const db = require('../database/dbConnection');

const debtReturnRepository = {
  // 1. Simpan Pembayaran Cicilan Hutang Supplier atau Piutang Pelanggan
  createPayment: ({ type, ref_id, contact_name, amount, payment_method = 'CASH', notes = '' }) => {
    return new Promise((resolve, reject) => {
      const pId = `PAY_${Date.now()}`;
      db.serialize(() => {
        const paySql = `
          INSERT INTO debt_payments (id, type, ref_no, party_name, ref_id, contact_name, amount, payment_method, notes)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        db.run(paySql, [pId, type, ref_id || '', contact_name || '', ref_id || '', contact_name || '', amount || 0, payment_method, notes], function (err) {
          if (err) return reject(err);

          // Update current_debt pada supplier atau customer
          if (type === 'HUTANG_SUPPLIER' && contact_name) {
            db.run('UPDATE suppliers SET current_debt = MAX(0, current_debt - ?) WHERE name = ? OR id = ?', [amount, contact_name, ref_id]);
          } else if (type === 'PIUTANG_PELANGGAN' && contact_name) {
            db.run('UPDATE customers SET current_debt = MAX(0, current_debt - ?) WHERE name = ? OR id = ?', [amount, contact_name, ref_id]);
          }

          resolve({ id: pId, type, ref_id, contact_name, amount, payment_method, notes, created_at: new Date() });
        });
      });
    });
  },

  getPayments: (type) => {
    return new Promise((resolve, reject) => {
      let sql = 'SELECT id, type, COALESCE(ref_id, ref_no) as ref_id, COALESCE(contact_name, party_name) as contact_name, COALESCE(payment_date, created_at) as payment_date, amount, payment_method, notes, created_at FROM debt_payments';
      const params = [];
      if (type) {
        sql += ' WHERE type = ?';
        params.push(type);
      }
      sql += ' ORDER BY created_at DESC';
      db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      });
    });
  },

  // 2. Simpan Retur Barang (Pembelian atau Penjualan)
  createReturn: ({ type, return_no, invoice_no, contact_name, total_amount, reason, items = [] }) => {
    return new Promise((resolve, reject) => {
      const retId = `RET_${Date.now()}`;
      const no = return_no || `RET-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`;
      db.serialize(() => {
        const retSql = `
          INSERT INTO returns (id, type, return_no, invoice_no, contact_name, total_amount, reason)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `;
        db.run(retSql, [retId, type, no, invoice_no || '', contact_name || '', total_amount || 0, reason || ''], function (err) {
          if (err) return reject(err);

          // Insert detail items & update stock
          if (items.length > 0) {
            const itemStmt = db.prepare(`
              INSERT INTO return_items (return_id, item_id, item_name, qty, uom, price, subtotal)
              VALUES (?, ?, ?, ?, ?, ?, ?)
            `);
            const stockDeltaStmt = db.prepare(`
              UPDATE items 
              SET stock = stock + ? 
              WHERE id = ? OR barcode = ?
            `);

            items.forEach((itm) => {
              const q = parseInt(itm.qty) || 1;
              const p = parseInt(itm.price) || 0;
              const sub = q * p;
              itemStmt.run(retId, itm.item_id || itm.id || '', itm.item_name || itm.name || '', q, itm.uom || 'PCS', p, sub);

              // Jika Retur Penjualan (pelanggan mengembalikan barang ke toko) -> Stok Toko BERTAMBAH (+)
              // Jika Retur Pembelian (toko mengembalikan barang ke supplier) -> Stok Toko BERKURANG (-)
              const delta = (type === 'RETUR_JUAL') ? q : -q;
              stockDeltaStmt.run(delta, itm.item_id || itm.id, itm.item_id || itm.id);
            });

            itemStmt.finalize();
            stockDeltaStmt.finalize();
          }

          resolve({ id: retId, type, return_no: no, invoice_no, contact_name, total_amount, reason, items });
        });
      });
    });
  },

  getReturns: (type) => {
    return new Promise((resolve, reject) => {
      let sql = `
        SELECT r.*,
               json_group_array(
                 json_object('item_name', ri.item_name, 'qty', ri.qty, 'uom', ri.uom, 'price', ri.price, 'subtotal', ri.subtotal)
               ) as items_json
        FROM returns r
        LEFT JOIN return_items ri ON r.id = ri.return_id
      `;
      const params = [];
      if (type) {
        sql += ' WHERE r.type = ?';
        params.push(type);
      }
      sql += ' GROUP BY r.id ORDER BY r.created_at DESC';
      db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else {
          const formatted = (rows || []).map(r => ({
            ...r,
            items: r.items_json ? JSON.parse(r.items_json).filter(i => i.item_name !== null) : []
          }));
          resolve(formatted);
        }
      });
    });
  }
};

module.exports = debtReturnRepository;
