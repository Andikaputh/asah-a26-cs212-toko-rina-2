/**
 * UserDanApproval.jsx
 * Sub-menu 1: Tabel seluruh pengguna toko, status active/pending, dan tombol pemicu approval.
 */

import React from 'react';
import { useAuth } from '../../../../contexts/AuthContext';
import { DataTableGrid } from '../../../../components/common/DataTableGrid';
import { UserCheck, Shield, Clock } from 'lucide-react';

export const UserDanApproval = ({ onOpenApprovalModal }) => {
  const { users, pendingUsers } = useAuth();

  const columns = [
    { header: 'ID Pengguna', accessor: 'id', render: (row) => <span className="font-mono text-gray-400">{row.id}</span> },
    { header: 'Nama Lengkap', accessor: 'name', render: (row) => <span className="font-bold text-white">{row.name}</span> },
    { header: 'Username', accessor: 'username', render: (row) => <span className="font-mono text-blue-300">@{row.username}</span> },
    { header: 'Peran (Role)', accessor: 'role', render: (row) => (
      <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
        row.role === 'admin' ? 'bg-rose-950 text-rose-400 border border-rose-800' : row.role === 'kasir' ? 'bg-blue-950 text-blue-400 border border-blue-800' : 'bg-emerald-950 text-emerald-400 border border-emerald-800'
      }`}>
        {row.role}
      </span>
    )},
    { header: 'Status Akun', accessor: 'status', render: (row) => (
      <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
        row.status === 'active' ? 'bg-emerald-950 text-emerald-400' : 'bg-amber-950 text-amber-400'
      }`}>
        {row.status}
      </span>
    )},
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between bg-[#0d162d] p-3.5 rounded-xl border border-gray-800">
        <div>
          <h3 className="font-bold text-sm text-white">Manajemen Akun Karyawan & Matriks Role</h3>
          <p className="text-gray-400 text-xs">Persetujuan registrasi akun baru untuk akses POS offline.</p>
        </div>
        {pendingUsers.length > 0 && (
          <button
            onClick={onOpenApprovalModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-black font-bold text-xs shadow transition animate-pulse"
          >
            <Clock size={14} /> Tinjau {pendingUsers.length} Permohonan Pending
          </button>
        )}
      </div>
      <DataTableGrid columns={columns} data={users} />
    </div>
  );
};
