/**
 * DaftarFakturJual.jsx
 * Riwayat bon faktur penjualan kasir & fitur cetak ulang struk.
 */

import React, { useState } from 'react';
import { DataTableGrid } from '../../../../components/common/DataTableGrid';
import { formatRupiah } from '../../../../utils/currencyFormatter';
import { ReceiptPreviewModal } from '../../../../components/modals/ReceiptPreviewModal';
import { Printer, Search } from 'lucide-react';

export const DaftarFakturJual = () => {
  const [selectedTx, setSelectedTx] = useState(null);
  const [fakturList] = useState([
    { id: '#JL-20261119-001', time: '09:15 WIB', customer: 'Pelanggan Umum', method: 'CASH', total: 126000, cashier: 'Budi Santoso' },
    { id: '#JL-20261119-002', time: '09:42 WIB', customer: 'Warung Bu Siti', method: 'TEMPO', total: 485000, cashier: 'Budi Santoso' },
    { id: '#JL-20261119-003', time: '10:05 WIB', customer: 'Pak Haji Rohim', method: 'QRIS', total: 210000, cashier: 'Ibu Rina (Owner)' },
  ]);

  const columns = [
    { header: 'No. Faktur (Bon)', accessor: 'id', render: (row) => <span className="font-mono text-[#3d6c2a] font-bold">{row.id}</span> },
    { header: 'Jam Transaksi', accessor: 'time' },
    { header: 'Pelanggan', accessor: 'customer', render: (row) => <span className="font-medium text-[#1a2231]">{row.customer}</span> },
    { header: 'Metode Bayar', accessor: 'method', render: (row) => {
      const isCash = row.method === 'CASH' || row.method === 'TUNAI';
      const isTempo = row.method === 'TEMPO';
      return (
        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border font-mono ${
          isCash
            ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-700/60'
            : isTempo
            ? 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-700/60'
            : 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-700/60'
        }`}>
          {row.method}
        </span>
      );
    }},
    { header: 'Kasir', accessor: 'cashier' },
    { header: 'Total Nilai Bon', accessor: 'total', align: 'right', render: (row) => <span className="font-bold text-[#1a2231]">{formatRupiah(row.total)}</span> },
    { header: 'Cetak', accessor: 'print', align: 'center', render: (row) => (
      <button
        onClick={() => setSelectedTx(row)}
        className="p-1.5 rounded bg-[#d2dcce] hover:bg-[#4a7031]/30 text-[#627087] hover:text-[#4a7031] border border-[#c4d1bf]"
        title="Cetak Ulang Struk"
      >
        <Printer size={13} />
      </button>
    )},
  ];

  return (
    <div className="space-y-3">
      <div className="bg-[var(--ipos-bg-card)] p-3 rounded-lg border border-[#d2dcce] flex items-center justify-between">
        <h3 className="font-bold text-sm text-[#1a2231]">Riwayat Faktur Penjualan Kasir Hari Ini</h3>
        <span className="text-xs text-[#627087]">Total 3 Transaksi</span>
      </div>
      <DataTableGrid columns={columns} data={fakturList} />

      <ReceiptPreviewModal
        isOpen={!!selectedTx}
        onClose={() => setSelectedTx(null)}
        transactionData={selectedTx || {}}
      />
    </div>
  );
};
