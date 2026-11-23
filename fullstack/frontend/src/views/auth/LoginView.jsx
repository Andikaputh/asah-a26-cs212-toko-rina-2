/**
 * LoginView.jsx
 * Layar login kasir & admin POS Toko Rina 2 bergaya editorial bento terang.
 */

import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { APP_CONFIG, ROLES } from '../../config/appConstants';
import { User, ArrowRight, ShieldAlert, KeyRound, Smartphone, ShoppingCart, ShieldCheck, Sun, Moon } from 'lucide-react';

export const LoginView = ({ onSwitchToRegister }) => {
  const { login } = useAuth();
  const { isDark, toggleTheme } = useTheme();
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

  const DEMO_ACCOUNTS = [
    {
      u: 'admin',
      p: '1234',
      name: 'Ibu Rina',
      role: 'Admin',
      sub: 'Akses penuh ke 7 tab',
      icon: ShieldCheck,
      light: {
        bg: '#fef8ea',
        border: '#ecd499',
        badgeBg: '#ffffff',
        badgeText: '#854d0e',
        nameText: '#451a03',
        subText: '#78350f',
      },
      dark: {
        bg: '#2d2516',
        border: '#926014',
        badgeBg: '#473617',
        badgeText: '#fde047',
        nameText: '#fef08a',
        subText: '#fde68a',
      },
    },
    {
      u: 'budi',
      p: '1111',
      name: 'Budi Santoso',
      role: 'Kasir',
      sub: 'Tablet kasir POS',
      icon: ShoppingCart,
      light: {
        bg: '#f3f1fb',
        border: '#d6d1f7',
        badgeBg: '#ffffff',
        badgeText: '#5b21b6',
        nameText: '#2e1065',
        subText: '#5b21b6',
      },
      dark: {
        bg: '#211e33',
        border: '#6b58a6',
        badgeBg: '#362f59',
        badgeText: '#c4b5fd',
        nameText: '#e9d5ff',
        subText: '#ddd6fe',
      },
    },
    {
      u: 'doni',
      p: '2222',
      name: 'Doni Saputra',
      role: 'Pencatat',
      sub: 'HP salesman',
      icon: Smartphone,
      light: {
        bg: '#f0f9ed',
        border: '#c7eab8',
        badgeBg: '#ffffff',
        badgeText: '#15803d',
        nameText: '#052e16',
        subText: '#166534',
      },
      dark: {
        bg: '#17291d',
        border: '#2e6b3f',
        badgeBg: '#234a30',
        badgeText: '#86efac',
        nameText: '#bbf7d0',
        subText: '#86efac',
      },
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--ipos-bg-main)] text-[var(--ipos-text)] flex items-center justify-center p-4 transition-colors duration-200">
      <div className="w-full max-w-5xl rounded-[36px] bg-[var(--ipos-bg-canvas)] p-6 md:p-10 grid md:grid-cols-[1.25fr_1fr] gap-8 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.35)] transition-colors">
        {/* Kiri: headline + akun cepat */}
        <div className="flex flex-col">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[var(--ipos-logo-bg)] text-[var(--ipos-logo-text)] font-black flex items-center justify-center transition-colors">R2</div>
              <div className="leading-tight">
                <div className="font-medium text-[var(--ipos-text)]">{APP_CONFIG.STORE_NAME}</div>
                <div className="text-xs text-[var(--ipos-text-muted)]">{APP_CONFIG.STORE_TAGLINE}</div>
              </div>
            </div>
            {/* Tombol Toggle Tema Gelap / Terang */}
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'Ganti ke Mode Terang (Monstera)' : 'Ganti ke Mode Gelap (Nocturne)'}
              aria-label="Toggle tema gelap/terang"
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--ipos-bg-card)] border border-[var(--ipos-border)] text-xs font-semibold text-[var(--ipos-text)] hover:opacity-85 shadow-sm transition cursor-pointer"
            >
              {isDark ? <Sun size={15} className="text-[var(--ipos-accent)]" /> : <Moon size={15} />}
              <span>{isDark ? 'Gelap' : 'Terang'}</span>
            </button>
          </div>
          <h1 className="text-[44px] md:text-[56px] leading-[1.02] tracking-[-0.03em] font-medium text-[var(--ipos-text)]">
            Masuk dan mulai<br />melayani toko.
          </h1>
          <p className="mt-4 text-[15px] text-[var(--ipos-text-muted)] max-w-sm">Kasir dan pencatat tetap bekerja tanpa internet. Pesanan berpindah lewat Wi-Fi Direct.</p>

          <div className="mt-auto pt-8">
            <div className="text-[13px] font-medium text-[var(--ipos-text-muted)] mb-2.5">Akun cepat untuk demo</div>
            <div className="grid grid-cols-3 gap-3">
              {DEMO_ACCOUNTS.map((acc) => {
                const Icon = acc.icon;
                const picked = username === acc.u;
                const sc = isDark ? acc.dark : acc.light;
                return (
                  <button
                    key={acc.u}
                    type="button"
                    onClick={() => quickFill(acc.u, acc.p)}
                    style={{
                      backgroundColor: sc.bg,
                      borderColor: picked ? (isDark ? '#f0bc43' : '#2d4a3e') : sc.border,
                    }}
                    className={`rounded-3xl p-3.5 text-left min-h-[132px] flex flex-col justify-between transition border-2 shadow-xs focus:outline-none focus-visible:ring-2 cursor-pointer ${
                      picked ? 'ring-2 ring-[var(--ipos-accent)] shadow-md scale-[1.02]' : 'hover:opacity-95'
                    }`}
                  >
                    <span
                      style={{ backgroundColor: sc.badgeBg, color: sc.badgeText }}
                      className="inline-flex items-center gap-1.5 self-start rounded-xl px-2.5 py-1 text-[11px] font-bold shadow-xs transition-colors"
                    >
                      <Icon size={13} style={{ color: sc.badgeText }} />
                      <span style={{ color: sc.badgeText }}>{acc.role}</span>
                    </span>
                    <div>
                      <span
                        style={{ color: sc.nameText }}
                        className="block text-[15px] font-bold leading-tight"
                      >
                        {acc.name}
                      </span>
                      <span
                        style={{ color: sc.subText }}
                        className="block text-[11px] font-semibold mt-1 leading-snug"
                      >
                        {acc.sub}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Kanan: form */}
        <form onSubmit={handleSubmit} className="rounded-[30px] bg-[var(--ipos-bg-input)] border border-[var(--ipos-border)] p-6 flex flex-col gap-4 self-center transition-colors">
          <div className="text-xl font-medium leading-tight text-[var(--ipos-text)]">Selamat datang kembali</div>
          {errorMessage && (
            <div role="alert" className="p-3 rounded-2xl bg-[var(--pastel-rose)] text-[#6F2E22] text-xs flex items-start gap-2">
              <ShieldAlert size={16} className="shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}
          <label className="block">
            <span className="text-xs font-medium text-[var(--ipos-text-muted)] block mb-1.5">Username atau ID karyawan</span>
            <span className="relative flex items-center">
              <User size={16} className="absolute left-4 text-[var(--ipos-text-muted)]" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Masukkan username"
                className="w-full bg-[var(--ipos-bg-card)] border border-[var(--ipos-border)] text-[var(--ipos-text)] rounded-full pl-11 pr-4 py-3 text-sm placeholder-[var(--ipos-text-muted)] focus:outline-none focus:border-[var(--ipos-accent)] focus:ring-4 focus:ring-[var(--ipos-accent)]/30 transition-colors"
              />
            </span>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[var(--ipos-text-muted)] block mb-1.5">PIN keamanan (4 sampai 6 digit)</span>
            <span className="relative flex items-center">
              <KeyRound size={16} className="absolute left-4 text-[var(--ipos-text-muted)]" />
              <input
                type="password"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Contoh: 1234"
                className="w-full bg-[var(--ipos-bg-card)] border border-[var(--ipos-border)] text-[var(--ipos-text)] rounded-full pl-11 pr-4 py-3 text-sm tracking-widest placeholder-[var(--ipos-text-muted)] focus:outline-none focus:border-[var(--ipos-accent)] focus:ring-4 focus:ring-[var(--ipos-accent)]/30 transition-colors"
              />
            </span>
          </label>
          <button type="submit" className="w-full py-3.5 rounded-full bg-[var(--ipos-btn-primary-bg)] hover:bg-[var(--ipos-btn-primary-hover)] text-[var(--ipos-btn-primary-text)] font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer">
            Masuk ke sistem POS <ArrowRight size={16} />
          </button>
          <div className="text-center text-xs text-[var(--ipos-text-muted)]">
            Belum punya akun?{' '}
            <button type="button" onClick={onSwitchToRegister} className="text-[var(--ipos-text)] font-semibold underline underline-offset-2 hover:opacity-80">Daftar sebagai karyawan baru</button>
          </div>
        </form>
      </div>
    </div>
  );
};
