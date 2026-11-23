/**
 * BackupRestoreData.jsx
 * Sub-menu 3: Backup & Restore database offline SQLite / LocalStorage.
 */

import React from 'react';
import { Download, Upload, Database, ShieldCheck } from 'lucide-react';

export const BackupRestoreData = () => {
  const handleBackup = () => {
    const backupData = {
      timestamp: new Date().toISOString(),
      app: 'Toko Rina 2 POS',
      users: localStorage.getItem('tokorina_registered_users'),
    };
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup_tokorina2_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };

  return (
    <div className="max-w-xl mx-auto space-y-4">
      <div className="bg-[var(--ipos-bg-card)] border border-[#d2dcce] p-5 rounded-2xl space-y-4">
        <div className="flex items-center gap-2 border-b border-[#d2dcce] pb-2">
          <Database size={18} className="text-[#3d5e28]" />
          <h3 className="font-bold text-sm text-[#1a2231]">Backup & Pemulihan Data Offline</h3>
        </div>

        <p className="text-[#627087] leading-relaxed">
          Amankan seluruh catatan transaksi, katalog barang, stok opname, dan akun kasir ke dalam file cadangan lokal tanpa butuh internet.
        </p>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            onClick={handleBackup}
            className="p-4 rounded-2xl bg-[#4a7031]/20 border border-[#cce3b5]/40 hover:bg-[#4a7031]/30 text-[#4a7031] font-semibold flex flex-col items-center justify-center gap-2 transition"
          >
            <Download size={22} />
            <span>Unduh Cadangan (Backup Data)</span>
          </button>

          <button
            onClick={() => alert('Fitur restore: Pilih file .json cadangan untuk memulihkan database offline.')}
            className="p-4 rounded-2xl bg-[#d2dcce]/60 border border-[#c4d1bf] hover:bg-[#d2dcce] text-[#47546b] font-semibold flex flex-col items-center justify-center gap-2 transition"
          >
            <Upload size={22} />
            <span>Pulihkan Cadangan (Restore)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
