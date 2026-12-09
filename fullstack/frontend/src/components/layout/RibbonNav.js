import {uiIcon} from '../ui/icons.js';
export function renderRibbonNav() {
  return `
    <!-- RIBBON MENU BAR 7 TAB RESMI F-POS26 -->
    <nav aria-label="Modul aplikasi" id="app-ribbon-nav" class="bg-slate-900 border-b border-slate-800 px-3 flex items-center gap-1 overflow-x-auto text-xs font-medium">
      <div class="tr-sidebar-brand">${uiIcon('store')}<span>Toko Rina <b>2</b><small>PERDAGANGAN & PERSEDIAAN</small></span></div>
      <div class="tr-sidebar-location">${uiIcon('store')}<span data-tr-store>Ruang operasional</span></div>
      <p class="tr-nav-label">RUANG KERJA</p>
      <button onclick="switchRibbonTab('dashboard')" aria-label="Ringkasan" title="Ringkasan" id="rtab-dashboard" class="px-4 py-2.5 text-sky-400 hover:text-white flex items-center gap-1.5 whitespace-nowrap font-bold">${uiIcon('dashboard')}<span class="tr-module-label">Ringkasan</span></button>
      <button onclick="switchRibbonTab('master')" aria-label="Master Data" title="Master Data" id="rtab-master" class="px-4 py-2.5 ribbon-tab-active flex items-center gap-1.5 whitespace-nowrap">${uiIcon('box')}<span class="tr-module-label">Master Data</span></button>
      <button onclick="switchRibbonTab('penjualan')" aria-label="Penjualan & Kasir" title="Penjualan & Kasir" id="rtab-penjualan" class="px-4 py-2.5 text-slate-400 hover:text-white flex items-center gap-1.5 whitespace-nowrap">${uiIcon('cart')}<span class="tr-module-label">Penjualan & Kasir</span></button>
      <button onclick="switchRibbonTab('pembelian')" aria-label="Pembelian" title="Pembelian" id="rtab-pembelian" class="px-4 py-2.5 text-slate-400 hover:text-white flex items-center gap-1.5 whitespace-nowrap">${uiIcon('truck')}<span class="tr-module-label">Pembelian</span></button>
      <button onclick="switchRibbonTab('persediaan')" aria-label="Persediaan" title="Persediaan" id="rtab-persediaan" class="px-4 py-2.5 text-slate-400 hover:text-white flex items-center gap-1.5 whitespace-nowrap">${uiIcon('box')}<span class="tr-module-label">Persediaan</span></button>
      <button onclick="switchRibbonTab('laporan')" aria-label="Laporan" title="Laporan" id="rtab-laporan" class="px-4 py-2.5 text-slate-400 hover:text-white flex items-center gap-1.5 whitespace-nowrap">${uiIcon('chart')}<span class="tr-module-label">Laporan</span></button>
      <button onclick="switchRibbonTab('admin-sys')" aria-label="Pengaturan" title="Pengaturan" id="rtab-admin-sys" class="px-4 py-2.5 text-amber-400 hover:text-white flex items-center gap-1.5 whitespace-nowrap font-semibold">${uiIcon('settings')}<span class="tr-module-label">Pengaturan</span></button>
      <div class="tr-sidebar-footer"><span class="tr-sidebar-avatar" data-tr-initials></span><div><strong data-tr-user></strong><small data-tr-role-label></small></div></div>
    </nav>

    <!-- SUB-TOOLBAR CONTAINER DINAMIS -->
    <div id="subtoolbar-container" class="bg-slate-900/80 border-b border-slate-800 px-4 py-2 flex items-center gap-2 overflow-x-auto text-xs">
      <!-- Sub-menu diisi otomatis via JavaScript -->
    </div>

`;
}
