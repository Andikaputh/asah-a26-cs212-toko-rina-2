/**
 * CashierTabletLayout.jsx
 * Kerangka luar tampilan Kasir Tablet (Landscape) yang memuat antarmuka Ribbon Kasir.
 */

import React from 'react';
import { CashierRibbonLayout } from './CashierRibbonLayout';

export const CashierTabletLayout = () => {
  return (
    <div className="h-screen w-screen overflow-hidden bg-[#070c1b]">
      <CashierRibbonLayout />
    </div>
  );
};
