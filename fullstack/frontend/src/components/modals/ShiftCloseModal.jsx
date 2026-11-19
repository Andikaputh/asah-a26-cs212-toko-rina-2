/**
 * ShiftCloseModal.jsx
 * Pop-up rekap tutup shift kasir & rekonsiliasi selisih laci uang fisik.
 */

import React, { useState } from 'react';
import { X, Lock, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { formatRupiah } from '../../utils/currencyFormatter';
import { formatDateIndo } from '../../utils/dateFormatter';
import { useAuth } from '../../contexts/AuthContext';

export const ShiftCloseModal = ({ isOpen, onClose, shiftSummary = {}, onConfirmCloseShift }) => {
  const { currentUser } = useAuth();
  const [cashDrawerPhysical, setCashDrawerPhysical] = useState('');
  const [closingNotes, setClosingNotes] = useState('');

  if (!isOpen) return null;

  const modalAwal = shiftSummary.modalAwal || 200000;
  const totalSalesCash = shiftSummary.totalCash || 1850000;
  const totalExpectedInDrawer = modalAwal + totalSalesCash;

  const physicalNum = Number(cashDrawerPhysical) || 0;
  const difference = physicalNum - totalExpectedInDrawer;

  const handleProcessClose = () => {
    onConfirmCloseShift({
      cashier: currentUser?.name || 'Kasir',
      closedAt: new Date().toISOString(),
      modalAwal,
      totalSalesCash,
      totalExpectedInDrawer,
      cashDrawerPhysical: physicalNum,
      difference,
      notes: closingNotes,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="bg-[#0b1329] border border-gray-700 w-full max-w-md rounded-xl shadow-2xl overflow-hidden text-gray-100 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-800 bg-[#0d162d]">
          <div className="flex items-center gap-2">
            <Lock className="text-amber-400" size={18} />
            <h3 className="font-bold text-sm tracking-wide">Tutup Shift Kasir</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded text-gray-400 hover:text-white hover:bg-gray-800">
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 text-xs">
          <div className="bg-gray-900/70 border border-gray-800 rounded-lg p-3 space-y-2">
            <div className="flex justify-between text-gray-400">
              <span>Kasir Bertugas:</span>
              <span className="font-semibold text-gray-200">{currentUser?.name || 'Kasir'}</span>
            </div>
            <div className="flex justify-between text-gray-400">
              <span>Waktu Penutupan:</span>
              <span className="text-gray-200">{formatDateIndo(new Date(), true, true)}</span>
            </div>
          </div>

          {/* Rincian Kas Sistem */}
          <div className="space-y-2 border border-gray-800 rounded-lg p-3 bg-[#0d162d]">
            <div className="flex justify-between text-gray-300">
              <span>Modal Kas Awal Laci:</span>
              <span className="font-medium">{formatRupiah(modalAwal)}</span>
            </div>
            <div className="flex justify-between text-gray-300">
              <span>Penjualan Tunai Shift Ini:</span>
              <span className="font-medium text-emerald-400">{formatRupiah(totalSalesCash)}</span>
            </div>
            <div className="flex justify-between border-t border-gray-800 pt-2 font-bold text-white text-sm">
              <span>Total Uang Kas Seharusnya:</span>
              <span className="text-blue-400">{formatRupiah(totalExpectedInDrawer)}</span>
            </div>
          </div>

          {/* Input Hitung Fisik */}
          <div>
            <label className="font-semibold text-gray-300 block mb-1">
              Hitungan Uang Fisik di Laci (Rp)
            </label>
            <input
              type="number"
              value={cashDrawerPhysical}
              onChange={(e) => setCashDrawerPhysical(e.target.value)}
              placeholder="Masukkan jumlah uang fisik di laci..."
              className="w-full bg-[#0d162d] border border-gray-700 rounded-lg px-3 py-2 text-base font-bold text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Box Selisih */}
          {cashDrawerPhysical !== '' && (
            <div
              className={`p-3 rounded-lg border flex items-center justify-between font-semibold ${
                difference === 0
                  ? 'bg-emerald-950/30 border-emerald-800 text-emerald-400'
                  : difference < 0
                  ? 'bg-rose-950/30 border-rose-800 text-rose-400'
                  : 'bg-amber-950/30 border-amber-800 text-amber-400'
              }`}
            >
              <div className="flex items-center gap-1.5">
                {difference === 0 ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
                <span>
                  {difference === 0 ? 'Kas Pas (Sesuai)' : difference < 0 ? 'Selisih Kurang' : 'Selisih Lebih'}
                </span>
              </div>
              <span className="text-sm font-bold">{formatRupiah(Math.abs(difference))}</span>
            </div>
          )}

          <div>
            <label className="font-semibold text-gray-300 block mb-1">Catatan Shift (Opsional)</label>
            <textarea
              rows={2}
              value={closingNotes}
              onChange={(e) => setClosingNotes(e.target.value)}
              placeholder="Catatan kendala atau serah terima..."
              className="w-full bg-[#0d162d] border border-gray-700 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-5 py-3.5 border-t border-gray-800 bg-[#0d162d]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-gray-700 text-gray-300 hover:bg-gray-800 text-xs font-medium"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleProcessClose}
            className="px-5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs shadow-lg transition"
          >
            Tutup Shift & Kunci Kasir
          </button>
        </div>
      </div>
    </div>
  );
};
