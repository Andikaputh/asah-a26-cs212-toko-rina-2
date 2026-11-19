/**
 * RekomendasiRestokAI.jsx
 * Alarm rekomendasi restok cerdas barang yang stoknya mendekati batas minimum.
 */

import React from 'react';
import { AlertTriangle, ShoppingCart } from 'lucide-react';

export const RekomendasiRestokAI = () => {
  const lowStockItems = [
    { name: 'Minyak Goreng Bimoli 2L', sisa: 4, min: 20, saranRestok: '10 Dus', supplier: 'Distributor Minyak' },
    { name: 'Beras Pandan Wangi 5kg', sisa: 6, min: 25, saranRestok: '20 Karung', supplier: 'Beras Cianjur Jaya' },
    { name: 'Gula Pasir Gulaku 1kg', sisa: 8, min: 30, saranRestok: '5 Dus', supplier: 'Agen Gula' },
  ];

  return (
    <div className="bg-[#0d162d] border border-gray-800 rounded-xl p-4 space-y-3">
      <div className="flex items-center gap-2 border-b border-gray-800 pb-2">
        <AlertTriangle size={16} className="text-amber-400" />
        <h3 className="font-bold text-sm text-white">Alarm Prediksi Restok</h3>
      </div>

      <div className="space-y-2.5">
        {lowStockItems.map((item, idx) => (
          <div key={idx} className="p-2.5 rounded-lg bg-[#0b1329] border border-gray-800 space-y-1">
            <div className="flex items-center justify-between font-semibold text-white">
              <span className="truncate pr-1">{item.name}</span>
              <span className="text-rose-400 text-xs font-bold shrink-0">{item.sisa} sisa</span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-gray-400">
              <span>Batas Min: {item.min}</span>
              <span className="text-cyan-300 font-medium">Saran Order: {item.saranRestok}</span>
            </div>
          </div>
        ))}
      </div>

      <button className="w-full py-2 bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/40 text-indigo-200 font-semibold rounded-lg flex items-center justify-center gap-1.5 transition text-xs">
        <ShoppingCart size={13} /> Buat Draft Pesanan Supplier Otomatis
      </button>
    </div>
  );
};
