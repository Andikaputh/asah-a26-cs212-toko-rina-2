/**
 * operationRoutes.js
 * API routes untuk Pembayaran Cicilan Hutang/Piutang & Transaksi Retur Barang.
 */

const express = require('express');
const router = express.Router();
const db = require('../database/dbConnection');
const debtReturnRepo = require('../repositories/debtReturnRepository');

// POST: Simpan Faktur Pembelian & Tambah Stok Barang Otomatis
router.post('/purchases', async (req, res) => {
  try {
    const { invoice_no, supplier_name, payment_method, total_amount, paid_amount, debt_amount, items = [] } = req.body;
    
    await new Promise((resolve, reject) => {
      db.serialize(() => {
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
              // Jika belum ada sama sekali di SQLite, otomatis buat item baru
              db.run(
                'INSERT OR IGNORE INTO items (id, barcode, name, base_uom, stock, buy_price, sell_price, category) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                [`ITM_${Date.now()}_${Math.floor(Math.random()*1000)}`, bc, nm, sat, q, p, Math.round(p * 1.15), 'Umum']
              );
            }
          });
        });

        updateStmt.finalize((err) => {
          if (err) return reject(err);

          if (debt_amount > 0 && supplier_name) {
            db.run(
              'UPDATE suppliers SET current_debt = current_debt + ? WHERE name = ? OR id = ?',
              [debt_amount, supplier_name, supplier_name],
              (err2) => {
                if (err2) return reject(err2);
                resolve();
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
