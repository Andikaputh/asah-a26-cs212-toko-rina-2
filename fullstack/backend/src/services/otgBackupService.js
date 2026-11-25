/**
 * otgBackupService.js
 * Layanan backup dan restore database SQLite offline Toko Rina 2 ke USB Flashdisk OTG.
 */

const fs = require('fs');
const path = require('path');
const db = require('../../database/dbConnection');

const OtgBackupService = {
  // Cadangkan database saat ini ke file .sqlite3 snapshot
  backupToDisk: async (targetFolder = './backups') => {
    return new Promise((resolve, reject) => {
      if (!fs.existsSync(targetFolder)) {
        fs.mkdirSync(targetFolder, { recursive: true });
      }

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupFilename = `toko_rina2_backup_${timestamp}.sqlite3`;
      const targetPath = path.join(targetFolder, backupFilename);

      // Jalankan SQLite VACUUM INTO untuk membuat snapshot bersih
      db.run(`VACUUM INTO ?`, [targetPath], (err) => {
        if (err) return reject(err);
        const stats = fs.statSync(targetPath);
        resolve({
          success: true,
          filePath: targetPath,
          fileName: backupFilename,
          sizeBytes: stats.size,
          timestamp: new Date().toISOString()
        });
      });
    });
  },

  // Audit integritas file SQLite
  checkIntegrity: () => {
    return new Promise((resolve, reject) => {
      db.get('PRAGMA integrity_check', (err, row) => {
        if (err) return reject(err);
        resolve(row.integrity_check === 'ok');
      });
    });
  }
};

module.exports = OtgBackupService;
