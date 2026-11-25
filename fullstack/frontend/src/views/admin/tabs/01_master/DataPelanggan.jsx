/**
 * DataPelanggan.jsx
 * Sub-menu 4: Master data pelanggan, tipe eceran/grosir, dan batas plafon piutang.
 */

import React, { useState } from 'react';
import { DataTableGrid } from '../../../../components/common/DataTableGrid';
import { formatRupiah } from '../../../../utils/currencyFormatter';
import { Users, Plus, Search } from 'lucide-react';

export const DataPelanggan = () => {
  const [customers] = useState([
    { id: 'CUST-001', name: 'Pelanggan Umum (Cash)', type: 'ECERAN', phone: '-', limitPiutang: 0, sisaPiutang: 0 },
    { id: 'CUST-002', name: 'Warung Bu Siti', type: 'GROSIR', phone: '0812-9988-7711', limitPiutang: 5000000, sisaPiutang: 485000 },
    { id: 'CUST-003', name: 'Toko Berkah Jaya', type: 'GROSIR', phone: '0813-1122-3344', limitPiutang: 10000000, sisaPiutang: 1850000 },
    { id: 'CUST-004', name: 'Pak Haji Rohim (Langganan)', type: 'SEMI_GROSIR', phone: '0857-4455-6677', limitPiutang: 3000000, sisaPiutang: 0 },
  ]);

  const columns = [
    { header: 'ID', accessor: 'id', render: (row) => <span className="font-mono text-[#627087]">{row.id}</span> },
    { header: 'Nama Pelanggan', accessor: 'name', render: (row) => <span className="font-bold text-[#1a2231]">{row.name}</span> },
    { header: 'Tipe Harga', accessor: 'type', render: (row) => <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full border bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-700/60">{row.type}</span> },
    { header: 'No. Handphone', accessor: 'phone' },
    { header: 'Batas Plafon Piutang', accessor: 'limitPiutang', align: 'right', render: (row) => formatRupiah(row.limitPiutang) },
    { header: 'Hutang Berjalan', accessor: 'sisaPiutang', align: 'right', render: (row) => <span className={`font-semibold ${row.sisaPiutang > 0 ? 'text-[#8A7A20]' : 'text-[#3d6c2a]'}`}>{formatRupiah(row.sisaPiutang)}</span> },
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between bg-[var(--ipos-bg-card)] p-3 rounded-lg border border-[#d2dcce]">
        <div className="flex items-center gap-2">
          <Users className="text-[#3d6c2a]" size={18} />
          <div>
            <h3 className="font-bold text-sm text-[#1a2231]">Data Master Pelanggan</h3>
            <p className="text-xs text-[#627087]">Plafon piutang dan klasifikasi harga grosir / eceran.</p>
          </div>
        </div>
      </div>
      <DataTableGrid columns={columns} data={customers} />
    </div>
  );
};
