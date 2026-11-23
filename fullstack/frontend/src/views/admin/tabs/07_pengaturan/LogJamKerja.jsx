/**
 * LogJamKerja.jsx
 * Sub-menu 4: Log Histori Jam Kerja & Presensi Karyawan Toko (iPOS 5)
 * Audit aktivitas login kasir, jam masuk/pulang, riwayat nota yang diterbitkan.
 */

import React, { useState } from 'react';
import { FileSpreadsheet, Clock } from 'lucide-react';

/* ── Dummy data untuk prototype ───────── */
const DUMMY_LOGS = [
  {
    tanggal: '20/11/2026',
    nama: 'Budi Santoso',
    role: 'kasir',
    roleLabel: 'Kasir POS',
    jamMasuk: '07:55 WIB',
    jamPulang: null,
    totalTx: '18 Nota',
    totalUang: 'Rp 4.850.000',
    status: 'aktif',
    statusLabel: 'Aktif Bertugas',
  },
  {
    tanggal: '20/11/2026',
    nama: 'Andi Wijaya',
    role: 'pencatat',
    roleLabel: 'Salesman Pencatat',
    jamMasuk: '08:10 WIB',
    jamPulang: null,
    totalTx: '5 Bon Nota',
    totalUang: 'Rp 2.140.000',
    status: 'online',
    statusLabel: 'Online Wi-Fi P2P',
  },
  {
    tanggal: '19/11/2026',
    nama: 'Budi Santoso',
    role: 'kasir',
    roleLabel: 'Kasir POS',
    jamMasuk: '07:50 WIB',
    jamPulang: '17:15 WIB',
    totalTx: '42 Nota',
    totalUang: 'Rp 12.350.000',
    status: 'selesai',
    statusLabel: 'Shift Selesai',
  },
  {
    tanggal: '19/11/2026',
    nama: 'Andi Wijaya',
    role: 'pencatat',
    roleLabel: 'Salesman Pencatat',
    jamMasuk: '08:00 WIB',
    jamPulang: '16:30 WIB',
    totalTx: '12 Bon Nota',
    totalUang: 'Rp 5.780.000',
    status: 'selesai',
    statusLabel: 'Shift Selesai',
  },
  {
    tanggal: '18/11/2026',
    nama: 'Budi Santoso',
    role: 'kasir',
    roleLabel: 'Kasir POS',
    jamMasuk: '08:00 WIB',
    jamPulang: '17:00 WIB',
    totalTx: '37 Nota',
    totalUang: 'Rp 9.920.000',
    status: 'selesai',
    statusLabel: 'Shift Selesai',
  },
];

/* ── Status + Role badge styling ───────── */
const statusStyle = (status) => {
  switch (status) {
    case 'aktif':
      return 'bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-700/60';
    case 'online':
      return 'bg-sky-100 text-sky-800 border border-sky-300 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-700/60';
    case 'selesai':
    default:
      return 'bg-slate-100 text-slate-700 border border-slate-300 dark:bg-slate-800/80 dark:text-slate-200 dark:border-slate-600';
  }
};

const roleStyle = (role) => {
  switch (role) {
    case 'kasir':
      return 'bg-purple-100 text-purple-800 border border-purple-300 dark:bg-purple-950/70 dark:text-purple-300 dark:border-purple-700/60';
    case 'pencatat':
      return 'bg-blue-100 text-blue-800 border border-blue-300 dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-700/60';
    case 'admin':
    default:
      return 'bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-700/60';
  }
};

export const LogJamKerja = () => {
  const [filter, setFilter] = useState('all');

  const filtered = filter === 'all'
    ? DUMMY_LOGS
    : DUMMY_LOGS.filter((l) => l.role === filter);

  return (
    <div className="rounded-2xl border border-[#d2dcce] bg-white p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#e2ebdd] pb-3">
        <div>
          <h3 className="text-base font-bold text-[#1a2231] flex items-center gap-2">
            <Clock size={16} className="text-[#5b8ed0]" />
            Log Histori Jam Kerja & Presensi Karyawan Toko (iPOS 5)
          </h3>
          <p className="text-xs text-[#627087] mt-0.5">
            Audit aktivitas login kasir, jam masuk, jam pulang, dan riwayat nota yang diterbitkan.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {/* Filter */}
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="bg-white border border-[#d2dcce] rounded-lg px-3 py-1.5 text-[#1a2231] text-xs font-bold focus:ring-1 focus:ring-[#b8d995] focus:outline-none"
          >
            <option value="all">Semua Karyawan</option>
            <option value="kasir">Kasir POS</option>
            <option value="pencatat">Salesman Pencatat</option>
          </select>
          <button
            onClick={() => alert('📊 Mengekspor rekap jam kerja ke Excel...')}
            className="flex items-center gap-1.5 bg-[#1a2231] hover:bg-[#333f5a] text-white font-bold text-xs px-3.5 py-1.5 rounded-xl shadow transition"
          >
            <FileSpreadsheet size={14} /> Export Presensi Excel
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto border border-[#d2dcce] rounded-xl">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-[#f0f4ec] text-[#627087] uppercase font-semibold text-[11px]">
              <th className="p-3">Tanggal</th>
              <th className="p-3">Nama Karyawan</th>
              <th className="p-3">Peran / Role</th>
              <th className="p-3">Jam Masuk (Login)</th>
              <th className="p-3">Jam Pulang (Logout)</th>
              <th className="p-3 text-center">Total Transaksi Dilayani</th>
              <th className="p-3 text-right">Total Uang Masuk</th>
              <th className="p-3 text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e2ebdd] text-[#1a2231]">
            {filtered.map((log, idx) => (
              <tr key={idx} className="hover:bg-[#f5f8f2]/60 transition">
                <td className="p-3 font-mono text-[#627087]">{log.tanggal}</td>
                <td className="p-3 font-bold text-[#1a2231]">{log.nama}</td>
                <td className="p-3">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold inline-block ${roleStyle(log.role)}`}>
                    {log.roleLabel}
                  </span>
                </td>
                <td className="p-3 font-mono text-[#3d6c2a] font-semibold">{log.jamMasuk}</td>
                <td className="p-3 font-mono text-[#627087]">
                  {log.jamPulang || '— (Sedang Bekerja)'}
                </td>
                <td className="p-3 text-center font-bold text-[#1a2231]">{log.totalTx}</td>
                <td className="p-3 text-right font-black text-[#3d6c2a]">{log.totalUang}</td>
                <td className="p-3 text-center">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold inline-block ${statusStyle(log.status)}`}>
                    {log.statusLabel}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Ringkasan */}
      <div className="flex gap-4 text-xs">
        <div className="bg-[var(--ipos-bg-input)] border border-[var(--ipos-border)] rounded-xl p-3 flex-1 transition-colors">
          <div className="text-[10px] text-[var(--ipos-text-muted)] font-bold uppercase">Total Hari Ini</div>
          <div className="text-lg font-black text-[var(--ipos-accent)]">
            {DUMMY_LOGS.filter((l) => l.tanggal === '20/11/2026').length} Karyawan Aktif
          </div>
        </div>
        <div className="bg-[var(--ipos-bg-card)] border border-[var(--ipos-border)] rounded-xl p-3 flex-1 transition-colors">
          <div className="text-[10px] text-[var(--ipos-text-muted)] font-bold uppercase">Rata-rata Shift</div>
          <div className="text-lg font-black text-[var(--ipos-text)]">~9 Jam / Hari</div>
        </div>
        <div className="bg-[var(--ipos-bg-card)] border border-[var(--ipos-border)] rounded-xl p-3 flex-1 transition-colors">
          <div className="text-[10px] text-[var(--ipos-text-muted)] font-bold uppercase">Total Nota Minggu Ini</div>
          <div className="text-lg font-black text-[var(--ipos-text)]">114 Nota</div>
        </div>
      </div>
    </div>
  );
};
