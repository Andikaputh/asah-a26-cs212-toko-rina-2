/**
 * StokOpnameFisik.jsx
 * Audit stok fisik vs stok sistem komputer & perhitungan selisih.
 */

import React, { useState } from 'react';
import { DataTableGrid } from '../../../../components/common/DataTableGrid';
import { ClipboardCheck, Save } from 'lucide-react';

export const StokOpnameFisik = () => {
  const [items, setItems] = useState([
    { id: '1', barcode: '8992345678901', name: 'Beras Pandan Wangi 5kg', systemStock: 45, physicalStock: 45 },
    { id: '2', barcode: '8991234567892', name: 'Minyak Goreng Bimoli 2L', systemStock: 120, physicalStock: 118 }, // Selisih -2
    { id: '3', barcode: '8993456789012', name: 'Gula Pasir Gulaku 1kg', systemStock: 80, physicalStock: 80 },
    { id: '4', barcode: '8994567890123', name: 'Indomie Goreng Original', systemStock: 35, physicalStock: 36 }, // Selisih +1
  ]);

  const handleUpdatePhysical = (id, val) => {
    setItems(items.map((i) => (i.id === id ? { ...i, physicalStock: Number(val) } : i)));
  };

  const handleSaveOpname = () => {
    alert('Hasil audit Stok Opname berhasil disimpan! Penyesuaian stok sistem telah dicatat.');
  };

  const columns = [
    { header: 'Kode Barcode', accessor: 'barcode', render: (row) => <span className="font-mono text-[#4a7031]">{row.barcode}</span> },
    { header: 'Nama Barang', accessor: 'name', render: (row) => <span className="font-semibold text-[#1a2231]">{row.name}</span> },
    { header: 'Stok Sistem', accessor: 'systemStock', align: 'center', render: (row) => <span className="font-medium text-[#47546b]">{row.systemStock}</span> },
    { header: 'Hitung Fisik Toko', accessor: 'physicalStock', align: 'center', render: (row) => (
      <input
        type="number"
        value={row.physicalStock}
        onChange={(e) => handleUpdatePhysical(row.id, e.target.value)}
        className="w-16 text-center bg-[#f5f8f2] border border-[#c4d1bf] rounded py-1 text-[#1a2231] font-bold"
      />
    )},
    { header: 'Selisih (Audit)', accessor: 'diff', align: 'center', render: (row) => {
      const diff = row.physicalStock - row.systemStock;
      return (
        <span className={`font-bold px-2 py-0.5 rounded text-xs ${
          diff === 0 ? 'text-[#3d6c2a]' : diff < 0 ? 'bg-[#F4DCD7] text-[#9E3D25] border border-[#E3BCB5]' : 'bg-[#F0ECDA] text-[#8A7A20] border border-[#DDD8B0]'
        }`}>
          {diff > 0 ? `+${diff}` : diff}
        </span>
      );
    }},
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between bg-[var(--ipos-bg-card)] p-3 rounded-lg border border-[#d2dcce]">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="text-[#3d5e28]" size={18} />
          <div>
            <h3 className="font-bold text-sm text-[#1a2231]">Form Audit Stok Opname Fisik</h3>
            <p className="text-xs text-[#627087]">Koreksi perbedaan stok fisik rak gudang dengan stok tercatat sistem.</p>
          </div>
        </div>
        <button
          onClick={handleSaveOpname}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1a2231] hover:bg-[#1a2231] text-[#ffffff] font-semibold text-xs shadow"
        >
          <Save size={14} /> Simpan Penyesuaian Stok
        </button>
      </div>
      <DataTableGrid columns={columns} data={items} />
    </div>
  );
};
