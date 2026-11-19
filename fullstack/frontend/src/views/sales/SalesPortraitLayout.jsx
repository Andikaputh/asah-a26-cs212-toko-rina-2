/**
 * SalesPortraitLayout.jsx
 * Kerangka vertikal layar HP Salesman (2 Fitur: Keranjang Pesanan & Katalog Sisa Stok).
 */

import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useSync } from '../../contexts/SyncContext';
import { MasterItemReadOnly } from './features/MasterItemReadOnly';
import { SalesPosPortrait } from './features/SalesPosPortrait';
import { Smartphone, Package, ShoppingCart, LogOut, Wifi } from 'lucide-react';

export const SalesPortraitLayout = () => {
  const { currentUser, logout } = useAuth();
  const { syncStatus } = useSync();
  const [activeTab, setActiveTab] = useState('pos'); // 'pos' | 'katalog'

  return (
    <div className="h-screen w-screen bg-[#070c1b] text-gray-100 flex flex-col text-xs overflow-hidden select-none">
      {/* Bar Atas HP */}
      <div className="h-14 bg-[#0b1329] border-b border-gray-800 flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-emerald-600 text-white font-bold">
            <Smartphone size={16} />
          </div>
          <div>
            <div className="font-bold text-white leading-tight">Salesman HP</div>
            <div className="text-[10px] text-emerald-400 flex items-center gap-1">
              <Wifi size={10} /> Wi-Fi Direct: {syncStatus}
            </div>
          </div>
        </div>
        <button onClick={logout} className="p-2 text-gray-400 hover:text-rose-300">
          <LogOut size={16} />
        </button>
      </div>

      {/* Konten Aktif */}
      <div className="flex-1 overflow-y-auto p-3">
        {activeTab === 'pos' ? <SalesPosPortrait /> : <MasterItemReadOnly />}
      </div>

      {/* Navigasi Bawah HP */}
      <div className="h-14 bg-[#0b1329] border-t border-gray-800 grid grid-cols-2 shrink-0">
        <button
          onClick={() => setActiveTab('pos')}
          className={`flex flex-col items-center justify-center gap-1 transition ${
            activeTab === 'pos' ? 'text-emerald-400 font-bold' : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          <ShoppingCart size={18} />
          <span className="text-[10px]">Keranjang Pesanan</span>
        </button>
        <button
          onClick={() => setActiveTab('katalog')}
          className={`flex flex-col items-center justify-center gap-1 transition ${
            activeTab === 'katalog' ? 'text-blue-400 font-bold' : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          <Package size={18} />
          <span className="text-[10px]">Katalog & Sisa Stok</span>
        </button>
      </div>
    </div>
  );
};
