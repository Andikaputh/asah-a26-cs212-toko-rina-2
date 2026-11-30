export function renderRibbonNav() {
  return `
    <!-- RIBBON MENU BAR 7 TAB RESMI F-POS26 -->
    <nav id="app-ribbon-nav" class="bg-slate-900 border-b border-slate-800 px-3 flex items-center gap-1 overflow-x-auto text-xs font-medium">
      <button onclick="switchRibbonTab('master')" id="rtab-master" class="px-4 py-2.5 ribbon-tab-active flex items-center gap-1.5 whitespace-nowrap">
        <span>📦</span> 1. Master Data
      </button>
      <button onclick="switchRibbonTab('pembelian')" id="rtab-pembelian" class="px-4 py-2.5 text-slate-400 hover:text-white flex items-center gap-1.5 whitespace-nowrap">
        <span>🚚</span> 2. Pembelian
      </button>
      <button onclick="switchRibbonTab('penjualan')" id="rtab-penjualan" class="px-4 py-2.5 text-slate-400 hover:text-white flex items-center gap-1.5 whitespace-nowrap">
        <span>🛒</span> 3. Penjualan
      </button>
      <button onclick="switchRibbonTab('persediaan')" id="rtab-persediaan" class="px-4 py-2.5 text-slate-400 hover:text-white flex items-center gap-1.5 whitespace-nowrap">
        <span>🔄</span> 4. Persediaan
      </button>
      <button onclick="switchRibbonTab('dashboard')" id="rtab-dashboard" class="px-4 py-2.5 text-sky-400 hover:text-white flex items-center gap-1.5 whitespace-nowrap font-bold">
        <span>📊</span> 5. Dashboard Laba Rugi
      </button>
      <button onclick="switchRibbonTab('laporan')" id="rtab-laporan" class="px-4 py-2.5 text-slate-400 hover:text-white flex items-center gap-1.5 whitespace-nowrap">
        <span>📑</span> 6. Laporan
      </button>
      <button onclick="switchRibbonTab('admin-sys')" id="rtab-admin-sys" class="px-4 py-2.5 text-amber-400 hover:text-white flex items-center gap-1.5 whitespace-nowrap font-semibold">
        <span>⚙️</span> 7. Pengaturan & Sistem
      </button>
    </nav>

    <!-- SUB-TOOLBAR CONTAINER DINAMIS -->
    <div id="subtoolbar-container" class="bg-slate-900/80 border-b border-slate-800 px-4 py-2 flex items-center gap-2 overflow-x-auto text-xs">
      <!-- Sub-menu diisi otomatis via JavaScript -->
    </div>

`;
}
