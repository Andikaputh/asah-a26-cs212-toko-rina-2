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
    { header: 'ID', accessor: 'id', render: (row) => <span className="font-mono text-gray-400">{row.id}</span> },
    { header: 'Nama Pelanggan', accessor: 'name', render: (row) => <span className="font-bold text-white">{row.name}</span> },
    { header: 'Tipe Harga', accessor: 'type', render: (row) => <span className="text-[10px] bg-blue-900/40 text-blue-300 border border-blue-700 px-2 py-0.5 rounded">{row.type}</span> },
    { header: 'No. Handphone', accessor: 'phone' },
    { header: 'Batas Plafon Piutang', accessor: 'limitPiutang', align: 'right', render: (row) => formatRupiah(row.limitPiutang) },
    { header: 'Hutang Berjalan', accessor: 'sisaPiutang', align: 'right', render: (row) => <span className={`font-semibold ${row.sisaPiutang > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>{formatRupiah(row.sisaPiutang)}</span> },
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between bg-[#0d162d] p-3 rounded-lg border border-gray-800">
        <div className="flex items-center gap-2">
          <Users className="text-emerald-400" size={18} />
          <div>
            <h3 className="font-bold text-sm text-white">Data Master Pelanggan</h3>
            <p className="text-xs text-gray-400">Plafon piutang dan klasifikasi harga grosir / eceran.</p>
          </div>
        </div>
      </div>
      <DataTableGrid columns={columns} data={customers} />
    </div>
  );
};
