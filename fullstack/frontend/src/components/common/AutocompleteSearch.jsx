/**
 * AutocompleteSearch.jsx
 * Input pencarian cepat barang dengan live dropdown auto-suggest ala iPOS 5.
 */

import React, { useState, useRef, useEffect } from 'react';
import { Search, Barcode, X } from 'lucide-react';
import { formatRupiah } from '../../utils/currencyFormatter';

export const AutocompleteSearch = ({ items = [], onSelectItem, placeholder = 'Ketik Nama Barang / Barcode (F1)...', autoFocus = false }) => {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const dropdownRef = useRef(null);

  // Filter items berdasarkan nama atau barcode
  const filteredItems = React.useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase().trim();
    return items
      .filter((item) => {
        const nameMatch = (item.name || item.namaBarang || '').toLowerCase().includes(q);
        const barcodeMatch = (item.barcode || '').toLowerCase().includes(q);
        return nameMatch || barcodeMatch;
      })
      .slice(0, 8); // Maksimal tampil 8 rekomendasi
  }, [items, query]);

  useEffect(() => {
    if (filteredItems.length > 0) {
      setIsOpen(true);
      setSelectedIndex(0);
    } else {
      setIsOpen(false);
    }
  }, [filteredItems]);

  const handleKeyDown = (e) => {
    if (!isOpen) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < filteredItems.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredItems[selectedIndex]) {
        handlePick(filteredItems[selectedIndex]);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const handlePick = (item) => {
    onSelectItem(item);
    setQuery('');
    setIsOpen(false);
    inputRef.current?.focus();
  };

  return (
    <div className="relative w-full">
      <div className="relative flex items-center">
        <Search className="absolute left-3 text-gray-400" size={16} />
        <input
          ref={inputRef}
          type="text"
          value={query}
          autoFocus={autoFocus}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => query.trim() && setIsOpen(true)}
          placeholder={placeholder}
          className="w-full bg-[#0d162d] text-gray-100 placeholder-gray-500 text-sm pl-9 pr-8 py-2 rounded-lg border border-gray-700 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
        />
        {query && (
          <button
            onClick={() => {
              setQuery('');
              setIsOpen(false);
            }}
            className="absolute right-2.5 text-gray-400 hover:text-white"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Floating Dropdown Suggestion */}
      {isOpen && filteredItems.length > 0 && (
        <div
          ref={dropdownRef}
          className="absolute z-50 left-0 right-0 mt-1 bg-[#0b1329] border border-gray-700 rounded-lg shadow-2xl overflow-hidden max-h-72 overflow-y-auto"
        >
          {filteredItems.map((item, idx) => (
            <div
              key={item.id}
              onClick={() => handlePick(item)}
              onMouseEnter={() => setSelectedIndex(idx)}
              className={`px-3 py-2.5 flex items-center justify-between cursor-pointer border-b border-gray-800/60 transition ${
                selectedIndex === idx ? 'bg-blue-600/30 text-white' : 'text-gray-300 hover:bg-gray-800/50'
              }`}
            >
              <div className="flex items-center gap-2">
                <Barcode size={16} className="text-gray-400" />
                <div>
                  <div className="font-medium text-xs sm:text-sm">{item.name || item.namaBarang}</div>
                  <div className="text-[11px] text-gray-400 font-mono">
                    {item.barcode} • Stok: <span className="text-amber-400 font-semibold">{item.stok || item.stock || 0}</span>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs sm:text-sm font-semibold text-emerald-400">
                  {formatRupiah(item.hargaJual || item.price || 0)}
                </div>
                <div className="text-[10px] text-gray-400">/{item.satuan || 'PCS'}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
