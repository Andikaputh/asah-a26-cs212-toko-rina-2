/**
 * sheets/LaporanPenjualan.jsx
 * Lembar dokumen cetak Laporan Penjualan Toko Rina 2.
 */

import React from 'react';
import { formatRupiah } from '../../../../../utils/currencyFormatter';
import { APP_CONFIG } from '../../../../../config/appConstants';

export const LaporanPenjualan = ({ subReport }) => {
  const dummyRows = [
    { no: '1', doc: '#JL-20261119-001', time: '09:15', cust: 'Pelanggan Umum', method: 'CASH', total: 126000, margin: 25000 },
    { no: '2', doc: '#JL-20261119-002', time: '09:42', cust: 'Warung Bu Siti', method: 'TEMPO', total: 485000, margin: 95000 },
    { no: '3', doc: '#JL-20261119-003', time: '10:05', cust: 'Pak Haji Rohim', method: 'QRIS', total: 210000, margin: 42000 },
  ];

  const totalOmset = dummyRows.reduce((a, b) => a + b.total, 0);
  const totalMargin = dummyRows.reduce((a, b) => a + b.margin, 0);

  return (
    <div className="space-y-4">
      {/* Header Dokumen Laporan Resmi */}
      <div className="border-b-2 border-gray-700 pb-3 text-center">
        <h2 className="font-extrabold text-base uppercase text-white tracking-wider">{APP_CONFIG.STORE_NAME}</h2>
        <p className="text-[11px] text-gray-400">{APP_CONFIG.STORE_ADDRESS}</p>
        <h3 className="text-sm font-bold text-blue-400 mt-2 uppercase">Laporan Rekapitulasi Penjualan</h3>
        <p className="text-[10px] text-gray-400">Periode: 19 November 2026 • Dicetak oleh: Administrator</p>
      </div>

      <table className="w-full text-left border-collapse text-xs">
        <thead className="bg-[#070c1b] text-gray-300 border-y border-gray-700">
          <tr>
            <th className="p-2">No</th>
            <th className="p-2">No. Bon Faktur</th>
            <th className="p-2">Waktu</th>
            <th className="p-2">Pelanggan</th>
            <th className="p-2">Metode</th>
            <th className="p-2 text-right">Nilai Transaksi</th>
            <th className="p-2 text-right">Estimasi Laba</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-800 text-gray-200">
          {dummyRows.map((r) => (
            <tr key={r.no}>
              <td className="p-2 text-gray-500">{r.no}</td>
              <td className="p-2 font-mono text-emerald-400 font-semibold">{r.doc}</td>
              <td className="p-2">{r.time}</td>
              <td className="p-2">{r.cust}</td>
              <td className="p-2 font-mono text-[10px]">{r.method}</td>
              <td className="p-2 text-right font-medium">{formatRupiah(r.total)}</td>
              <td className="p-2 text-right text-emerald-400 font-semibold">{formatRupiah(r.margin)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="border-t-2 border-gray-700 font-bold text-white bg-[#070c1b]">
          <tr>
            <td colSpan={5} className="p-2.5 text-right uppercase">Total Penjualan:</td>
            <td className="p-2.5 text-right text-blue-400">{formatRupiah(totalOmset)}</td>
            <td className="p-2.5 text-right text-emerald-400">{formatRupiah(totalMargin)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
};
