/**
 * FormFakturBeli.jsx
 * Form input faktur pembelian barang masuk dari pemasok (menambah stok otomatis).
 */

import React, { useState } from 'react';
import { generateInvoiceNumber, INVOICE_PREFIXES } from '../../../../utils/invoiceGenerator';
import { formatRupiah } from '../../../../utils/currencyFormatter';
import { Save, Plus, Trash2 } from 'lucide-react';

export const FormFakturBeli = ({ onSaved }) => {
  const [invoiceNo] = useState(generateInvoiceNumber(INVOICE_PREFIXES.PEMBELIAN));
  const [supplier, setSupplier] = useState('PT Indofood Sukses Makmur');
  const [paymentType, setPaymentType] = useState('TEMPO'); // 'TUNAI' | 'TEMPO'
  const [dueDate, setDueDate] = useState('');
  const [items, setItems] = useState([
    { name: 'Indomie Goreng Dus', uom: 'DUS', qty: 20, price: 108000, subtotal: 2160000 },
    { name: 'Minyak Bimoli 2L Dus', uom: 'DUS', qty: 10, price: 180000, subtotal: 1800000 },
  ]);

  const totalTagihan = items.reduce((acc, i) => acc + i.subtotal, 0);

  const handleAddItemRow = () => {
    setItems([...items, { name: 'Gula Pasir 50kg Karung', uom: 'KARUNG', qty: 5, price: 650000, subtotal: 3250000 }]);
  };

  const handleSave = (e) => {
    e.preventDefault();
    alert(`Faktur Pembelian ${invoiceNo} berhasil disimpan! Stok barang otomatis bertambah.`);
    if (onSaved) onSaved();
  };

  return (
    <div className="max-w-4xl mx-auto space-y-4 text-xs">
      <div className="flex items-center justify-between border-b border-gray-800 pb-2">
        <h2 className="font-bold text-sm text-white">Input Faktur Pembelian Supplier ({invoiceNo})</h2>
        <span className="text-[11px] bg-indigo-950 text-indigo-300 border border-indigo-800 px-2.5 py-0.5 rounded">
          Stok Otomatis Masuk
        </span>
      </div>

      <form onSubmit={handleSave} className="space-y-4 bg-[#0d162d] border border-gray-800 p-4 rounded-xl">
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="text-gray-400 block mb-1">Pilih Supplier</label>
            <select
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
              className="w-full bg-[#0b1329] border border-gray-700 rounded-lg p-2 text-white"
            >
              <option>PT Indofood Sukses Makmur</option>
              <option>Distributor Beras Cianjur Jaya</option>
              <option>Agen Minyak Goreng Curah & Pouch</option>
            </select>
          </div>
          <div>
            <label className="text-gray-400 block mb-1">Jenis Pembayaran</label>
            <select
              value={paymentType}
              onChange={(e) => setPaymentType(e.target.value)}
              className="w-full bg-[#0b1329] border border-gray-700 rounded-lg p-2 text-white"
            >
              <option value="TEMPO">Tempo / Hutang Dagang</option>
              <option value="TUNAI">Tunai (Lunas Langsung)</option>
            </select>
          </div>
          {paymentType === 'TEMPO' && (
            <div>
              <label className="text-gray-400 block mb-1">Jatuh Tempo Pembayaran</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full bg-[#0b1329] border border-gray-700 rounded-lg p-2 text-white"
              />
            </div>
          )}
        </div>

        {/* Tabel Input Barang */}
        <div className="border border-gray-800 rounded-lg overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-[#0b1329] text-gray-400 border-b border-gray-800">
              <tr>
                <th className="p-2">Nama Barang Beli</th>
                <th className="p-2">Satuan</th>
                <th className="p-2 w-20">Qty</th>
                <th className="p-2 text-right">Harga Modal Beli</th>
                <th className="p-2 text-right">Subtotal</th>
                <th className="p-2 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800 text-gray-200">
              {items.map((item, idx) => (
                <tr key={idx}>
                  <td className="p-2">{item.name}</td>
                  <td className="p-2 font-mono text-blue-300">{item.uom}</td>
                  <td className="p-2 font-bold">{item.qty}</td>
                  <td className="p-2 text-right">{formatRupiah(item.price)}</td>
                  <td className="p-2 text-right font-semibold text-indigo-300">{formatRupiah(item.subtotal)}</td>
                  <td className="p-2 text-center">
                    <button
                      type="button"
                      onClick={() => setItems(items.filter((_, i) => i !== idx))}
                      className="text-gray-500 hover:text-rose-400"
                    >
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <button
          type="button"
          onClick={handleAddItemRow}
          className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 font-semibold"
        >
          <Plus size={13} /> Tambah Baris Barang Masuk
        </button>

        {/* Total & Submit */}
        <div className="flex items-center justify-between border-t border-gray-800 pt-3">
          <div className="text-gray-400">
            Total Tagihan Faktur: <span className="text-base font-bold text-indigo-400 ml-1">{formatRupiah(totalTagihan)}</span>
          </div>
          <button
            type="submit"
            className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold shadow"
          >
            <Save size={14} /> Simpan Faktur Masuk (F12)
          </button>
        </div>
      </form>
    </div>
  );
};
