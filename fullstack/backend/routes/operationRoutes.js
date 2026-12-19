/**
 * operationRoutes.js
 * API routes untuk Pembelian, Hutang/Piutang, Retur Barang, dan Stok Opname (iPOS 5).
 */

const express = require('express');
const router = express.Router();
const db = require('../database/dbConnection');
const debtReturnRepo = require('../repositories/debtReturnRepository');

// GET: Ambil Daftar Faktur Pembelian (iPOS 5)
router.get('/purchases', async (req, res) => {
  try {
    db.all('SELECT * FROM purchases ORDER BY created_at DESC', (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      
      const mapped = (rows || []).map(r => {
        let items = [];
        try { items = JSON.parse(r.items_json || '[]'); } catch (_) {}
        return { ...r, items };
      });
      res.json(mapped);
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST: Simpan Faktur Pembelian & Tambah Stok Barang Otomatis (TIDAK mengubah initial_stock!)
router.post('/purchases', async (req, res) => {
  try {
    const { 
      invoice_no = `FB-${new Date().toISOString().slice(0,10).replace(/-/g,'')}-${Math.floor(100+Math.random()*900)}`, 
      supplier_name, 
      payment_method = 'CASH', 
      due_date = '-', 
      warehouse_id = 'WH_01',
      total_amount = 0, 
      paid_amount = 0, 
      debt_amount = 0, 
      items = [] 
    } = req.body;
    const whId = (warehouse_id || 'WH_01').trim() || 'WH_01';
    
    await new Promise((resolve, reject) => {
      db.serialize(() => {
        // 1. Simpan ke tabel purchases
        const purId = `PUR_${Date.now()}`;
        const purStmt = db.prepare(`
          INSERT OR REPLACE INTO purchases 
          (id, invoice_no, supplier_name, payment_method, due_date, warehouse_id, total_amount, paid_amount, debt_amount, items_json, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        `);
        purStmt.run(
          purId, 
          invoice_no, 
          supplier_name, 
          payment_method.toUpperCase(), 
          due_date, 
          whId,
          total_amount, 
          paid_amount, 
          debt_amount, 
          JSON.stringify(items),
          (purErr) => {
            if (purErr) console.warn('Gagal simpan ke tabel purchases:', purErr.message);
          }
        );
        purStmt.finalize();

        // 2. Tambah stok barang & sinkronkan lokasi gudang (konversi satuan -> base_uom)
        items.forEach((itm, idx) => {
          const q = parseFloat(itm.qty) || 0;
          const p = parseFloat(itm.price) || 0;
          const bc = (itm.barcode || itm.id || '').trim();
          const nm = (itm.name || '').trim();
          const sat = (itm.uom || 'DUS').toUpperCase();

          db.get(
            `SELECT id, stock, base_uom, warehouse_id, name FROM items
             WHERE (barcode = ? AND ? != '') OR (id = ? AND ? != '') OR LOWER(name) = LOWER(?)
             ORDER BY CASE WHEN barcode = ? OR id = ? THEN 0 ELSE 1 END
             LIMIT 1`,
            [bc, bc, bc, bc, nm, bc, bc],
            (findErr, row) => {
              if (findErr) return;
              if (row) {
                const baseUom = String(row.base_uom || 'PCS').trim().toUpperCase();
                const applyPurchaseStock = (rate) => {
                  const r = (rate > 0) ? rate : 1;
                  const effectiveQty = Math.round(q * r * 1000) / 1000;
                  const effectiveBuyPrice = (r > 1 && p > 0) ? Math.round(p / r) : p;
                  const prevStock = parseFloat(row.stock) || 0;
                  const curWh = (row.warehouse_id || 'WH_01').trim() || 'WH_01';
                  if (prevStock <= 0 || curWh.toUpperCase() === whId.toUpperCase()) {
                    db.run(
                      `UPDATE items SET stock = stock + ?, buy_price = CASE WHEN ? > 0 THEN ? ELSE buy_price END, warehouse_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
                      [effectiveQty, effectiveBuyPrice, effectiveBuyPrice, whId, row.id]
                    );
                  } else {
                    db.run(
                      `UPDATE items SET stock = stock + ?, buy_price = CASE WHEN ? > 0 THEN ? ELSE buy_price END, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
                      [effectiveQty, effectiveBuyPrice, effectiveBuyPrice, row.id]
                    );
                    if (q > 0) {
                      const trfId = `TRF_BELI_${Date.now()}_${idx}`;
                      const trfNo = `TRF-BELI-${invoice_no}-${idx + 1}`;
                      db.run(
                        `INSERT OR REPLACE INTO stock_transfers (id, transfer_no, item_id, item_name, from_warehouse_id, to_warehouse_id, from_warehouse, to_warehouse, qty, uom, notes, date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
                        [trfId, trfNo, row.id, row.name || nm, curWh, whId, curWh, whId, q, sat, `Pembelian Masuk ${invoice_no}`]
                      );
                    }
                  }
                };
                if (sat === baseUom) {
                  applyPurchaseStock(1);
                } else {
                  db.get(
                    'SELECT conversion_rate FROM item_uoms WHERE item_id = ? AND UPPER(uom_code) = UPPER(?) LIMIT 1',
                    [row.id, sat],
                    (uErr, uRow) => {
                      const rate = (!uErr && uRow && parseFloat(uRow.conversion_rate) > 0) ? parseFloat(uRow.conversion_rate) : 1;
                      applyPurchaseStock(rate);
                    }
                  );
                }
              } else if (bc) {
                db.run(
                  'INSERT OR IGNORE INTO items (id, barcode, name, base_uom, stock, initial_stock, buy_price, sell_price, category, warehouse_id) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?)',
                  [`ITM_${Date.now()}_${Math.floor(Math.random()*1000)}`, bc, nm, sat, q, p, Math.round(p * 1.15), 'Umum', whId]
                );
              }
            }
          );
        });

        db.run('SELECT 1', (err) => {
          if (err) return reject(err);

          // 3. Update hutang supplier jika tempo
          if (debt_amount > 0 && supplier_name) {
            db.run(
              'UPDATE suppliers SET current_debt = current_debt + ? WHERE name = ? OR id = ?',
              [debt_amount, supplier_name, supplier_name],
              function (err2) {
                if (err2) return reject(err2);
                if (this.changes === 0) {
                  db.run(
                    'INSERT OR IGNORE INTO suppliers (id, name, current_debt) VALUES (?, ?, ?)',
                    [`SUP_${Date.now()}`, supplier_name, debt_amount],
                    () => resolve()
                  );
                } else {
                  resolve();
                }
              }
            );
          } else {
            resolve();
          }
        });
      });
    });

    res.json({ success: true, message: 'Faktur pembelian berhasil diproses dan stok telah ditambahkan.', invoice_no });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE: Hapus Faktur Pembelian (Undo stok & kurangi hutang supplier)
router.delete('/purchases/:invoiceNo', async (req, res) => {
  try {
    const { invoiceNo } = req.params;
    db.get('SELECT * FROM purchases WHERE invoice_no = ? OR id = ?', [invoiceNo, invoiceNo], (err, pur) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!pur) return res.status(404).json({ error: 'Faktur pembelian tidak ditemukan' });

      let items = [];
      try { items = JSON.parse(pur.items_json || '[]'); } catch (_) {}

      db.serialize(() => {
        // Kurangi stok barang (kembalikan stok sebelum pembelian dengan konversi satuan)
        if (items.length > 0) {
          items.forEach(itm => {
            const q = parseFloat(itm.qty) || 0;
            const bc = (itm.barcode || itm.id || '').trim();
            const nm = (itm.name || '').trim();
            const sat = (itm.uom || 'DUS').toUpperCase();
            db.get(
              `SELECT id, base_uom FROM items WHERE (barcode = ? AND ? != '') OR (id = ? AND ? != '') OR LOWER(name) = LOWER(?) LIMIT 1`,
              [bc, bc, bc, bc, nm],
              (fErr, row) => {
                if (fErr || !row) return;
                const baseUom = String(row.base_uom || 'PCS').trim().toUpperCase();
                if (sat === baseUom) {
                  db.run('UPDATE items SET stock = MAX(0, stock - ?), updated_at = CURRENT_TIMESTAMP WHERE id = ?', [q, row.id]);
                } else {
                  db.get('SELECT conversion_rate FROM item_uoms WHERE item_id = ? AND UPPER(uom_code) = UPPER(?) LIMIT 1', [row.id, sat], (uErr, uRow) => {
                    const rate = (!uErr && uRow && parseFloat(uRow.conversion_rate) > 0) ? parseFloat(uRow.conversion_rate) : 1;
                    const effQty = Math.round(q * rate * 1000) / 1000;
                    db.run('UPDATE items SET stock = MAX(0, stock - ?), updated_at = CURRENT_TIMESTAMP WHERE id = ?', [effQty, row.id]);
                  });
                }
              }
            );
          });
        }

        // Kurangi hutang supplier jika sebelumnya tempo
        if (pur.debt_amount > 0 && pur.supplier_name) {
          db.run(
            'UPDATE suppliers SET current_debt = MAX(0, current_debt - ?) WHERE name = ? OR id = ?',
            [pur.debt_amount, pur.supplier_name, pur.supplier_name]
          );
        }

        // Hapus dari tabel purchases
        db.run('DELETE FROM purchases WHERE id = ? OR invoice_no = ?', [pur.id, pur.invoice_no], (delErr) => {
          if (delErr) return res.status(500).json({ error: delErr.message });
          res.json({ success: true, message: `Faktur pembelian ${pur.invoice_no} berhasil dihapus dan stok dikembalikan.` });
        });
      });
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET: Ambil Riwayat Berita Acara Stok Opname (iPOS 5)
router.get('/stock-opnames', async (req, res) => {
  try {
    db.all('SELECT * FROM stock_opnames ORDER BY created_at DESC', (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      const mapped = (rows || []).map(r => {
        let items = [];
        try { items = JSON.parse(r.items_json || '[]'); } catch (_) {}
        return { ...r, items };
      });
      res.json(mapped);
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST: Simpan Berita Acara Stok Opname & Sesuaikan Stok Fisik di SQLite
router.post('/stock-opnames', async (req, res) => {
  try {
    const { 
      opname_no = `OPN-${new Date().toISOString().slice(0,10).replace(/-/g,'')}-${Math.floor(100+Math.random()*900)}`,
      date = new Date().toISOString().slice(0,10),
      warehouse_id = 'WH_01',
      account_code = '5-2200',
      notes = 'Penyesuaian Fisik Stok Opname Toko',
      total_items = 0,
      total_diff_qty = 0,
      total_diff_rp = 0,
      status = 'SELESAI',
      items = []
    } = req.body;

    await new Promise((resolve, reject) => {
      db.serialize(() => {
        // 1. Simpan header opname
        const opId = `OPN_${Date.now()}`;
        const opStmt = db.prepare(`
          INSERT OR REPLACE INTO stock_opnames 
          (id, opname_no, date, warehouse_id, account_code, notes, total_items, total_diff_qty, total_diff_rp, status, items_json, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        `);
        opStmt.run(
          opId,
          opname_no,
          date,
          warehouse_id,
          account_code,
          notes,
          total_items,
          total_diff_qty,
          total_diff_rp,
          status,
          JSON.stringify(items),
          (opErr) => {
            if (opErr) return reject(opErr);
          }
        );
        opStmt.finalize();

        // 2. Sesuaikan stok fisik setiap item di tabel items SQLite
        if (items && items.length > 0) {
          const adjustStmt = db.prepare(`
            UPDATE items 
            SET stock = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ? OR barcode = ?
          `);
          items.forEach(itm => {
            const fisik = parseFloat(itm.stok_fisik ?? itm.qty_fisik) || 0;
            const itemId = itm.id || itm.barcode || '';
            adjustStmt.run(fisik, itemId, itemId);
          });
          adjustStmt.finalize((adjErr) => {
            if (adjErr) return reject(adjErr);
            resolve();
          });
        } else {
          resolve();
        }
      });
    });

    res.json({ success: true, message: `Stok Opname ${opname_no} berhasil diproses dan stok fisik SQLite disinkronkan.`, opname_no });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST: Bayar Cicilan Hutang / Piutang
router.post('/debt-payments', async (req, res) => {
  try {
    const payment = await debtReturnRepo.createPayment(req.body);
    res.json({ success: true, payment });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET: Histori Pembayaran Cicilan
router.get('/debt-payments', async (req, res) => {
  try {
    const list = await debtReturnRepo.getPayments(req.query.type);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST: Simpan Retur Barang
router.post('/returns', async (req, res) => {
  try {
    const ret = await debtReturnRepo.createReturn(req.body);
    res.json({ success: true, return: ret });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET: Histori Retur Barang
router.get('/returns', async (req, res) => {
  try {
    const list = await debtReturnRepo.getReturns(req.query.type);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========================================================
// MUTASI SETOR ANTAR KAS & BANK (Selaras dengan PosLocalServer.java)
// ========================================================
router.get('/cash-transfers', (req, res) => {
  db.all('SELECT * FROM cash_transfers ORDER BY created_at DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows || []);
  });
});

router.post('/cash-transfers', (req, res) => {
  const {
    id = `CTRF_${Date.now()}`,
    transfer_no = `MK-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`,
    date = new Date().toISOString().slice(0, 10),
    from_account = 'CASH',
    to_account = 'BCA',
    amount = 0,
    notes = ''
  } = req.body || {};
  const amt = parseInt(amount, 10) || 0;
  if (amt <= 0) return res.status(400).json({ error: 'Nominal mutasi kas harus > 0.' });
  db.run(
    `INSERT INTO cash_transfers (id, transfer_no, date, from_account, to_account, amount, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
    [id, transfer_no, date, from_account, to_account, amt, notes],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true, transfer: { id, transfer_no, date, from_account, to_account, amount: amt, notes } });
    }
  );
});

router.delete('/cash-transfers/:id', (req, res) => {
  const key = req.params.id;
  db.run('DELETE FROM cash_transfers WHERE id = ? OR transfer_no = ?', [key, key], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, deleted: this.changes });
  });
});

// ========================================================
// ITEM MASUK / KELUAR ADMIN (Selaras dengan PosLocalServer.java)
// ========================================================
router.get('/stock-adjustments', (req, res) => {
  db.all('SELECT * FROM stock_adjustments ORDER BY created_at DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows || []);
  });
});

router.post('/stock-adjustments', (req, res) => {
  const {
    id = `ADJ_${Date.now()}`,
    adj_no = `IM-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`,
    type = 'IN',
    date = new Date().toISOString().slice(0, 10),
    item_id = '',
    item_name = '',
    barcode = '',
    uom = 'PCS',
    qty = 0,
    notes = '',
    reason = '',
    warehouse_id = 'WH_01'
  } = req.body || {};
  const notesVal = String(notes || reason || '').trim();
  const q = parseInt(qty, 10) || 0;
  if (q <= 0) return res.status(400).json({ error: 'Jumlah qty harus > 0.' });
  const normType = String(type || 'IN').toUpperCase();
  const isOut = normType === 'OUT' || normType === 'KELUAR';
  const lookupKey = item_id || barcode;

  db.get('SELECT id, name, barcode, base_uom, stock FROM items WHERE id = ? OR barcode = ? LIMIT 1', [lookupKey, lookupKey], (findErr, row) => {
    if (findErr) return res.status(500).json({ error: findErr.message });
    if (!row) return res.status(404).json({ error: 'Item tidak ditemukan di Master Data.' });
    const curStock = parseInt(row.stock, 10) || 0;
    if (isOut && curStock < q) {
      return res.status(400).json({ error: `Stok ${row.name} tidak mencukupi (tersedia: ${curStock}, keluar: ${q}).` });
    }
    const newStock = isOut ? Math.max(0, curStock - q) : (curStock + q);
    db.serialize(() => {
      db.run('UPDATE items SET stock = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [newStock, row.id]);
      db.run(
        `INSERT INTO stock_adjustments (id, adj_no, type, date, item_id, item_name, barcode, uom, qty, notes, warehouse_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
        [id, adj_no, isOut ? 'OUT' : 'IN', date, row.id, item_name || row.name, barcode || row.barcode, uom || row.base_uom || 'PCS', q, notesVal, warehouse_id],
        function (insErr) {
          if (insErr) return res.status(500).json({ error: insErr.message });
          res.json({ success: true, adjustment: { id, adj_no, type: isOut ? 'OUT' : 'IN', date, item_id: row.id, item_name: item_name || row.name, qty: q, new_stock: newStock, notes: notesVal, reason: notesVal } });
        }
      );
    });
  });
});

router.delete('/stock-adjustments/:id', (req, res) => {
  const key = req.params.id;
  db.get('SELECT * FROM stock_adjustments WHERE id = ? OR adj_no = ? LIMIT 1', [key, key], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Data mutasi tidak ditemukan.' });
    const isOut = String(row.type || '').toUpperCase() === 'OUT';
    const delta = isOut ? (parseInt(row.qty, 10) || 0) : -(parseInt(row.qty, 10) || 0);
    db.serialize(() => {
      db.run('UPDATE items SET stock = MAX(0, stock + ?), updated_at = CURRENT_TIMESTAMP WHERE id = ? OR barcode = ?', [delta, row.item_id, row.barcode]);
      db.run('DELETE FROM stock_adjustments WHERE id = ?', [row.id], (delErr) => {
        if (delErr) return res.status(500).json({ error: delErr.message });
        res.json({ success: true, deleted: 1 });
      });
    });
  });
});

module.exports = router;
