/**
 * shiftRoutes.js
 * Rute API Presensi & Log Jam Kerja Karyawan Toko (iPOS 5 Standard).
 * Terhubung langsung ke database SQLite (tabel work_shifts & transactions).
 */

const express = require('express');
const router = express.Router();
const db = require('../database/dbConnection');

function toYmdLocal(raw) {
  if (!raw) return '';
  const s = String(raw).trim();
  // Format DD/MM/YYYY (dari toLocaleDateString('id-ID'))
  const dmy = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const d = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(s)
    ? new Date(s.replace(' ', 'T') + 'Z')
    : new Date(s);
  if (isNaN(d.getTime())) return s.slice(0, 10);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function txMatchesShift(tx, shift) {
  const shiftYmd = toYmdLocal(shift.date);
  const txYmd = toYmdLocal(tx.created_at || tx.date);
  if (shiftYmd && txYmd && shiftYmd !== txYmd) return false;

  const uId = String(shift.user_id || '').trim().toLowerCase();
  const uName = String(shift.user_name || '').trim().toLowerCase();
  const role = String(shift.role || '').trim().toLowerCase();
  const cId = String(tx.cashier_id || '').trim().toLowerCase();
  const cName = String(tx.cashier_name || '').trim().toLowerCase();
  const sName = String(tx.salesman_name || '').trim().toLowerCase();

  if (uId && (cId === uId || sName === uId)) return true;
  if (uName && (
    cName === uName || cId === uName || sName === uName ||
    (uName.length > 3 && (cName.includes(uName) || sName.includes(uName) || uName.includes(cName && cName.length > 3 ? cName : '___')))
  )) {
    return true;
  }

  // Jembatan alias ID/nama default (ADM-01 <-> usr_admin_01, KASIR-01 <-> usr_kasir_01)
  if (role.includes('admin') || uId === 'adm-01' || uId === 'usr_admin_01') {
    if (cId === 'usr_admin_01' || cId === 'adm-01' || cId === 'admin' || cName.includes('admin') || cName.includes('rina')) {
      return true;
    }
  }
  if (role.includes('kasir') || uId === 'kasir-01' || uId === 'usr_kasir_01') {
    if (cId === 'usr_kasir_01' || cId === 'kasir-01' || cName.includes('budi')) {
      return true;
    }
  }
  if (role.includes('pencatat') || role.includes('sales') || uId === 'pencatat-01' || uId === 'usr_pencatat_01') {
    if (sName && (sName === uName || sName.includes('andi') || sName === uId)) {
      return true;
    }
  }
  return false;
}

// 1. GET: Ambil seluruh riwayat jam kerja & presensi dengan kalkulasi live transaksi
router.get('/', (req, res) => {
  try {
    db.all('SELECT * FROM work_shifts ORDER BY created_at DESC', (err, shifts) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      if (!shifts || shifts.length === 0) {
        return res.json([]);
      }

      db.all(
        `SELECT t.*, COALESCE(NULLIF(t.cashier_name, ''), u.name, '') as resolved_cashier_name
         FROM transactions t
         LEFT JOIN users u ON t.cashier_id = u.id`,
        (txErr, txRows) => {
          const txs = (!txErr && Array.isArray(txRows)) ? txRows : [];
          const results = shifts.map((shift) => {
            let count = 0;
            let totalSales = 0;
            txs.forEach((rawTx) => {
              const tx = { ...rawTx, cashier_name: rawTx.resolved_cashier_name || rawTx.cashier_name || '' };
              if (!txMatchesShift(tx, shift)) return;
              count += 1;
              const pm = String(tx.payment_method || '').toUpperCase();
              const st = String(tx.status || '').toUpperCase();
              const isUnpaidTempo = (pm === 'TEMPO' && st !== 'PAID' && st !== 'PAID_SETTLED');
              totalSales += isUnpaidTempo
                ? (parseInt(tx.paid_amount, 10) || 0)
                : (parseInt(tx.grand_total ?? tx.total_amount, 10) || 0);
            });
            return {
              ...shift,
              total_transactions: count,
              total_sales_rp: totalSales,
            };
          });
          res.json(results);
        }
      );
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. POST: Catat Jam Masuk (Login Shift Karyawan)
router.post('/start', (req, res) => {
  try {
    const { user_id, user_name, role, status } = req.body || {};
    if (!user_name) {
      return res.status(400).json({ error: 'Nama karyawan wajib disertakan.' });
    }

    const now = new Date();
    const dateStr = now.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    const timeStr =
      now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';

    // Cek apakah ada shift aktif hari ini untuk user ini
    db.get(
      `SELECT * FROM work_shifts 
       WHERE (user_id = ? OR user_name = ?) AND status = 'Aktif Bertugas' AND date = ?`,
      [user_id || '', user_name, dateStr],
      (err, existing) => {
        if (!err && existing) {
          return res.json({
            success: true,
            message: 'Shift aktif sudah tercatat.',
            shift: existing,
          });
        }

        const newId = `shift_${Date.now()}`;
        const finalRole = role || 'Kasir POS';
        const finalStatus = status || 'Aktif Bertugas';

        db.run(
          `INSERT INTO work_shifts (id, user_id, user_name, role, date, login_time, logout_time, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [newId, user_id || newId, user_name, finalRole, dateStr, timeStr, '- (Sedang Bekerja)', finalStatus],
          function (insErr) {
            if (insErr) {
              return res.status(500).json({ error: insErr.message });
            }
            res.json({
              success: true,
              message: `Shift kerja untuk ${user_name} berhasil dicatat masuk!`,
              id: newId,
              date: dateStr,
              login_time: timeStr,
            });
          }
        );
      }
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. POST: Catat Jam Pulang (Logout Shift Karyawan)
router.post('/end', (req, res) => {
  try {
    const { user_id, user_name } = req.body || {};
    if (!user_name && !user_id) {
      return res.status(400).json({ error: 'User ID atau nama karyawan wajib disertakan.' });
    }

    const now = new Date();
    const timeStr =
      now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';

    db.run(
      `UPDATE work_shifts
       SET logout_time = ?, status = 'Selesai Bertugas'
       WHERE (user_id = ? OR user_name = ?) AND status = 'Aktif Bertugas'`,
      [timeStr, user_id || '', user_name || ''],
      function (err) {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        res.json({
          success: true,
          message: 'Jam pulang shift kerja berhasil diperbarui.',
          updated: this.changes,
          logout_time: timeStr,
        });
      }
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. DELETE: Hapus Satu Entri Log Jam Kerja
router.delete('/:id', (req, res) => {
  try {
    const id = req.params.id;
    db.run('DELETE FROM work_shifts WHERE id = ?', [id], function (err) {
      if (err) {
        return res.status(500).json({ success: false, error: err.message });
      }
      res.json({ success: true, deleted: this.changes, message: 'Entri log jam kerja berhasil dihapus.' });
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 5. DELETE: Hapus Semua Log Histori Jam Kerja
router.delete('/', (req, res) => {
  try {
    db.run('DELETE FROM work_shifts', function (err) {
      if (err) {
        return res.status(500).json({ success: false, error: err.message });
      }
      res.json({ success: true, deleted: this.changes, message: 'Seluruh log histori jam kerja berhasil dihapus.' });
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
