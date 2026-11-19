/**
 * TabPengaturanSistem.jsx
 * Pintu masuk Tab 7: Pengaturan Sistem: Akun & Approval, Profil Toko & Printer, dan Backup Data.
 */

import React, { useState } from 'react';
import { UserDanApproval } from './UserDanApproval';
import { ProfilTokoPrinter } from './ProfilTokoPrinter';
import { BackupRestoreData } from './BackupRestoreData';
import { Users, Store, Database } from 'lucide-react';
import { useAuth } from '../../../../contexts/AuthContext';

export const TabPengaturanSistem = ({ onOpenApproval }) => {
  const [subTab, setSubTab] = useState('users');
  const { pendingUsers } = useAuth();

  const SUB_MENUS = [
    { id: 'users', label: 'Manajemen Akun & Approval Gateway', icon: Users, badge: pendingUsers.length },
    { id: 'toko', label: 'Profil Toko & Printer Thermal', icon: Store },
    { id: 'backup', label: 'Backup & Restore Database SQLite', icon: Database },
  ];

  return (
    <div className="h-full w-full flex flex-col text-xs">
      <div className="h-10 bg-[#0d162d] border-b border-gray-800 flex items-center px-3 gap-2 shrink-0">
        <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mr-2">Pengaturan:</span>
        {SUB_MENUS.map((menu) => {
          const Icon = menu.icon;
          const isCurrent = subTab === menu.id;
          return (
            <button
              key={menu.id}
              onClick={() => setSubTab(menu.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition ${
                isCurrent
                  ? 'bg-gray-800 text-white border border-gray-600'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/40'
              }`}
            >
              <Icon size={13} />
              <span>{menu.label}</span>
              {menu.badge > 0 && (
                <span className="bg-amber-500 text-black text-[10px] font-bold px-1.5 rounded-full">
                  {menu.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-auto p-4">
        {subTab === 'users' && <UserDanApproval onOpenApprovalModal={onOpenApproval} />}
        {subTab === 'toko' && <ProfilTokoPrinter />}
        {subTab === 'backup' && <BackupRestoreData />}
      </div>
    </div>
  );
};
