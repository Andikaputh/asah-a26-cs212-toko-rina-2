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
            json_object('code', u.uom_code, 'conversion', u.conversion_rate, 'price', u.price, 'barcode', u.barcode, 'buy_price', u.buy_price)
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
      const sql = `
        SELECT i.*, 
          json_group_array(
            json_object('code', u.uom_code, 'conversion', u.conversion_rate, 'price', u.price, 'barcode', u.barcode, 'buy_price', u.buy_price)
          ) as uoms_json
        FROM items i
        LEFT JOIN item_uoms u ON i.id = u.item_id
        WHERE i.barcode = ? OR i.id = ?
        GROUP BY i.id
        LIMIT 1
      `;
      db.get(sql, [query, query], (err, row) => {
        if (err) reject(err);
        else if (!row) resolve(null);
        else {
          resolve({
            ...row,
            uomList: row.uoms_json ? JSON.parse(row.uoms_json).filter((u) => u.code !== null) : [],
          });
        }
      });
    });
  },

  createItem: ({ id, barcode, name, category, base_uom, stock, buy_price, sell_price, min_stock, max_stock, warehouse_id, uomList = [] }) => {
    return new Promise((resolve, reject) => {
      db.serialize(() => {
        const itemSql = `
          INSERT INTO items (id, barcode, name, category, base_uom, stock, buy_price, sell_price, min_stock, max_stock, warehouse_id)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        db.run(itemSql, [id, barcode, name, category || 'SEMBAKO', base_uom || 'PCS', stock || 0, buy_price || 0, sell_price || 0, min_stock !== undefined ? min_stock : 2, max_stock !== undefined ? max_stock : 100, warehouse_id || 'WH_01'], function (err) {
          if (err) return reject(err);

          // Masukkan tingkatan Multi-UOM jika ada (tunggu finalize selesai sebelum resolve agar tidak race condition!)
          if (uomList.length > 0) {
            const uomStmt = db.prepare('INSERT INTO item_uoms (item_id, uom_code, conversion_rate, price, barcode, buy_price) VALUES (?, ?, ?, ?, ?, ?)');
            uomList.forEach((u) => {
              uomStmt.run(id, u.code, u.conversion || 1, u.price || 0, u.barcode || null, u.buy_price || 0);
            });
            uomStmt.finalize(() => {
              resolve({ id, name, barcode, stock, buy_price, sell_price, min_stock, max_stock, warehouse_id: warehouse_id || 'WH_01' });
            });
          } else {
            resolve({ id, name, barcode, stock, buy_price, sell_price, min_stock, max_stock, warehouse_id: warehouse_id || 'WH_01' });
          }
        });
      });
    });
  },

  updateItem: (idOrBarcode, { barcode, name, category, base_uom, stock, buy_price, sell_price, min_stock, max_stock, warehouse_id, uomList }) => {
    return new Promise((resolve, reject) => {
      db.serialize(() => {
        db.get('SELECT id, base_uom, stock, COALESCE(initial_stock, 0) AS initial_stock FROM items WHERE id = ? OR barcode = ? LIMIT 1', [idOrBarcode, idOrBarcode], (preErr, oldRow) => {
          if (preErr) return reject(preErr);
          if (!oldRow) return reject(new Error('Item tidak ditemukan'));

          const realId = oldRow.id;
          const finishUpdate = (finalStock, finalInitStock) => {
            const sql = `
              UPDATE items 
              SET barcode = COALESCE(?, barcode),
                  name = COALESCE(?, name),
                  category = COALESCE(?, category),
                  base_uom = COALESCE(?, base_uom),
                  stock = COALESCE(?, stock),
                  initial_stock = COALESCE(?, initial_stock),
                  buy_price = COALESCE(?, buy_price),
                  sell_price = COALESCE(?, sell_price),
                  min_stock = COALESCE(?, min_stock),
                  max_stock = COALESCE(?, max_stock),
                  warehouse_id = COALESCE(?, warehouse_id),
                  updated_at = CURRENT_TIMESTAMP
              WHERE id = ?
            `;
            db.run(sql, [barcode, name, category, base_uom, finalStock, finalInitStock, buy_price, sell_price, min_stock, max_stock, warehouse_id, realId], function (err) {
              if (err) return reject(err);
              if (this.changes === 0) return reject(new Error('Item tidak ditemukan'));

              if (Array.isArray(uomList)) {
                db.run('DELETE FROM item_uoms WHERE item_id = ?', [realId], () => {
                  if (uomList.length > 0) {
                    const uomStmt = db.prepare('INSERT INTO item_uoms (item_id, uom_code, conversion_rate, price, barcode, buy_price) VALUES (?, ?, ?, ?, ?, ?)');
                    uomList.forEach((u) => {
                      uomStmt.run(realId, u.code, u.conversion || 1, u.price || 0, u.barcode || null, u.buy_price || 0);
                    });
                    uomStmt.finalize(() => {
                      resolve({ success: true, updated: 1, idOrBarcode });
                    });
                  } else {
                    resolve({ success: true, updated: 1, idOrBarcode });
                  }
                });
              } else {
                resolve({ success: true, updated: this.changes, idOrBarcode });
              }
            });
          };

          const oldBaseUom = String(oldRow.base_uom || '').trim();
          const newBaseUom = String(base_uom || '').trim();
          if (stock === undefined && base_uom && oldBaseUom && newBaseUom && oldBaseUom.toUpperCase() !== newBaseUom.toUpperCase()) {
            const reqUoms = Array.isArray(uomList) ? uomList : [];
            const oldInNewObj = reqUoms.find(u => String(u?.code || '').trim().toUpperCase() === oldBaseUom.toUpperCase());
            let oldBaseConvInNew = Math.max(1, parseInt(oldInNewObj?.conversion, 10) || 1);
            db.all('SELECT uom_code, conversion_rate FROM item_uoms WHERE item_id = ?', [realId], (_uErr, oldUoms) => {
              const oldList = Array.isArray(oldUoms) ? oldUoms : [];
              const newInOldObj = oldList.find(u => String(u?.uom_code || '').trim().toUpperCase() === newBaseUom.toUpperCase());
              const newBaseConvInOld = Math.max(1, parseInt(newInOldObj?.conversion_rate, 10) || 1);
              if (oldBaseConvInNew <= 1 && oldList.length === 0 && reqUoms.length >= 2) {
                const maxReqConv = Math.max(1, ...reqUoms.map(u => parseInt(u?.conversion, 10) || 1));
                if (maxReqConv > 1) oldBaseConvInNew = maxReqConv;
              }
              const oldStockNum = parseInt(oldRow.stock, 10) || 0;
              const oldInitNum = parseInt(oldRow.initial_stock, 10) || 0;
              if (oldBaseConvInNew > 1) {
                return finishUpdate(oldStockNum * oldBaseConvInNew, oldInitNum * oldBaseConvInNew);
              }
              if (newBaseConvInOld > 1) {
                return finishUpdate(Math.round(oldStockNum / newBaseConvInOld), Math.round(oldInitNum / newBaseConvInOld));
              }
              return finishUpdate(stock, undefined);
            });
          } else {
            finishUpdate(stock, undefined);
          }
        });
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
      db.run('UPDATE items SET stock = MAX(0, stock + ?), updated_at = CURRENT_TIMESTAMP WHERE id = ? OR barcode = ?', [qtyDelta, itemId, itemId], function (err) {
        if (err) reject(err);
        else resolve({ changes: this.changes });
      });
    });
  },

  batchUpdateSaldoAwal: (items) => {
    return new Promise((resolve, reject) => {
      if (!Array.isArray(items) || items.length === 0) {
        return resolve({ success: true, count: 0 });
      }
      db.serialize(() => {
        const stmt = db.prepare('UPDATE items SET initial_stock = ?, stock = ?, buy_price = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? OR barcode = ?');
        let count = 0;
        items.forEach((itm) => {
          const s = parseInt(itm.initial_stock !== undefined ? itm.initial_stock : itm.stock) || 0;
          const bp = parseInt(itm.buy_price) || 0;
          stmt.run(s, s, bp, itm.id || itm.barcode, itm.barcode || itm.id, function (err) {
            if (!err && this.changes > 0) count++;
          });
        });
        stmt.finalize((err) => {
          if (err) reject(err);
          else resolve({ success: true, count });
        });
      });
    });
  },
};

module.exports = itemRepository;
