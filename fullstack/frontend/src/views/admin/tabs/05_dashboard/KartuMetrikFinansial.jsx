/**
 * KartuMetrikFinansial.jsx
 * 4 Kartu KPI Utama Finansial Toko Rina 2.
 */

import React from 'react';
import { formatRupiah } from '../../../../utils/currencyFormatter';
import { TrendingUp, DollarSign, Wallet, PackageCheck } from 'lucide-react';

export const KartuMetrikFinansial = () => {
  const metrics = [
    { title: 'Total Omset Penjualan', value: 42850000, subtitle: '+12.5% vs bulan lalu', icon: TrendingUp, color: 'text-blue-400', border: 'border-blue-800/60' },
    { title: 'Total Modal Pokok (HPP)', value: 34200000, subtitle: 'Beban pembelian barang', icon: DollarSign, color: 'text-amber-400', border: 'border-amber-800/60' },
    { title: 'Estimasi Laba Bersih', value: 8650000, subtitle: 'Margin laba 20.2%', icon: Wallet, color: 'text-emerald-400', border: 'border-emerald-800/60' },
    { title: 'Total Nilai Aset Stok', value: 128500000, subtitle: 'Total 240 SKU aktif', icon: PackageCheck, color: 'text-purple-400', border: 'border-purple-800/60' },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {metrics.map((m, idx) => {
        const Icon = m.icon;
        return (
          <div key={idx} className={`bg-[#0d162d] border ${m.border} p-4 rounded-xl space-y-2`}>
            <div className="flex items-center justify-between text-gray-400 text-xs">
              <span>{m.title}</span>
              <Icon size={16} className={m.color} />
            </div>
            <div className="text-xl font-black text-white">{formatRupiah(m.value)}</div>
            <div className="text-[11px] text-gray-400">{m.subtitle}</div>
          </div>
        );
      })}
    </div>
  );
};
