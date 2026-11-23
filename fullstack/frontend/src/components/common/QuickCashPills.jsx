/**
 * QuickCashPills.jsx
 * Tombol nominal cepat pembayaran tunai kasir (Uang Pas, 50rb, 100rb, dll).
 */

import React from 'react';
import { formatRupiah } from '../../utils/currencyFormatter';

export const QuickCashPills = ({ grandTotal = 0, onSelectCashAmount }) => {
  const quickAmounts = [
    { label: 'Uang Pas', amount: grandTotal },
    { label: '50.000', amount: 50000 },
    { label: '100.000', amount: 100000 },
    { label: '200.000', amount: 200000 },
    { label: '500.000', amount: 500000 },
  ];

  return (
    <div className="flex flex-wrap gap-1.5">
      {quickAmounts.map((pill, idx) => (
        <button
          key={idx}
          type="button"
          onClick={() => onSelectCashAmount(pill.amount)}
          className="text-xs bg-[#d2dcce] hover:bg-[#4a7031]/30 text-[#333f5a] hover:text-[#4a7031] border border-[#c4d1bf] hover:border-[#cce3b5] px-2.5 py-1.5 rounded transition font-medium"
        >
          {pill.label}
        </button>
      ))}
    </div>
  );
};
