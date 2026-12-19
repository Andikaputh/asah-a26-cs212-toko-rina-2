/**
 * warehouseRepository.js
 * Data Access Layer untuk Master Gudang, Lokasi Rak, & Transfer Stok SQLite.
 */

const db = require('../database/dbConnection');

const warehouseRepository = {
  getAll: () => {
    return new Promise((resolve, reject) => {
      db.all('SELECT * FROM warehouses ORDER BY is_default DESC, name ASC', [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      });
    });
  },

  create: ({ id, code, name, address, description, is_default = 0 }) => {
    return new Promise((resolve, reject) => {
      const whId = id || `WH_${Date.now()}`;
      const whCode = code || `GD-${Math.floor(100 + Math.random() * 900)}`;
      const sql = `
        INSERT INTO warehouses (id, code, name, address, description, is_default)
        VALUES (?, ?, ?, ?, ?, ?)
      `;
      db.run(sql, [whId, whCode, name, address || '', description || '', is_default ? 1 : 0], function (err) {
        if (err) reject(err);
        else resolve({ id: whId, code: whCode, name, address, description, is_default });
      });
    });
  },

  update: (id, { code, name, address, description, is_default }) => {
    return new Promise((resolve, reject) => {
      const sql = `
        UPDATE warehouses
        SET code = COALESCE(?, code),
            name = COALESCE(?, name),
            address = COALESCE(?, address),
            description = COALESCE(?, description),
            is_default = COALESCE(?, is_default)
        WHERE id = ? OR code = ?
      `;
      db.run(sql, [code, name, address, description, is_default, id, id], function (err) {
        if (err) reject(err);
        else resolve({ success: true, updated: this.changes, id });
      });
    });
  },

  delete: (id) => {
    return new Promise((resolve, reject) => {
      db.run('DELETE FROM warehouses WHERE id = ? OR code = ?', [id, id], function (err) {
        if (err) reject(err);
        else resolve({ success: true, deleted: this.changes, id });
      });
    });
  },

  // Transfer Stok Antar Gudang
  createTransfer: ({ transfer_no, item_id, item_name, from_warehouse_id, to_warehouse_id, from_warehouse, to_warehouse, qty, uom, notes }) => {
    return new Promise((resolve, reject) => {
      const tId = `TRF_${Date.now()}`;
      const no = transfer_no || `TRF-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`;
      const fWh = from_warehouse_id || from_warehouse || '';
      const tWh = to_warehouse_id || to_warehouse || '';
      const sql = `
        INSERT INTO stock_transfers (id, transfer_no, item_id, item_name, from_warehouse, to_warehouse, qty, uom, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;
      db.run(sql, [tId, no, item_id, item_name, fWh, tWh, qty || 1, uom || 'PCS', notes || ''], function (err) {
        if (err) reject(err);
        else resolve({ id: tId, transfer_no: no, item_id, item_name, from_warehouse: fWh, to_warehouse: tWh, qty, uom, notes });
      });
    });
  },

  getAllTransfers: () => {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT t.*, 
               COALESCE(t.created_at, t.date) as created_at,
               COALESCE(w1.name, t.from_warehouse) as from_warehouse_name,
               COALESCE(w2.name, t.to_warehouse) as to_warehouse_name
        FROM stock_transfers t
        LEFT JOIN warehouses w1 ON t.from_warehouse = w1.id OR t.from_warehouse = w1.code
        LEFT JOIN warehouses w2 ON t.to_warehouse = w2.id OR t.to_warehouse = w2.code
        ORDER BY COALESCE(t.created_at, t.date) DESC
      `;
      db.all(sql, [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      });
    });
  }
};

module.exports = warehouseRepository;
