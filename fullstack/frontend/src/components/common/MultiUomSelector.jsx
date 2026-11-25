/**
 * MultiUomSelector.jsx
 * Dropdown pemilihan satuan Multi-UOM (DUS, RENCENG, PCS) dengan harga otomatis.
 */

import React from 'react';
import { formatRupiah } from '../../utils/currencyFormatter';

export const MultiUomSelector = ({ uomList = [], currentUom, onChangeUom, disabled = false }) => {
  if (!uomList || uomList.length <= 1) {
    return (
      <span className="text-xs font-semibold px-2 py-1 rounded bg-[#d2dcce] border border-[#c4d1bf] text-[#47546b]">
        {currentUom || 'PCS'}
      </span>
    );
  }

  return (
    <select
      value={currentUom}
      disabled={disabled}
      onChange={(e) => onChangeUom(e.target.value)}
      className="text-xs bg-[#f5f8f2] text-[#333f5a] border border-[#c4d1bf] rounded px-2 py-1 focus:outline-none focus:border-[#cce3b5] font-medium cursor-pointer"
    >
      {uomList.map((u) => (
        <option key={u.code} value={u.code}>
          {u.code} ({formatRupiah(u.price, false)})
        </option>
      ))}
    </select>
  );
};
