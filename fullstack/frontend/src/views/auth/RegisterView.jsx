/**
 * RegisterView.jsx
 * Form registrasi karyawan baru yang otomatis berstatus PENDING hingga disetujui Admin.
 */

import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { ROLES } from '../../config/appConstants';
import { UserPlus, ArrowLeft, CheckCircle2, AlertCircle, Sun, Moon } from 'lucide-react';

export const RegisterView = ({ onSwitchToLogin }) => {
  const { register } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [role, setRole] = useState(ROLES.KASIR);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!name.trim() || !username.trim() || !pin.trim()) {
      setErrorMessage('Semua bidang wajib diisi!');
      return;
    }

    if (pin.length < 4) {
      setErrorMessage('PIN minimal 4 digit angka.');
      return;
    }

    const result = register({ name, username, pin, role });
    if (result.success) {
      setSuccessMessage(result.message);
      setName('');
      setUsername('');
      setPin('');
    } else {
      setErrorMessage(result.message);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--ipos-bg-main)] text-[var(--ipos-text)] flex items-center justify-center p-4 transition-colors duration-200">
      <div className="w-full max-w-md bg-[var(--ipos-bg-canvas)] border border-[var(--ipos-border)] rounded-[32px] shadow-[0_30px_80px_-30px_rgba(0,0,0,0.35)] overflow-hidden transition-colors">
        {/* Header */}
        <div className="p-6 border-b border-[var(--ipos-border)] bg-[var(--ipos-bg-input)] transition-colors">
          <div className="flex items-center justify-between mb-3">
            <button
              onClick={onSwitchToLogin}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--ipos-text-muted)] hover:text-[var(--ipos-text)] cursor-pointer"
            >
              <ArrowLeft size={14} /> Kembali ke Login
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'Mode Terang' : 'Mode Gelap'}
              aria-label="Toggle tema gelap/terang"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--ipos-bg-card)] border border-[var(--ipos-border)] text-xs text-[var(--ipos-text)] hover:opacity-85 transition cursor-pointer"
            >
              {isDark ? <Sun size={13} className="text-[var(--ipos-accent)]" /> : <Moon size={13} />}
              <span>{isDark ? 'Gelap' : 'Terang'}</span>
            </button>
          </div>
          <div className="flex items-center gap-2">
            <UserPlus className="text-[var(--ipos-accent)]" size={22} />
            <h1 className="text-lg font-bold text-[var(--ipos-text)]">Registrasi Karyawan Baru</h1>
          </div>
          <p className="text-xs text-[var(--ipos-text-muted)] mt-1">
            Akun yang didaftarkan akan berstatus <span className="text-[var(--ipos-accent)] font-semibold">PENDING</span> dan memerlukan persetujuan Admin/Ibu Rina.
          </p>
        </div>

        {/* Form Register */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {successMessage && (
            <div className="p-3 rounded-xl bg-[var(--pastel-mint)]/30 border border-[var(--pastel-mint)] text-[var(--ipos-text)] text-xs flex items-start gap-2">
              <CheckCircle2 size={16} className="shrink-0 mt-0.5 text-emerald-500" />
              <span>{successMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="p-3 rounded-xl bg-[var(--pastel-rose)]/40 border border-[var(--pastel-rose)] text-[#BC4529] text-xs flex items-start gap-2">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-[var(--ipos-text)] block mb-1">Nama Lengkap Karyawan</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Doni Saputra"
              className="w-full bg-[var(--ipos-bg-card)] border border-[var(--ipos-border)] text-[var(--ipos-text)] rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[var(--ipos-accent)] transition-colors"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[var(--ipos-text)] block mb-1">Username Unik</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Contoh: doni_sales"
              className="w-full bg-[var(--ipos-bg-card)] border border-[var(--ipos-border)] text-[var(--ipos-text)] rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[var(--ipos-accent)] transition-colors"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[var(--ipos-text)] block mb-1">PIN Masuk (4-6 Digit Angka)</label>
            <input
              type="password"
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Contoh: 2222"
              className="w-full bg-[var(--ipos-bg-card)] border border-[var(--ipos-border)] text-[var(--ipos-text)] rounded-xl px-3 py-2 text-sm tracking-widest focus:outline-none focus:border-[var(--ipos-accent)] transition-colors"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[var(--ipos-text)] block mb-1">Peran / Tugas (Role)</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full bg-[var(--ipos-bg-card)] border border-[var(--ipos-border)] text-[var(--ipos-text)] rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[var(--ipos-accent)] transition-colors"
            >
              <option value={ROLES.KASIR}>Kasir Toko (Tablet POS Kasir)</option>
              <option value={ROLES.PENCATAT}>Pencatat / Salesman (Smartphone HP)</option>
            </select>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[var(--ipos-btn-primary-bg)] hover:bg-[var(--ipos-btn-primary-hover)] text-[var(--ipos-btn-primary-text)] font-semibold text-sm shadow transition cursor-pointer"
          >
            Kirim Pendaftaran
          </button>
        </form>
      </div>
    </div>
  );
};
