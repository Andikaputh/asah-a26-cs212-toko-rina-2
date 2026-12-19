/**
 * transactionRepository.js
 * Data Access Layer untuk transaksi kasir & pemotongan stok otomatis SQLite.
 */

const db = require('../database/dbConnection');
const inFlightInvoices = new Set();

const transactionRepository = {
  createTransaction: (txData) => {
    return new Promise((resolve, reject) => {
      const items = Array.isArray(txData.items) ? txData.items : [];
      const allowNegative = Boolean(txData.allow_negative_stock === true || txData.allowNegativeStock === true);

      const proceedInsert = (uomRateMap = {}, matchedItemByIndex = {}) => {
        const requestedInv = String(txData.invoice_no || `PJ-${Date.now()}`).trim();
        const dashMatch = requestedInv.match(/^(.*-)(\d+)$/);
        const basePrefix = dashMatch ? dashMatch[1] : (requestedInv + '-');

        db.all('SELECT invoice_no FROM transactions WHERE invoice_no LIKE ?', [`${basePrefix}%`], (invErr, invRows) => {
          let invoice_no = requestedInv;
          const usedSet = new Set((Array.isArray(invRows) ? invRows : []).map(r => String(r.invoice_no || '').trim()));
          if (usedSet.has(invoice_no) || inFlightInvoices.has(invoice_no)) {
            let seq = dashMatch ? (parseInt(dashMatch[2], 10) || 1) : 1;
            const padLen = dashMatch ? Math.max(4, dashMatch[2].length) : 4;
            while (usedSet.has(invoice_no) || inFlightInvoices.has(invoice_no)) {
              seq++;
              invoice_no = `${basePrefix}${String(seq).padStart(padLen, '0')}`;
            }
          }
          inFlightInvoices.add(invoice_no);
          const releaseInFlight = () => { inFlightInvoices.delete(invoice_no); };
          db.serialize(() => {
        const id = txData.id || `TX_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
        let cashier_id = String(txData.cashier_id || '').trim();
        if (!cashier_id) cashier_id = 'usr_admin_01';
        if (cashier_id.length > 60) cashier_id = cashier_id.slice(0, 60);
        const cashier_name = String(txData.cashier_name || '').trim();
        const salesman_name = String(txData.salesman_name || '').trim();
        const customer_id = txData.customer_id || txData.customer_name || 'CUST_UMUM';
        let pm = (txData.payment_method || 'CASH').toUpperCase();
        if (pm === 'TUNAI' || pm === 'CASH') pm = 'CASH';
        else if (pm === 'TEMPO' || pm === 'BON' || pm === 'PIUTANG') pm = 'TEMPO';
        else if (pm === 'TRANSFER' || pm === 'BCA' || pm === 'BANK') pm = 'BCA';
        else if (pm === 'QRIS') pm = 'QRIS';
        else if (pm.startsWith('SPLIT|')) pm = pm;
        else if (!pm) pm = 'CASH';

        const subtotal = parseInt(txData.subtotal ?? txData.total_amount ?? 0) || 0;
        const discount_percent = parseInt(txData.discount_percent ?? 0) || 0;
        const discount_amount = parseInt(txData.discount_amount ?? 0) || 0;
        const grand_total = parseInt(txData.grand_total ?? txData.total_amount ?? subtotal) || 0;
        const cash_given = parseInt(txData.cash_given ?? txData.paid_amount ?? (pm === 'TEMPO' ? 0 : grand_total)) || 0;
        const change_amount = parseInt(txData.change_amount ?? 0) || 0;
        const sisa_piutang = parseInt(txData.sisa_piutang ?? (pm === 'TEMPO' ? Math.max(0, grand_total - cash_given) : 0)) || 0;
        if (sisa_piutang > 0 && pm !== 'TEMPO') pm = 'TEMPO';
        const status = (pm === 'TEMPO' || sisa_piutang > 0) ? 'PENDING_TEMPO' : 'PAID';

        // 1. Simpan Header Transaksi
        const txSql = `
          INSERT INTO transactions (
            id, invoice_no, cashier_id, cashier_name, salesman_name, customer_id, payment_method,
            subtotal, discount_percent, discount_amount, grand_total,
            cash_given, change_amount, status,
            paid_amount, sisa_piutang, due_date
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        db.run(
          txSql,
          [id, invoice_no, cashier_id, cashier_name, salesman_name, customer_id, pm, subtotal, discount_percent, discount_amount, grand_total, cash_given, change_amount, status, parseInt(txData.paid_amount ?? cash_given) || 0, sisa_piutang, txData.due_date || ''],
          function (err) {
            if (err) { releaseInFlight(); return reject(err); }

            // 2. Simpan Item Transaksi & Potong Stok Barang
            const itemStmt = db.prepare(`
              INSERT INTO transaction_items (
                transaction_id, item_id, item_name, uom, qty, price, subtotal, buy_price_at_sale
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `);

            const stockByIdStmt = db.prepare(`
              UPDATE items
              SET stock = MAX(0, stock - ?),
                  updated_at = CURRENT_TIMESTAMP
              WHERE id = ?
            `);

            const stockStmt = db.prepare(`
              UPDATE items 
              SET stock = MAX(0, stock - ?),
                  updated_at = CURRENT_TIMESTAMP
              WHERE barcode = ? 
                 OR id = ? 
                 OR LOWER(name) = LOWER(?)
            `);

            items.forEach((item, idx) => {
              const q = parseFloat(item.qty) || 1;
              const p = parseFloat(item.price) || 0;
              const bc = (item.barcode || item.item_id || item.productId || item.id || '').trim();
              const nm = (item.item_name || item.name || '').trim();
              const sat = (item.uom || 'PCS').toUpperCase();
              const mItem = matchedItemByIndex[idx];
              const rate = (mItem && uomRateMap[`${mItem.id}::${sat}`]) ? uomRateMap[`${mItem.id}::${sat}`] : 1;
              const effectiveQty = q * rate;

              itemStmt.run(
                id, (mItem && mItem.id) || bc || id, nm, sat, q, p, item.subtotal || (q * p), item.modalPrice || item.buy_price_at_sale || 0
              );

              if (mItem && mItem.id) {
                stockByIdStmt.run(effectiveQty, mItem.id);
              } else {
                stockStmt.run(effectiveQty, bc, bc, nm);
              }
            });

            itemStmt.finalize((itemErr) => {
              if (itemErr) { releaseInFlight(); return reject(itemErr); }
              stockByIdStmt.finalize(() => {
              stockStmt.finalize((stockErr) => {
                if (stockErr) { releaseInFlight(); return reject(stockErr); }

                // 3. Jika bayar Tempo / Kurang Bayar, tambahkan sisa piutang ke pelanggan
                if ((pm === 'TEMPO' || sisa_piutang > 0) && customer_id && customer_id !== 'Umum / Walk-in') {
                  const debtAdd = sisa_piutang > 0 ? sisa_piutang : grand_total;
                  db.run(
                    'UPDATE customers SET current_debt = current_debt + ? WHERE name = ? OR id = ?',
                    [debtAdd, customer_id, customer_id],
                    (debtErr) => {
                      releaseInFlight();
                      if (debtErr) return reject(debtErr);
                      resolve({ id, invoice_no, grand_total });
                    }
                  );
                } else {
                  releaseInFlight();
                  resolve({ id, invoice_no, grand_total });
                }
              });
              });
            });
          }
        );
      });
        });
      };

      if (items.length === 0) {
        return proceedInsert({}, {});
      }

      db.all('SELECT id, barcode, name, base_uom, stock FROM items', (qErr, dbItems) => {
        if (qErr) return reject(qErr);
        db.all('SELECT item_id, uom_code, conversion_rate FROM item_uoms', (uErr, dbUoms) => {
          const uomRateMap = {};
          (Array.isArray(dbUoms) ? dbUoms : []).forEach((u) => {
            if (!u || !u.item_id || !u.uom_code) return;
            const code = String(u.uom_code).trim().toUpperCase();
            if (code === '__TIMBANGAN__') return;
            const parsedConv = parseFloat(u.conversion_rate);
            uomRateMap[`${u.item_id}::${code}`] = (!isNaN(parsedConv) && parsedConv > 0) ? parsedConv : 1;
          });
          const list = Array.isArray(dbItems) ? dbItems : [];
          const reqByItemId = {};
          const itemById = {};
          const matchedItemByIndex = {};
          items.forEach((it, idx) => {
            const q = Math.max(1, parseInt(it.qty, 10) || 1);
            const bc = String(it.barcode || it.item_id || it.productId || it.id || '').trim().toLowerCase();
            const nm = String(it.item_name || it.name || '').trim().toLowerCase();
            const cleanNm = nm.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
            const sat = String(it.uom || 'PCS').trim().toUpperCase();
            const firstWord = cleanNm.split(' ')[0] || '';
            const matched =
              list.find((dbIt) => {
                const dId = String(dbIt.id || '').trim().toLowerCase();
                const dBc = String(dbIt.barcode || '').trim().toLowerCase();
                return Boolean(bc && (dBc === bc || dId === bc));
              }) ||
              list.find((dbIt) => {
                const dNm = String(dbIt.name || '').trim().toLowerCase();
                return Boolean(nm && dNm === nm);
              }) ||
              list.find((dbIt) => {
                const dNm = String(dbIt.name || '').trim().toLowerCase();
                const dSat = String(dbIt.base_uom || '').trim().toUpperCase();
                return Boolean(firstWord && dNm.includes(firstWord) && dSat === sat);
              });
            if (matched) {
              matchedItemByIndex[idx] = matched;
              const rate = uomRateMap[`${matched.id}::${sat}`] || 1;
              itemById[matched.id] = matched;
              reqByItemId[matched.id] = (reqByItemId[matched.id] || 0) + (q * rate);
            }
          });
          if (!allowNegative) {
            for (const [mId, reqQty] of Object.entries(reqByItemId)) {
              const avail = Math.round((parseFloat(itemById[mId].stock) || 0) * 1000) / 1000;
              if (avail <= 0 || avail + 1e-6 < reqQty) {
                const stockErr = new Error(`Stok barang "${itemById[mId].name}" tidak mencukupi (tersedia: ${avail} ${itemById[mId].base_uom || 'PCS'}, diminta: ${reqQty} ${itemById[mId].base_uom || 'PCS'}).`);
                stockErr.statusCode = 400;
                return reject(stockErr);
              }
            }
          }
          proceedInsert(uomRateMap, matchedItemByIndex);
        });
      });
    });
  },

  getRecentTransactions: () => {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT t.*, COALESCE(NULLIF(t.cashier_name, ''), u.name) as cashier_name 
        FROM transactions t
        LEFT JOIN users u ON t.cashier_id = u.id
        ORDER BY t.created_at DESC
      `;
      db.all(sql, [], (err, rows) => {
        if (err) return reject(err);
        const list = rows || [];
        if (list.length === 0) return resolve([]);
        const ids = list.map((r) => r.id);
        const placeholders = ids.map(() => '?').join(',');
        db.all(`SELECT * FROM transaction_items WHERE transaction_id IN (${placeholders})`, ids, (itemErr, itemRows) => {
          const byTx = {};
          if (!itemErr && Array.isArray(itemRows)) {
            itemRows.forEach((it) => {
              if (!byTx[it.transaction_id]) byTx[it.transaction_id] = [];
              byTx[it.transaction_id].push(it);
            });
          }
          resolve(list.map((tx) => ({ ...tx, items: byTx[tx.id] || [] })));
        });
      });
    });
  },

  getTransactionByInvoice: (invoiceNo) => {
    return new Promise((resolve, reject) => {
      const sql = `SELECT * FROM transactions WHERE invoice_no = ? OR id = ?`;
      db.get(sql, [invoiceNo, invoiceNo], (err, tx) => {
        if (err) return reject(err);
        if (!tx) return resolve(null);
        const itemSql = `SELECT * FROM transaction_items WHERE transaction_id = ?`;
        db.all(itemSql, [tx.id], (err2, items) => {
          if (err2) return reject(err2);
          tx.items = items || [];
          resolve(tx);
        });
      });
    });
  },

  deleteTransaction: (invoiceNo) => {
    return new Promise((resolve, reject) => {
      db.serialize(() => {
        // 1. Ambil data transaksi & rincian itemnya
        db.get(`SELECT * FROM transactions WHERE invoice_no = ? OR id = ?`, [invoiceNo, invoiceNo], (err, tx) => {
          if (err) return reject(err);
          if (!tx) return resolve({ success: false, message: 'Transaksi tidak ditemukan' });

          db.all(`SELECT * FROM transaction_items WHERE transaction_id = ?`, [tx.id], (err2, items = []) => {
            if (err2) return reject(err2);

            const isReturned = String(tx.status || '').toUpperCase() === 'RETURNED';
            if (isReturned) {
              db.run(`DELETE FROM transaction_items WHERE transaction_id = ?`, [tx.id], () => {
                db.run(`DELETE FROM transactions WHERE id = ?`, [tx.id], (err4) => {
                  if (err4) return reject(err4);
                  resolve({ success: true, invoice_no: tx.invoice_no, restoredItems: [], skippedRestockBecauseReturned: true });
                });
              });
              return;
            }

            // 2. Kembalikan stok barang yang terjual (RESTORE STOCK)
            const restoreStmt = db.prepare(`
              UPDATE items 
              SET stock = stock + ?,
                  updated_at = CURRENT_TIMESTAMP
              WHERE barcode = ? 
                 OR id = ? 
                 OR LOWER(name) = LOWER(?)
                 OR (LOWER(name) LIKE ? AND UPPER(base_uom) = ?)
            `);

            items.forEach((itm) => {
              const q = parseFloat(itm.qty) || 0;
              const bc = (itm.item_id || itm.barcode || '').trim();
              const nm = (itm.item_name || itm.name || '').trim();
              const sat = (itm.uom || 'PCS').toUpperCase();
              const firstWord = nm.split(' ')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
              const pattern = `%${firstWord}%`;
              restoreStmt.run(q, bc, bc, nm, pattern, sat);
            });

            restoreStmt.finalize((err3) => {
              if (err3) return reject(err3);

              // 3. Jika tempo / ada sisa piutang, kurangi piutang pelanggan
              if ((tx.payment_method === 'TEMPO' || (tx.sisa_piutang || 0) > 0) && tx.customer_id && tx.customer_id !== 'Umum / Walk-in') {
                const debtSub = (tx.sisa_piutang || 0) > 0 ? tx.sisa_piutang : tx.grand_total;
                db.run(
                  `UPDATE customers SET current_debt = MAX(0, current_debt - ?) WHERE name = ? OR id = ?`,
                  [debtSub, tx.customer_id, tx.customer_id]
                );
              }

              // 4. Hapus data transaksi & rincian itemnya
              db.run(`DELETE FROM transaction_items WHERE transaction_id = ?`, [tx.id], () => {
                db.run(`DELETE FROM transactions WHERE id = ?`, [tx.id], (err4) => {
                  if (err4) return reject(err4);
                  resolve({ success: true, restoredItems: items, invoice_no: tx.invoice_no });
                });
              });
            });
          });
        });
      });
    });
  },
};

module.exports = transactionRepository;
