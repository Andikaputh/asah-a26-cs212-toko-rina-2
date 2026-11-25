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
      total_amount = 0, 
      paid_amount = 0, 
      debt_amount = 0, 
      items = [] 
    } = req.body;
    
    await new Promise((resolve, reject) => {
      db.serialize(() => {
        // 1. Simpan ke tabel purchases
        const purId = `PUR_${Date.now()}`;
        const purStmt = db.prepare(`
          INSERT OR REPLACE INTO purchases 
          (id, invoice_no, supplier_name, payment_method, due_date, total_amount, paid_amount, debt_amount, items_json, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        `);
        purStmt.run(
          purId, 
          invoice_no, 
          supplier_name, 
          payment_method.toUpperCase(), 
          due_date, 
          total_amount, 
          paid_amount, 
          debt_amount, 
          JSON.stringify(items),
          (purErr) => {
            if (purErr) console.warn('Gagal simpan ke tabel purchases:', purErr.message);
          }
        );
        purStmt.finalize();

        // 2. Tambah stok barang (Hanya menambah stock, Saldo Awal initial_stock TIDAK tersentuh)
        const updateStmt = db.prepare(`
          UPDATE items 
          SET stock = stock + ?,
              buy_price = CASE WHEN ? > 0 THEN ? ELSE buy_price END,
              updated_at = CURRENT_TIMESTAMP
          WHERE barcode = ? 
             OR id = ? 
             OR LOWER(name) = LOWER(?)
             OR (LOWER(name) LIKE ? AND UPPER(base_uom) = ?)
        `);

        items.forEach(itm => {
          const q = parseInt(itm.qty) || 0;
          const p = parseInt(itm.price) || 0;
          const bc = (itm.barcode || itm.id || '').trim();
          const nm = (itm.name || '').trim();
          const sat = (itm.uom || 'DUS').toUpperCase();
          const firstWord = nm.split(' ')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
          const pattern = `%${firstWord}%`;

          updateStmt.run(q, p, p, bc, bc, nm, pattern, sat, function (err) {
            if (!err && this.changes === 0 && bc) {
              db.run(
                'INSERT OR IGNORE INTO items (id, barcode, name, base_uom, stock, initial_stock, buy_price, sell_price, category) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?)',
                [`ITM_${Date.now()}_${Math.floor(Math.random()*1000)}`, bc, nm, sat, q, p, Math.round(p * 1.15), 'Umum']
              );
            }
          });
        });

        updateStmt.finalize((err) => {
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
        // Kurangi stok barang (kembalikan stok sebelum pembelian)
        if (items.length > 0) {
          const revertStmt = db.prepare(`
            UPDATE items 
            SET stock = MAX(0, stock - ?),
                updated_at = CURRENT_TIMESTAMP
            WHERE barcode = ? 
               OR id = ? 
               OR LOWER(name) = LOWER(?)
               OR (LOWER(name) LIKE ? AND UPPER(base_uom) = ?)
          `);
          items.forEach(itm => {
            const q = parseInt(itm.qty) || 0;
            const bc = (itm.barcode || itm.id || '').trim();
            const nm = (itm.name || '').trim();
            const sat = (itm.uom || 'DUS').toUpperCase();
            const firstWord = nm.split(' ')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
            const pattern = `%${firstWord}%`;
            revertStmt.run(q, bc, bc, nm, pattern, sat);
          });
          revertStmt.finalize();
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
            if (opErr) console.warn('Gagal simpan ke stock_opnames:', opErr.message);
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
            const fisik = parseInt(itm.stok_fisik ?? itm.qty_fisik) || 0;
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

module.exports = router;
