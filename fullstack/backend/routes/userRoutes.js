const express = require('express');
const router = express.Router();
const userRepo = require('../repositories/userRepository');

// POST: Login
router.post('/login', async (req, res) => {
  try {
    const { username, pin } = req.body;
    const user = await userRepo.findByUsername(username);

    if (!user || user.pin !== pin) {
      return res.status(401).json({ success: false, message: 'Username atau PIN salah!' });
    }
    if (user.status === 'pending') {
      return res.status(403).json({ success: false, message: 'Akun masih menunggu persetujuan (approval) Admin.' });
    }

    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST: Register Karyawan (Pending)
router.post('/register', async (req, res) => {
  try {
    const { name, username, pin, role } = req.body;
    const exists = await userRepo.findByUsername(username);
    if (exists) {
      return res.status(400).json({ success: false, message: 'Username sudah digunakan!' });
    }

    const newUser = await userRepo.createUser({
      id: `usr_${Date.now()}`,
      name,
      username,
      pin,
      role: role || 'kasir',
      status: 'pending',
    });
    res.json({ success: true, user: newUser });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET: List All Users & Pending
router.get('/', async (req, res) => {
  try {
    const users = await userRepo.getAllUsers();
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT: Approval Status
router.put('/:id/status', async (req, res) => {
  try {
    const { status } = req.body; // 'active' | 'blocked'
    await userRepo.updateStatus(req.params.id, status);
    res.json({ success: true, message: `Status user diperbarui menjadi ${status}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT: Reset PIN user
router.put('/:id/pin', async (req, res) => {
  try {
    const { pin } = req.body;
    if (!pin) return res.status(400).json({ success: false, message: 'PIN baru wajib diisi' });
    const db = require('../database/dbConnection');
    db.run(
      'UPDATE users SET pin = ? WHERE id = ? OR username = ?',
      [pin, req.params.id, req.params.id],
      function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, updated: this.changes });
      }
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
