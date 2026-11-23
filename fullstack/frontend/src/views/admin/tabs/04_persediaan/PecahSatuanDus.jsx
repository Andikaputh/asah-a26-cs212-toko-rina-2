/**
 * PecahSatuanDus.jsx
 * Fitur konversi stok dari satuan induk (Dus/Karton) menjadi satuan eceran (Renceng/Pcs/Bks).
 */

import React, { useState } from 'react';
import { Split, ArrowRight, CheckCircle2 } from 'lucide-react';

export const PecahSatuanDus = () => {
  const [selectedItem, setSelectedItem] = useState('Indomie Goreng Original');
  const [qtyDus, setQtyDus] = useState(1);
  const conversionRate = 40; // 1 Dus = 40 Bungkus
  const targetSatuan = 'BKS';

  const hasilEceran = qtyDus * conversionRate;

  const handleConvert = (e) => {
    e.preventDefault();
    alert(`Berhasil memecah ${qtyDus} DUS ${selectedItem} menjadi ${hasilEceran} ${targetSatuan}! Stok komputer telah diperbarui.`);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4 text-xs">
      <div className="bg-[var(--ipos-bg-card)] p-3 rounded-lg border border-[#d2dcce] flex items-center gap-2">
        <Split className="text-[#3d5e28]" size={18} />
        <div>
          <h3 className="font-bold text-sm text-[#1a2231]">Form Pecah Satuan Dus ke Satuan Eceran</h3>
          <p className="text-[#627087]">Mengurangi stok dus dan otomatis menambah stok eceran untuk barang yang dijual ecer.</p>
        </div>
      </div>

      <form onSubmit={handleConvert} className="bg-[var(--ipos-bg-card)] border border-[#d2dcce] p-5 rounded-2xl space-y-4">
        <div>
          <label className="text-[#47546b] block mb-1 font-semibold">Pilih Barang yang Akan Dipecah</label>
          <select
            value={selectedItem}
            onChange={(e) => setSelectedItem(e.target.value)}
            className="w-full bg-[#f5f8f2] border border-[#c4d1bf] rounded-lg p-2.5 text-[#1a2231]"
          >
            <option>Indomie Goreng Original (1 Dus = 40 Bks)</option>
            <option>Minyak Goreng Bimoli 2L (1 Dus = 6 Pouch)</option>
            <option>Gula Pasir Gulaku 1kg (1 Dus = 24 Bks)</option>
            <option>Kopi Kapal Api Spesial (1 Dus = 12 Renceng = 120 Sachet)</option>
          </select>
        </div>

        <div className="grid grid-cols-5 gap-3 items-center bg-[#f5f8f2] p-4 rounded-2xl border border-[#d2dcce]">
          <div className="col-span-2 text-center">
            <label className="text-[#627087] block mb-1 text-[11px]">Jumlah Dus Dipecah</label>
            <input
              type="number"
              min={1}
              value={qtyDus}
              onChange={(e) => setQtyDus(Math.max(1, Number(e.target.value)))}
              className="w-24 text-center bg-[#e2ebdd] border border-[#c4d1bf] rounded-lg py-1.5 text-[#1a2231] font-bold text-base"
            />
            <span className="block text-[#6b7b96] text-[10px] mt-1">Satuan: DUS</span>
          </div>

          <div className="col-span-1 flex justify-center text-[#3d5e28]">
            <ArrowRight size={24} />
          </div>

          <div className="col-span-2 text-center">
            <label className="text-[#627087] block mb-1 text-[11px]">Stok Eceran Bertambah</label>
            <div className="text-2xl font-black text-[#3d6c2a] py-1">+{hasilEceran}</div>
            <span className="block text-[#627087] text-[10px] font-semibold">Satuan: {targetSatuan}</span>
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-2.5 bg-[#1a2231] hover:bg-[#1a2231] text-[#ffffff] font-bold rounded-lg flex items-center justify-center gap-2 shadow transition"
        >
          <CheckCircle2 size={15} /> Proses Konversi Pecah Satuan
        </button>
      </form>
    </div>
  );
};
