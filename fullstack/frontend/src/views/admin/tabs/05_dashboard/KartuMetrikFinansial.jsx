/**
 * KartuMetrikFinansial.jsx
 * 4 Kartu KPI Utama Finansial Toko Rina 2.
 */

import React from 'react';
import { formatRupiah } from '../../../../utils/currencyFormatter';
import { TrendingUp, DollarSign, Wallet, PackageCheck } from 'lucide-react';

export const KartuMetrikFinansial = () => {
  const metrics = [
    { title: 'Total Omset Penjualan', value: 42850000, subtitle: '+12.5% vs bulan lalu', icon: TrendingUp, color: 'text-[#3d5e28]', border: 'border-[#cce3b5]/60' },
    { title: 'Total Modal Pokok (HPP)', value: 34200000, subtitle: 'Beban pembelian barang', icon: DollarSign, color: 'text-[#8A7A20]', border: 'border-[#DDD8B0]/60' },
    { title: 'Estimasi Laba Bersih', value: 8650000, subtitle: 'Margin laba 20.2%', icon: Wallet, color: 'text-[#3d6c2a]', border: 'border-[#b8d995]/60' },
    { title: 'Total Nilai Aset Stok', value: 128500000, subtitle: 'Total 240 SKU aktif', icon: PackageCheck, color: 'text-[#8A7A28]', border: 'border-[#d2dcce]/60' },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {metrics.map((m, idx) => {
        const Icon = m.icon;
        return (
          <div key={idx} className={`bg-[var(--ipos-bg-card)] border ${m.border} p-4 rounded-2xl space-y-2`}>
            <div className="flex items-center justify-between text-[#627087] text-xs">
              <span>{m.title}</span>
              <Icon size={16} className={m.color} />
            </div>
            <div className="text-xl font-black text-[#1a2231]">{formatRupiah(m.value)}</div>
            <div className="text-[11px] text-[#627087]">{m.subtitle}</div>
          </div>
        );
      })}
    </div>
  );
};
