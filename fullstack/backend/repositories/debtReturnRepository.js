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

          // Update current_debt pada supplier/customer SERTA sisa hutang/piutang pada faktur terkait
          if (type === 'HUTANG_SUPPLIER') {
            if (contact_name) {
              db.run('UPDATE suppliers SET current_debt = MAX(0, current_debt - ?) WHERE name = ? OR id = ?', [amount, contact_name, ref_id]);
            }
            if (ref_id) {
              db.run('UPDATE purchases SET paid_amount = paid_amount + ?, debt_amount = MAX(0, debt_amount - ?) WHERE invoice_no = ? OR id = ?', [amount, amount, ref_id, ref_id]);
            }
          } else if (type === 'PIUTANG_PELANGGAN') {
            if (contact_name) {
              db.run('UPDATE customers SET current_debt = MAX(0, current_debt - ?) WHERE name = ? OR id = ?', [amount, contact_name, ref_id]);
            }
            if (ref_id) {
              db.run('UPDATE transactions SET paid_amount = paid_amount + ?, sisa_piutang = MAX(0, sisa_piutang - ?) WHERE invoice_no = ? OR id = ?', [amount, amount, ref_id, ref_id]);
            }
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
      const checkDuplicate = (cb) => {
        if (!invoice_no || type === 'RETUR_BELI') return cb();
        db.get('SELECT id FROM returns WHERE type = ? AND invoice_no = ? LIMIT 1', [type, invoice_no], (chkErr, row) => {
          if (chkErr) return reject(chkErr);
          if (row) return reject(new Error(`Nota/Faktur ${invoice_no} sudah pernah diretur dan tidak dapat diretur lagi!`));
          cb();
        });
      };
      checkDuplicate(() => {
      const retId = `RET_${Date.now()}`;
      const no = return_no || `RET-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`;
      db.serialize(() => {
        const retSql = `
          INSERT INTO returns (id, type, return_no, invoice_no, contact_name, total_amount, reason)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `;
        db.run(retSql, [retId, type, no, invoice_no || '', contact_name || '', total_amount || 0, reason || ''], function (err) {
          if (err) return reject(err);

          // Insert detail items & update stock dengan konversi satuan
          if (items.length > 0) {
            const itemStmt = db.prepare(`
              INSERT INTO return_items (return_id, item_id, item_name, qty, uom, price, subtotal)
              VALUES (?, ?, ?, ?, ?, ?, ?)
            `);

            const stockTasks = items.map((itm) => new Promise((resItem) => {
              const q = parseFloat(itm.qty) || 1;
              const p = parseFloat(itm.price) || 0;
              const sub = q * p;
              const lookupKey = String(itm.item_id || itm.barcode || itm.id || '').trim();
              const nm = String(itm.item_name || itm.name || '').trim();
              const sat = String(itm.uom || 'PCS').trim().toUpperCase();
              itemStmt.run(retId, lookupKey, nm, q, sat, p, sub);

              db.get(
                'SELECT id, base_uom FROM items WHERE (id = ? AND ? != "") OR (barcode = ? AND ? != "") OR LOWER(name) = LOWER(?) LIMIT 1',
                [lookupKey, lookupKey, lookupKey, lookupKey, nm],
                (fErr, row) => {
                  if (fErr || !row) return resItem();
                  const baseUom = String(row.base_uom || 'PCS').trim().toUpperCase();
                  const applyDelta = (rate) => {
                    const effQty = Math.round(q * (rate > 0 ? rate : 1) * 1000) / 1000;
                    const sql = (type === 'RETUR_JUAL')
                      ? 'UPDATE items SET stock = stock + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
                      : 'UPDATE items SET stock = MAX(0, stock - ?), updated_at = CURRENT_TIMESTAMP WHERE id = ?';
                    db.run(sql, [effQty, row.id], () => resItem());
                  };
                  if (sat === baseUom) {
                    applyDelta(1);
                  } else {
                    db.get(
                      'SELECT conversion_rate FROM item_uoms WHERE item_id = ? AND UPPER(uom_code) = UPPER(?) LIMIT 1',
                      [row.id, sat],
                      (uErr, uRow) => {
                        const rate = (!uErr && uRow && parseFloat(uRow.conversion_rate) > 0) ? parseFloat(uRow.conversion_rate) : 1;
                        applyDelta(rate);
                      }
                    );
                  }
                }
              );
            }));

            itemStmt.finalize();
            Promise.all(stockTasks).then(() => {
              const amt = parseFloat(total_amount) || 0;
              const finishReturn = () => {
                if (invoice_no && type === 'RETUR_JUAL') {
                  db.run("UPDATE transactions SET status = 'RETURNED' WHERE invoice_no = ? OR id = ?", [invoice_no, invoice_no], () => {
                    resolve({ id: retId, type, return_no: no, invoice_no, contact_name, total_amount, reason, items });
                  });
                } else {
                  resolve({ id: retId, type, return_no: no, invoice_no, contact_name, total_amount, reason, items });
                }
              };
              if (amt > 0 && contact_name) {
                if (type === 'RETUR_JUAL') {
                  db.run('UPDATE customers SET current_debt = MAX(0, current_debt - ?) WHERE name = ? OR id = ?', [amt, contact_name, contact_name], () => {
                    if (invoice_no) {
                      db.run('UPDATE transactions SET sisa_piutang = MAX(0, sisa_piutang - ?) WHERE invoice_no = ? OR id = ?', [amt, invoice_no, invoice_no], finishReturn);
                    } else {
                      finishReturn();
                    }
                  });
                } else if (type === 'RETUR_BELI') {
                  if (invoice_no) {
                    db.get('SELECT payment_method, debt_amount FROM purchases WHERE invoice_no = ? OR id = ? LIMIT 1', [invoice_no, invoice_no], (pErr, pRow) => {
                      const isTempoPur = pRow && (String(pRow.payment_method || '').toUpperCase() === 'TEMPO' || (parseInt(pRow.debt_amount, 10) || 0) > 0);
                      if (isTempoPur) {
                        db.run('UPDATE suppliers SET current_debt = MAX(0, current_debt - ?) WHERE name = ? OR id = ?', [amt, contact_name, contact_name], () => {
                          db.run('UPDATE purchases SET debt_amount = MAX(0, debt_amount - ?) WHERE invoice_no = ? OR id = ?', [amt, invoice_no, invoice_no], finishReturn);
                        });
                      } else {
                        finishReturn();
                      }
                    });
                  } else {
                    finishReturn();
                  }
                } else {
                  finishReturn();
                }
              } else {
                finishReturn();
              }
            });
          } else {
            resolve({ id: retId, type, return_no: no, invoice_no, contact_name, total_amount, reason, items });
          }
        });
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
