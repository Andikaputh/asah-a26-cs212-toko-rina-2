/**
 * AdminRibbonLayout.jsx
 * Layout utama Admin Tablet Landscape: 7 tab, gaya editorial bento.
 * Kiri: rail ikon. Tengah: headline + isi tab. Kanan (layar lebar): profil, perangkat, dan approval cepat.
 */

import React, { useState } from 'react';
import { ShiftCloseModal } from '../../components/modals/ShiftCloseModal';
import { UserApprovalModal } from '../../components/modals/UserApprovalModal';
import { useAuth } from '../../contexts/AuthContext';
import { useSync } from '../../contexts/SyncContext';
import { useTheme } from '../../contexts/ThemeContext';
import { formatDateIndo } from '../../utils/dateFormatter';
import { APP_CONFIG } from '../../config/appConstants';
import {
  Package, ShoppingCart, Truck, RefreshCw, BarChart3, FileSpreadsheet,
  Settings, LogOut, Bell, Wifi, WifiOff, Check, X, Sun, Moon,
} from 'lucide-react';

import { TabMasterData } from './tabs/01_master/TabMasterData';
import { TabPembelian } from './tabs/02_pembelian/TabPembelian';
import { TabPenjualan } from './tabs/03_penjualan/TabPenjualan';
import { TabPersediaan } from './tabs/04_persediaan/TabPersediaan';
import { TabDashboardLaba } from './tabs/05_dashboard/TabDashboardLaba';
import { TabLaporan } from './tabs/06_laporan/TabLaporan';
import { TabPengaturanSistem } from './tabs/07_pengaturan/TabPengaturanSistem';

const TABS = [
  { id: 'master', label: '1. Master Data', icon: Package, headline: ['Atur barang, satuan,', 'dan relasi toko'] },
  { id: 'pembelian', label: '2. Pembelian', icon: Truck, headline: ['Catat barang masuk', 'dan hutang usaha'] },
  { id: 'penjualan', label: '3. Penjualan', icon: ShoppingCart, headline: ['Layani pembeli', 'lebih cepat'] },
  { id: 'persediaan', label: '4. Persediaan', icon: RefreshCw, headline: ['Jaga stok tetap', 'sama dengan rak'] },
  { id: 'dashboard', label: '5. Dashboard Laba', icon: BarChart3, headline: ['Pantau laba toko', 'dari hari ke hari'] },
  { id: 'laporan', label: '6. Pusat Laporan', icon: FileSpreadsheet, headline: ['Laporan siap cetak', 'untuk pembukuan'] },
  { id: 'pengaturan', label: '7. Pengaturan', icon: Settings, headline: ['Kelola akun dan', 'akses karyawan'] },
];

const ROLE_COLOR = { admin: 'var(--pastel-peach)', kasir: 'var(--pastel-lavender)', pencatat: 'var(--pastel-mint)' };
const ROLE_LABEL = { admin: 'Admin', kasir: 'Kasir', pencatat: 'Pencatat' };
const initialsOf = (name = '') => name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

export const AdminRibbonLayout = () => {
  const [activeTab, setActiveTab] = useState('penjualan');
  const [isShiftModalOpen, setIsShiftModalOpen] = useState(false);
  const [isApprovalModalOpen, setIsApprovalModalOpen] = useState(false);
  const { currentUser, users, pendingUsers, approveUser, rejectUser, logout } = useAuth();
  const { syncStatus, connectedPeers, pendingOrderCount } = useSync();
  const { isDark, toggleTheme } = useTheme();

  const isAdmin = currentUser?.role === 'admin';
  const visibleTabs = isAdmin ? TABS : TABS.filter((t) => t.id !== 'pengaturan');

  // Jika role Kasir mencoba membuka tab Pengaturan, alihkan otomatis ke Penjualan
  React.useEffect(() => {
    if (!isAdmin && activeTab === 'pengaturan') {
      setActiveTab('penjualan');
    }
  }, [isAdmin, activeTab]);

  const isOnline = syncStatus === 'LISTENING' || syncStatus === 'CONNECTED';
  const current = TABS.find((t) => t.id === activeTab) || TABS[2];
  const approved = users.filter((u) => u.status !== 'pending');

  const renderActiveTabContent = () => {
    switch (activeTab) {
      case 'master': return <TabMasterData />;
      case 'pembelian': return <TabPembelian />;
      case 'penjualan': return <TabPenjualan />;
      case 'persediaan': return <TabPersediaan />;
      case 'dashboard': return <TabDashboardLaba />;
      case 'laporan': return <TabLaporan />;
      case 'pengaturan': return <TabPengaturanSistem onOpenApproval={() => setIsApprovalModalOpen(true)} />;
      default: return <TabPenjualan />;
    }
  };

  const segments = [
    ...['admin', 'kasir', 'pencatat'].map((r) => ({ key: r, label: ROLE_LABEL[r], color: ROLE_COLOR[r], n: approved.filter((u) => u.role === r).length })),
    { key: 'pending', label: 'Menunggu', color: 'var(--pastel-rose)', n: pendingUsers.length },
  ];

  return (
    <div className="h-screen w-screen flex gap-3 p-3 bg-[var(--ipos-bg-main)] text-[var(--ipos-text)] overflow-hidden select-none transition-colors duration-200">

      {/* Rail ikon kiri */}
      <aside className="w-[76px] shrink-0 rounded-[30px] bg-[var(--ipos-bg-panel)] flex flex-col items-center py-5 gap-2 transition-colors">
        <div className="w-11 h-11 rounded-2xl bg-[var(--ipos-logo-bg)] text-[var(--ipos-logo-text)] font-black text-sm flex items-center justify-center mb-4 transition-colors" title={APP_CONFIG.STORE_NAME}>
          R2
        </div>
        <nav className="flex-1 flex flex-col items-center gap-2 overflow-y-auto">
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                title={tab.label}
                aria-label={tab.label}
                className={`relative w-12 h-12 shrink-0 rounded-full flex items-center justify-center transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ipos-accent)] ${
                  isActive ? 'bg-[var(--ipos-nav-active-bg)] text-[var(--ipos-nav-active-text)] shadow-sm' : 'text-[var(--ipos-nav-idle-text)] hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon size={19} />
                {tab.id === 'pengaturan' && pendingUsers.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-[var(--ipos-accent)] ring-2 ring-[var(--ipos-bg-panel)]" />
                )}
                {tab.id === 'penjualan' && pendingOrderCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-[var(--ipos-accent)] ring-2 ring-[var(--ipos-bg-panel)]" />
                )}
              </button>
            );
          })}
        </nav>
        {/* Tombol Toggle Tema Gelap / Terang */}
        <button
          onClick={toggleTheme}
          title={isDark ? 'Beralih ke Tema Terang (Monstera)' : 'Beralih ke Tema Gelap (Nocturne)'}
          aria-label="Toggle tema gelap/terang"
          className="w-11 h-11 rounded-full flex items-center justify-center text-[var(--ipos-nav-idle-text)] hover:bg-white/10 hover:text-white transition-colors"
        >
          {isDark ? <Sun size={19} className="text-[var(--ipos-accent)]" /> : <Moon size={19} />}
        </button>
        <button onClick={logout} title="Keluar akun" aria-label="Keluar akun" className="w-11 h-11 rounded-full flex items-center justify-center text-[var(--ipos-nav-idle-text)] hover:bg-white/10 hover:text-white transition-colors">
          <LogOut size={18} />
        </button>
        <div className="w-11 h-11 rounded-full bg-[var(--ipos-logo-bg)] text-[var(--ipos-logo-text)] text-xs font-bold flex items-center justify-center ring-2 ring-[var(--ipos-border)] transition-colors">
          {initialsOf(currentUser?.name)}
        </div>
      </aside>

      {/* Kanvas utama */}
      <main className="flex-1 min-w-0 rounded-[30px] bg-[var(--ipos-bg-canvas)] flex flex-col overflow-hidden transition-colors">
        <div className="flex items-center justify-between px-8 pt-6">
          <div className="flex items-center gap-3">
            <span className="text-[13px] text-[var(--ipos-text-muted)]">{formatDateIndo(new Date(), true, true)}</span>
            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
              isAdmin
                ? 'bg-[var(--ipos-bg-panel)] text-[var(--ipos-accent)] border border-[var(--ipos-accent)]/40'
                : 'bg-[var(--ipos-bg-panel)] text-[var(--pastel-lavender)] border border-[var(--pastel-lavender)]/30'
            }`}>
              {isAdmin ? '👑 Mode: ADMINISTRATOR' : '💳 Mode: KASIR POS'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-2 bg-[var(--ipos-bg-card)] border border-[var(--ipos-border)] text-[var(--ipos-text)] rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors">
              {isOnline ? <Wifi size={13} className="text-[#3d5e28]" /> : <WifiOff size={13} className="text-[#B04A33]" />}
              {isOnline ? 'Wi-Fi Direct aktif' : 'Offline standalone'}
            </span>
            <button onClick={() => setIsShiftModalOpen(true)} className="bg-[var(--ipos-btn-primary-bg)] text-[var(--ipos-btn-primary-text)] rounded-full px-4 py-1.5 text-xs font-medium hover:bg-[var(--ipos-btn-primary-hover)] transition-colors">
              Tutup shift
            </button>
          </div>
        </div>
        <h1 className="px-8 mt-3 mb-5 text-[38px] leading-[1.04] tracking-[-0.025em] font-medium text-[var(--ipos-text)]">
          {current.headline[0]}<br />{current.headline[1]}
        </h1>
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">{renderActiveTabContent()}</div>
      </main>

      {/* Panel kanan: profil, perangkat, komposisi akun, approval cepat */}
      <aside className="hidden min-[1400px]:flex w-[300px] shrink-0 flex-col gap-3 rounded-[30px] bg-[var(--ipos-bg-panel)] p-5 overflow-y-auto transition-colors">
        <div className="flex items-center justify-between text-[var(--ipos-text-on-panel)]">
          <span className="relative">
            <Bell size={19} />
            {pendingUsers.length > 0 && <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[var(--ipos-accent)] ring-2 ring-[var(--ipos-bg-panel)]" />}
          </span>
          {isAdmin && (
            <button onClick={() => setActiveTab('pengaturan')} title="Pengaturan" aria-label="Pengaturan" className="hover:text-white transition-colors"><Settings size={19} /></button>
          )}
        </div>
        <div className="text-center">
          <div className="mx-auto w-20 h-20 rounded-full bg-[var(--ipos-bg-main)] text-[var(--ipos-accent)] text-2xl font-bold flex items-center justify-center ring-4 ring-[var(--ipos-border)] transition-colors">
            {initialsOf(currentUser?.name)}
          </div>
          <div className="mt-3 text-lg font-medium leading-tight text-white">{currentUser?.name}</div>
          <div className="text-xs text-[var(--ipos-text-on-panel)]/80">{ROLE_LABEL[currentUser?.role] || 'Pengguna'} · {APP_CONFIG.STORE_NAME}</div>
        </div>

        <div className="bg-[var(--ipos-bg-card)] text-[var(--ipos-text)] rounded-2xl p-3 flex items-center justify-between transition-colors">
          <span className="flex items-center gap-2 text-[13px] font-medium"><Wifi size={15} className="text-[#3d5e28]" />{connectedPeers?.length || 0} perangkat terhubung</span>
          <span className="flex -space-x-2">
            {(connectedPeers || []).slice(0, 3).map((p) => (
              <span key={p.id} title={p.name} className="w-7 h-7 rounded-full bg-[var(--ipos-accent)] text-[var(--ipos-btn-primary-text)] ring-2 ring-[var(--ipos-bg-card)] text-[10px] font-medium flex items-center justify-center">{initialsOf(p.name.replace('HP Salesman ', ''))}</span>
            ))}
          </span>
        </div>

        <div className="bg-[var(--ipos-bg-card)] text-[var(--ipos-text)] rounded-3xl p-4 transition-colors">
          <div className="flex items-baseline justify-between mb-3">
            <span className="text-[13px] font-medium">Komposisi akun</span>
            <span className="text-xs text-[var(--ipos-text-muted)]">{users.length} akun</span>
          </div>
          <div className="flex h-3.5 rounded-full overflow-hidden gap-0.5">
            {segments.filter((s) => s.n > 0).map((s) => (
              <span key={s.key} style={{ background: s.color, flexGrow: s.n }} />
            ))}
          </div>
          <ul className="mt-3 space-y-1.5">
            {segments.map((s) => (
              <li key={s.key} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full" style={{ background: s.color }} />{s.label}</span>
                <span className="font-medium">{s.n}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <div className="text-[13px] font-medium mb-2 px-1 text-white">Menunggu persetujuan</div>
          {!isAdmin ? (
            <div className="rounded-2xl bg-white/10 p-3.5 text-xs text-[var(--ipos-text-on-panel)] leading-relaxed">
              Hak persetujuan akun karyawan baru dibatasi khusus untuk Administrator (Ibu Rina).
            </div>
          ) : pendingUsers.length === 0 ? (
            <div className="rounded-2xl bg-[var(--ipos-accent-soft)] p-3.5 text-xs text-[var(--ipos-text)] font-medium leading-relaxed">Semua pendaftaran sudah ditinjau. Akun baru akan muncul di sini.</div>
          ) : (
            <div className="space-y-2">
              {pendingUsers.map((u) => (
                <div key={u.id} className="rounded-2xl bg-[var(--ipos-bg-card)] border border-[var(--ipos-border)] p-3 flex items-center gap-2 text-[var(--ipos-text)] transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-bold truncate text-[var(--ipos-text)]">{u.name}</div>
                    <div className="text-[11px] text-[var(--ipos-text-muted)]">{ROLE_LABEL[u.role]} · @{u.username}</div>
                  </div>
                  <button onClick={() => rejectUser(u.id)} title="Tolak" aria-label={`Tolak ${u.name}`} className="w-8 h-8 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 hover:bg-rose-500/25 flex items-center justify-center cursor-pointer"><X size={14} /></button>
                  <button onClick={() => approveUser(u.id)} title="Setujui" aria-label={`Setujui ${u.name}`} className="w-8 h-8 rounded-full bg-[var(--ipos-btn-primary-bg)] text-[var(--ipos-btn-primary-text)] flex items-center justify-center cursor-pointer"><Check size={14} /></button>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>

      <ShiftCloseModal
        isOpen={isShiftModalOpen}
        onClose={() => setIsShiftModalOpen(false)}
        onConfirmCloseShift={(data) => console.log('Shift ditutup:', data)}
      />
      <UserApprovalModal isOpen={isApprovalModalOpen} onClose={() => setIsApprovalModalOpen(false)} />
    </div>
  );
};
