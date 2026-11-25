/**
 * CashierRibbonLayout.jsx
 * Layout Ribbon khusus role Kasir (Tab 1-6 aktif, Tab 7 Pengaturan disembunyikan).
 */

import React, { useState } from 'react';
import { HeaderBar } from '../../components/common/HeaderBar';
import { ShiftCloseModal } from '../../components/modals/ShiftCloseModal';
import { Package, ShoppingCart, Truck, RefreshCw, BarChart3, FileSpreadsheet, Smartphone } from 'lucide-react';
import { useSync } from '../../contexts/SyncContext';

import { TabMasterData } from '../admin/tabs/01_master/TabMasterData';
import { TabPembelian } from '../admin/tabs/02_pembelian/TabPembelian';
import { TabPenjualan } from '../admin/tabs/03_penjualan/TabPenjualan';
import { TabPersediaan } from '../admin/tabs/04_persediaan/TabPersediaan';
import { TabDashboardLaba } from '../admin/tabs/05_dashboard/TabDashboardLaba';
import { TabLaporan } from '../admin/tabs/06_laporan/TabLaporan';
import { IncomingOrdersTab } from './IncomingOrdersTab';

export const CashierRibbonLayout = () => {
  const [activeTab, setActiveTab] = useState('penjualan');
  const [isShiftModalOpen, setIsShiftModalOpen] = useState(false);
  const { pendingOrderCount } = useSync();

  const TABS = [
    { id: 'penjualan', label: '1. Layar Kasir POS', icon: ShoppingCart, color: 'text-emerald-400' },
    { id: 'antrean_hp', label: '2. Pesanan HP Sales', icon: Smartphone, color: 'text-amber-400', badge: pendingOrderCount },
    { id: 'master', label: '3. Master Data', icon: Package, color: 'text-amber-400' },
    { id: 'pembelian', label: '4. Pembelian', icon: Truck, color: 'text-indigo-400' },
    { id: 'persediaan', label: '5. Persediaan', icon: RefreshCw, color: 'text-cyan-400' },
    { id: 'dashboard', label: '6. Dashboard', icon: BarChart3, color: 'text-rose-400' },
    { id: 'laporan', label: '7. Laporan', icon: FileSpreadsheet, color: 'text-purple-400' },
  ];

  return (
    <div className="h-screen w-screen flex flex-col bg-[#070c1b] text-gray-100 overflow-hidden select-none">
      <HeaderBar onOpenShiftModal={() => setIsShiftModalOpen(true)} />

      {/* Ribbon Bar Kasir */}
      <nav className="h-11 bg-[#0b1329] border-b border-gray-800 flex items-center px-2 gap-1 overflow-x-auto shrink-0 scrollbar-none">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-t-lg text-xs font-semibold tracking-wide transition-all border-b-2 ${
                isActive
                  ? 'bg-[#0f1b3b] text-white border-blue-500 shadow-md'
                  : 'text-gray-400 border-transparent hover:text-gray-200 hover:bg-gray-800/40'
              }`}
            >
              <Icon size={14} className={isActive ? tab.color : 'text-gray-400'} />
              <span>{tab.label}</span>
              {tab.badge > 0 && (
                <span className="bg-amber-500 text-black text-[10px] font-bold px-1.5 rounded-full ml-1">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Konten Tab Aktif */}
      <main className="flex-1 overflow-hidden p-2.5 bg-[#070c1b]">
        <div className="h-full w-full rounded-xl border border-gray-800 bg-[#0b1329] overflow-hidden flex flex-col">
          {activeTab === 'penjualan' && <TabPenjualan />}
          {activeTab === 'antrean_hp' && <IncomingOrdersTab onProcessToCart={() => setActiveTab('penjualan')} />}
          {activeTab === 'master' && <TabMasterData />}
          {activeTab === 'pembelian' && <TabPembelian />}
          {activeTab === 'persediaan' && <TabPersediaan />}
          {activeTab === 'dashboard' && <TabDashboardLaba />}
          {activeTab === 'laporan' && <TabLaporan />}
        </div>
      </main>

      <ShiftCloseModal
        isOpen={isShiftModalOpen}
        onClose={() => setIsShiftModalOpen(false)}
        onConfirmCloseShift={(d) => console.log('Shift kasir selesai:', d)}
      />
    </div>
  );
};
