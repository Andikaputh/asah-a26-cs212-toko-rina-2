/**
 * supplierRepository.js
 * Data Access Layer untuk distributor / supplier rekanan (SQLite).
 */

const db = require('../database/dbConnection');

const supplierRepository = {
  getAllSuppliers: () => {
    return new Promise((resolve, reject) => {
      const sql = 'SELECT * FROM suppliers ORDER BY name ASC';
      db.all(sql, [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  },

  findById: (id) => {
    return new Promise((resolve, reject) => {
      const sql = 'SELECT * FROM suppliers WHERE id = ? LIMIT 1';
      db.get(sql, [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },

  createSupplier: ({ id, name, contact_person, phone, address = '', term_days = 0, current_debt = 0 }) => {
    return new Promise((resolve, reject) => {
      const sql = `
        INSERT INTO suppliers (id, name, contact_person, phone, address, term_days, current_debt)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `;
      db.run(sql, [id, name, contact_person || '-', phone || '-', address || '', term_days, current_debt], function (err) {
        if (err) reject(err);
        else resolve({ id, name, contact_person, phone, address: address || '', term_days, current_debt });
      });
    });
  },

  updateSupplier: (id, { name, contact_person, phone, address, term_days, current_debt }) => {
    return new Promise((resolve, reject) => {
      const sql = `
        UPDATE suppliers
        SET name = COALESCE(?, name),
            contact_person = COALESCE(?, contact_person),
            phone = COALESCE(?, phone),
            address = COALESCE(?, address),
            term_days = COALESCE(?, term_days),
            current_debt = COALESCE(?, current_debt)
        WHERE id = ?
      `;
      db.run(sql, [name, contact_person, phone, address, term_days, current_debt, id], function (err) {
        if (err) return reject(err);
        if (this.changes === 0) return reject(new Error('Supplier tidak ditemukan'));
        resolve({ success: true, updated: this.changes, id });
      });
    });
  },

  deleteSupplier: (id) => {
    return new Promise((resolve, reject) => {
      const sql = 'DELETE FROM suppliers WHERE id = ?';
      db.run(sql, [id], function (err) {
        if (err) return reject(err);
        if (this.changes === 0) return reject(new Error('Supplier tidak ditemukan'));
        resolve({ success: true, deleted: this.changes, id });
      });
    });
  },

  duplicateSupplier: (id, newId, newName) => {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM suppliers WHERE id = ? LIMIT 1', [id], (err, supp) => {
        if (err) return reject(err);
        if (!supp) return reject(new Error('Supplier asal tidak ditemukan'));

        const targetId = newId || `SUP_${Date.now()}`;
        const targetName = newName || `${supp.name} (Copy)`;

        const sql = `
          INSERT INTO suppliers (id, name, contact_person, phone, term_days, current_debt)
          VALUES (?, ?, ?, ?, ?, ?)
        `;
        db.run(sql, [targetId, targetName, supp.contact_person, supp.phone, supp.term_days, 0], function (insErr) {
          if (insErr) return reject(insErr);
          resolve({
            id: targetId,
            name: targetName,
            contact_person: supp.contact_person,
            phone: supp.phone,
            term_days: supp.term_days,
            current_debt: 0,
          });
        });
      });
    });
  },
};

module.exports = supplierRepository;
