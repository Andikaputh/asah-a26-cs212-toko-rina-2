/**
 * OpsiKasirTransaksi.jsx
 * Sub-menu 3: Opsi Transaksi & Kasir
 * Kebijakan stok, proteksi harga, batas diskon, pembulatan kembalian,
 * dan format penomoran bukti otomatis (iPOS 5).
 */

import React, { useState } from 'react';
import { Save, Shield, Hash } from 'lucide-react';

export const OpsiKasirTransaksi = () => {
  const [config, setConfig] = useState({
    stokMinus: 'cegah',
    kunciHPP: true,
    maxDiskon: 10,
    pembulatan: '100',
    prefixJual: 'JL-',
    prefixBeli: 'BL-',
    prefixPiutang: 'PP-',
    prefixHutang: 'PH-',
    prefixOpname: 'OP-',
    prefixKonversi: 'KV-',
  });

  const set = (key, val) => setConfig((prev) => ({ ...prev, [key]: val }));

  const handleSave = () => {
    alert('✅ Pengaturan opsi transaksi kasir & kontrol stok berhasil disimpan!');
  };

  return (
    <div className="rounded-2xl border border-[#d2dcce] bg-white p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#e2ebdd] pb-3">
        <div>
          <h3 className="text-base font-bold text-[#1a2231] flex items-center gap-2">
            <span>⚙️</span> Opsi Transaksi Kasir, Kontrol Stok & Penomoran (iPOS 5)
          </h3>
          <p className="text-xs text-[#627087] mt-0.5">
            Aturan validasi kasir, proteksi stok minus, batas diskon harga, dan format nomor bukti otomatis.
          </p>
        </div>
        <button
          onClick={handleSave}
          className="flex items-center gap-1.5 bg-[#1a2231] hover:bg-[#333f5a] text-white font-bold text-xs px-4 py-2 rounded-xl shadow transition shrink-0"
        >
          <Save size={14} /> Simpan Konfigurasi Opsi (F8)
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        {/* ── SEKSI 1: Kontrol Penjualan & Validasi Kasir ── */}
        <div className="bg-[#f5f8f2] p-4 rounded-xl border border-[#d2dcce] space-y-3">
          <h4 className="font-bold text-[#1a2231] text-sm border-b border-[#e2ebdd] pb-1 flex items-center gap-2">
            <Shield size={14} className="text-[#5b8ed0]" />
            Kontrol Penjualan & Validasi Kasir
          </h4>

          {/* Stok Minus */}
          <div>
            <label className="text-[#627087] font-bold block mb-1">Pencegahan Stok Minus saat Transaksi:</label>
            <select
              value={config.stokMinus}
              onChange={(e) => set('stokMinus', e.target.value)}
              className="w-full bg-white border border-[#d2dcce] rounded-lg px-3 py-2 text-[#1a2231] font-bold focus:ring-1 focus:ring-[#b8d995] focus:outline-none"
            >
              <option value="cegah">❌ Cegah Transaksi saat Stok 0 / Minus (Rekomendasi iPOS 5)</option>
              <option value="warning">⚠️ Beri Peringatan tapi Boleh Lanjut Jual</option>
              <option value="bebas">Bebas (Izinkan Stok Negatif)</option>
            </select>
            <p className="text-[10px] text-[#627087] mt-1">Mencegah kasir menjual barang yang secara fisik sudah habis di rak toko.</p>
          </div>

          {/* Proteksi HPP */}
          <div>
            <label className="text-[#627087] font-bold block mb-1">Proteksi Harga Jual Minimum:</label>
            <div className="bg-white p-2.5 rounded-lg border border-[#d2dcce] space-y-1.5">
              <label className="flex items-center gap-2 text-[#1a2231] font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.kunciHPP}
                  onChange={(e) => set('kunciHPP', e.target.checked)}
                  className="w-4 h-4 rounded border-[#c5d8b7] accent-[#1a2231]"
                />
                <span>Kunci Harga Jual Minimal di Atas HPP Modal Toko</span>
              </label>
              <p className="text-[10px] text-[#627087] pl-6">Mencegah toko rugi karena kasir salah mengetik harga atau diskon berlebihan.</p>
            </div>
          </div>

          {/* Diskon + Pembulatan */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[#627087] font-bold block mb-1">Batas Maksimal Diskon Kasir:</label>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  value={config.maxDiskon}
                  min={0}
                  max={100}
                  onChange={(e) => set('maxDiskon', e.target.value)}
                  className="w-full bg-white border border-[#d2dcce] rounded-lg px-2.5 py-1.5 text-[#1a2231] font-bold text-center focus:ring-1 focus:ring-[#b8d995] focus:outline-none"
                />
                <span className="text-[#627087] font-bold">%</span>
              </div>
              <p className="text-[10px] text-[#627087] mt-0.5">Diskon &gt; 10% butuh PIN Admin</p>
            </div>
            <div>
              <label className="text-[#627087] font-bold block mb-1">Pembulatan Kembalian:</label>
              <select
                value={config.pembulatan}
                onChange={(e) => set('pembulatan', e.target.value)}
                className="w-full bg-white border border-[#d2dcce] rounded-lg px-2.5 py-1.5 text-[#1a2231] font-bold focus:ring-1 focus:ring-[#b8d995] focus:outline-none"
              >
                <option value="100">Bulat ke Rp 100 terdekat</option>
                <option value="500">Bulat ke Rp 500 terdekat</option>
                <option value="none">Tanpa Pembulatan</option>
              </select>
              <p className="text-[10px] text-[#627087] mt-0.5">Contoh: Rp 60.940 → Rp 60.900</p>
            </div>
          </div>
        </div>

        {/* ── SEKSI 2: Format Penomoran Bukti ── */}
        <div className="bg-[#f5f8f2] p-4 rounded-xl border border-[#d2dcce] space-y-3">
          <h4 className="font-bold text-[#1a2231] text-sm border-b border-[#e2ebdd] pb-1 flex items-center gap-2">
            <Hash size={14} className="text-[#d4a04c]" />
            Format Kode Nomor Bukti Otomatis
          </h4>

          <div className="grid grid-cols-2 gap-3">
            {[
              { key: 'prefixJual', label: 'Faktur Penjualan POS:', hint: 'JL-YYYYMMDD-0001' },
              { key: 'prefixBeli', label: 'Faktur Pembelian Beli:', hint: 'BL-YYYYMMDD-0001' },
              { key: 'prefixPiutang', label: 'Bayar Piutang Pelanggan:', hint: 'PP-YYYYMMDD-001' },
              { key: 'prefixHutang', label: 'Bayar Hutang Supplier:', hint: 'PH-YYYYMMDD-001' },
              { key: 'prefixOpname', label: 'Berita Acara Stok Opname:', hint: 'OP-YYYYMMDD-0001' },
              { key: 'prefixKonversi', label: 'Pemecahan / Konversi Item:', hint: 'KV-YYYYMMDD-001' },
            ].map((f) => (
              <div key={f.key}>
                <label className="text-[#627087] font-bold block mb-0.5">{f.label}</label>
                <input
                  type="text"
                  value={config[f.key]}
                  onChange={(e) => set(f.key, e.target.value)}
                  className="w-full bg-white border border-[#d2dcce] rounded px-2.5 py-1.5 text-[#1a2231] font-mono font-bold focus:ring-1 focus:ring-[#b8d995] focus:outline-none"
                />
                <span className="text-[10px] text-[#627087] font-mono">{f.hint}</span>
              </div>
            ))}
          </div>

          {/* Info box */}
          <div className="bg-[var(--ipos-bg-input)] border border-[var(--ipos-border)] rounded-lg p-3 text-[11px] text-[var(--ipos-text)] transition-colors">
            <strong>ℹ️ Format:</strong> Prefix akan digabung otomatis dengan tanggal (YYYYMMDD) dan nomor urut. 
            Contoh: <span className="font-mono font-bold text-[var(--ipos-accent)]">JL-20261120-0005</span>
          </div>
        </div>
      </div>
    </div>
  );
};
