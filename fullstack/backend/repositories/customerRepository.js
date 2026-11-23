/**
 * customerRepository.js
 * Data Access Layer untuk data pelanggan toko (SQLite).
 */

const db = require('../database/dbConnection');

const customerRepository = {
  getAllCustomers: () => {
    return new Promise((resolve, reject) => {
      const sql = 'SELECT * FROM customers ORDER BY name ASC';
      db.all(sql, [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  },

  findById: (id) => {
    return new Promise((resolve, reject) => {
      const sql = 'SELECT * FROM customers WHERE id = ? LIMIT 1';
      db.get(sql, [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },

  createCustomer: ({ id, name, type, phone, credit_limit, current_debt = 0 }) => {
    return new Promise((resolve, reject) => {
      const sql = `
        INSERT INTO customers (id, name, type, phone, credit_limit, current_debt)
        VALUES (?, ?, ?, ?, ?, ?)
      `;
      db.run(sql, [id, name, type || 'ECERAN', phone || '-', credit_limit || 0, current_debt], function (err) {
        if (err) reject(err);
        else resolve({ id, name, type, phone, credit_limit, current_debt });
      });
    });
  },

  updateCustomer: (id, { name, type, phone, credit_limit, current_debt }) => {
    return new Promise((resolve, reject) => {
      const sql = `
        UPDATE customers
        SET name = COALESCE(?, name),
            type = COALESCE(?, type),
            phone = COALESCE(?, phone),
            credit_limit = COALESCE(?, credit_limit),
            current_debt = COALESCE(?, current_debt)
        WHERE id = ?
      `;
      db.run(sql, [name, type, phone, credit_limit, current_debt, id], function (err) {
        if (err) return reject(err);
        if (this.changes === 0) return reject(new Error('Pelanggan tidak ditemukan'));
        resolve({ success: true, updated: this.changes, id });
      });
    });
  },

  deleteCustomer: (id) => {
    return new Promise((resolve, reject) => {
      const sql = 'DELETE FROM customers WHERE id = ?';
      db.run(sql, [id], function (err) {
        if (err) return reject(err);
        if (this.changes === 0) return reject(new Error('Pelanggan tidak ditemukan'));
        resolve({ success: true, deleted: this.changes, id });
      });
    });
  },

  duplicateCustomer: (id, newId, newName) => {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM customers WHERE id = ? LIMIT 1', [id], (err, cust) => {
        if (err) return reject(err);
        if (!cust) return reject(new Error('Pelanggan asal tidak ditemukan'));

        const targetId = newId || `CUST_${Date.now()}`;
        const targetName = newName || `${cust.name} (Copy)`;

        const sql = `
          INSERT INTO customers (id, name, type, phone, credit_limit, current_debt)
          VALUES (?, ?, ?, ?, ?, ?)
        `;
        db.run(sql, [targetId, targetName, cust.type, cust.phone, cust.credit_limit, 0], function (insErr) {
          if (insErr) return reject(insErr);
          resolve({
            id: targetId,
            name: targetName,
            type: cust.type,
            phone: cust.phone,
            credit_limit: cust.credit_limit,
            current_debt: 0,
          });
        });
      });
    });
  },
};

module.exports = customerRepository;
