/**
 * DataTableGrid.jsx
 * Tabel data bergaya spreadsheet F-POS26 dengan header navy dan scroll lancar.
 */

import React from 'react';

export const DataTableGrid = ({ columns = [], data = [], emptyMessage = 'Tidak ada data ditemukan' }) => {
  return (
    <div className="w-full overflow-x-auto rounded-lg border border-[var(--ipos-border)] bg-[var(--ipos-bg-card)] transition-colors">
      <table className="w-full text-left text-xs border-collapse">
        <thead className="bg-[var(--ipos-bg-input)] text-[var(--ipos-text-muted)] border-b border-[var(--ipos-border)] sticky top-0 uppercase tracking-wider text-[11px] transition-colors">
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
        <tbody className="divide-y divide-[var(--ipos-border)]/60 text-[var(--ipos-text)]">
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="text-center py-8 text-[var(--ipos-text-muted)]">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row, rowIdx) => (
              <tr
                key={row.id || rowIdx}
                className="hover:bg-[var(--ipos-accent)]/10 transition-colors odd:bg-[var(--ipos-bg-card)] even:bg-[var(--ipos-bg-canvas)]/50 text-[var(--ipos-text)]"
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
