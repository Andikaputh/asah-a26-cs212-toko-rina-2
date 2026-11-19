/**
 * LoginView.jsx
 * Layar login kasir & admin POS Toko Rina 2 bergaya iPOS 5.
 */

import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { APP_CONFIG, ROLES } from '../../config/appConstants';
import { Lock, User, ArrowRight, ShieldAlert, KeyRound, Smartphone, ShoppingCart, ShieldCheck } from 'lucide-react';

export const LoginView = ({ onSwitchToRegister }) => {
  const { login } = useAuth();
  const [username, setUsername] = useState('admin');
  const [pin, setPin] = useState('1234');
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!username.trim() || !pin.trim()) {
      setErrorMessage('Username dan PIN wajib diisi!');
      return;
    }

    const result = login(username, pin);
    if (!result.success) {
      setErrorMessage(result.message);
    }
  };

  // Helper cepat untuk tim/evaluator saat demo presentasi
  const quickFill = (u, p) => {
    setUsername(u);
    setPin(p);
    setErrorMessage('');
  };

  return (
    <div className="min-h-screen bg-[#070c1b] text-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#0b1329] border border-gray-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Brand Header */}
        <div className="p-6 text-center border-b border-gray-800/80 bg-gradient-to-b from-[#0f1b3b] to-[#0b1329]">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-700 flex items-center justify-center font-black text-2xl text-white shadow-lg mb-3">
            R2
          </div>
          <h1 className="text-xl font-bold tracking-wide text-white">{APP_CONFIG.STORE_NAME}</h1>
          <p className="text-xs text-blue-300 font-medium">{APP_CONFIG.STORE_TAGLINE}</p>
          <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-900/40 border border-blue-700/50 text-[10px] text-blue-200">
            <span>Offline-First Tablet & HP System</span>
          </div>
        </div>

        {/* Form Login */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMessage && (
            <div className="p-3 rounded-lg bg-rose-950/50 border border-rose-800 text-rose-300 text-xs flex items-start gap-2">
              <ShieldAlert size={16} className="shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-gray-300 block mb-1">Username / ID Karyawan</label>
            <div className="relative flex items-center">
              <User size={16} className="absolute left-3 text-gray-500" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Masukkan username..."
                className="w-full bg-[#070c1b] border border-gray-700 rounded-lg pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-300 block mb-1">PIN Keamanan (4-6 Digit)</label>
            <div className="relative flex items-center">
              <KeyRound size={16} className="absolute left-3 text-gray-500" />
              <input
                type="password"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Contoh: 1234"
                className="w-full bg-[#070c1b] border border-gray-700 rounded-lg pl-9 pr-3 py-2 text-sm text-white tracking-widest focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm shadow-lg flex items-center justify-center gap-2 transition"
          >
            <span>Masuk ke Sistem POS</span>
            <ArrowRight size={16} />
          </button>
        </form>

        {/* Quick Demo Switcher untuk Presentasi Capstone */}
        <div className="px-6 pb-4">
          <div className="text-[11px] text-gray-400 font-medium mb-1.5 text-center">Akun Cepat (Mode Demo / Evaluasi):</div>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => quickFill('admin', '1234')}
              className="px-2 py-1.5 rounded bg-gray-900 border border-gray-800 hover:border-red-500 text-[10px] text-gray-300 flex items-center justify-center gap-1"
            >
              <ShieldCheck size={12} className="text-red-400" /> Admin
            </button>
            <button
              type="button"
              onClick={() => quickFill('budi', '1111')}
              className="px-2 py-1.5 rounded bg-gray-900 border border-gray-800 hover:border-blue-500 text-[10px] text-gray-300 flex items-center justify-center gap-1"
            >
              <ShoppingCart size={12} className="text-blue-400" /> Kasir
            </button>
            <button
              type="button"
              onClick={() => quickFill('doni', '2222')}
              className="px-2 py-1.5 rounded bg-gray-900 border border-gray-800 hover:border-emerald-500 text-[10px] text-gray-300 flex items-center justify-center gap-1"
            >
              <Smartphone size={12} className="text-emerald-400" /> Pencatat
            </button>
          </div>
        </div>

        {/* Footer Link Register */}
        <div className="p-4 bg-[#070c1b] border-t border-gray-800/80 text-center text-xs text-gray-400">
          Belum punya akun kasir/sales?{' '}
          <button
            type="button"
            onClick={onSwitchToRegister}
            className="text-blue-400 hover:underline font-semibold"
          >
            Daftar Karyawan Baru
          </button>
        </div>
      </div>
    </div>
  );
};
