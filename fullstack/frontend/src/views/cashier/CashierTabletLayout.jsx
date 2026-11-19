/**
 * CashierTabletLayout.jsx
 * Tampilan khusus Kasir POS Tablet (Landscape) yang hanya fokus pada kasir dan transaksi.
 */

import React from 'react';
import { LayarKasirPos } from '../admin/tabs/03_penjualan/LayarKasirPos';
import { HeaderBar } from '../../components/common/HeaderBar';

export const CashierTabletLayout = () => {
  return (
    <div className="h-screen w-screen flex flex-col bg-[#070c1b] text-gray-100 overflow-hidden select-none">
      <HeaderBar />
      <div className="flex-1 overflow-hidden p-3">
        <LayarKasirPos isCashierOnly={true} />
      </div>
    </div>
  );
};
