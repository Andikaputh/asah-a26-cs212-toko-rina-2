/**
 * ProfilTokoStruk.jsx
 * Sub 2 Tab 7: Konfigurasi Identitas Toko, Header & Footer Struk Nota, serta Pengaturan Printer Thermal 58mm/80mm.
 */

import React, { useState } from 'react';
import { Store, Printer, Save, CheckCircle2 } from 'lucide-react';
import { APP_CONSTANTS } from '../../../../config/appConstants';

export const ProfilTokoStruk = () => {
  const [profile, setProfile] = useState({
    storeName: APP_CONSTANTS.STORE_NAME || 'TOKO RINA 2',
    address: 'Jl. Raya Perdagangan No. 45, Pasar Sentral',
    phone: '0812-3456-7890',
    receiptHeader: 'Selamat Datang di Toko Rina 2\nSedia Kebutuhan Pokok & Grosir',
    receiptFooter: 'Barang yang sudah dibeli\ntidak dapat ditukar/dikembalikan.\nTerima Kasih atas Kunjungan Anda!',
    printerType: 'bluetooth',
    paperWidth: '58mm',
    autoCut: true,
    kickDrawer: true,
  });

  const [saved, setSaved] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setProfile(prev => ({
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
            <Store className="text-amber-500" size={18} />
            Profil Toko & Pengaturan Struk Kasir
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            Kelola data identitas toko untuk header struk thermal, kontak, dan footer nota belanja.
          </p>
        </div>
        <button
          onClick={handleSave}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded shadow transition text-xs"
        >
          {saved ? <CheckCircle2 size={14} className="text-emerald-300" /> : <Save size={14} />}
          {saved ? 'Tersimpan!' : 'Simpan Perubahan'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Kolom Kiri: Data Identitas Toko */}
        <div className="bg-[#121c38] border border-gray-800 rounded-lg p-4 space-y-3">
          <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider flex items-center gap-2">
            <Store size={14} className="text-blue-400" />
            Identitas Toko Fisik
          </h3>

          <div>
            <label className="block text-[11px] text-gray-400 mb-1">Nama Toko</label>
            <input
              type="text"
              name="storeName"
              value={profile.storeName}
              onChange={handleChange}
              className="w-full bg-[#0b1329] border border-gray-700 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-[11px] text-gray-400 mb-1">Alamat Lengkap</label>
            <textarea
              name="address"
              rows={2}
              value={profile.address}
              onChange={handleChange}
              className="w-full bg-[#0b1329] border border-gray-700 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-[11px] text-gray-400 mb-1">Nomor Telepon / WhatsApp</label>
            <input
              type="text"
              name="phone"
              value={profile.phone}
              onChange={handleChange}
              className="w-full bg-[#0b1329] border border-gray-700 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-[11px] text-gray-400 mb-1">Pesan Header Struk</label>
            <textarea
              name="receiptHeader"
              rows={2}
              value={profile.receiptHeader}
              onChange={handleChange}
              className="w-full bg-[#0b1329] border border-gray-700 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-[11px] text-gray-400 mb-1">Pesan Footer Struk</label>
            <textarea
              name="receiptFooter"
              rows={3}
              value={profile.receiptFooter}
              onChange={handleChange}
              className="w-full bg-[#0b1329] border border-gray-700 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Kolom Kanan: Pengaturan Printer Thermal */}
        <div className="bg-[#121c38] border border-gray-800 rounded-lg p-4 space-y-4">
          <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider flex items-center gap-2">
            <Printer size={14} className="text-emerald-400" />
            Konfigurasi Printer Kasir Thermal
          </h3>

          <div>
            <label className="block text-[11px] text-gray-400 mb-1">Koneksi Printer</label>
            <select
              name="printerType"
              value={profile.printerType}
              onChange={handleChange}
              className="w-full bg-[#0b1329] border border-gray-700 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
            >
              <option value="bluetooth">Bluetooth Thermal POS (Default Android)</option>
              <option value="usb">USB OTG ESC/POS</option>
              <option value="network">LAN / Wi-Fi Network Printer</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-gray-400 mb-1">Lebar Kertas Struk</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setProfile(p => ({ ...p, paperWidth: '58mm' }))}
                className={`py-2 text-center rounded border text-xs font-bold ${
                  profile.paperWidth === '58mm'
                    ? 'bg-blue-600/30 border-blue-500 text-blue-200'
                    : 'bg-[#0b1329] border-gray-700 text-gray-400'
                }`}
              >
                58 mm (Standar Saku/Mobile)
              </button>
              <button
                type="button"
                onClick={() => setProfile(p => ({ ...p, paperWidth: '80mm' }))}
                className={`py-2 text-center rounded border text-xs font-bold ${
                  profile.paperWidth === '80mm'
                    ? 'bg-blue-600/30 border-blue-500 text-blue-200'
                    : 'bg-[#0b1329] border-gray-700 text-gray-400'
                }`}
              >
                80 mm (Standar Kasir Toko Besar)
              </button>
            </div>
          </div>

          <div className="pt-2 border-t border-gray-800 space-y-2.5">
            <label className="flex items-center gap-2.5 text-xs text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                name="autoCut"
                checked={profile.autoCut}
                onChange={handleChange}
                className="rounded bg-[#0b1329] border-gray-700 text-blue-600 focus:ring-0"
              />
              <span>Aktifkan Perintah Auto-Cutter (Jika printer mendukung)</span>
            </label>

            <label className="flex items-center gap-2.5 text-xs text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                name="kickDrawer"
                checked={profile.kickDrawer}
                onChange={handleChange}
                className="rounded bg-[#0b1329] border-gray-700 text-blue-600 focus:ring-0"
              />
              <span>Buka Otomatis Laci Kas (Kick Cash Drawer via RJ11)</span>
            </label>
          </div>

          {/* Pratinjau Teks Struk Kecil */}
          <div className="mt-4 p-3 bg-white text-black font-mono text-[10px] rounded shadow-inner max-w-xs mx-auto border border-gray-300">
            <div className="text-center font-bold">{profile.storeName}</div>
            <div className="text-center text-[9px]">{profile.address}</div>
            <div className="text-center text-[9px]">Telp: {profile.phone}</div>
            <div className="border-b border-dashed border-gray-400 my-1"></div>
            <div className="text-center text-[8px] whitespace-pre-line">{profile.receiptHeader}</div>
            <div className="border-b border-dashed border-gray-400 my-1"></div>
            <div className="flex justify-between">
              <span>MINYAK GOR. 2L</span>
              <span>32.000</span>
            </div>
            <div className="flex justify-between">
              <span>GULA PASIR 1KG</span>
              <span>17.500</span>
            </div>
            <div className="border-b border-dashed border-gray-400 my-1"></div>
            <div className="flex justify-between font-bold">
              <span>TOTAL</span>
              <span>49.500</span>
            </div>
            <div className="border-b border-dashed border-gray-400 my-1"></div>
            <div className="text-center text-[8px] whitespace-pre-line">{profile.receiptFooter}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
