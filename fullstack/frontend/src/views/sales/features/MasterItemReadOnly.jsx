/**
 * MasterItemReadOnly.jsx
 * Fitur 1 HP Salesman: Katalog barang & sisa stok (harga modal beli HPP disembunyikan).
 */

import React, { useState } from 'react';
import { Search, Barcode } from 'lucide-react';
import { formatRupiah } from '../../../utils/currencyFormatter';

export const MasterItemReadOnly = () => {
  const [search, setSearch] = useState('');

  const items = [
    { id: '1', barcode: '8992345678901', name: 'Beras Pandan Wangi 5kg', stock: 45, price: 75000, uom: 'KARUNG' },
    { id: '2', barcode: '8991234567892', name: 'Minyak Goreng Bimoli 2L', stock: 120, price: 36000, uom: 'POUCH' },
    { id: '3', barcode: '8993456789012', name: 'Gula Pasir Gulaku 1kg', stock: 80, price: 17500, uom: 'BKS' },
    { id: '4', barcode: '8994567890123', name: 'Indomie Goreng Original', stock: 35, price: 122000, uom: 'DUS' },
    { id: '5', barcode: '8995678901234', name: 'Telur Ayam Negeri 1kg', stock: 60, price: 29000, uom: 'KG' },
  ];

  const filtered = items.filter((i) =>
    i.name.toLowerCase().includes(search.toLowerCase()) || i.barcode.includes(search)
  );

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute left-3 top-2.5 text-gray-400" size={15} />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama barang / barcode..."
          className="w-full bg-[#0d162d] border border-gray-700 rounded-lg pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
        />
      </div>

      <div className="space-y-2">
        {filtered.map((item) => (
          <div key={item.id} className="bg-[#0d162d] border border-gray-800 rounded-xl p-3 flex items-center justify-between">
            <div>
              <div className="font-semibold text-white text-xs">{item.name}</div>
              <div className="text-[10px] text-gray-400 flex items-center gap-1.5 mt-0.5">
                <Barcode size={12} />
                <span className="font-mono">{item.barcode}</span>
                <span>• Satuan: {item.uom}</span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs font-bold text-emerald-400">{formatRupiah(item.price)}</div>
              <div className="text-[10px] text-gray-400">
                Stok: <span className="font-semibold text-amber-300">{item.stock}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
