/**
 * SalesMobileLayout.jsx
 * Tampilan khusus smartphone portrait (Pencatat / Salesman HP).
 * Menampilkan katalog barang (tanpa harga beli) & keranjang pesanan yang ditransmisikan ke tablet kasir.
 */

import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useSync } from '../../contexts/SyncContext';
import { formatRupiah } from '../../utils/currencyFormatter';
import { Search, ShoppingCart, Send, LogOut, CheckCircle2, Smartphone } from 'lucide-react';

export const SalesMobileLayout = () => {
  const { currentUser, logout } = useAuth();
  const { sendOrderToCashier, syncStatus } = useSync();
  const [customerName, setCustomerName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState([]);
  const [isSentSuccess, setIsSentSuccess] = useState(false);

  // Katalog barang tanpa harga modal beli untuk salesman
  const catalog = [
    { id: '1', name: 'Beras Pandan Wangi 5kg', price: 75000, uom: 'KARUNG' },
    { id: '2', name: 'Minyak Goreng Bimoli 2L', price: 36000, uom: 'POUCH' },
    { id: '3', name: 'Gula Pasir Gulaku 1kg', price: 17500, uom: 'BKS' },
    { id: '4', name: 'Indomie Goreng Original', price: 122000, uom: 'DUS' },
  ];

  const filteredCatalog = catalog.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const addToMobileCart = (product) => {
    setCart((prev) => {
      const exist = prev.find((i) => i.id === product.id);
      if (exist) {
        return prev.map((i) => (i.id === product.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { ...product, qty: 1 }];
    });
  };

  const handleSendOrder = () => {
    if (!customerName.trim() || cart.length === 0) {
      alert('Nama pelanggan dan item barang wajib diisi!');
      return;
    }

    const totalAmount = cart.reduce((acc, i) => acc + i.price * i.qty, 0);
    sendOrderToCashier({
      salesman: currentUser?.name || 'Salesman HP',
      customer: customerName,
      itemsCount: cart.length,
      totalAmount,
      items: cart,
    });

    setIsSentSuccess(true);
    setCart([]);
    setCustomerName('');
    setTimeout(() => setIsSentSuccess(false), 3000);
  };

  const totalAmount = cart.reduce((acc, i) => acc + i.price * i.qty, 0);

  return (
    <div className="h-screen w-screen bg-[#070c1b] text-gray-100 flex flex-col text-xs overflow-hidden">
      {/* Top Mobile Bar */}
      <div className="h-14 bg-[#0b1329] border-b border-gray-800 flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-emerald-600 text-white font-bold">
            <Smartphone size={16} />
          </div>
          <div>
            <div className="font-bold text-white">Salesman Order (HP)</div>
            <div className="text-[10px] text-emerald-400">Wi-Fi Direct: {syncStatus}</div>
          </div>
        </div>
        <button onClick={logout} className="p-2 text-gray-400 hover:text-rose-300">
          <LogOut size={16} />
        </button>
      </div>

      {/* Konten Scroll Mobile */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {isSentSuccess && (
          <div className="p-3 bg-emerald-950/60 border border-emerald-800 rounded-xl text-emerald-300 flex items-center gap-2">
            <CheckCircle2 size={16} />
            <span>Pesanan terkirim ke antrean kasir tablet!</span>
          </div>
        )}

        {/* Input Nama Pelanggan */}
        <div className="bg-[#0d162d] p-3 rounded-xl border border-gray-800 space-y-1">
          <label className="text-gray-400 text-[11px] font-semibold">Nama Toko Pelanggan / Warung</label>
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Contoh: Warung Bu Siti / Toko Barokah"
            className="w-full bg-[#0b1329] border border-gray-700 rounded-lg p-2 text-white font-medium"
          />
        </div>

        {/* Pencarian Katalog Barang */}
        <div className="relative">
          <Search size={14} className="absolute left-3 top-2.5 text-gray-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari katalog barang sembako..."
            className="w-full bg-[#0d162d] border border-gray-700 rounded-lg pl-9 pr-3 py-2 text-white"
          />
        </div>

        {/* List Katalog */}
        <div className="space-y-2">
          {filteredCatalog.map((item) => (
            <div
              key={item.id}
              onClick={() => addToMobileCart(item)}
              className="bg-[#0d162d] border border-gray-800 p-3 rounded-xl flex items-center justify-between active:scale-[0.98] transition cursor-pointer"
            >
              <div>
                <div className="font-semibold text-white">{item.name}</div>
                <div className="text-[11px] text-gray-400">Satuan: {item.uom}</div>
              </div>
              <div className="text-right">
                <div className="font-bold text-emerald-400">{formatRupiah(item.price)}</div>
                <span className="text-[10px] text-blue-400">+ Tambah</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Sticky Sheet Keranjang & Kirim */}
      {cart.length > 0 && (
        <div className="bg-[#0b1329] border-t border-gray-800 p-3 shrink-0 space-y-2">
          <div className="flex items-center justify-between font-bold text-white">
            <span>{cart.length} Jenis Barang Dipilih:</span>
            <span className="text-emerald-400 text-sm">{formatRupiah(totalAmount)}</span>
          </div>
          <button
            onClick={handleSendOrder}
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 shadow"
          >
            <Send size={15} /> Kirim Pesanan ke Kasir Tablet (Wi-Fi)
          </button>
        </div>
      )}
    </div>
  );
};
