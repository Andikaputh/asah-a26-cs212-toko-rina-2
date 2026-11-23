/**
 * CashierTabletLayout.jsx
 * Tampilan khusus Kasir POS Tablet (Landscape): fokus pada kasir dan transaksi.
 */

import React from 'react';
import { LayarKasirPos } from '../admin/tabs/03_penjualan/LayarKasirPos';
import { HeaderBar } from '../../components/common/HeaderBar';

export const CashierTabletLayout = () => {
  return (
    <div className="h-screen w-screen flex flex-col gap-3 p-3 bg-[var(--ipos-bg-main)] text-[var(--ipos-text)] overflow-hidden select-none transition-colors duration-200">
      <HeaderBar />
      <div className="flex-1 overflow-hidden rounded-[30px] bg-[var(--ipos-bg-canvas)] p-4 transition-colors">
        <LayarKasirPos isCashierOnly={true} />
      </div>
    </div>
  );
};
