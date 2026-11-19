/**
 * TabMasterData.jsx
 * Pintu masuk Tab 1: Master Data dengan sub-menu ribbon:
 * (1) Katalog Produk, (2) Input Item F2, (3) Satuan Multi-UOM, (4) Pelanggan, (5) Supplier.
 */

import React, { useState } from 'react';
import { DaftarItemProduk } from './DaftarItemProduk';
import { FormInputItemBaru } from './FormInputItemBaru';
import { SatuanMultiUom } from './SatuanMultiUom';
import { DataPelanggan } from './DataPelanggan';
import { DataSupplier } from './DataSupplier';
import { Package, PlusCircle, Layers, Users, Truck } from 'lucide-react';

export const TabMasterData = () => {
  const [subTab, setSubTab] = useState('katalog'); // 'katalog' | 'tambah' | 'satuan' | 'pelanggan' | 'supplier'

  const SUB_MENUS = [
    { id: 'katalog', label: 'Daftar Item & Katalog', icon: Package },
    { id: 'tambah', label: 'Tambah Item Baru (F2)', icon: PlusCircle },
    { id: 'satuan', label: 'Konfigurasi Multi-UOM', icon: Layers },
    { id: 'pelanggan', label: 'Data Pelanggan', icon: Users },
    { id: 'supplier', label: 'Data Supplier', icon: Truck },
  ];

  return (
    <div className="h-full w-full flex flex-col">
      {/* Sub Ribbon Bar */}
      <div className="h-10 bg-[#0d162d] border-b border-gray-800 flex items-center px-3 gap-2 shrink-0">
        <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider mr-2">Master Data:</span>
        {SUB_MENUS.map((menu) => {
          const Icon = menu.icon;
          const isCurrent = subTab === menu.id;
          return (
            <button
              key={menu.id}
              onClick={() => setSubTab(menu.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition ${
                isCurrent
                  ? 'bg-blue-600/30 text-blue-300 border border-blue-500/50'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/40'
              }`}
            >
              <Icon size={13} />
              <span>{menu.label}</span>
            </button>
          );
        })}
      </div>

      {/* Konten Sub Menu */}
      <div className="flex-1 overflow-auto p-3">
        {subTab === 'katalog' && <DaftarItemProduk onOpenTambahItem={() => setSubTab('tambah')} />}
        {subTab === 'tambah' && <FormInputItemBaru onDone={() => setSubTab('katalog')} />}
        {subTab === 'satuan' && <SatuanMultiUom />}
        {subTab === 'pelanggan' && <DataPelanggan />}
        {subTab === 'supplier' && <DataSupplier />}
      </div>
    </div>
  );
};
