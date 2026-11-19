/**
 * MultiUomSelector.jsx
 * Dropdown pemilihan satuan Multi-UOM (DUS, RENCENG, PCS) dengan harga otomatis.
 */

import React from 'react';
import { formatRupiah } from '../../utils/currencyFormatter';

export const MultiUomSelector = ({ uomList = [], currentUom, onChangeUom, disabled = false }) => {
  if (!uomList || uomList.length <= 1) {
    return (
      <span className="text-xs font-semibold px-2 py-1 rounded bg-gray-800 border border-gray-700 text-gray-300">
        {currentUom || 'PCS'}
      </span>
    );
  }

  return (
    <select
      value={currentUom}
      disabled={disabled}
      onChange={(e) => onChangeUom(e.target.value)}
      className="text-xs bg-[#0b1329] text-gray-200 border border-gray-700 rounded px-2 py-1 focus:outline-none focus:border-blue-500 font-medium cursor-pointer"
    >
      {uomList.map((u) => (
        <option key={u.code} value={u.code}>
          {u.code} ({formatRupiah(u.price, false)})
        </option>
      ))}
    </select>
  );
};
