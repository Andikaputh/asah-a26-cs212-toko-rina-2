/**
 * PaymentModal.jsx
 * Pop-up modal pembayaran POS iPOS 5 (Tunai, QRIS, BCA, Tempo/Piutang).
 */

import React, { useState, useEffect } from 'react';
import { X, CheckCircle, Banknote, QrCode, CreditCard, CalendarClock } from 'lucide-react';
import { formatRupiah, parseRupiah } from '../../utils/currencyFormatter';
import { QuickCashPills } from '../common/QuickCashPills';

export const PaymentModal = ({ isOpen, onClose, grandTotal, onConfirmPayment }) => {
  const [method, setMethod] = useState('CASH'); // CASH, QRIS, BCA, TEMPO
  const [cashGiven, setCashGiven] = useState(grandTotal);
  const [customerName, setCustomerName] = useState('Pelanggan Umum');
  const [tempoDueDate, setTempoDueDate] = useState('');

  useEffect(() => {
    if (isOpen) {
      setCashGiven(grandTotal);
      setMethod('CASH');
    }
  }, [isOpen, grandTotal]);

  if (!isOpen) return null;

  const changeAmount = Math.max(0, (Number(cashGiven) || 0) - grandTotal);
  const isCashInsufficient = method === 'CASH' && (Number(cashGiven) || 0) < grandTotal;

  const handleFinish = () => {
    if (isCashInsufficient) return;

    onConfirmPayment({
      method,
      grandTotal,
      cashGiven: method === 'CASH' ? Number(cashGiven) : grandTotal,
      changeAmount: method === 'CASH' ? changeAmount : 0,
      customerName,
      tempoDueDate: method === 'TEMPO' ? tempoDueDate : null,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-[#0b1329] border border-gray-700 w-full max-w-lg rounded-xl shadow-2xl overflow-hidden text-gray-100 flex flex-col">
        {/* Header Modal */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-800 bg-[#0d162d]">
          <div className="flex items-center gap-2">
            <Banknote className="text-emerald-400" size={20} />
            <h3 className="font-bold text-base tracking-wide">Pembayaran Transaksi</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded text-gray-400 hover:text-white hover:bg-gray-800">
            <X size={18} />
          </button>
        </div>

        {/* Isi Modal */}
        <div className="p-5 space-y-4">
          {/* Box Total Tagihan */}
          <div className="bg-blue-950/40 border border-blue-800/60 rounded-xl p-4 text-center">
            <div className="text-xs uppercase tracking-wider text-blue-300 font-medium">Total Yang Harus Dibayar</div>
            <div className="text-3xl font-extrabold text-blue-400 mt-1">{formatRupiah(grandTotal)}</div>
          </div>

          {/* Tab Pilihan Metode Pembayaran */}
          <div>
            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 block">
              Metode Pembayaran
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { id: 'CASH', label: 'Tunai', icon: Banknote },
                { id: 'QRIS', label: 'QRIS', icon: QrCode },
                { id: 'BCA', label: 'Transfer', icon: CreditCard },
                { id: 'TEMPO', label: 'Tempo', icon: CalendarClock },
              ].map((m) => {
                const Icon = m.icon;
                const isSelected = method === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMethod(m.id)}
                    className={`flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-lg border text-xs font-semibold transition ${
                      isSelected
                        ? 'bg-blue-600/30 border-blue-500 text-blue-300 shadow'
                        : 'bg-gray-900/60 border-gray-800 text-gray-400 hover:bg-gray-800 hover:text-gray-200'
                    }`}
                  >
                    <Icon size={18} />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Form Dinamis Berdasarkan Metode */}
          {method === 'CASH' && (
            <div className="space-y-3 bg-[#0d162d] border border-gray-800 p-4 rounded-xl">
              <div>
                <label className="text-xs font-semibold text-gray-300 block mb-1">Uang Diterima (Rp)</label>
                <input
                  type="number"
                  value={cashGiven}
                  onChange={(e) => setCashGiven(e.target.value)}
                  autoFocus
                  className="w-full bg-[#0b1329] border border-gray-700 rounded-lg px-3 py-2 text-xl font-bold text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Quick Cash Pills */}
              <div>
                <QuickCashPills grandTotal={grandTotal} onSelectCashAmount={(amt) => setCashGiven(amt)} />
              </div>

              {/* Kembalian */}
              <div className="flex items-center justify-between pt-2 border-t border-gray-800">
                <span className="text-xs font-semibold text-gray-400">Kembalian:</span>
                <span className={`text-lg font-bold ${isCashInsufficient ? 'text-red-400' : 'text-emerald-400'}`}>
                  {isCashInsufficient ? 'Uang Kurang!' : formatRupiah(changeAmount)}
                </span>
              </div>
            </div>
          )}

          {method === 'QRIS' && (
            <div className="bg-[#0d162d] border border-gray-800 p-4 rounded-xl text-center space-y-2">
              <div className="w-32 h-32 mx-auto bg-white p-2 rounded-lg flex items-center justify-center">
                <QrCode size={110} className="text-gray-900" />
              </div>
              <div className="text-xs font-semibold text-gray-200">Scan QRIS Toko Rina 2 (NMID: ID1020304050)</div>
              <p className="text-[11px] text-gray-400">Pastikan notifikasi dana masuk telah diterima sebelum memproses.</p>
            </div>
          )}

          {method === 'BCA' && (
            <div className="bg-[#0d162d] border border-gray-800 p-4 rounded-xl space-y-2 text-xs">
              <div className="font-semibold text-gray-200">Rekening Tujuan Toko:</div>
              <div className="bg-[#0b1329] p-3 rounded-lg border border-gray-700 font-mono text-blue-300 flex justify-between items-center">
                <span>BCA: 5410-8899-22</span>
                <span className="text-xs font-sans text-gray-400">a/n Rina Wati</span>
              </div>
            </div>
          )}

          {method === 'TEMPO' && (
            <div className="bg-[#0d162d] border border-gray-800 p-4 rounded-xl space-y-3 text-xs">
              <div>
                <label className="font-semibold text-gray-300 block mb-1">Nama Pelanggan Berhutang</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Contoh: Toko Berkah / Pak Haji"
                  className="w-full bg-[#0b1329] border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="font-semibold text-gray-300 block mb-1">Tanggal Jatuh Tempo</label>
                <input
                  type="date"
                  value={tempoDueDate}
                  onChange={(e) => setTempoDueDate(e.target.value)}
                  className="w-full bg-[#0b1329] border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer Tombol Bayar */}
        <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-gray-800 bg-[#0d162d]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-gray-700 text-gray-300 hover:bg-gray-800 text-xs font-medium"
          >
            Batal (Esc)
          </button>
          <button
            type="button"
            disabled={isCashInsufficient}
            onClick={handleFinish}
            className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:hover:bg-emerald-600 text-white font-semibold text-xs shadow-lg transition"
          >
            <CheckCircle size={15} /> Selesaikan Transaksi (F12)
          </button>
        </div>
      </div>
    </div>
  );
};
