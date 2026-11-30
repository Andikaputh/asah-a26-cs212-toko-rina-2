/**
 * HeaderBar.jsx
 * Bar atas layar kasir F-POS26 Toko Rina 2: pil krem dengan status sinkronisasi dan akun.
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useSync } from '../../contexts/SyncContext';
import { useTheme } from '../../contexts/ThemeContext';
import { formatDateIndo } from '../../utils/dateFormatter';
import { APP_CONFIG } from '../../config/appConstants';
import { Wifi, WifiOff, LogOut, Sun, Moon } from 'lucide-react';

export const HeaderBar = ({ onOpenShiftModal }) => {
  const { currentUser, logout, isAdmin, isKasir } = useAuth();
  const { syncStatus, pendingOrderCount } = useSync();
  const { isDark, toggleTheme } = useTheme();
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const roleLabel = isAdmin ? 'Admin' : isKasir ? 'Kasir' : 'Pencatat';
  const initials = (currentUser?.name || 'K').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const isOnline = syncStatus === 'LISTENING' || syncStatus === 'CONNECTED';

  return (
    <header className="h-16 shrink-0 rounded-[26px] bg-[var(--ipos-bg-canvas)] flex items-center justify-between pl-3 pr-4 select-none transition-colors border border-[var(--ipos-border)]/50">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-[var(--ipos-logo-bg)] text-[var(--ipos-logo-text)] font-black text-sm flex items-center justify-center transition-colors">R2</div>
        <div>
          <div className="text-[15px] font-medium leading-tight text-[var(--ipos-text)]">{APP_CONFIG.STORE_NAME}</div>
          <div className="text-[11px] text-[var(--ipos-text-muted)] leading-tight">{APP_CONFIG.STORE_TAGLINE}</div>
        </div>
      </div>

      <div className="hidden md:block text-[13px] text-[var(--ipos-text-muted)]">{formatDateIndo(currentTime, true, true)}</div>

      <div className="flex items-center gap-2">
        {/* Toggle Gelap / Terang */}
        <button
          onClick={toggleTheme}
          title={isDark ? 'Mode Terang' : 'Mode Gelap'}
          aria-label="Toggle tema gelap/terang"
          className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--ipos-text)] hover:bg-[var(--ipos-bg-input)] transition cursor-pointer"
        >
          {isDark ? <Sun size={17} className="text-[var(--ipos-accent)]" /> : <Moon size={17} />}
        </button>

        <span className="flex items-center gap-2 bg-[var(--ipos-bg-card)] border border-[var(--ipos-border)] text-[var(--ipos-text)] rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors">
          {isOnline ? <Wifi size={13} className="text-[#3d5e28]" /> : <WifiOff size={13} className="text-[#B04A33]" />}
          <span className="hidden sm:inline">{isOnline ? 'Wi-Fi Direct aktif' : 'Offline standalone'}</span>
          {pendingOrderCount > 0 && (
            <span className="bg-[var(--ipos-accent)] text-[var(--ipos-btn-primary-text)] text-[10px] font-bold min-w-[18px] text-center px-1.5 rounded-full">{pendingOrderCount}</span>
          )}
        </span>
        {onOpenShiftModal && (
          <button onClick={onOpenShiftModal} className="bg-[var(--ipos-btn-primary-bg)] text-[var(--ipos-btn-primary-text)] rounded-full px-4 py-1.5 text-xs font-medium hover:bg-[var(--ipos-btn-primary-hover)] transition-colors">Tutup shift</button>
        )}
        <div className="flex items-center gap-2 bg-[var(--ipos-bg-panel)] rounded-full pl-1 pr-3 py-1 text-white transition-colors">
          <span className="w-8 h-8 rounded-full bg-[var(--ipos-logo-bg)] text-[var(--ipos-logo-text)] text-[11px] font-bold flex items-center justify-center">{initials}</span>
          <span className="hidden sm:block leading-tight">
            <span className="block text-xs font-medium text-white">{currentUser?.name || 'Kasir'}</span>
            <span className="block text-[10px] text-[var(--ipos-text-on-panel)]">{roleLabel}</span>
          </span>
        </div>
        <button onClick={logout} title="Keluar akun" aria-label="Keluar akun" className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--ipos-text-muted)] hover:bg-[var(--ipos-bg-input)] transition cursor-pointer">
          <LogOut size={16} />
        </button>
      </div>
    </header>
  );
};
