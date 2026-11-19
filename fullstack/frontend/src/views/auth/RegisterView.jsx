/**
 * RegisterView.jsx
 * Form registrasi karyawan baru yang otomatis berstatus PENDING hingga disetujui Admin.
 */

import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { ROLES } from '../../config/appConstants';
import { UserPlus, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';

export const RegisterView = ({ onSwitchToLogin }) => {
  const { register } = useAuth();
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
    <div className="min-h-screen bg-[#070c1b] text-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#0b1329] border border-gray-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-gray-800/80 bg-gradient-to-b from-[#0f1b3b] to-[#0b1329]">
          <button
            onClick={onSwitchToLogin}
            className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white mb-3"
          >
            <ArrowLeft size={14} /> Kembali ke Login
          </button>
          <div className="flex items-center gap-2">
            <UserPlus className="text-blue-400" size={22} />
            <h1 className="text-lg font-bold text-white">Registrasi Karyawan Baru</h1>
          </div>
          <p className="text-xs text-gray-400 mt-1">
            Akun yang didaftarkan akan berstatus <span className="text-amber-400 font-semibold">PENDING</span> dan memerlukan persetujuan Admin/Ibu Rina.
          </p>
        </div>

        {/* Form Register */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {successMessage && (
            <div className="p-3 rounded-lg bg-emerald-950/50 border border-emerald-800 text-emerald-300 text-xs flex items-start gap-2">
              <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
              <span>{successMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="p-3 rounded-lg bg-rose-950/50 border border-rose-800 text-rose-300 text-xs flex items-start gap-2">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-gray-300 block mb-1">Nama Lengkap Karyawan</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Doni Saputra"
              className="w-full bg-[#070c1b] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-300 block mb-1">Username Unik</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Contoh: doni_sales"
              className="w-full bg-[#070c1b] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-300 block mb-1">PIN Masuk (4-6 Digit Angka)</label>
            <input
              type="password"
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Contoh: 2222"
              className="w-full bg-[#070c1b] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white tracking-widest focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-300 block mb-1">Peran / Tugas (Role)</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full bg-[#070c1b] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
            >
              <option value={ROLES.KASIR}>Kasir Toko (Tablet POS Kasir)</option>
              <option value={ROLES.PENCATAT}>Pencatat / Salesman (Smartphone HP)</option>
            </select>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm shadow-lg transition"
          >
            Kirim Pendaftaran
          </button>
        </form>
      </div>
    </div>
  );
};
