/**
 * AntreanNotaSales.jsx
 * Antrean pesanan masuk dari HP Salesman yang ditransmisikan via Wi-Fi Direct.
 */

import React from 'react';
import { useSync } from '../../../../contexts/SyncContext';
import { useCart } from '../../../../contexts/CartContext';
import { formatRupiah } from '../../../../utils/currencyFormatter';
import { Smartphone, CheckCircle, Clock } from 'lucide-react';

export const AntreanNotaSales = ({ onProcessToCart }) => {
  const { incomingSalesOrders, acceptOrderIntoCashier } = useSync();
  const { addToCart } = useCart();

  const handlePullOrder = (order) => {
    acceptOrderIntoCashier(order.id);
    // Tambahkan item dari salesman ke keranjang kasir
    order.items?.forEach((item) => {
      addToCart({ id: item.id || Math.random(), name: item.name, hargaJual: item.price, satuan: item.uom }, item.uom, item.qty);
    });
    if (onProcessToCart) onProcessToCart();
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="bg-[#0d162d] p-3 rounded-lg border border-gray-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Smartphone className="text-emerald-400" size={18} />
          <div>
            <h3 className="font-bold text-sm text-white">Antrean Nota Masuk Dari HP Salesman (Wi-Fi Direct)</h3>
            <p className="text-gray-400">Pesanan dari luar toko yang siap ditarik kasir untuk pembayaran dan cetak struk.</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {incomingSalesOrders.map((order) => (
          <div key={order.id} className="bg-[#0d162d] border border-gray-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-gray-800 pb-2">
              <span className="font-mono font-bold text-blue-300">{order.id}</span>
              <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded flex items-center gap-1">
                <Clock size={11} /> {order.status}
              </span>
            </div>
            <div>
              <div className="font-semibold text-white">{order.customer}</div>
              <div className="text-gray-400 text-[11px]">Sales: {order.salesman}</div>
            </div>
            <div className="bg-[#0b1329] p-2.5 rounded-lg border border-gray-800 space-y-1">
              {order.items?.map((item, idx) => (
                <div key={idx} className="flex justify-between text-gray-300">
                  <span>{item.qty} {item.uom} x {item.name}</span>
                  <span className="font-medium">{formatRupiah(item.price * item.qty)}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="text-gray-400">Total Nilai Order:</span>
              <span className="font-bold text-emerald-400 text-sm">{formatRupiah(order.totalAmount)}</span>
            </div>
            <button
              onClick={() => handlePullOrder(order)}
              className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg flex items-center justify-center gap-1.5 shadow transition"
            >
              <CheckCircle size={14} /> Tarik ke Kasir & Proses Pembayaran
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
