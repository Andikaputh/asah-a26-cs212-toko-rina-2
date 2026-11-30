/**
 * OpsiKasirTransaksi.jsx
 * Sub 3 Tab 7: Konfigurasi Logika Kasir & Aturan Transaksi F-POS26.
 * Termasuk: Kontrol stok minus, batas maksimal diskon manual kasir, aturan pembulatan kas, dan auto-enter barcode.
 */

import React, { useState } from 'react';
import { Sliders, ShieldAlert, DollarSign, Barcode, Save, CheckCircle2 } from 'lucide-react';

export const OpsiKasirTransaksi = () => {
  const [options, setOptions] = useState({
    allowMinusStock: false,
    maxDiscountPercent: 10,
    requireSupervisorPinForDiscount: true,
    roundingMode: 'down500', // 'none', 'up100', 'down100', 'nearest500'
    barcodeAutoEnter: true,
    allowReprintReceipt: true,
    enforceShiftClose: true,
    autoPrintReceipt: true,
    taxPercentage: 0,
  });

  const [saved, setSaved] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setOptions(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-gray-800">
        <div>
          <h2 className="text-base font-bold text-gray-100 flex items-center gap-2">
            <Sliders className="text-blue-500" size={18} />
            Opsi Kebijakan Kasir & Transaksi
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            Tentukan batasan operasional mesin kasir, kebijakan stok minus, dan otorisasi transaksi.
          </p>
        </div>
        <button
          onClick={handleSave}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded shadow transition text-xs"
        >
          {saved ? <CheckCircle2 size={14} className="text-emerald-300" /> : <Save size={14} />}
          {saved ? 'Tersimpan!' : 'Simpan Konfigurasi'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Kebijakan Stok & Scanner */}
        <div className="bg-[#121c38] border border-gray-800 rounded-lg p-4 space-y-4">
          <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider flex items-center gap-2">
            <ShieldAlert size={14} className="text-amber-400" />
            Kontrol Stok & Perangkat Kasir
          </h3>

          <div className="space-y-3">
            <label className="flex items-start gap-2.5 text-xs text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                name="allowMinusStock"
                checked={options.allowMinusStock}
                onChange={handleChange}
                className="mt-0.5 rounded bg-[#0b1329] border-gray-700 text-blue-600 focus:ring-0"
              />
              <div>
                <span className="font-semibold block text-gray-200">Izinkan Penjualan Saat Stok 0 / Minus</span>
                <span className="text-[11px] text-gray-400">
                  Jika dinonaktifkan, kasir tidak dapat memproses item yang stok fisiknya habis di gudang/rak.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-2.5 text-xs text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                name="barcodeAutoEnter"
                checked={options.barcodeAutoEnter}
                onChange={handleChange}
                className="mt-0.5 rounded bg-[#0b1329] border-gray-700 text-blue-600 focus:ring-0"
              />
              <div>
                <span className="font-semibold block text-gray-200">Auto Enter Barcode Scanner</span>
                <span className="text-[11px] text-gray-400">
                  Langsung masukkan item ke keranjang belanja saat scanner barcode fisik mendeteksi kode bar.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-2.5 text-xs text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                name="autoPrintReceipt"
                checked={options.autoPrintReceipt}
                onChange={handleChange}
                className="mt-0.5 rounded bg-[#0b1329] border-gray-700 text-blue-600 focus:ring-0"
              />
              <div>
                <span className="font-semibold block text-gray-200">Cetak Struk Otomatis Usai Bayar</span>
                <span className="text-[11px] text-gray-400">
                  Langsung kirim instruksi cetak ke printer bluetooth saat tombol transaksi selesai ditekan.
                </span>
              </div>
            </label>
          </div>
        </div>

        {/* Kebijakan Diskon & Pembulatan */}
        <div className="bg-[#121c38] border border-gray-800 rounded-lg p-4 space-y-4">
          <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider flex items-center gap-2">
            <DollarSign size={14} className="text-emerald-400" />
            Kebijakan Diskon & Nilai Kas
          </h3>

          <div>
            <label className="block text-[11px] text-gray-400 mb-1">
              Batas Maksimal Diskon Manual Kasir (%)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                max="100"
                name="maxDiscountPercent"
                value={options.maxDiscountPercent}
                onChange={handleChange}
                className="w-24 bg-[#0b1329] border border-gray-700 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 font-bold text-center"
              />
              <span className="text-xs text-gray-400">% per nota transaksi</span>
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-gray-400 mb-1">Aturan Pembulatan Nilai Tunai</label>
            <select
              name="roundingMode"
              value={options.roundingMode}
              onChange={handleChange}
              className="w-full bg-[#0b1329] border border-gray-700 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
            >
              <option value="none">Tanpa Pembulatan (Sesuai Rupiah Asli)</option>
              <option value="up100">Pembulatan Ke Atas Rp 100</option>
              <option value="down100">Pembulatan Ke Bawah Rp 100</option>
              <option value="nearest500">Pembulatan Terdekat Rp 500 (Standar Kasir)</option>
            </select>
          </div>

          <div className="pt-2 border-t border-gray-800 space-y-3">
            <label className="flex items-start gap-2.5 text-xs text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                name="requireSupervisorPinForDiscount"
                checked={options.requireSupervisorPinForDiscount}
                onChange={handleChange}
                className="mt-0.5 rounded bg-[#0b1329] border-gray-700 text-blue-600 focus:ring-0"
              />
              <div>
                <span className="font-semibold block text-gray-200">Wajibkan PIN Admin untuk Diskon di Atas Limit</span>
                <span className="text-[11px] text-gray-400">
                  Mencegah kasir memberikan diskon berlebih kepada kenalan tanpa persetujuan pemilik toko.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-2.5 text-xs text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                name="enforceShiftClose"
                checked={options.enforceShiftClose}
                onChange={handleChange}
                className="mt-0.5 rounded bg-[#0b1329] border-gray-700 text-blue-600 focus:ring-0"
              />
              <div>
                <span className="font-semibold block text-gray-200">Wajib Rekap Shift Sebelum Logout</span>
                <span className="text-[11px] text-gray-400">
                  Kasir harus menghitung uang fisik laci dan mencetak laporan serah terima sebelum keluar sistem.
                </span>
              </div>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
