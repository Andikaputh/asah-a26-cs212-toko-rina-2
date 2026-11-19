/**
 * DataTableGrid.jsx
 * Tabel data bergaya spreadsheet iPOS 5 dengan header navy dan scroll lancar.
 */

import React from 'react';

export const DataTableGrid = ({ columns = [], data = [], emptyMessage = 'Tidak ada data ditemukan' }) => {
  return (
    <div className="w-full overflow-x-auto rounded-lg border border-gray-800 bg-[#0d162d]">
      <table className="w-full text-left text-xs border-collapse">
        <thead className="bg-[#0b1329] text-gray-300 border-b border-gray-800 sticky top-0 uppercase tracking-wider text-[11px]">
          <tr>
            {columns.map((col, idx) => (
              <th
                key={idx}
                className={`py-2.5 px-3 font-semibold ${col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'} ${col.className || ''}`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-800/60 text-gray-200">
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="text-center py-8 text-gray-500">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row, rowIdx) => (
              <tr
                key={row.id || rowIdx}
                className="hover:bg-blue-900/15 transition-colors odd:bg-[#0d162d] even:bg-[#0b1329]/50"
              >
                {columns.map((col, colIdx) => (
                  <td
                    key={colIdx}
                    className={`py-2 px-3 ${col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'} ${col.className || ''}`}
                  >
                    {col.render ? col.render(row, rowIdx) : row[col.accessor]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};
