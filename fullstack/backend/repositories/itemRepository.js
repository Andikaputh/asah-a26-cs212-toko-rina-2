/**
 * itemRepository.js
 * Data Access Layer untuk katalog barang, stok, dan multi-UOM SQLite.
 */

const db = require('../database/dbConnection');

const itemRepository = {
  getAllItems: () => {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT i.*, 
          json_group_array(
            json_object('code', u.uom_code, 'conversion', u.conversion_rate, 'price', u.price)
          ) as uoms_json
        FROM items i
        LEFT JOIN item_uoms u ON i.id = u.item_id
        GROUP BY i.id
        ORDER BY i.name ASC
      `;
      db.all(sql, [], (err, rows) => {
        if (err) reject(err);
        else {
          const formatted = rows.map((r) => ({
            ...r,
            uomList: r.uoms_json ? JSON.parse(r.uoms_json).filter((u) => u.code !== null) : [],
          }));
          resolve(formatted);
        }
      });
    });
  },

  findByBarcodeOrId: (query) => {
    return new Promise((resolve, reject) => {
      const sql = 'SELECT * FROM items WHERE barcode = ? OR id = ? LIMIT 1';
      db.get(sql, [query, query], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },

  createItem: ({ id, barcode, name, category, base_uom, stock, buy_price, sell_price, uomList = [] }) => {
    return new Promise((resolve, reject) => {
      db.serialize(() => {
        const itemSql = `
          INSERT INTO items (id, barcode, name, category, base_uom, stock, buy_price, sell_price)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `;
        db.run(itemSql, [id, barcode, name, category, base_uom, stock, buy_price, sell_price], function (err) {
          if (err) return reject(err);

          // Masukkan tingkatan Multi-UOM jika ada
          if (uomList.length > 0) {
            const uomStmt = db.prepare('INSERT INTO item_uoms (item_id, uom_code, conversion_rate, price) VALUES (?, ?, ?, ?)');
            uomList.forEach((u) => {
              uomStmt.run(id, u.code, u.conversion || 1, u.price);
            });
            uomStmt.finalize();
          }
          resolve({ id, name, barcode, stock });
        });
      });
    });
  },

  adjustStock: (itemId, qtyDelta) => {
    return new Promise((resolve, reject) => {
      db.run('UPDATE items SET stock = stock + ? WHERE id = ?', [qtyDelta, itemId], function (err) {
        if (err) reject(err);
        else resolve({ changes: this.changes });
      });
    });
  },
};

module.exports = itemRepository;
