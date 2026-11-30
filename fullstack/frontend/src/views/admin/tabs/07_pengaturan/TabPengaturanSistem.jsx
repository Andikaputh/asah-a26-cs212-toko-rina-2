/**
 * TabPengaturanSistem.jsx
 * Pintu masuk Tab 7: Pengaturan Sistem Toko Rina 2 (F-POS26 Inspired Ribbon).
 * Sub-menu:
 * 1. Manajemen Akun, Approval Pending, Matrix Role
 * 2. Profil Toko, Header/Footer Struk, & Printer Thermal
 * 3. Opsi Kasir & Kebijakan Transaksi
 * 4. Log Jam Kerja & Riwayat Shift Kasir
 * 5. Cadangan & Pemulihan Database SQLite (USB OTG)
 */

import React, { useState } from 'react';
import { UserDanApproval } from './UserDanApproval';
import { ProfilTokoStruk } from './ProfilTokoStruk';
import { OpsiKasirTransaksi } from './OpsiKasirTransaksi';
import { LogJamKerja } from './LogJamKerja';
import { BackupRestoreOtg } from './BackupRestoreOtg';
import { Users, Store, Sliders, Clock, HardDrive } from 'lucide-react';
import { useAuth } from '../../../../contexts/AuthContext';

export const TabPengaturanSistem = ({ onOpenApproval }) => {
  const [subTab, setSubTab] = useState('users');
  const { pendingUsers } = useAuth();

  const SUB_MENUS = [
    { id: 'users', label: '1. User & Approval', icon: Users, badge: pendingUsers?.length || 0 },
    { id: 'toko', label: '2. Profil Toko & Struk', icon: Store },
    { id: 'opsi', label: '3. Opsi Kasir Transaksi', icon: Sliders },
    { id: 'log', label: '4. Log Jam Kerja Kasir', icon: Clock },
    { id: 'backup', label: '5. Backup / Restore OTG', icon: HardDrive },
  ];

  return (
    <div className="h-full w-full flex flex-col text-xs bg-[#0b1329]">
      {/* Pita Sub-Menu Tab 7 */}
      <div className="h-10 bg-[#0d162d] border-b border-gray-800 flex items-center px-3 gap-2 shrink-0 overflow-x-auto">
        <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mr-2 shrink-0">
          Sub Pengaturan:
        </span>
        {SUB_MENUS.map((menu) => {
          const Icon = menu.icon;
          const isCurrent = subTab === menu.id;
          return (
            <button
              key={menu.id}
              onClick={() => setSubTab(menu.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition shrink-0 ${
                isCurrent
                  ? 'bg-blue-600 text-white font-semibold shadow'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/40'
              }`}
            >
              <Icon size={14} />
              <span>{menu.label}</span>
              {menu.badge > 0 && (
                <span className="bg-amber-500 text-black text-[10px] font-bold px-1.5 rounded-full ml-1">
                  {menu.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Konten Sub-Tab */}
      <div className="flex-1 overflow-auto p-4 bg-[#0b1329]">
        {subTab === 'users' && <UserDanApproval onOpenApprovalModal={onOpenApproval} />}
        {subTab === 'toko' && <ProfilTokoStruk />}
        {subTab === 'opsi' && <OpsiKasirTransaksi />}
        {subTab === 'log' && <LogJamKerja />}
        {subTab === 'backup' && <BackupRestoreOtg />}
      </div>
    </div>
  );
};
