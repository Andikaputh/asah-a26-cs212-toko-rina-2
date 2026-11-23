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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1a2231]/45 backdrop-blur-sm p-4">
      <div className="bg-[#f5f8f2] border border-[#c4d1bf] w-full max-w-xl rounded-[32px] shadow-2xl overflow-hidden text-[#1a2231] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#d2dcce] bg-[var(--ipos-bg-card)]">
          <div className="flex items-center gap-2">
            <Shield className="text-[#3d5e28]" size={18} />
            <h3 className="font-bold text-sm tracking-wide">Persetujuan Akun Karyawan (Approval Gateway)</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded text-[#627087] hover:text-[#1a2231] hover:bg-[#d2dcce]">
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-3 max-h-96 overflow-y-auto">
          {pendingUsers.length === 0 ? (
            <div className="text-center py-8 text-[#627087] space-y-1">
              <Clock size={32} className="mx-auto text-[#6b7b96] mb-2" />
              <p className="font-semibold text-sm">Tidak ada permohonan akun baru</p>
              <p className="text-xs text-[#6b7b96]">Semua karyawan yang terdaftar telah disetujui atau diproses.</p>
            </div>
          ) : (
            pendingUsers.map((u) => (
              <div
                key={u.id}
                className="bg-[var(--ipos-bg-input)] border border-[var(--ipos-border)] rounded-[24px] p-4 flex items-center justify-between text-[var(--ipos-text)] transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[var(--ipos-text)]">{u.name}</span>
                    <span className="text-[10px] bg-[var(--ipos-bg-card)] border border-[var(--ipos-border)] text-[var(--ipos-text)] px-2 py-0.5 rounded-full font-mono">
                      @{u.username}
                    </span>
                  </div>
                  <div className="text-xs text-[var(--ipos-text-muted)] mt-1">
                    Daftar: {formatDateIndo(u.registeredAt || new Date(), true, true)}
                  </div>

                  {/* Pilihan Role sebelum disetujui */}
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-xs text-[var(--ipos-text-muted)]">Role:</span>
                    <select
                      value={u.role}
                      onChange={(e) => changeUserRole(u.id, e.target.value)}
                      className="bg-[var(--ipos-bg-card)] border border-[var(--ipos-border)] text-xs rounded-full px-3 py-1 text-[var(--ipos-text)] font-semibold"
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
                    className="p-2.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 hover:bg-rose-500/25 transition cursor-pointer"
                    title="Tolak Pendaftaran"
                  >
                    <UserX size={16} />
                  </button>
                  <button
                    onClick={() => approveUser(u.id)}
                    className="p-2.5 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/30 transition cursor-pointer"
                    title="Setujui Karyawan"
                  >
                    <UserCheck size={16} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[#d2dcce] bg-[var(--ipos-bg-card)] flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-full bg-[#d2dcce] hover:bg-[#c4d1bf] text-[#333f5a] text-xs font-medium"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
