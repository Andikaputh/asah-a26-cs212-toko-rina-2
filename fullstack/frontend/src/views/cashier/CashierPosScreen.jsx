/**
 * CashierPosScreen.jsx
 * Layar Kasir POS utama (Tablet Landscape).
 * Fokus langsung pada scan barcode (F1), keranjang Multi-UOM, shortcut keyboard fisik (F7/F12), dan pembayaran.
 */

import React from 'react';
import { LayarKasirPos } from '../admin/tabs/03_penjualan/LayarKasirPos';

export const CashierPosScreen = () => {
  return (
    <div className="h-full w-full p-2 bg-[#070c1b] overflow-hidden select-none">
      <LayarKasirPos isCashierOnly={true} />
    </div>
  );
};
