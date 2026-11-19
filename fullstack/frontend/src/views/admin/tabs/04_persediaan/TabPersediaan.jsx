/**
 * TabPersediaan.jsx
 * Pintu masuk Tab 4: Persediaan dengan sub-menu ribbon:
 * (1) Pecah Satuan Dus, (2) Stok Opname Fisik, (3) Log Mutasi Stok.
 */

import React, { useState } from 'react';
import { PecahSatuanDus } from './PecahSatuanDus';
import { StokOpnameFisik } from './StokOpnameFisik';
import { LogMutasiStok } from './LogMutasiStok';
import { Split, ClipboardCheck, History } from 'lucide-react';

export const TabPersediaan = () => {
  const [subTab, setSubTab] = useState('pecah');

  const SUB_MENUS = [
    { id: 'pecah', label: 'Pecah Satuan Dus (Konversi Eceran)', icon: Split },
    { id: 'opname', label: 'Stok Opname Fisik & Audit', icon: ClipboardCheck },
    { id: 'mutasi', label: 'Log Mutasi & Kartu Stok', icon: History },
  ];

  return (
    <div className="h-full w-full flex flex-col">
      <div className="h-10 bg-[#0d162d] border-b border-gray-800 flex items-center px-3 gap-2 shrink-0">
        <span className="text-[11px] font-bold text-cyan-400 uppercase tracking-wider mr-2">Persediaan:</span>
        {SUB_MENUS.map((menu) => {
          const Icon = menu.icon;
          const isCurrent = subTab === menu.id;
          return (
            <button
              key={menu.id}
              onClick={() => setSubTab(menu.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition ${
                isCurrent
                  ? 'bg-cyan-600/30 text-cyan-300 border border-cyan-500/50'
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
        {subTab === 'pecah' && <PecahSatuanDus />}
        {subTab === 'opname' && <StokOpnameFisik />}
        {subTab === 'mutasi' && <LogMutasiStok />}
      </div>
    </div>
  );
};
