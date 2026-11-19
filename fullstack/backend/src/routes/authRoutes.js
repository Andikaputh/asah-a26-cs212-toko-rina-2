/**
 * authRoutes.js
 * Endpoint autentikasi, registrasi karyawan baru, dan persetujuan role admin.
 */

const express = require('express');
const router = express.Router();
const UserRepository = require('../repositories/userRepository');

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await UserRepository.findByUsername(username);

    if (!user) {
      return res.status(401).json({ message: 'Username atau password salah' });
    }

    if (user.password !== password) {
      return res.status(401).json({ message: 'Username atau password salah' });
    }

    if (user.status === 'pending') {
      return res.status(403).json({ message: 'Akun Anda sedang menunggu persetujuan Admin Toko.' });
    }

    if (user.status === 'rejected') {
      return res.status(403).json({ message: 'Pendaftaran akun ditolak oleh Admin.' });
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        nama: user.nama_lengkap,
        role: user.role,
        status: user.status
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const newUser = await UserRepository.create({
      username: req.body.username,
      password: req.body.password,
      nama: req.body.nama,
      role: req.body.role || 'kasir',
      status: 'pending' // Wajib di-approve admin
    });
    res.status(201).json({ success: true, user: newUser });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
