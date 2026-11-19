/**
 * HeaderBar.jsx
 * Bar atas aplikasi kasir & dashboard iPOS 5 Toko Rina 2.
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useSync } from '../../contexts/SyncContext';
import { formatDateIndo } from '../../utils/dateFormatter';
import { APP_CONFIG, ROLES } from '../../config/appConstants';
import { Wifi, WifiOff, User, LogOut, ShieldCheck, ShoppingCart, Smartphone } from 'lucide-react';

export const HeaderBar = ({ onOpenShiftModal }) => {
  const { currentUser, logout, isAdmin, isKasir, isPencatat } = useAuth();
  const { syncStatus, pendingOrderCount } = useSync();
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const getRoleBadge = () => {
    if (isAdmin) {
      return (
        <span className="flex items-center gap-1 bg-red-600/30 text-red-400 border border-red-500/40 text-xs px-2 py-0.5 rounded font-medium">
          <ShieldCheck size={13} /> Admin
        </span>
      );
    }
    if (isKasir) {
      return (
        <span className="flex items-center gap-1 bg-blue-600/30 text-blue-400 border border-blue-500/40 text-xs px-2 py-0.5 rounded font-medium">
          <ShoppingCart size={13} /> Kasir
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1 bg-emerald-600/30 text-emerald-400 border border-emerald-500/40 text-xs px-2 py-0.5 rounded font-medium">
        <Smartphone size={13} /> Pencatat
      </span>
    );
  };

  return (
    <header className="h-14 bg-[#0b1329] text-white border-b border-gray-800 flex items-center justify-between px-4 select-none shrink-0">
      {/* Brand & Toko */}
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded bg-gradient-to-br from-blue-600 to-indigo-800 flex items-center justify-center font-bold text-white shadow">
          R2
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm tracking-wide text-gray-100">{APP_CONFIG.STORE_NAME}</span>
            <span className="text-[10px] bg-gray-800 text-gray-400 px-1.5 py-0.5 rounded font-mono">v{APP_CONFIG.APP_VERSION}</span>
          </div>
          <p className="text-[11px] text-gray-400 leading-none">{APP_CONFIG.STORE_TAGLINE}</p>
        </div>
      </div>

      {/* Tengah: Tanggal & Waktu Live */}
      <div className="hidden md:flex items-center gap-3 text-xs text-gray-300 bg-gray-900/60 border border-gray-800 px-3 py-1 rounded-full">
        <span>{formatDateIndo(currentTime, true, true)}</span>
      </div>

      {/* Kanan: Sync Status, User Info, Shift & Logout */}
      <div className="flex items-center gap-3">
        {/* Status Wi-Fi Direct */}
        <div className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded bg-gray-900/80 border border-gray-800 text-gray-300">
          {syncStatus === 'LISTENING' || syncStatus === 'CONNECTED' ? (
            <>
              <Wifi size={14} className="text-emerald-400" />
              <span className="text-[11px] hidden sm:inline text-emerald-400">Wi-Fi Direct Aktif</span>
            </>
          ) : (
            <>
              <WifiOff size={14} className="text-rose-400" />
              <span className="text-[11px] hidden sm:inline text-rose-400">Offline Standalone</span>
            </>
          )}
          {pendingOrderCount > 0 && (
            <span className="ml-1 bg-amber-500 text-black text-[10px] font-bold px-1.5 py-0.2 rounded-full">
              {pendingOrderCount}
            </span>
          )}
        </div>

        {/* User Info & Role */}
        <div className="flex items-center gap-2 border-l border-gray-800 pl-3">
          <div className="text-right hidden sm:block">
            <div className="text-xs font-medium text-gray-200">{currentUser?.name || 'Kasir'}</div>
            <div className="flex justify-end">{getRoleBadge()}</div>
          </div>

          {/* Tombol Tutup Shift Kasir (jika fungsi ada) */}
          {onOpenShiftModal && (
            <button
              onClick={onOpenShiftModal}
              title="Tutup Shift Kasir"
              className="text-xs bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/30 px-2 py-1 rounded transition"
            >
              Tutup Shift
            </button>
          )}

          {/* Tombol Logout */}
          <button
            onClick={logout}
            title="Keluar Akun"
            className="p-1.5 rounded hover:bg-red-900/30 text-gray-400 hover:text-red-300 border border-transparent hover:border-red-800/50 transition"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </header>
  );
};
