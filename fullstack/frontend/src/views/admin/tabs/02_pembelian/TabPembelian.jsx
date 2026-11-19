/**
 * TabPembelian.jsx
 * Pintu masuk Tab 2: Pembelian dengan sub-menu ribbon:
 * (1) Form Faktur Beli, (2) Riwayat Faktur Beli, (3) Bayar Hutang Usaha, (4) Retur Pembelian.
 */

import React, { useState } from 'react';
import { FormFakturBeli } from './FormFakturBeli';
import { DaftarFakturBeli } from './DaftarFakturBeli';
import { BayarHutangUsaha } from './BayarHutangUsaha';
import { ReturPembelian } from './ReturPembelian';
import { FilePlus, FileText, CreditCard, RotateCcw } from 'lucide-react';

export const TabPembelian = () => {
  const [subTab, setSubTab] = useState('input');

  const SUB_MENUS = [
    { id: 'input', label: 'Input Faktur Beli (Faktur Masuk)', icon: FilePlus },
    { id: 'riwayat', label: 'Daftar Faktur Beli Supplier', icon: FileText },
    { id: 'hutang', label: 'Pelunasan Hutang Usaha', icon: CreditCard },
    { id: 'retur', label: 'Retur Pembelian Barang Rusak', icon: RotateCcw },
  ];

  return (
    <div className="h-full w-full flex flex-col">
      <div className="h-10 bg-[#0d162d] border-b border-gray-800 flex items-center px-3 gap-2 shrink-0">
        <span className="text-[11px] font-bold text-indigo-400 uppercase tracking-wider mr-2">Pembelian:</span>
        {SUB_MENUS.map((menu) => {
          const Icon = menu.icon;
          const isCurrent = subTab === menu.id;
          return (
            <button
              key={menu.id}
              onClick={() => setSubTab(menu.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition ${
                isCurrent
                  ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/50'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/40'
              }`}
            >
              <Icon size={13} />
              <span>{menu.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-auto p-3">
        {subTab === 'input' && <FormFakturBeli onSaved={() => setSubTab('riwayat')} />}
        {subTab === 'riwayat' && <DaftarFakturBeli onOpenInput={() => setSubTab('input')} />}
        {subTab === 'hutang' && <BayarHutangUsaha />}
        {subTab === 'retur' && <ReturPembelian />}
      </div>
    </div>
  );
};
