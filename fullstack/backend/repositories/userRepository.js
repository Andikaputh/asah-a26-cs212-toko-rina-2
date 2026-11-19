/**
 * userRepository.js
 * Data Access Layer untuk pengguna, autentikasi, dan persetujuan akun SQLite.
 */

const db = require('../database/dbConnection');

const userRepository = {
  findByUsername: (username) => {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM users WHERE LOWER(username) = LOWER(?)', [username], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },

  getAllUsers: () => {
    return new Promise((resolve, reject) => {
      db.all('SELECT id, name, username, role, status, created_at FROM users ORDER BY created_at DESC', [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  },

  getPendingUsers: () => {
    return new Promise((resolve, reject) => {
      db.all('SELECT * FROM users WHERE status = "pending" ORDER BY created_at ASC', [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  },

  createUser: ({ id, name, username, pin, role, status = 'pending' }) => {
    return new Promise((resolve, reject) => {
      const sql = 'INSERT INTO users (id, name, username, pin, role, status) VALUES (?, ?, ?, ?, ?, ?)';
      db.run(sql, [id, name, username, pin, role, status], function (err) {
        if (err) reject(err);
        else resolve({ id, name, username, role, status });
      });
    });
  },

  updateStatus: (userId, newStatus) => {
    return new Promise((resolve, reject) => {
      db.run('UPDATE users SET status = ? WHERE id = ?', [newStatus, userId], function (err) {
        if (err) reject(err);
        else resolve({ changes: this.changes });
      });
    });
  },

  deleteUser: (userId) => {
    return new Promise((resolve, reject) => {
      db.run('DELETE FROM users WHERE id = ?', [userId], function (err) {
        if (err) reject(err);
        else resolve({ changes: this.changes });
      });
    });
  },
};

module.exports = userRepository;
