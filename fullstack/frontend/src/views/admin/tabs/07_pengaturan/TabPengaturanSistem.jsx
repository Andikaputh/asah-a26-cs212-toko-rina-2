/**
 * TabPengaturanSistem.jsx
 * Pintu masuk Tab 7: Pengaturan Sistem: 
 * 1. Data User & Hak Akses (Role Matrix)
 * 2. Profil Toko & Struk POS
 * 3. Opsi Transaksi & Kasir
 * 4. Log Histori Jam Kerja
 * 5. Backup & Restore Database
 */

import React, { useState } from 'react';
import { UserDanApproval } from './UserDanApproval';
import { ProfilTokoPrinter } from './ProfilTokoPrinter';
import { OpsiKasirTransaksi } from './OpsiKasirTransaksi';
import { LogJamKerja } from './LogJamKerja';
import { BackupRestoreData } from './BackupRestoreData';
import { Users, Store, Sliders, Clock, Database } from 'lucide-react';
import { useAuth } from '../../../../contexts/AuthContext';

export const TabPengaturanSistem = ({ onOpenApproval }) => {
  const [subTab, setSubTab] = useState('users');
  const { pendingUsers } = useAuth();

  const SUB_MENUS = [
    { id: 'users', label: 'Data User & Hak Akses', icon: Users, badge: pendingUsers.length },
    { id: 'toko', label: 'Profil Toko & Struk POS', icon: Store },
    { id: 'opsi', label: 'Opsi Transaksi & Kasir', icon: Sliders },
    { id: 'log', label: 'Log Histori Jam Kerja', icon: Clock },
    { id: 'backup', label: 'Backup & Restore Database', icon: Database },
  ];

  return (
    <div className="h-full w-full flex flex-col text-xs">
      {/* Sub-menu bar */}
      <div className="px-8 pt-1 pb-4 flex items-center gap-2 shrink-0 overflow-x-auto">
        <span className="text-[11px] font-bold text-[var(--ipos-text-muted)] uppercase tracking-wider mr-1 shrink-0">
          SUB-MENU:
        </span>
        {SUB_MENUS.map((menu) => {
          const Icon = menu.icon;
          const isCurrent = subTab === menu.id;
          return (
            <button
              key={menu.id}
              onClick={() => setSubTab(menu.id)}
              className={`flex items-center gap-2 pl-2 pr-4 py-1.5 rounded-full text-[13px] font-medium transition shrink-0 cursor-pointer ${
                isCurrent
                  ? 'bg-[var(--ipos-btn-primary-bg)] text-[var(--ipos-btn-primary-text)] shadow-sm'
                  : 'bg-[var(--ipos-bg-card)] text-[var(--ipos-text)] border border-[var(--ipos-border)] hover:border-[var(--ipos-accent)]'
              }`}
            >
              <span className={`w-7 h-7 rounded-full flex items-center justify-center ${isCurrent ? 'bg-white/15 text-[var(--ipos-btn-primary-text)]' : 'bg-[var(--ipos-bg-input)] text-[var(--ipos-text)]'}`}>
                <Icon size={14} />
              </span>
              <span>{menu.label}</span>
              {menu.badge > 0 && (
                <span className="bg-[var(--ipos-accent)] text-[var(--ipos-btn-primary-text)] text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                  {menu.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Konten Sub-menu */}
      <div className="flex-1 overflow-auto px-8 pb-6 pt-1">
        {subTab === 'users' && <UserDanApproval onOpenApprovalModal={onOpenApproval} />}
        {subTab === 'toko' && <ProfilTokoPrinter />}
        {subTab === 'opsi' && <OpsiKasirTransaksi />}
        {subTab === 'log' && <LogJamKerja />}
        {subTab === 'backup' && <BackupRestoreData />}
      </div>
    </div>
  );
};
