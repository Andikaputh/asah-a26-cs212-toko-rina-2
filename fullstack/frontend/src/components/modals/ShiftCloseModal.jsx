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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1a2231]/45 backdrop-blur-sm p-4">
      <div className="bg-[#f5f8f2] border border-[#c4d1bf] w-full max-w-md rounded-2xl shadow-2xl overflow-hidden text-[#1a2231] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#d2dcce] bg-[var(--ipos-bg-card)]">
          <div className="flex items-center gap-2">
            <Lock className="text-[#8A7A20]" size={18} />
            <h3 className="font-bold text-sm tracking-wide">Tutup Shift Kasir</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded text-[#627087] hover:text-[#1a2231] hover:bg-[#d2dcce]">
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 text-xs">
          <div className="bg-[#e2ebdd]/70 border border-[#d2dcce] rounded-lg p-3 space-y-2">
            <div className="flex justify-between text-[#627087]">
              <span>Kasir Bertugas:</span>
              <span className="font-semibold text-[#333f5a]">{currentUser?.name || 'Kasir'}</span>
            </div>
            <div className="flex justify-between text-[#627087]">
              <span>Waktu Penutupan:</span>
              <span className="text-[#333f5a]">{formatDateIndo(new Date(), true, true)}</span>
            </div>
          </div>

          {/* Rincian Kas Sistem */}
          <div className="space-y-2 border border-[#d2dcce] rounded-lg p-3 bg-[var(--ipos-bg-card)]">
            <div className="flex justify-between text-[#47546b]">
              <span>Modal Kas Awal Laci:</span>
              <span className="font-medium">{formatRupiah(modalAwal)}</span>
            </div>
            <div className="flex justify-between text-[#47546b]">
              <span>Penjualan Tunai Shift Ini:</span>
              <span className="font-medium text-[#3d6c2a]">{formatRupiah(totalSalesCash)}</span>
            </div>
            <div className="flex justify-between border-t border-[#d2dcce] pt-2 font-bold text-[#1a2231] text-sm">
              <span>Total Uang Kas Seharusnya:</span>
              <span className="text-[#3d5e28]">{formatRupiah(totalExpectedInDrawer)}</span>
            </div>
          </div>

          {/* Input Hitung Fisik */}
          <div>
            <label className="font-semibold text-[#47546b] block mb-1">
              Hitungan Uang Fisik di Laci (Rp)
            </label>
            <input
              type="number"
              value={cashDrawerPhysical}
              onChange={(e) => setCashDrawerPhysical(e.target.value)}
              placeholder="Masukkan jumlah uang fisik di laci..."
              className="w-full bg-[var(--ipos-bg-card)] border border-[#c4d1bf] rounded-lg px-3 py-2 text-base font-bold text-[#1a2231] focus:outline-none focus:border-[#B4A43A]"
            />
          </div>

          {/* Box Selisih */}
          {cashDrawerPhysical !== '' && (
            <div
              className={`p-3 rounded-lg border flex items-center justify-between font-semibold ${
                difference === 0
                  ? 'bg-[#e1f8c8]/30 border-[#b8d995] text-[#3d6c2a]'
                  : difference < 0
                  ? 'bg-[#F4DCD7]/30 border-[#E3BCB5] text-[#9E3D25]'
                  : 'bg-[#F0ECDA]/30 border-[#DDD8B0] text-[#8A7A20]'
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
            <label className="font-semibold text-[#47546b] block mb-1">Catatan Shift (Opsional)</label>
            <textarea
              rows={2}
              value={closingNotes}
              onChange={(e) => setClosingNotes(e.target.value)}
              placeholder="Catatan kendala atau serah terima..."
              className="w-full bg-[var(--ipos-bg-card)] border border-[#c4d1bf] rounded-lg p-2 text-xs text-[#1a2231] focus:outline-none focus:border-[#cce3b5]"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-5 py-3.5 border-t border-[#d2dcce] bg-[var(--ipos-bg-card)]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#c4d1bf] text-[#47546b] hover:bg-[#d2dcce] text-xs font-medium"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleProcessClose}
            className="px-5 py-2 rounded-lg bg-[#9A8A26] hover:bg-[#B4A43A] text-[#1a2231] font-semibold text-xs shadow-lg transition"
          >
            Tutup Shift & Kunci Kasir
          </button>
        </div>
      </div>
    </div>
  );
};
