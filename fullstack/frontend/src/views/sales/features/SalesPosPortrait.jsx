/**
 * SalesPosPortrait.jsx
 * Fitur 2 HP Salesman: Kasir portrait + tombol kirim pesanan Wi-Fi Direct ke tablet kasir.
 */

import React, { useState } from 'react';
import { useSync } from '../../../contexts/SyncContext';
import { useAuth } from '../../../contexts/AuthContext';
import { formatRupiah } from '../../../utils/currencyFormatter';
import { Send, CheckCircle2, Trash2 } from 'lucide-react';

export const SalesPosPortrait = () => {
  const { currentUser } = useAuth();
  const { sendOrderToCashier } = useSync();
  const [customerName, setCustomerName] = useState('');
  const [cart, setCart] = useState([
    { id: '1', name: 'Indomie Goreng Original', uom: 'DUS', qty: 2, price: 122000 },
    { id: '2', name: 'Minyak Goreng Bimoli 2L', uom: 'DUS', qty: 1, price: 210000 },
  ]);
  const [isSuccess, setIsSuccess] = useState(false);

  const totalAmount = cart.reduce((acc, i) => acc + i.price * i.qty, 0);

  const handleSend = (e) => {
    e.preventDefault();
    if (!customerName.trim() || cart.length === 0) {
      alert('Nama pelanggan dan item barang wajib diisi!');
      return;
    }

    sendOrderToCashier({
      salesman: currentUser?.name || 'Salesman HP',
      customer: customerName,
      itemsCount: cart.length,
      totalAmount,
      items: cart,
    });

    setIsSuccess(true);
    setCart([]);
    setCustomerName('');
    setTimeout(() => setIsSuccess(false), 3000);
  };

  return (
    <form onSubmit={handleSend} className="space-y-3 text-xs">
      {isSuccess && (
        <div className="p-3 bg-emerald-950/60 border border-emerald-800 rounded-xl text-emerald-300 flex items-center gap-2">
          <CheckCircle2 size={16} />
          <span>Pesanan terkirim ke antrean kasir tablet via Wi-Fi!</span>
        </div>
      )}

      <div className="bg-[#0d162d] p-3 rounded-xl border border-gray-800 space-y-1">
        <label className="text-gray-400 text-[11px] font-semibold">Nama Toko Langganan / Warung</label>
        <input
          type="text"
          required
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          placeholder="Contoh: Warung Bu Siti / Toko Berkah"
          className="w-full bg-[#0b1329] border border-gray-700 rounded-lg p-2 text-white font-medium"
        />
      </div>

      <div className="bg-[#0d162d] p-3 rounded-xl border border-gray-800 space-y-2">
        <div className="font-semibold text-white border-b border-gray-800 pb-1.5 flex justify-between">
          <span>Daftar Pesanan ({cart.length} Item)</span>
          <span className="text-emerald-400 font-bold">{formatRupiah(totalAmount)}</span>
        </div>

        {cart.map((item, idx) => (
          <div key={idx} className="flex items-center justify-between py-1 border-b border-gray-800/40">
            <div>
              <div className="font-medium text-white">{item.name}</div>
              <div className="text-[10px] text-gray-400">
                {item.qty} {item.uom} x {formatRupiah(item.price)}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-emerald-400">{formatRupiah(item.price * item.qty)}</span>
              <button
                type="button"
                onClick={() => setCart(cart.filter((_, i) => i !== idx))}
                className="text-gray-500 hover:text-rose-400"
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <button
        type="submit"
        disabled={cart.length === 0}
        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold rounded-xl flex items-center justify-center gap-2 shadow transition"
      >
        <Send size={15} /> Kirim Pesanan ke Kasir Tablet (Wi-Fi)
      </button>
    </form>
  );
};
