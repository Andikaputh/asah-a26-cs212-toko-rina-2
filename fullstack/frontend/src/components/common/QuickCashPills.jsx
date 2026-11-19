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
          className="text-xs bg-gray-800 hover:bg-blue-600/30 text-gray-200 hover:text-blue-300 border border-gray-700 hover:border-blue-500 px-2.5 py-1.5 rounded transition font-medium"
        >
          {pill.label}
        </button>
      ))}
    </div>
  );
};
