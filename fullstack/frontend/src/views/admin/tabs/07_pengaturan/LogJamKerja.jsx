/**
 * LogJamKerja.jsx
 * Sub 4 Tab 7: Riwayat Presensi & Log Jam Kerja Shift Kasir Toko Rina 2.
 * Mencatat jam masuk (clock-in), modal awal laci, jam tutup shift (clock-out), dan selisih kas fisik.
 */

import React, { useState } from 'react';
import { Clock, Calendar, Search, Download, UserCheck, AlertCircle } from 'lucide-react';
import { formatRupiah } from '../../../../utils/currencyFormatter';

export const LogJamKerja = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDate, setFilterDate] = useState('2026-11-19');

  // Contoh data shift kasir realistis
  const SHIFT_LOGS = [
    {
      id: 'SFT-20261119-01',
      username: 'kasir1',
      nama: 'Siti Aminah',
      role: 'Kasir',
      tanggal: '2026-11-19',
      clockIn: '07:55:12',
      clockOut: '15:02:40',
      durasi: '7 Jam 7 Menit',
      modalAwal: 250000,
      totalPenjualan: 4850000,
      uangFisikLaci: 5100000,
      selisih: 0,
      status: 'Selesai',
    },
    {
      id: 'SFT-20261119-02',
      username: 'kasir2',
      nama: 'Budi Santoso',
      role: 'Kasir',
      tanggal: '2026-11-19',
      clockIn: '14:58:05',
      clockOut: '-',
      durasi: 'Sedang Aktif',
      modalAwal: 200000,
      totalPenjualan: 2150000,
      uangFisikLaci: 0,
      selisih: 0,
      status: 'Aktif',
    },
    {
      id: 'SFT-20261118-01',
      username: 'kasir1',
      nama: 'Siti Aminah',
      role: 'Kasir',
      tanggal: '2026-11-18',
      clockIn: '07:58:30',
      clockOut: '15:10:15',
      durasi: '7 Jam 11 Menit',
      modalAwal: 250000,
      totalPenjualan: 5420000,
      uangFisikLaci: 5670000,
      selisih: 0,
      status: 'Selesai',
    },
    {
      id: 'SFT-20261118-02',
      username: 'kasir2',
      nama: 'Budi Santoso',
      role: 'Kasir',
      tanggal: '2026-11-18',
      clockIn: '15:00:10',
      clockOut: '22:05:00',
      durasi: '7 Jam 4 Menit',
      modalAwal: 250000,
      totalPenjualan: 3980000,
      uangFisikLaci: 4220000,
      selisih: -10000, // Selisih minus 10rb
      status: 'Selesai',
    },
  ];

  const filtered = SHIFT_LOGS.filter(s => {
    const matchSearch = s.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        s.username.toLowerCase().includes(searchTerm.toLowerCase());
    const matchDate = !filterDate || s.tanggal === filterDate;
    return matchSearch && matchDate;
  });

  return (
    <div className="space-y-4">
      {/* Header bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 pb-3 border-b border-gray-800">
        <div>
          <h2 className="text-base font-bold text-gray-100 flex items-center gap-2">
            <Clock className="text-amber-500" size={18} />
            Log Jam Kerja & Riwayat Shift Kasir
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            Audit kehadiran kasir, durasi jam kerja, saldo modal laci kas, serta verifikasi selisih fisik saat tutup kasir.
          </p>
        </div>

        {/* Filter controls */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-56">
            <Search size={13} className="absolute left-2.5 top-2.5 text-gray-500" />
            <input
              type="text"
              placeholder="Cari kasir..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-[#121c38] border border-gray-700 rounded pl-8 pr-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex items-center gap-1.5 bg-[#121c38] border border-gray-700 rounded px-2 py-1.5">
            <Calendar size={13} className="text-gray-400" />
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="bg-transparent text-xs text-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Tabel Data Shift Kasir */}
      <div className="bg-[#121c38] border border-gray-800 rounded-lg overflow-hidden shadow">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#0b1329] border-b border-gray-800 text-gray-400 font-semibold">
                <th className="py-2.5 px-3">ID Shift</th>
                <th className="py-2.5 px-3">Nama Kasir</th>
                <th className="py-2.5 px-3 text-center">Clock-In</th>
                <th className="py-2.5 px-3 text-center">Clock-Out</th>
                <th className="py-2.5 px-3 text-center">Durasi</th>
                <th className="py-2.5 px-3 text-right">Modal Awal</th>
                <th className="py-2.5 px-3 text-right">Total Jual</th>
                <th className="py-2.5 px-3 text-right">Uang Kas Fisik</th>
                <th className="py-2.5 px-3 text-right">Selisih</th>
                <th className="py-2.5 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60 font-mono text-[11px]">
              {filtered.map((log) => (
                <tr key={log.id} className="hover:bg-gray-800/30 transition">
                  <td className="py-2.5 px-3 text-gray-400 font-sans font-medium">{log.id}</td>
                  <td className="py-2.5 px-3 text-gray-200 font-sans">
                    <div className="font-semibold">{log.nama}</div>
                    <div className="text-[10px] text-gray-400">@{log.username} ({log.role})</div>
                  </td>
                  <td className="py-2.5 px-3 text-center text-emerald-400">{log.clockIn}</td>
                  <td className="py-2.5 px-3 text-center text-gray-300">{log.clockOut}</td>
                  <td className="py-2.5 px-3 text-center font-sans text-gray-300">{log.durasi}</td>
                  <td className="py-2.5 px-3 text-right text-gray-300">{formatRupiah(log.modalAwal)}</td>
                  <td className="py-2.5 px-3 text-right text-blue-300 font-bold">{formatRupiah(log.totalPenjualan)}</td>
                  <td className="py-2.5 px-3 text-right text-gray-200 font-bold">
                    {log.uangFisikLaci > 0 ? formatRupiah(log.uangFisikLaci) : '-'}
                  </td>
                  <td className={`py-2.5 px-3 text-right font-bold ${
                    log.selisih < 0 ? 'text-red-400' : log.selisih > 0 ? 'text-emerald-400' : 'text-gray-400'
                  }`}>
                    {log.status === 'Aktif' ? '-' : formatRupiah(log.selisih)}
                  </td>
                  <td className="py-2.5 px-3 text-center font-sans">
                    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                      log.status === 'Aktif'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 animate-pulse'
                        : 'bg-gray-700/50 text-gray-300 border border-gray-600'
                    }`}>
                      {log.status}
                    </span>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-gray-500 font-sans">
                    Tidak ada riwayat shift kerja pada tanggal yang dipilih.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
