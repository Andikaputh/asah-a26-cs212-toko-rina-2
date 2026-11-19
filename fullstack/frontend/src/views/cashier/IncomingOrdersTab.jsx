/**
 * IncomingOrdersTab.jsx
 * Tab antrean nota pesanan masuk dari HP Salesman (Wi-Fi Direct) khusus di kasir.
 */

import React from 'react';
import { AntreanNotaSales } from '../admin/tabs/03_penjualan/AntreanNotaSales';

export const IncomingOrdersTab = ({ onProcessToCart }) => {
  return (
    <div className="h-full w-full p-3 overflow-y-auto bg-[#070c1b]">
      <AntreanNotaSales onProcessToCart={onProcessToCart} />
    </div>
  );
};
