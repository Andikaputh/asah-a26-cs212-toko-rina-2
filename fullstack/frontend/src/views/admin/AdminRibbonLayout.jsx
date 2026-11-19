/**
 * AdminRibbonLayout.jsx
 * Layout utama Admin Tablet Landscape dengan pita Ribbon 7 Tab ala iPOS 5.
 */

import React, { useState } from 'react';
import { HeaderBar } from '../../components/common/HeaderBar';
import { ShiftCloseModal } from '../../components/modals/ShiftCloseModal';
import { UserApprovalModal } from '../../components/modals/UserApprovalModal';
import {
  Package, ShoppingCart, Truck, RefreshCw,
  BarChart3, FileSpreadsheet, Settings, ShieldAlert
} from 'lucide-react';

// Import Tab Views
import { TabMasterData } from './tabs/01_master/TabMasterData';
import { TabPembelian } from './tabs/02_pembelian/TabPembelian';
import { TabPenjualan } from './tabs/03_penjualan/TabPenjualan';
import { TabPersediaan } from './tabs/04_persediaan/TabPersediaan';
import { TabDashboardLaba } from './tabs/05_dashboard/TabDashboardLaba';
import { TabLaporan } from './tabs/06_laporan/TabLaporan';
import { TabPengaturanSistem } from './tabs/07_pengaturan/TabPengaturanSistem';

export const AdminRibbonLayout = () => {
  const [activeTab, setActiveTab] = useState('penjualan'); // Default kasir POS langsung siap
  const [isShiftModalOpen, setIsShiftModalOpen] = useState(false);
  const [isApprovalModalOpen, setIsApprovalModalOpen] = useState(false);

  const TABS = [
    { id: 'master', label: '1. Master Data', icon: Package, color: 'text-amber-400' },
    { id: 'pembelian', label: '2. Pembelian', icon: Truck, color: 'text-indigo-400' },
    { id: 'penjualan', label: '3. Penjualan', icon: ShoppingCart, color: 'text-emerald-400' },
    { id: 'persediaan', label: '4. Persediaan', icon: RefreshCw, color: 'text-cyan-400' },
    { id: 'dashboard', label: '5. Dashboard Laba', icon: BarChart3, color: 'text-rose-400' },
    { id: 'laporan', label: '6. Pusat Laporan', icon: FileSpreadsheet, color: 'text-purple-400' },
    { id: 'pengaturan', label: '7. Pengaturan', icon: Settings, color: 'text-gray-400' },
  ];

  const renderActiveTabContent = () => {
    switch (activeTab) {
      case 'master':
        return <TabMasterData />;
      case 'pembelian':
        return <TabPembelian />;
      case 'penjualan':
        return <TabPenjualan />;
      case 'persediaan':
        return <TabPersediaan />;
      case 'dashboard':
        return <TabDashboardLaba />;
      case 'laporan':
        return <TabLaporan />;
      case 'pengaturan':
        return <TabPengaturanSistem onOpenApproval={() => setIsApprovalModalOpen(true)} />;
      default:
        return <TabPenjualan />;
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#070c1b] text-gray-100 overflow-hidden select-none">
      {/* 1. Bar Header Atas */}
      <HeaderBar onOpenShiftModal={() => setIsShiftModalOpen(true)} />

      {/* 2. Ribbon Tabs Bar (7 Tab Horizontal ala iPOS 5) */}
      <nav className="h-11 bg-[#0b1329] border-b border-gray-800 flex items-center px-2 gap-1 overflow-x-auto shrink-0 scrollbar-none">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-t-lg text-xs font-semibold tracking-wide transition-all border-b-2 ${
                isActive
                  ? 'bg-[#0f1b3b] text-white border-blue-500 shadow-md'
                  : 'text-gray-400 border-transparent hover:text-gray-200 hover:bg-gray-800/40'
              }`}
            >
              <Icon size={14} className={isActive ? tab.color : 'text-gray-400'} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* 3. Area Konten Tab Aktif */}
      <main className="flex-1 overflow-hidden bg-[#070c1b] p-2.5">
        <div className="h-full w-full rounded-xl border border-gray-800/80 bg-[#0b1329] overflow-hidden flex flex-col">
          {renderActiveTabContent()}
        </div>
      </main>

      {/* Modal Shift & Approval */}
      <ShiftCloseModal
        isOpen={isShiftModalOpen}
        onClose={() => setIsShiftModalOpen(false)}
        onConfirmCloseShift={(data) => console.log('Shift ditutup:', data)}
      />
      <UserApprovalModal
        isOpen={isApprovalModalOpen}
        onClose={() => setIsApprovalModalOpen(false)}
      />
    </div>
  );
};
