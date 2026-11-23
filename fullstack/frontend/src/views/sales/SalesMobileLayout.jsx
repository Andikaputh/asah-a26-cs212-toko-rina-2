/**
 * SalesMobileLayout.jsx
 * Tampilan khusus smartphone portrait (Pencatat / Salesman HP) Toko Rina 2.
 * Mengikuti referensi iPOS 5 dengan 2 fitur eksklusif:
 * 1. Master Item (Tanpa Harga Modal Beli / Rahasia)
 * 2. Input Penjualan Kasir (Multi-UOM, Eceran vs Grosir, Tunai/BCA/QRIS/Tempo, Kirim via Wi-Fi Direct)
 */

import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useSync } from '../../contexts/SyncContext';
import { useTheme } from '../../contexts/ThemeContext';
import { formatRupiah } from '../../utils/currencyFormatter';
import { formatDateIndo } from '../../utils/dateFormatter';
import {
  Search, ShoppingCart, Send, LogOut, CheckCircle2, Plus, Minus, Trash2,
  Store, Lock, Wifi, Calendar, CreditCard, Banknote, QrCode, Clock,
  ArrowRight, ShieldCheck, ChevronDown, Sun, Moon
} from 'lucide-react';

export const SalesMobileLayout = () => {
  const { currentUser, logout } = useAuth();
  const { sendOrderToCashier, syncStatus } = useSync();
  const { isDark, toggleTheme } = useTheme();

  // Tab aktif pencatat: 'stok' (Master Item) | 'nota' (Input Penjualan)
  const [activeSubTab, setActiveSubTab] = useState('stok');

  // Mode harga: 'grosir' | 'eceran'
  const [priceMode, setPriceMode] = useState('grosir');

  // Pelanggan
  const [customerName, setCustomerName] = useState('Toko Berkah Pak Haji (Grosir)');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);

  // Search katalog
  const [searchQuery, setSearchQuery] = useState('');

  // Metode pembayaran: 'tunai' | 'bca' | 'qris' | 'tempo'
  const [payMethod, setPayMethod] = useState('tunai');
  const [cashGiven, setCashGiven] = useState(700000);
  const [tempoDate, setTempoDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split('T')[0];
  });

  // Keranjang penjualan
  const [cart, setCart] = useState([
    {
      id: 'kopi-mix',
      name: 'Kopi Kapal Api Special Mix',
      barcode: '899275312345',
      uom: 'DUS',
      uomList: [
        { code: 'DUS', eceran: 130000, grosir: 126000, barcode: '899275312345' },
        { code: 'RENCENG', eceran: 13000, grosir: 12500, barcode: '899275310001' },
      ],
      qty: 5,
      price: 126000,
      subtotal: 630000,
    },
  ]);

  const [isSentSuccess, setIsSentSuccess] = useState(false);

  // Katalog master lengkap sembako (HPP/Modal Dirahasiakan dari Salesman)
  const MASTER_CATALOG = [
    {
      id: 'kopi-mix',
      name: 'Kopi Kapal Api Special Mix',
      barcode: '899275312345',
      category: 'Kopi & Teh',
      stokDus: 18,
      stokRenceng: 7,
      uomList: [
        { code: 'DUS', eceran: 130000, grosir: 126000, barcode: '899275312345', desc: 'Isi 12 Renceng' },
        { code: 'RENCENG', eceran: 13000, grosir: 12500, barcode: '899275310001', desc: 'Isi 10 Sachet' },
      ],
    },
    {
      id: 'sania-2l',
      name: 'Minyak Goreng Sania 2L',
      barcode: '899990912002',
      category: 'Minyak',
      stokDus: 25,
      stokRenceng: 2,
      uomList: [
        { code: 'KARTON', eceran: 210000, grosir: 205000, barcode: '899990912002', desc: 'Isi 6 Pouch' },
        { code: 'POUCH', eceran: 36000, grosir: 33500, barcode: '899990912001', desc: 'Refill 2 Liter' },
      ],
    },
    {
      id: 'beras-pandan',
      name: 'Beras Pandan Wangi 5kg',
      barcode: '8992345678901',
      category: 'Beras',
      stokDus: 12,
      stokRenceng: 4,
      uomList: [
        { code: 'BAL', eceran: 740000, grosir: 720000, barcode: '8992345678902', desc: 'Isi 10 Karung' },
        { code: 'KARUNG', eceran: 76000, grosir: 75000, barcode: '8992345678901', desc: 'Kemasan 5kg' },
      ],
    },
    {
      id: 'gulaku-1kg',
      name: 'Gula Pasir Gulaku Murni 1kg',
      barcode: '8993456789012',
      category: 'Gula',
      stokDus: 30,
      stokRenceng: 9,
      uomList: [
        { code: 'DUS', eceran: 350000, grosir: 340000, barcode: '8993456789013', desc: 'Isi 20 Bks' },
        { code: 'BKS', eceran: 18000, grosir: 17500, barcode: '8993456789012', desc: 'Bungkus 1kg' },
      ],
    },
    {
      id: 'indomie-goreng',
      name: 'Indomie Goreng Original',
      barcode: '8994567890123',
      category: 'Mie & Bumbu',
      stokDus: 45,
      stokRenceng: 15,
      uomList: [
        { code: 'DUS', eceran: 125000, grosir: 122000, barcode: '8994567890123', desc: 'Isi 40 Bks' },
        { code: 'BKS', eceran: 3500, grosir: 3200, barcode: '8994567890124', desc: 'Bungkus 85g' },
      ],
    },
  ];

  const CUSTOMERS = [
    'Toko Berkah Pak Haji (Grosir)',
    'Toko Makmur (Langganan)',
    'Warung Bu Siti',
    'Pelanggan Umum (Cash)',
  ];

  // Hitung harga berdasarkan tarif grosir/eceran
  const getItemPrice = (uomItem, mode = priceMode) => {
    return mode === 'grosir' ? uomItem.grosir : uomItem.eceran;
  };

  // Tambah item ke keranjang dari katalog atau quick touch
  const handleAddItemToCart = (product, selectedUomCode = null) => {
    const uomChoice = selectedUomCode
      ? product.uomList.find((u) => u.code === selectedUomCode) || product.uomList[0]
      : product.uomList[0];

    const currentPrice = getItemPrice(uomChoice, priceMode);

    setCart((prev) => {
      const existIdx = prev.findIndex((i) => i.id === product.id && i.uom === uomChoice.code);
      if (existIdx > -1) {
        const next = [...prev];
        const item = next[existIdx];
        const newQty = item.qty + 1;
        next[existIdx] = { ...item, qty: newQty, subtotal: newQty * item.price };
        return next;
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          barcode: uomChoice.barcode || product.barcode,
          uom: uomChoice.code,
          uomList: product.uomList,
          qty: 1,
          price: currentPrice,
          subtotal: currentPrice,
        },
      ];
    });

    // Pindah ke tab nota agar salesman bisa langsung melihat rincian belanja
    setActiveSubTab('nota');
  };

  // Ganti satuan dalam keranjang
  const handleChangeCartUom = (idx, newUomCode) => {
    setCart((prev) => {
      const next = [...prev];
      const item = next[idx];
      const foundUom = item.uomList.find((u) => u.code === newUomCode) || item.uomList[0];
      const price = getItemPrice(foundUom, priceMode);
      next[idx] = {
        ...item,
        uom: newUomCode,
        barcode: foundUom.barcode,
        price,
        subtotal: item.qty * price,
      };
      return next;
    });
  };

  // Ubah qty
  const handleUpdateQty = (idx, newQty) => {
    if (newQty <= 0) {
      handleRemoveCartItem(idx);
      return;
    }
    setCart((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], qty: newQty, subtotal: newQty * next[idx].price };
      return next;
    });
  };

  const handleRemoveCartItem = (idx) => {
    setCart((prev) => prev.filter((_, i) => i !== idx));
  };

  // Ganti mode harga (Grosir vs Eceran) -> perbarui semua harga di cart
  const handleTogglePriceMode = (newMode) => {
    setPriceMode(newMode);
    setCart((prev) =>
      prev.map((item) => {
        const foundUom = item.uomList.find((u) => u.code === item.uom) || item.uomList[0];
        const price = getItemPrice(foundUom, newMode);
        return {
          ...item,
          price,
          subtotal: item.qty * price,
        };
      })
    );
  };

  // Total Tagihan
  const totalAmount = cart.reduce((acc, i) => acc + i.subtotal, 0);
  const totalQty = cart.reduce((acc, i) => acc + i.qty, 0);
  const changeAmount = Math.max(0, Number(cashGiven || 0) - totalAmount);

  // Quick cash pills
  const handleSetQuickCash = (amt) => {
    if (amt === 'pas') setCashGiven(totalAmount);
    else setCashGiven(amt);
  };

  // Kirim nota ke kasir tablet
  const handleSendOrder = () => {
    if (!customerName.trim() || cart.length === 0) {
      alert('Nama pelanggan dan item belanja wajib diisi!');
      return;
    }

    sendOrderToCashier({
      salesman: currentUser?.name || 'Doni Saputra (Sales)',
      customer: customerName,
      itemsCount: cart.length,
      totalAmount,
      payMethod,
      cashGiven: payMethod === 'tunai' ? Number(cashGiven) : totalAmount,
      changeAmount: payMethod === 'tunai' ? changeAmount : 0,
      tempoDueDate: payMethod === 'tempo' ? tempoDate : null,
      items: cart,
    });

    setIsSentSuccess(true);
    setCart([]);
    setTimeout(() => setIsSentSuccess(false), 4000);
  };

  const filteredCatalog = MASTER_CATALOG.filter((item) =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.barcode.includes(searchQuery) ||
    item.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const isOnline = syncStatus === 'LISTENING' || syncStatus === 'CONNECTED';

  return (
    <div className="h-screen w-screen bg-[var(--ipos-bg-main)] text-[var(--ipos-text)] flex flex-col text-xs overflow-hidden select-none transition-colors duration-200">
      {/* Top Header Ponsel Salesman */}
      <div className="p-3 bg-[var(--ipos-bg-panel)] shrink-0 space-y-2 border-b border-[var(--ipos-border)]/50 shadow-md transition-colors">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-[var(--ipos-logo-bg)] text-[var(--ipos-logo-text)] font-black text-sm flex items-center justify-center ring-2 ring-[var(--ipos-accent)]/30 transition-colors">
              📱
            </div>
            <div>
              <h2 className="text-xs font-bold text-white flex items-center gap-1.5">
                HP Pencatat / Salesman ({currentUser?.name || 'Doni'})
              </h2>
              <p className="text-[10px] text-[var(--ipos-text-on-panel)]">2 Fitur: Master Item (Tanpa Modal) &amp; Input Penjualan Kasir</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              title={isDark ? 'Mode Terang' : 'Mode Gelap'}
              aria-label="Toggle tema gelap/terang"
              className="w-8 h-8 rounded-full bg-[var(--ipos-bg-main)] text-[var(--ipos-text)] flex items-center justify-center hover:opacity-85 transition cursor-pointer"
            >
              {isDark ? <Sun size={14} className="text-[var(--ipos-accent)]" /> : <Moon size={14} />}
            </button>
            <button
              onClick={logout}
              className="text-[10px] bg-[var(--ipos-bg-main)] hover:bg-[var(--ipos-bg-card)] text-[var(--ipos-text)] px-3 py-1.5 rounded-full border border-[var(--ipos-border)] flex items-center gap-1 transition cursor-pointer"
            >
              <LogOut size={11} /> Keluar
            </button>
          </div>
        </div>

        {/* Status Wi-Fi Direct Socket ala iPOS 5 */}
        <div className="bg-[var(--ipos-bg-main)] px-3 py-1.5 rounded-xl border border-[var(--ipos-accent)]/30 flex items-center justify-between text-[10px]">
          <span className="text-[var(--ipos-accent)] flex items-center gap-1.5 font-bold">
            <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-[var(--ipos-accent)] animate-pulse' : 'bg-[#B04A33]'}`} />
            {isOnline ? 'Wi-Fi Direct: Terhubung ke Kasir' : 'Wi-Fi Direct: Offline'}
          </span>
          <span className="text-[var(--ipos-text-muted)] font-mono">192.168.1.2:5175</span>
        </div>
      </div>

      {/* 2 Tab Fitur Eksklusif Pencatat (ala referensi HTML) */}
      <div className="p-3 pb-0 bg-[var(--ipos-bg-panel)] shrink-0 transition-colors">
        <div className="grid grid-cols-2 bg-[var(--ipos-bg-main)] p-1 rounded-2xl border border-[var(--ipos-border)] text-xs">
          <button
            onClick={() => setActiveSubTab('stok')}
            className={`py-2 rounded-xl font-bold text-center transition flex items-center justify-center gap-1.5 ${
              activeSubTab === 'stok'
                ? 'bg-[var(--ipos-nav-active-bg)] text-[var(--ipos-nav-active-text)] shadow'
                : 'text-[var(--ipos-nav-idle-text)] hover:text-white'
            }`}
          >
            📦 1. Master Item (Tanpa Modal)
          </button>
          <button
            onClick={() => setActiveSubTab('nota')}
            className={`py-2 rounded-xl font-bold text-center transition flex items-center justify-center gap-1.5 relative ${
              activeSubTab === 'nota'
                ? 'bg-[var(--ipos-nav-active-bg)] text-[var(--ipos-nav-active-text)] shadow'
                : 'text-[var(--ipos-nav-idle-text)] hover:text-white'
            }`}
          >
            📝 2. Input Penjualan Kasir
            {cart.length > 0 && (
              <span className="w-5 h-5 rounded-full bg-[var(--ipos-logo-bg)] text-[var(--ipos-logo-text)] text-[10px] font-bold flex items-center justify-center ml-1">
                {cart.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Konten Tab 1: Master Item (HPP Modal Dirahasiakan, Hanya Harga Jual) */}
      {activeSubTab === 'stok' && (
        <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-[var(--ipos-bg-canvas)] transition-colors">
          {/* Banner Proteksi Harga Modal */}
          <div className="bg-[var(--ipos-bg-input)] p-3 rounded-2xl border border-[var(--ipos-border)] text-[11px] flex items-center justify-between transition-colors">
            <span className="flex items-center gap-1.5 font-bold text-[var(--ipos-text)]">
              <Lock size={13} className="text-[var(--ipos-accent)]" /> Harga Modal / HPP Dirahasiakan
            </span>
            <span className="text-[var(--ipos-accent)] font-bold text-[10px] bg-[var(--ipos-accent-soft)] px-2 py-0.5 rounded-full border border-[var(--ipos-accent)]/30">
              Hanya Harga Jual
            </span>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search size={15} className="absolute left-3.5 top-3 text-[var(--ipos-text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="🔍 Cari nama item / barcode barang..."
              className="w-full bg-[var(--ipos-bg-card)] border border-[var(--ipos-border)] rounded-full pl-9 pr-4 py-2.5 text-xs text-[var(--ipos-text)] placeholder-[var(--ipos-text-muted)] focus:outline-none focus:border-[var(--ipos-accent)] focus:ring-2 focus:ring-[var(--ipos-accent)]/30 shadow-sm transition-colors"
            />
          </div>

          {/* Daftar Item Katalog */}
          <div className="space-y-2.5">
            {filteredCatalog.map((item) => (
              <div key={item.id} className="bg-[var(--ipos-bg-card)] p-3.5 rounded-2xl border border-[var(--ipos-border)] shadow-sm space-y-2 transition-colors">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-bold text-[13px] text-[var(--ipos-text)] leading-tight">{item.name}</h4>
                    <span className="text-[10px] text-[var(--ipos-text-muted)] font-mono">{item.barcode}</span>
                  </div>
                  <span className="text-[10px] font-bold bg-[var(--ipos-bg-input)] text-[var(--ipos-accent)] px-2 py-0.5 rounded-full">
                    {item.category}
                  </span>
                </div>

                {/* Sub-variasi UOM (Dus & Renceng/Pouch) dengan info stok & harga jual */}
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[var(--ipos-border)]/60">
                  {item.uomList.map((u) => (
                    <div key={u.code} className="bg-[var(--ipos-bg-canvas)] p-2.5 rounded-xl border border-[var(--ipos-border)]/70 flex flex-col justify-between transition-colors">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-[var(--ipos-text)]">{u.code}</span>
                          <span className="text-[9px] text-[var(--ipos-text-muted)]">{u.desc}</span>
                        </div>
                        <div className="text-[10px] text-[var(--ipos-accent)] font-semibold mt-0.5">
                          Stok: {u.code === 'DUS' || u.code === 'KARTON' || u.code === 'BAL' ? item.stokDus : item.stokRenceng} {u.code}
                        </div>
                        <div className="text-xs font-bold text-[var(--ipos-text)] mt-1">
                          {formatRupiah(priceMode === 'grosir' ? u.grosir : u.eceran)}
                        </div>
                      </div>
                      <button
                        onClick={() => handleAddItemToCart(item, u.code)}
                        className="mt-2 w-full py-1.5 rounded-lg bg-[var(--ipos-btn-primary-bg)] hover:bg-[var(--ipos-btn-primary-hover)] text-[var(--ipos-btn-primary-text)] text-[10px] font-bold flex items-center justify-center gap-1 transition shadow-sm cursor-pointer"
                      >
                        <Plus size={11} /> Ke Input Jual
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Konten Tab 2: Input Penjualan Kasir (Portrait POS Workspace) */}
      {activeSubTab === 'nota' && (
        <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-[var(--ipos-bg-canvas)] transition-colors">
          {isSentSuccess && (
            <div role="status" className="p-3 bg-[var(--pastel-mint)] text-[var(--ipos-text)] rounded-2xl flex items-center gap-2 font-bold shadow">
              <CheckCircle2 size={16} /> Pesanan terkirim ke antrean kasir tablet via Wi-Fi Direct!
            </div>
          )}

          {/* 1. Header Faktur Penjualan */}
          <div className="bg-[var(--ipos-bg-card)] p-3.5 rounded-2xl border border-[var(--ipos-border)] shadow-sm space-y-2.5 transition-colors">
            <div className="flex items-center justify-between border-b border-[var(--ipos-border)]/80 pb-2">
              <div>
                <span className="text-[10px] text-[var(--ipos-text-muted)] font-bold uppercase tracking-wider block">No. Faktur Penjualan:</span>
                <span className="font-mono font-bold text-[var(--ipos-accent)] text-sm">JL-20261120-0092</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-[var(--ipos-text-muted)] font-bold uppercase tracking-wider block">Kasir / Sales:</span>
                <span className="text-xs text-[var(--ipos-text)] font-medium">{currentUser?.name || 'Doni Saputra'}</span>
              </div>
            </div>

            {/* Pelanggan Selector */}
            <div className="space-y-1 relative">
              <label className="text-[11px] text-[var(--ipos-text-muted)] font-bold block">Pelanggan / Customer (iPOS 5):</label>
              <button
                type="button"
                onClick={() => setShowCustomerDropdown(!showCustomerDropdown)}
                className="w-full bg-[var(--ipos-bg-canvas)] border border-[var(--ipos-border)] rounded-xl p-2.5 text-xs text-[var(--ipos-text)] font-bold flex items-center justify-between text-left cursor-pointer"
              >
                <span className="flex items-center gap-1.5"><Store size={13} className="text-[var(--ipos-accent)]" /> {customerName}</span>
                <ChevronDown size={14} className="text-[var(--ipos-text-muted)]" />
              </button>

              {showCustomerDropdown && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-[var(--ipos-bg-card)] border border-[var(--ipos-border)] rounded-xl shadow-xl z-50 divide-y divide-[var(--ipos-border)]/60 overflow-hidden">
                  {CUSTOMERS.map((cust) => (
                    <button
                      key={cust}
                      type="button"
                      onClick={() => {
                        setCustomerName(cust);
                        setShowCustomerDropdown(false);
                      }}
                      className="w-full p-2.5 text-left text-xs text-[var(--ipos-text)] hover:bg-[var(--ipos-bg-input)] font-medium transition cursor-pointer"
                    >
                      🏪 {cust}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Mode Tarif Penjualan (Eceran vs Grosir) */}
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#d2dcce]/60">
              <div>
                <span className="text-[10px] text-[#627087] font-bold block mb-1">Gudang / Lokasi:</span>
                <div className="bg-[#f5f8f2] border border-[#d2dcce] rounded-lg px-2.5 py-1 text-[11px] text-[#1a2231] font-medium">
                  🏢 Toko Utama
                </div>
              </div>
              <div>
                <span className="text-[10px] text-[#627087] font-bold block mb-1">Tarif Penjualan:</span>
                <div className="flex items-center bg-[#f5f8f2] p-0.5 rounded-lg border border-[#d2dcce] text-xs">
                  <button
                    type="button"
                    onClick={() => handleTogglePriceMode('eceran')}
                    className={`flex-1 py-1 rounded-md font-bold text-[11px] transition ${
                      priceMode === 'eceran'
                        ? 'bg-[#1a2231] text-white shadow'
                        : 'text-[#627087] hover:text-[#1a2231]'
                    }`}
                  >
                    Eceran
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTogglePriceMode('grosir')}
                    className={`flex-1 py-1 rounded-md font-bold text-[11px] transition ${
                      priceMode === 'grosir'
                        ? 'bg-[#1a2231] text-white shadow'
                        : 'text-[#627087] hover:text-[#1a2231]'
                    }`}
                  >
                    Grosir
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Tombol Cepat Barang Laris (Quick Touch Pills) */}
          <div className="bg-white p-3 rounded-2xl border border-[#d2dcce] shadow-sm space-y-2">
            <span className="text-[10px] text-[#627087] font-bold uppercase tracking-wider block">
              ⚡ Tombol Cepat Barang Laris:
            </span>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px]">
              <button
                type="button"
                onClick={() => handleAddItemToCart(MASTER_CATALOG[0], 'RENCENG')}
                className="bg-[#eaf1e4] hover:bg-[#d2dcce] text-[#1a2231] font-bold px-3 py-1.5 rounded-xl whitespace-nowrap border border-[#d2dcce] transition"
              >
                ☕ Kopi Renceng
              </button>
              <button
                type="button"
                onClick={() => handleAddItemToCart(MASTER_CATALOG[0], 'DUS')}
                className="bg-[#ebd7a8] hover:bg-[#ebd7a8]/80 text-[#1a2231] font-bold px-3 py-1.5 rounded-xl whitespace-nowrap border border-[#d2dcce] transition"
              >
                📦 Kopi Dus
              </button>
              <button
                type="button"
                onClick={() => handleAddItemToCart(MASTER_CATALOG[1], 'POUCH')}
                className="bg-[#b8d995] hover:bg-[#cae6af] text-[#1f3314] font-bold px-3 py-1.5 rounded-xl whitespace-nowrap border border-[#b8d995] transition"
              >
                🍳 Sania Pouch
              </button>
              <button
                type="button"
                onClick={() => handleAddItemToCart(MASTER_CATALOG[1], 'KARTON')}
                className="bg-[#c6cbe8] hover:bg-[#c6cbe8]/80 text-[#1a2231] font-bold px-3 py-1.5 rounded-xl whitespace-nowrap border border-[#d2dcce] transition"
              >
                📦 Sania Karton
              </button>
            </div>
          </div>

          {/* 3. Tabel Item Penjualan Kasir */}
          <div className="bg-white rounded-2xl border border-[#d2dcce] overflow-hidden shadow-sm">
            <div className="bg-[#eaf1e4] px-3.5 py-2 border-b border-[#d2dcce] flex items-center justify-between text-[11px] font-bold text-[#1a2231]">
              <span>📋 Rincian Item Penjualan Kasir</span>
              <span className="text-[#3d5e28] font-mono font-bold">{cart.length} Jenis ({totalQty} Qty)</span>
            </div>

            <div className="divide-y divide-[#d2dcce]/60 max-h-60 overflow-y-auto p-2 space-y-2">
              {cart.length === 0 ? (
                <div className="text-center py-8 text-[#627087]">
                  <ShoppingCart size={28} className="mx-auto mb-1 opacity-30" />
                  <p className="font-semibold text-xs">Keranjang Belanja Masih Kosong</p>
                  <button
                    onClick={() => setActiveSubTab('stok')}
                    className="mt-2 text-[10px] text-[#3d5e28] font-bold underline"
                  >
                    Pilih barang dari Katalog Master →
                  </button>
                </div>
              ) : (
                cart.map((item, idx) => (
                  <div key={`${item.id}-${item.uom}`} className="bg-[#f5f8f2] p-2.5 rounded-xl border border-[#d2dcce]/70 space-y-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-bold text-[#1a2231] text-xs">{item.name}</div>
                        <div className="text-[10px] text-[#627087] font-mono">{item.barcode}</div>
                      </div>
                      <button
                        onClick={() => handleRemoveCartItem(idx)}
                        className="text-[#9E3D25] p-1 hover:bg-[#e8b8b8]/40 rounded-lg transition"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-[#d2dcce]/60 text-xs">
                      {/* UOM Selector */}
                      <select
                        value={item.uom}
                        onChange={(e) => handleChangeCartUom(idx, e.target.value)}
                        className="bg-white border border-[#d2dcce] rounded-lg px-2 py-1 text-[11px] font-bold text-[#1a2231] focus:outline-none"
                      >
                        {item.uomList?.map((u) => (
                          <option key={u.code} value={u.code}>
                            {u.code} ({formatRupiah(getItemPrice(u, priceMode))})
                          </option>
                        ))}
                      </select>

                      {/* Qty Stepper */}
                      <div className="flex items-center bg-white border border-[#d2dcce] rounded-lg overflow-hidden">
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(idx, item.qty - 1)}
                          className="px-2 py-1 text-[#1a2231] hover:bg-[#eaf1e4]"
                        >
                          <Minus size={11} />
                        </button>
                        <span className="w-8 text-center font-bold text-[11px]">{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(idx, item.qty + 1)}
                          className="px-2 py-1 text-[#1a2231] hover:bg-[#eaf1e4]"
                        >
                          <Plus size={11} />
                        </button>
                      </div>

                      {/* Subtotal */}
                      <div className="text-right">
                        <div className="font-bold text-xs text-[#3d5e28]">{formatRupiah(item.subtotal)}</div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* 4. Panel Finansial, Metode Pembayaran & Tombol Kirim */}
          <div className="bg-white p-3.5 rounded-2xl border border-[#d2dcce] shadow-sm space-y-3">
            {/* Total Display */}
            <div className="flex justify-between items-center pb-2 border-b border-[#d2dcce]">
              <div>
                <span className="text-[10px] text-[#627087] font-bold uppercase tracking-wider block">TOTAL TAGIHAN:</span>
                <span className="text-[10px] text-[#627087]">Total: {totalQty} barang</span>
              </div>
              <span className="text-2xl font-black text-[#3d5e28] font-mono">{formatRupiah(totalAmount)}</span>
            </div>

            {/* Pilihan Metode Bayar (Tunai, BCA, QRIS, Tempo) */}
            <div>
              <span className="text-[10px] text-[#47546b] font-bold block mb-1">Metode Pembayaran:</span>
              <div className="grid grid-cols-4 gap-1 text-[11px]">
                {[
                  { id: 'tunai', label: 'Tunai' },
                  { id: 'bca', label: 'BCA' },
                  { id: 'qris', label: 'QRIS' },
                  { id: 'tempo', label: 'Tempo' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPayMethod(m.id)}
                    className={`py-1.5 rounded-xl font-bold border transition text-center ${
                      payMethod === m.id
                        ? 'bg-[#1a2231] text-white border-[#1a2231] shadow'
                        : 'bg-[#f5f8f2] text-[#47546b] border-[#d2dcce] hover:bg-[#eaf1e4]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Input Tunai & Pecahan Cepat */}
            {payMethod === 'tunai' && (
              <div className="space-y-2 pt-2 border-t border-[#d2dcce]/70 bg-[#f5f8f2] p-2.5 rounded-xl border border-[#d2dcce]">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-[#47546b] font-bold">Uang Diterima (Rp):</span>
                  <input
                    type="number"
                    value={cashGiven}
                    onChange={(e) => setCashGiven(Number(e.target.value))}
                    className="w-36 bg-white border border-[#d2dcce] rounded-lg p-1.5 text-right font-mono font-bold text-sm text-[#1a2231] focus:outline-none focus:border-[#1a2231]"
                  />
                </div>

                <div className="flex items-center justify-end gap-1 text-[10px]">
                  <button type="button" onClick={() => handleSetQuickCash('pas')} className="bg-white hover:bg-[#eaf1e4] px-2 py-1 rounded-md border border-[#d2dcce] font-bold">Uang Pas</button>
                  <button type="button" onClick={() => handleSetQuickCash(500000)} className="bg-white hover:bg-[#eaf1e4] px-2 py-1 rounded-md border border-[#d2dcce] font-bold">500rb</button>
                  <button type="button" onClick={() => handleSetQuickCash(700000)} className="bg-white hover:bg-[#eaf1e4] px-2 py-1 rounded-md border border-[#d2dcce] font-bold">700rb</button>
                  <button type="button" onClick={() => handleSetQuickCash(1000000)} className="bg-white hover:bg-[#eaf1e4] px-2 py-1 rounded-md border border-[#d2dcce] font-bold">1 Jt</button>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-[#d2dcce]/60 font-bold">
                  <span className="text-[11px] text-[#47546b]">Kembalian:</span>
                  <span className="text-sm font-mono font-bold text-[#3d5e28]">{formatRupiah(changeAmount)}</span>
                </div>
              </div>
            )}

            {/* Tempo Date Picker */}
            {payMethod === 'tempo' && (
              <div className="space-y-2 pt-2 border-t border-[#d2dcce]/70 bg-[#f5f8f2] p-2.5 rounded-xl border border-[#d2dcce]">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-[#8A7A20]">Jatuh Tempo:</span>
                  <input
                    type="date"
                    value={tempoDate}
                    onChange={(e) => setTempoDate(e.target.value)}
                    className="bg-white border border-[#d2dcce] rounded-lg p-1 text-xs text-[#1a2231] font-medium"
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-[#627087]">Total Piutang Bon:</span>
                  <span className="text-[#8A7A20] font-mono">{formatRupiah(totalAmount)}</span>
                </div>
              </div>
            )}

            {/* Tombol Aksi */}
            <div className="grid grid-cols-4 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCart([])}
                disabled={cart.length === 0}
                className="col-span-1 py-3 rounded-2xl bg-white border border-[#d2dcce] text-[#9E3D25] hover:bg-[#e8b8b8]/20 disabled:opacity-40 font-bold text-xs flex flex-col items-center justify-center transition"
                title="Batal Transaksi"
              >
                <span>❌</span>
                <span className="text-[9px]">Batal</span>
              </button>
              <button
                type="button"
                onClick={handleSendOrder}
                disabled={cart.length === 0}
                className="col-span-3 py-3 rounded-2xl bg-[#1a2231] hover:bg-[#242c42] disabled:opacity-40 text-white font-bold text-xs shadow-lg flex items-center justify-center gap-2 transition"
              >
                <Send size={14} className="text-[#b8d995]" />
                <span>KIRIM KE KASIR (WI-FI DIRECT)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
