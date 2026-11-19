/**
 * UserApprovalModal.jsx
 * Pop-up admin untuk persetujuan (approval) akun karyawan baru yang masih pending.
 */

import React from 'react';
import { X, UserCheck, UserX, Clock, Shield } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { formatDateIndo } from '../../utils/dateFormatter';

export const UserApprovalModal = ({ isOpen, onClose }) => {
  const { pendingUsers, approveUser, rejectUser, changeUserRole } = useAuth();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="bg-[#0b1329] border border-gray-700 w-full max-w-xl rounded-xl shadow-2xl overflow-hidden text-gray-100 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-800 bg-[#0d162d]">
          <div className="flex items-center gap-2">
            <Shield className="text-blue-400" size={18} />
            <h3 className="font-bold text-sm tracking-wide">Persetujuan Akun Karyawan (Approval Gateway)</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded text-gray-400 hover:text-white hover:bg-gray-800">
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-3 max-h-96 overflow-y-auto">
          {pendingUsers.length === 0 ? (
            <div className="text-center py-8 text-gray-400 space-y-1">
              <Clock size={32} className="mx-auto text-gray-500 mb-2" />
              <p className="font-semibold text-sm">Tidak ada permohonan akun baru</p>
              <p className="text-xs text-gray-500">Semua karyawan yang terdaftar telah disetujui atau diproses.</p>
            </div>
          ) : (
            pendingUsers.map((u) => (
              <div
                key={u.id}
                className="bg-[#0d162d] border border-gray-800 rounded-lg p-3.5 flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-white">{u.name}</span>
                    <span className="text-[10px] bg-amber-500/20 text-amber-400 border border-amber-500/40 px-2 py-0.5 rounded font-mono">
                      @{u.username}
                    </span>
                  </div>
                  <div className="text-xs text-gray-400 mt-1">
                    Daftar: {formatDateIndo(u.registeredAt || new Date(), true, true)}
                  </div>

                  {/* Pilihan Role sebelum disetujui */}
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-xs text-gray-400">Role:</span>
                    <select
                      value={u.role}
                      onChange={(e) => changeUserRole(u.id, e.target.value)}
                      className="bg-[#0b1329] border border-gray-700 text-xs rounded px-2 py-0.5 text-blue-300"
                    >
                      <option value="kasir">Kasir (Tablet POS)</option>
                      <option value="pencatat">Pencatat (HP Salesman)</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                </div>

                {/* Aksi Setuju / Tolak */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => rejectUser(u.id)}
                    className="p-2 rounded-lg bg-rose-950/40 border border-rose-800 text-rose-300 hover:bg-rose-900/60 transition"
                    title="Tolak Pendaftaran"
                  >
                    <UserX size={16} />
                  </button>
                  <button
                    onClick={() => approveUser(u.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow transition"
                    title="Setujui Akun"
                  >
                    <UserCheck size={16} /> Setujui
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-gray-800 bg-[#0d162d] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 text-xs font-medium"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
