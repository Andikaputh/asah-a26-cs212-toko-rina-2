/**
 * itemRepository.js
 * Data Access Layer untuk katalog barang, stok, dan multi-UOM SQLite Toko Rina 2.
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
        db.run(itemSql, [id, barcode, name, category || 'SEMBAKO', base_uom || 'PCS', stock || 0, buy_price || 0, sell_price || 0], function (err) {
          if (err) return reject(err);

          // Masukkan tingkatan Multi-UOM jika ada
          if (uomList.length > 0) {
            const uomStmt = db.prepare('INSERT INTO item_uoms (item_id, uom_code, conversion_rate, price) VALUES (?, ?, ?, ?)');
            uomList.forEach((u) => {
              uomStmt.run(id, u.code, u.conversion || 1, u.price || 0);
            });
            uomStmt.finalize();
          }
          resolve({ id, name, barcode, stock, buy_price, sell_price });
        });
      });
    });
  },

  updateItem: (idOrBarcode, { barcode, name, category, base_uom, stock, buy_price, sell_price, uomList }) => {
    return new Promise((resolve, reject) => {
      const sql = `
        UPDATE items 
        SET name = COALESCE(?, name),
            category = COALESCE(?, category),
            base_uom = COALESCE(?, base_uom),
            stock = COALESCE(?, stock),
            buy_price = COALESCE(?, buy_price),
            sell_price = COALESCE(?, sell_price),
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ? OR barcode = ?
      `;
      db.run(sql, [name, category, base_uom, stock, buy_price, sell_price, idOrBarcode, idOrBarcode], function (err) {
        if (err) return reject(err);
        if (this.changes === 0) return reject(new Error('Item tidak ditemukan'));
        resolve({ success: true, updated: this.changes, idOrBarcode });
      });
    });
  },

  deleteItem: (idOrBarcode) => {
    return new Promise((resolve, reject) => {
      const sql = 'DELETE FROM items WHERE id = ? OR barcode = ?';
      db.run(sql, [idOrBarcode, idOrBarcode], function (err) {
        if (err) return reject(err);
        if (this.changes === 0) return reject(new Error('Item tidak ditemukan'));
        resolve({ success: true, deleted: this.changes, idOrBarcode });
      });
    });
  },

  duplicateItem: (idOrBarcode, newBarcode, newName) => {
    return new Promise((resolve, reject) => {
      const findSql = 'SELECT * FROM items WHERE id = ? OR barcode = ? LIMIT 1';
      db.get(findSql, [idOrBarcode, idOrBarcode], (err, item) => {
        if (err) return reject(err);
        if (!item) return reject(new Error('Item asal tidak ditemukan'));

        const newId = `ITM_${Date.now()}`;
        const finalBarcode = newBarcode || ("899" + Math.floor(100000000 + Math.random() * 900000000));
        const finalName = newName || `${item.name} (Copy)`;

        const insertSql = `
          INSERT INTO items (id, barcode, name, category, base_uom, stock, buy_price, sell_price)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `;
        db.run(insertSql, [newId, finalBarcode, finalName, item.category, item.base_uom, item.stock, item.buy_price, item.sell_price], function (insErr) {
          if (insErr) return reject(insErr);
          resolve({
            id: newId,
            barcode: finalBarcode,
            name: finalName,
            category: item.category,
            base_uom: item.base_uom,
            stock: item.stock,
            buy_price: item.buy_price,
            sell_price: item.sell_price,
          });
        });
      });
    });
  },

  adjustStock: (itemId, qtyDelta) => {
    return new Promise((resolve, reject) => {
      db.run('UPDATE items SET stock = stock + ? WHERE id = ? OR barcode = ?', [qtyDelta, itemId, itemId], function (err) {
        if (err) reject(err);
        else resolve({ changes: this.changes });
      });
    });
  },
};

module.exports = itemRepository;
