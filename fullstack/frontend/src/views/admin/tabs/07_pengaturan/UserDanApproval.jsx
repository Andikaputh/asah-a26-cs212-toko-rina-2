/**
 * UserDanApproval.jsx
 * Data User & Hak Akses — F-POS26 Security
 * Inner tabs:
 *   1. Daftar Akun Pengguna
 *   2. Matrix Hak Akses Kelompok (Role Matrix)
 * Plus: Approval Gateway, Tambah User Kasir Baru, Ganti PIN Admin.
 */

import React, { useState, useCallback } from 'react';
import { useAuth } from '../../../../contexts/AuthContext';
import { formatDateIndo } from '../../../../utils/dateFormatter';
import {
  ShieldCheck, ShoppingCart, Smartphone, Clock, Users,
  Check, X, Plus, KeyRound, Save, ChevronDown,
} from 'lucide-react';

/* ── Palet Warna Utama ─────────────────── */
const C = {
  navy:  'var(--ipos-btn-primary-bg)',
  slate: 'var(--ipos-bg-panel)',
  sage:  'var(--ipos-accent)',
  lime:  'var(--ipos-accent-soft)',
  bg:    'var(--ipos-bg-canvas)',
};

/* ── Role / Status config ──────────────── */
const ROLE_CFG = {
  admin:    { label: 'Admin',    bg: 'var(--pastel-peach)', icon: ShieldCheck },
  kasir:    { label: 'Kasir',    bg: 'var(--pastel-lavender)', icon: ShoppingCart },
  pencatat: { label: 'Pencatat', bg: 'var(--pastel-mint)', icon: Smartphone },
};
const STATUS_CFG = {
  active:  { label: 'Aktif',    dot: '#3d6c2a' },
  pending: { label: 'Menunggu', dot: '#B4A43A' },
  blocked: { label: 'Diblokir', dot: '#B04A33' },
};
const initialsOf = (name = '') =>
  name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

/* ── Default matrix per role ───────────── */
const MATRIX_DEFAULTS = {
  kasir: {
    'mat-m-lihat': false, 'mat-m-tambah': false, 'mat-m-edit': false, 'mat-m-hapus': false, 'mat-m-kontak': false,
    'mat-b-lihat': false, 'mat-b-input': false, 'mat-b-hutang': false, 'mat-b-retur': false,
    'mat-p-buka': true, 'mat-p-harga': false, 'mat-p-diskon': true, 'mat-p-void': false, 'mat-p-reprint': true, 'mat-p-drawer': false,
    'mat-s-pecah': false, 'mat-s-opname': true, 'mat-s-posting': false, 'mat-s-koreksi': false,
  },
  sales: {
    'mat-m-lihat': true, 'mat-m-tambah': false, 'mat-m-edit': false, 'mat-m-hapus': false, 'mat-m-kontak': false,
    'mat-b-lihat': false, 'mat-b-input': false, 'mat-b-hutang': false, 'mat-b-retur': false,
    'mat-p-buka': true, 'mat-p-harga': false, 'mat-p-diskon': false, 'mat-p-void': false, 'mat-p-reprint': false, 'mat-p-drawer': false,
    'mat-s-pecah': false, 'mat-s-opname': false, 'mat-s-posting': false, 'mat-s-koreksi': false,
  },
  admin: {
    'mat-m-lihat': true, 'mat-m-tambah': true, 'mat-m-edit': true, 'mat-m-hapus': true, 'mat-m-kontak': true,
    'mat-b-lihat': true, 'mat-b-input': true, 'mat-b-hutang': true, 'mat-b-retur': true,
    'mat-p-buka': true, 'mat-p-harga': true, 'mat-p-diskon': true, 'mat-p-void': true, 'mat-p-reprint': true, 'mat-p-drawer': true,
    'mat-s-pecah': true, 'mat-s-opname': true, 'mat-s-posting': true, 'mat-s-koreksi': true,
  },
};

/* ── Modul Matrix Definitions ──────────── */
const MODULES = [
  {
    id: 'master',
    emoji: '📦',
    num: 1,
    title: 'Modul Master Data Barang & Kontak',
    accent: '#7cb3f0',      // sky-blue accent
    badge: 'Izin Terkunci',
    items: [
      { key: 'mat-m-lihat',  label: 'Buka & Lihat Daftar Item Produk / Stok' },
      { key: 'mat-m-tambah', label: 'Tambah Item / Produk Baru (F2)' },
      { key: 'mat-m-edit',   label: 'Ubah Harga Jual & Harga Pokok (HPP)' },
      { key: 'mat-m-hapus',  label: 'Hapus Data Barang dari Database' },
      { key: 'mat-m-kontak', label: 'Kelola Data Pelanggan & Supplier' },
    ],
  },
  {
    id: 'pembelian',
    emoji: '🚚',
    num: 2,
    title: 'Modul Pembelian Kulakan & Hutang',
    accent: '#f0b27c',     // amber accent
    badge: 'Izin Terkunci',
    items: [
      { key: 'mat-b-lihat',  label: 'Buka Daftar Faktur Pembelian Supplier' },
      { key: 'mat-b-input',  label: 'Input Penerimaan Barang Baru dari Distributor' },
      { key: 'mat-b-hutang', label: 'Proses Pembayaran Hutang Supplier (Kas Keluar)' },
      { key: 'mat-b-retur',  label: 'Input Retur Pembelian ke Supplier' },
    ],
  },
  {
    id: 'penjualan',
    emoji: '🛒',
    num: 3,
    title: 'Modul Kasir & Penjualan POS',
    accent: '#7cf0a0',     // emerald accent
    badge: 'Wewenang Utama',
    badgeColor: '#3d6c2a',
    items: [
      { key: 'mat-p-buka',    label: 'Akses & Buka Layar Kasir POS', bold: true },
      { key: 'mat-p-harga',   label: 'Ubah Harga Jual Satuan secara Manual di Kasir' },
      { key: 'mat-p-diskon',  label: 'Beri Diskon / Potongan Item (Maksimal 10%)' },
      { key: 'mat-p-void',    label: 'Batalkan Transaksi / Void Nota Selesai (Wajib PIN Admin)' },
      { key: 'mat-p-reprint', label: 'Cetak Ulang Nota Pembayaran Kasir' },
      { key: 'mat-p-drawer',  label: 'Buka Laci Uang (Cash Drawer) tanpa Transaksi' },
    ],
  },
  {
    id: 'persediaan',
    emoji: '🔄',
    num: 4,
    title: 'Modul Persediaan Toko',
    accent: '#c07cf0',     // purple accent
    badge: 'Akses Audit',
    badgeColor: '#5b8ed0',
    items: [
      { key: 'mat-s-pecah',   label: 'Pecah Satuan Dus → Renceng / Pouch' },
      { key: 'mat-s-opname',  label: 'Buka & Hitung Stok Opname Fisik Rak' },
      { key: 'mat-s-posting', label: 'Posting Penyesuaian Nilai Finansial HPP (Wajib PIN Admin)' },
      { key: 'mat-s-koreksi', label: 'Koreksi Stok Bebas tanpa Berita Acara' },
    ],
  },
];

const ROLE_OPTIONS = [
  { key: 'kasir', emoji: '💳', label: 'Kasir POS (Operator Transaksi Kasir)' },
  { key: 'sales', emoji: '📱', label: 'Salesman Pencatat (HP Tablet Bon Antrean)' },
  { key: 'admin', emoji: '👑', label: 'Administrator (Superuser Pemilik Toko)' },
];

/* ================================================================ */
/*  COMPONENT                                                       */
/* ================================================================ */
export const UserDanApproval = ({ onOpenApprovalModal }) => {
  const { users, pendingUsers, approveUser, rejectUser, changeUserRole } = useAuth();

  /* -- inner tab: 'list' or 'matrix' -- */
  const [innerTab, setInnerTab] = useState('list');

  /* -- matrix state -- */
  const [matrixRole, setMatrixRole] = useState('kasir');
  const [matrixState, setMatrixState] = useState({ ...MATRIX_DEFAULTS.kasir });

  const handleRoleChange = useCallback((roleKey) => {
    setMatrixRole(roleKey);
    setMatrixState({ ...MATRIX_DEFAULTS[roleKey] });
  }, []);

  const toggleCheck = useCallback((key) => {
    setMatrixState((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const saveMatrix = useCallback(() => {
    const roleName = ROLE_OPTIONS.find((r) => r.key === matrixRole)?.label || matrixRole;
    alert(`✅ Matrix wewenang hak akses kelompok ${roleName} berhasil diperbarui!`);
  }, [matrixRole]);

  /* -- modal tambah user -- */
  const [showAddModal, setShowAddModal] = useState(false);
  const [newUser, setNewUser] = useState({ nama: '', role: 'kasir', pin: '', diskon: '10' });

  const handleAddUser = () => {
    if (!newUser.nama.trim()) {
      alert('⚠️ Silakan masukkan nama lengkap karyawan/pengguna terlebih dahulu!');
      return;
    }
    alert(`✅ User baru "${newUser.nama}" (${newUser.role}) berhasil ditambahkan!`);
    setShowAddModal(false);
    setNewUser({ nama: '', role: 'kasir', pin: '', diskon: '10' });
  };

  /* Derived */
  const accounts = users.filter((u) => u.status !== 'pending');

  return (
    <div className="space-y-5">
      {/* ══════════ Header Card ══════════ */}
      <div className="rounded-2xl border border-[var(--ipos-border)] bg-[var(--ipos-bg-card)] p-5 space-y-4 transition-colors">
        {/* Title Row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[var(--ipos-border)] pb-3">
          <div>
            <h3 className="text-base font-bold text-[var(--ipos-text)] flex items-center gap-2">
              <span>👥</span> Data Pengguna & Kelompok Akses (F-POS26 Security)
            </h3>
            <p className="text-xs text-[var(--ipos-text-muted)] mt-0.5">
              Pengaturan akun kasir, salesman, supervisor, serta matrix wewenang akses per menu sistem.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-1.5 bg-[var(--ipos-btn-primary-bg)] hover:bg-[var(--ipos-btn-primary-hover)] text-[var(--ipos-btn-primary-text)] font-bold text-xs px-3.5 py-2 rounded-xl shadow transition cursor-pointer"
            >
              <Plus size={14} /> Tambah User Kasir Baru (F2)
            </button>
            <button
              onClick={() => alert('🔐 Dialog Ganti PIN Admin (fitur prototype)')}
              className="flex items-center gap-1.5 bg-[var(--ipos-bg-input)] hover:opacity-85 text-[var(--ipos-text)] font-bold text-xs px-3.5 py-2 rounded-xl shadow transition border border-[var(--ipos-border)] cursor-pointer"
            >
              <KeyRound size={14} className="text-[var(--ipos-accent)]" /> Ganti PIN Admin
            </button>
          </div>
        </div>

        {/* Inner Tab Switcher */}
        <div className="flex border-b border-[var(--ipos-border)]">
          <button
            onClick={() => setInnerTab('list')}
            className={`px-4 py-2 text-xs font-bold border-b-2 transition cursor-pointer ${
              innerTab === 'list'
                ? 'border-[var(--ipos-accent)] text-[var(--ipos-text)]'
                : 'border-transparent text-[var(--ipos-text-muted)] hover:text-[var(--ipos-text)]'
            }`}
          >
            📋 Daftar Akun Pengguna ({accounts.length} Akun)
          </button>
          <button
            onClick={() => setInnerTab('matrix')}
            className={`px-4 py-2 text-xs font-bold border-b-2 transition cursor-pointer ${
              innerTab === 'matrix'
                ? 'border-[var(--ipos-accent)] text-[var(--ipos-text)]'
                : 'border-transparent text-[var(--ipos-text-muted)] hover:text-[var(--ipos-text)]'
            }`}
          >
            🔐 Matrix Hak Akses Kelompok (Role Matrix)
          </button>
        </div>

        {/* ── INNER TAB: Daftar Akun ── */}
        {innerTab === 'list' && (
          <div className="space-y-4">
            {/* Tabel user aktif */}
            <div className="overflow-x-auto border border-[#e2ebdd] rounded-xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#f0f4ec] text-[#627087] uppercase font-semibold text-[11px]">
                    <th className="p-3 text-center">#</th>
                    <th className="p-3">Kode</th>
                    <th className="p-3">Nama Lengkap</th>
                    <th className="p-3">Peran / Role</th>
                    <th className="p-3 text-center">PIN Akses</th>
                    <th className="p-3 text-center">Maks Diskon</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ipos-border)] text-[var(--ipos-text)]">
                  {accounts.map((u, idx) => {
                    const r = ROLE_CFG[u.role] || ROLE_CFG.kasir;
                    const roleBadgeStyle = u.role === 'admin'
                      ? 'bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700/60'
                      : u.role === 'kasir'
                        ? 'bg-indigo-100 text-indigo-900 border border-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-700/60'
                        : 'bg-emerald-100 text-emerald-900 border border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700/60';
                    return (
                      <tr key={u.id} className="hover:bg-[var(--ipos-bg-input)]/40 transition">
                        <td className="p-3 text-center font-mono text-[var(--ipos-text-muted)]">{idx + 1}</td>
                        <td className="p-3 font-mono font-bold text-[var(--ipos-text)]">{u.id?.slice(0, 8) || `USR-${idx + 1}`}</td>
                        <td className="p-3 font-bold text-[var(--ipos-text)]">
                          <div>{u.name}</div>
                          <div className="text-[10px] text-[var(--ipos-text-muted)] font-normal">@{u.username}</div>
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${roleBadgeStyle}`}>
                            {u.role === 'admin' ? '👑' : u.role === 'kasir' ? '💳' : '📱'} {r.label}
                          </span>
                        </td>
                        <td className="p-3 text-center font-mono text-[var(--ipos-text-muted)]">•••• ({u.pin || '1234'})</td>
                        <td className="p-3 text-center font-bold text-[var(--ipos-text)]">{u.maxDiskon || '10'}%</td>
                        <td className="p-3 text-center">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-900 border border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700/60">
                            Aktif
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          {u.role !== 'admin' && (
                            <button
                              onClick={() => alert(`✏️ Edit user: ${u.name}`)}
                              className="px-2 py-1 bg-[var(--ipos-bg-input)] hover:opacity-80 text-[var(--ipos-text)] border border-[var(--ipos-border)] rounded text-[11px] font-semibold transition cursor-pointer"
                            >
                              ✏️ Edit
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pending approval section */}
            {pendingUsers.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <h4 className="text-[13px] font-bold text-[#627087]">
                    ⏳ Menunggu Persetujuan Admin ({pendingUsers.length})
                  </h4>
                  <button
                    onClick={onOpenApprovalModal}
                    className="text-xs font-medium text-[#3d5e28] hover:underline"
                  >
                    Buka jendela persetujuan
                  </button>
                </div>
                <div className="grid grid-cols-1 min-[1100px]:grid-cols-2 gap-3">
                  {pendingUsers.map((u) => (
                    <div key={u.id} className="rounded-2xl bg-[var(--ipos-bg-input)] border border-[var(--ipos-border)] p-4 flex flex-col gap-3 text-[var(--ipos-text)] transition-colors">
                      <div className="flex items-start justify-between">
                        <span className="inline-flex items-center gap-2 bg-[var(--ipos-bg-card)] border border-[var(--ipos-border)] rounded-xl pl-1.5 pr-3 py-1 text-[11px] font-semibold text-[var(--ipos-text)]">
                          <span className="w-6 h-6 rounded-lg bg-[var(--ipos-bg-input)] flex items-center justify-center"><Clock size={13} className="text-[var(--ipos-accent)]" /></span>Menunggu
                        </span>
                        <span className="bg-[var(--ipos-bg-card)] border border-[var(--ipos-border)] text-[var(--ipos-text-muted)] rounded-full px-2.5 py-1 text-[11px]">
                          {formatDateIndo(u.registeredAt || new Date(), true, true)}
                        </span>
                      </div>
                      <div>
                        <div className="text-lg leading-tight font-bold text-[var(--ipos-text)]">{u.name}</div>
                        <div className="text-xs text-[var(--ipos-text-muted)] mt-0.5">@{u.username}</div>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <select
                          value={u.role}
                          onChange={(e) => changeUserRole(u.id, e.target.value)}
                          className="bg-[var(--ipos-bg-card)] border border-[var(--ipos-border)] text-[var(--ipos-text)] rounded-full px-3 py-1.5 text-xs font-semibold focus:outline-none"
                        >
                          <option value="kasir">Kasir (Tablet POS)</option>
                          <option value="pencatat">Pencatat (HP Salesman)</option>
                          <option value="admin">Admin</option>
                        </select>
                        <div className="flex items-center gap-2">
                          <button onClick={() => rejectUser(u.id)} className="flex items-center gap-1.5 bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/20 hover:bg-rose-500/25 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer"><X size={13} />Tolak</button>
                          <button onClick={() => approveUser(u.id)} className="flex items-center gap-1.5 bg-[var(--ipos-btn-primary-bg)] text-[var(--ipos-btn-primary-text)] hover:opacity-90 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer"><Check size={13} />Setujui</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {pendingUsers.length === 0 && (
              <div className="rounded-2xl bg-[var(--ipos-bg-input)] border border-[var(--ipos-border)] p-4 flex items-center gap-3 text-[var(--ipos-text)] transition-colors">
                <span className="w-10 h-10 rounded-xl bg-[var(--ipos-bg-card)] border border-[var(--ipos-border)] flex items-center justify-center"><Check size={18} className="text-[var(--ipos-accent)]" /></span>
                <div>
                  <div className="text-sm font-bold text-[var(--ipos-text)]">Semua pendaftaran sudah ditinjau</div>
                  <div className="text-xs text-[var(--ipos-text-muted)] mt-0.5">Karyawan yang mendaftar lewat layar login akan muncul di sini untuk disetujui.</div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── INNER TAB: Matrix Hak Akses ── */}
        {innerTab === 'matrix' && (
          <div className="space-y-4">
            {/* Role selector bar */}
            <div className="bg-[var(--ipos-bg-input)] p-3 rounded-xl border border-[var(--ipos-border)] flex flex-wrap items-center justify-between gap-3 text-xs transition-colors">
              <div className="flex items-center gap-2">
                <span className="text-[var(--ipos-text-muted)] font-bold">Pilih Kelompok Akses yang Diatur:</span>
                <div className="relative">
                  <select
                    value={matrixRole}
                    onChange={(e) => handleRoleChange(e.target.value)}
                    className="bg-[var(--ipos-bg-card)] border border-[var(--ipos-border)] rounded-lg px-3 py-1.5 text-[var(--ipos-text)] font-bold text-xs focus:ring-2 focus:ring-[var(--ipos-accent)] cursor-pointer appearance-none pr-8 transition-colors"
                  >
                    {ROLE_OPTIONS.map((r) => (
                      <option key={r.key} value={r.key}>{r.emoji} {r.label}</option>
                    ))}
                  </select>
                  <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--ipos-text-muted)]" />
                </div>
              </div>
              <div className="text-[11px] text-[var(--ipos-text-muted)]">
                Status: <strong className="text-[var(--ipos-accent)]">Matrix Hak Akses Aktif</strong>
              </div>
            </div>

            {/* Permission modules grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {MODULES.map((mod) => (
                <div key={mod.id} className="bg-[var(--ipos-bg-card)] p-4 rounded-xl border border-[var(--ipos-border)] space-y-2.5 transition-colors">
                  <p className="font-bold text-[var(--ipos-text)] border-b border-[var(--ipos-border)] pb-1.5 flex items-center justify-between">
                    <span>
                      <span className="mr-1">{mod.emoji}</span>
                      {mod.num}. {mod.title}
                    </span>
                    <span
                      className="text-[10px] font-bold"
                      style={{ color: mod.badgeColor || 'var(--ipos-text-muted)' }}
                    >
                      {mod.badge}
                    </span>
                  </p>
                  <div className="space-y-1.5 pl-1 text-[var(--ipos-text)]">
                    {mod.items.map((item) => {
                      const checked = matrixState[item.key] || false;
                      return (
                        <label
                          key={item.key}
                          className={`flex items-center gap-2.5 cursor-pointer rounded-lg px-2 py-1 transition hover:bg-[var(--ipos-bg-input)] ${
                            item.bold ? 'font-bold' : ''
                          } ${checked ? 'text-[var(--ipos-text)]' : 'text-[var(--ipos-text-muted)]'}`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleCheck(item.key)}
                            className="w-4 h-4 rounded border-[var(--ipos-border)] text-[var(--ipos-accent)] focus:ring-[var(--ipos-accent)] accent-[var(--ipos-accent)]"
                          />
                          <span>{checked ? '✓ ' : ''}{item.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Save button */}
            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--ipos-border)]">
              <button
                onClick={saveMatrix}
                className="flex items-center gap-1.5 bg-[var(--ipos-btn-primary-bg)] hover:bg-[var(--ipos-btn-primary-hover)] text-[var(--ipos-btn-primary-text)] font-bold text-xs px-5 py-2.5 rounded-xl shadow transition cursor-pointer"
              >
                <Save size={14} /> Simpan Perubahan Matrix Izin (F8)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ══════════ Modal Tambah User ══════════ */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setShowAddModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[#e2ebdd] pb-3">
              <h3 className="text-base font-bold text-[#1a2231] flex items-center gap-2">
                <Plus size={16} /> Tambah User Kasir Baru
              </h3>
              <button onClick={() => setShowAddModal(false)} className="w-7 h-7 rounded-full bg-[#f0f4ec] hover:bg-[#e2ebdd] flex items-center justify-center transition">
                <X size={14} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-[#627087] font-bold block mb-1">Nama Lengkap Karyawan:</label>
                <input
                  type="text"
                  value={newUser.nama}
                  onChange={(e) => setNewUser({ ...newUser, nama: e.target.value })}
                  placeholder="Contoh: Budi Santoso"
                  className="w-full border border-[#d2dcce] rounded-lg px-3 py-2 text-[#1a2231] font-medium focus:ring-2 focus:ring-[#b8d995] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[#627087] font-bold block mb-1">Peran / Role:</label>
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                  className="w-full border border-[#d2dcce] rounded-lg px-3 py-2 text-[#1a2231] font-bold focus:ring-2 focus:ring-[#b8d995] focus:outline-none"
                >
                  <option value="kasir">💳 Kasir POS</option>
                  <option value="pencatat">📱 Salesman Pencatat</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[#627087] font-bold block mb-1">PIN Akses (4 digit):</label>
                  <input
                    type="password"
                    maxLength={4}
                    value={newUser.pin}
                    onChange={(e) => setNewUser({ ...newUser, pin: e.target.value.replace(/\D/g, '') })}
                    placeholder="••••"
                    className="w-full border border-[#d2dcce] rounded-lg px-3 py-2 text-center font-mono font-bold text-[#1a2231] focus:ring-2 focus:ring-[#b8d995] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[#627087] font-bold block mb-1">Maks Diskon (%):</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={newUser.diskon}
                    onChange={(e) => setNewUser({ ...newUser, diskon: e.target.value })}
                    className="w-full border border-[#d2dcce] rounded-lg px-3 py-2 text-center font-bold text-[#1a2231] focus:ring-2 focus:ring-[#b8d995] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#e2ebdd]">
              <button onClick={() => setShowAddModal(false)} className="px-4 py-2 rounded-xl text-xs font-bold text-[#627087] hover:bg-[#f0f4ec] transition">
                Batal
              </button>
              <button onClick={handleAddUser} className="flex items-center gap-1.5 bg-[#1a2231] hover:bg-[#333f5a] text-white font-bold text-xs px-5 py-2 rounded-xl shadow transition">
                <Save size={14} /> Simpan User Baru
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
