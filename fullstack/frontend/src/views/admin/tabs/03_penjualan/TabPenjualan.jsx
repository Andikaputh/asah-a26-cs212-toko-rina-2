/**
 * TabPenjualan.jsx
 * Pintu masuk Tab 3: Penjualan dengan sub-menu ribbon:
 * (1) Layar Kasir POS, (2) Daftar Bon Faktur Jual, (3) Antrean Nota Salesman HP, (4) Pelunasan Piutang.
 */

import React, { useState } from 'react';
import { LayarKasirPos } from './LayarKasirPos';
import { DaftarFakturJual } from './DaftarFakturJual';
import { AntreanNotaSales } from './AntreanNotaSales';
import { BayarPiutangUsaha } from './BayarPiutangUsaha';
import { ShoppingCart, Receipt, Smartphone, HandCoins } from 'lucide-react';
import { useSync } from '../../../../contexts/SyncContext';

export const TabPenjualan = () => {
  const [subTab, setSubTab] = useState('kasir');
  const { pendingOrderCount } = useSync();

  const SUB_MENUS = [
    { id: 'kasir', label: 'Layar Kasir POS', icon: ShoppingCart },
    { id: 'riwayat', label: 'Daftar Faktur Penjualan (Bon)', icon: Receipt },
    { id: 'antrean', label: 'Antrean Nota Salesman HP', icon: Smartphone, badge: pendingOrderCount },
    { id: 'piutang', label: 'Pelunasan Piutang Pelanggan', icon: HandCoins },
  ];

  return (
    <div className="h-full w-full flex flex-col">
      <div className="h-10 bg-[#0d162d] border-b border-gray-800 flex items-center px-3 gap-2 shrink-0">
        <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider mr-2">Penjualan:</span>
        {SUB_MENUS.map((menu) => {
          const Icon = menu.icon;
          const isCurrent = subTab === menu.id;
          return (
            <button
              key={menu.id}
              onClick={() => setSubTab(menu.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition ${
                isCurrent
                  ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/50'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/40'
              }`}
            >
              <Icon size={13} />
              <span>{menu.label}</span>
              {menu.badge > 0 && (
                <span className="bg-amber-500 text-black text-[10px] font-bold px-1.5 rounded-full">
                  {menu.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-hidden p-2.5">
        {subTab === 'kasir' && <LayarKasirPos />}
        {subTab === 'riwayat' && <DaftarFakturJual />}
        {subTab === 'antrean' && <AntreanNotaSales onProcessToCart={() => setSubTab('kasir')} />}
        {subTab === 'piutang' && <BayarPiutangUsaha />}
      </div>
    </div>
  );
};
