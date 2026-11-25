/**
 * stockRepository.js
 * Logika database SQLite untuk mutasi stok, konversi multi-UOM (pecah satuan Dus ke Renceng),
 * dan audit stok opname fisik.
 */

const db = require('../../database/dbConnection');

const StockRepository = {
  // Catat kartu stok (mutasi masuk/keluar)
  recordMutation: (data) => {
    return new Promise((resolve, reject) => {
      const sql = `
        INSERT INTO stock_mutations (item_id, item_code, jenis_mutasi, qty, satuan, keterangan, user_id, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now', 'localtime'))
      `;
      db.run(sql, [data.itemId, data.itemCode, data.jenis, data.qty, data.satuan, data.keterangan, data.userId], function (err) {
        if (err) return reject(err);
        resolve({ id: this.lastID, ...data });
      });
    });
  },

  // Konversi / Pecah Satuan (Contoh: 1 DUS -> 12 RENCENG)
  convertUomStock: ({ itemId, fromSatuan, toSatuan, ratio, qtyConverted, userId }) => {
    return new Promise((resolve, reject) => {
      db.serialize(() => {
        db.run('BEGIN TRANSACTION');

        // 1. Kurangi stok satuan besar
        const decSql = `UPDATE items SET stok_dus = stok_dus - ? WHERE id = ?`;
        db.run(decSql, [qtyConverted, itemId], (err) => {
          if (err) {
            db.run('ROLLBACK');
            return reject(err);
          }
        });

        // 2. Tambah stok satuan kecil
        const addPcs = qtyConverted * ratio;
        const incSql = `UPDATE items SET stok_renceng = stok_renceng + ? WHERE id = ?`;
        db.run(incSql, [addPcs, itemId], (err) => {
          if (err) {
            db.run('ROLLBACK');
            return reject(err);
          }
        });

        // 3. Catat mutasi konversi
        const mutasiSql = `
          INSERT INTO stock_mutations (item_id, jenis_mutasi, qty, satuan, keterangan, user_id, created_at)
          VALUES (?, 'KONVERSI', ?, ?, ?, ?, datetime('now', 'localtime'))
        `;
        db.run(mutasiSql, [itemId, qtyConverted, fromSatuan, `Pecah ${qtyConverted} ${fromSatuan} menjadi ${addPcs} ${toSatuan}`, userId], (err) => {
          if (err) {
            db.run('ROLLBACK');
            return reject(err);
          }
          db.run('COMMIT');
          resolve({ success: true, convertedQty: qtyConverted, resultQty: addPcs });
        });
      });
    });
  },

  // Audit Stok Opname
  saveStokOpname: ({ itemId, stokSistem, stokFisik, selisih, catatan, userId }) => {
    return new Promise((resolve, reject) => {
      const sql = `
        INSERT INTO stock_opnames (item_id, stok_sistem, stok_fisik, selisih, catatan, user_id, created_at)
        VALUES (?, ?, ?, ?, ?, ?, datetime('now', 'localtime'))
      `;
      db.run(sql, [itemId, stokSistem, stokFisik, selisih, catatan, userId], function (err) {
        if (err) return reject(err);
        
        // Sesuaikan stok terkini dengan fisik
        db.run(`UPDATE items SET stok_terkini = ? WHERE id = ?`, [stokFisik, itemId], (updErr) => {
          if (updErr) return reject(updErr);
          resolve({ id: this.lastID, status: 'Opname Tersimpan' });
        });
      });
    });
  }
};

module.exports = StockRepository;
