export function renderHeaderBar() {
  return `
  <!-- 1. SIDEBAR KIRI: BRAND + 7 MENU UTAMA + KONTROL SISTEM (ZOOM, TEMA, QR, DB, AKUN) -->
  <aside id="app-header-bar" class="bg-slate-900 border-r border-slate-800 w-48 sm:w-52 shrink-0 flex flex-col justify-between h-full overflow-hidden shadow-md transition-all duration-150">

    <!-- BAGIAN ATAS: BRAND (DIAM) + 7 TAB UTAMA (SCROLL MANDIRI HANYA JIKA LAYAR PENDEK) -->
    <div class="flex-1 min-h-0 flex flex-col min-w-0">
      <div class="sidebar-brand-header px-2.5 py-2.5 border-b border-slate-800 flex items-center justify-between gap-1.5 shrink-0">
        <div class="sidebar-brand-group flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
          <img src="./logo-fpos26-light.svg" alt="RinaFlow" class="fpos-brand-logo w-7 h-7 rounded-lg object-cover border border-sky-500/40 shadow shrink-0" />
          <div class="sidebar-label min-w-0 flex-1 overflow-hidden">
            <div class="font-extrabold text-white text-xs tracking-wide whitespace-nowrap truncate leading-tight">RinaFlow</div>
            <span class="fpos-version-license-badge text-[10px] font-mono text-sky-400 block max-w-full truncate leading-tight" title="Status Versi &amp; Lisensi RinaFlow">v1.1.5</span>
          </div>
        </div>
        <button type="button" onclick="window.toggleAppSidebar && window.toggleAppSidebar()" class="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer shrink-0" title="Lipat / Perlebar Sidebar">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/></svg>
        </button>
      </div>

      <!-- MENU UTAMA F.OS 26 (VERTIKAL DI SIDEBAR) -->
      <nav id="app-ribbon-nav" class="flex-1 min-h-0 overflow-y-auto p-1.5 flex flex-col gap-0.5 text-xs font-medium">
        <button onclick="switchRibbonTab('radar-pasar')" id="rtab-radar-pasar" class="hidden w-full text-left px-2.5 py-2 rounded-lg text-emerald-300 hover:text-white hover:bg-slate-800/70 flex items-center gap-2 whitespace-nowrap font-bold transition cursor-pointer" style="display:none" title="Radar Harga &amp; Peluang Pasar (Online)">
          <span class="shrink-0">📡</span><span class="sidebar-label truncate">1. Radar Pasar</span>
        </button>
        <button onclick="switchRibbonTab('master')" id="rtab-master" class="w-full text-left px-2.5 py-2 rounded-lg ribbon-tab-active flex items-center gap-2 whitespace-nowrap transition cursor-pointer" title="1. Master Data">
          <span class="shrink-0">📦</span><span class="sidebar-label truncate">1. Master Data</span>
        </button>
        <button onclick="switchRibbonTab('pembelian')" id="rtab-pembelian" class="w-full text-left px-2.5 py-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 flex items-center gap-2 whitespace-nowrap transition cursor-pointer" title="2. Pembelian">
          <span class="shrink-0">🚚</span><span class="sidebar-label truncate">2. Pembelian</span>
        </button>
        <button onclick="switchRibbonTab('penjualan')" id="rtab-penjualan" class="w-full text-left px-2.5 py-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 flex items-center gap-2 whitespace-nowrap transition cursor-pointer" title="3. Penjualan">
          <span class="shrink-0">🛒</span><span class="sidebar-label truncate">3. Penjualan</span>
        </button>
        <button onclick="switchRibbonTab('persediaan')" id="rtab-persediaan" class="w-full text-left px-2.5 py-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 flex items-center gap-2 whitespace-nowrap transition cursor-pointer" title="4. Persediaan">
          <span class="shrink-0">🔄</span><span class="sidebar-label truncate">4. Persediaan</span>
        </button>
        <button onclick="switchRibbonTab('dashboard')" id="rtab-dashboard" class="w-full text-left px-2.5 py-2 rounded-lg text-sky-400 hover:text-white hover:bg-slate-800/70 flex items-center gap-2 whitespace-nowrap font-bold transition cursor-pointer" title="5. Dashboard Laba Rugi">
          <span class="shrink-0">📊</span><span class="sidebar-label truncate">5. Laba Rugi</span>
        </button>
        <button onclick="switchRibbonTab('laporan')" id="rtab-laporan" class="w-full text-left px-2.5 py-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 flex items-center gap-2 whitespace-nowrap transition cursor-pointer" title="6. Laporan">
          <span class="shrink-0">📑</span><span class="sidebar-label truncate">6. Laporan</span>
        </button>
        <button onclick="switchRibbonTab('admin-sys')" id="rtab-admin-sys" class="w-full text-left px-2.5 py-2 rounded-lg text-amber-400 hover:text-white hover:bg-slate-800/70 flex items-center gap-2 whitespace-nowrap font-semibold transition cursor-pointer" title="7. Pengaturan & Sistem">
          <span class="shrink-0">⚙️</span><span class="sidebar-label truncate">7. Pengaturan</span>
        </button>
      </nav>
    </div>

    <!-- BAGIAN BAWAH SIDEBAR: STATUS JARINGAN, DB, ALERT, ZOOM, TEMA, PROFIL & KELUAR -->
    <div class="sidebar-footer-stack p-2 border-t border-slate-800 flex flex-col gap-1.5 text-[11px]">
      <!-- Tombol Kembali ke Mode Sales HP (Khusus Pencatat dengan Izin Menu Ekstra) -->
      <button type="button" onclick="setMainRole('pencatat')" id="header-btn-back-pencatat" class="hidden w-full px-2.5 py-1.5 rounded-lg font-bold bg-sky-600 hover:bg-sky-500 text-white flex items-center justify-center gap-1.5 transition shadow cursor-pointer text-xs" title="Mode Sales HP">
        <span>📱</span><span class="sidebar-label">Mode Sales HP</span>
      </button>

      <!-- Tombol Tutup Shift (Khusus Kasir) -->
      <button type="button" onclick="tutupShiftKasirModal()" id="header-btn-shift" class="hidden w-full px-2.5 py-1.5 rounded-lg font-bold bg-amber-600 hover:bg-amber-500 text-white flex items-center justify-center gap-1.5 transition shadow cursor-pointer text-xs" title="Tutup Shift">
        <span>💰</span><span class="sidebar-label">Tutup Shift</span><span class="sidebar-collapsed-only text-[10px] font-black tracking-tight">SHIFT</span>
      </button>

      <!-- Badge Notifikasi Pendaftar Karyawan Baru (Khusus Admin) -->
      <button type="button" id="header-btn-pending-users" onclick="bukaTabPersetujuanUser()" class="hidden w-full px-2 py-1.5 rounded-lg font-bold bg-sky-500/20 border border-sky-500/40 text-sky-300 hover:bg-sky-500/30 flex items-center justify-center gap-1.5 transition text-[11px] cursor-pointer" title="Klik untuk menyetujui pendaftaran karyawan baru">
        <span>🔔</span><span class="sidebar-label"><span id="count-pending-users">0</span> Pendaftar</span>
      </button>

      <!-- Badge Peringatan Stok Minimum -->
      <button type="button" id="header-warning-stok-min" onclick="bukaModalPeringatanStokMin()" class="hidden w-full px-2 py-1.5 rounded-lg font-bold bg-amber-500/20 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30 flex items-center justify-center gap-1.5 transition text-[11px] cursor-pointer animate-pulse" title="Klik untuk melihat daftar item yang stoknya mencapai batas minimum">
        <span>⚠️</span><span class="sidebar-label"><span id="count-warning-stok-min">0</span> Item Menipis!</span>
      </button>

      <!-- Wi-Fi Direct / QR Pairing -->
      <button type="button" onclick="bukaModalPairingKasir()" class="w-full px-2 py-1.5 rounded-lg bg-slate-950/70 border border-slate-800 hover:border-emerald-500/50 text-emerald-400 font-bold flex items-center gap-1.5 cursor-pointer transition text-left" title="Buka QR Code Pairing untuk Menghubungkan HP Pencatat">
        <span class="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>
        <span id="header-wifi-text" class="sidebar-label truncate text-[10px] flex-1">Wi-Fi Direct: 192.168.18.25:5002</span>
        <span class="sidebar-label bg-sky-500/20 text-sky-300 px-1 py-0.5 rounded text-[9px] font-mono shrink-0">QR</span>
      </button>

      <!-- Pengelola Database -->
      <button type="button" onclick="bukaModalPengelolaDatabase()" class="w-full px-2 py-1.5 rounded-lg bg-slate-950/70 border border-slate-800 hover:border-sky-500/50 text-sky-400 font-semibold flex items-center gap-1.5 cursor-pointer transition text-left" title="Buka Pengelola Database F.OS 26 (Ekspor, Restore, Buat DB Baru)">
        <span class="shrink-0">💾</span>
        <span id="sidebar-db-label" class="fpos-db-display-name sidebar-label truncate text-[10px]">Database Lokal</span>
      </button>

      <!-- Kontrol Zoom (A- / 100% / A+) & Tema (Terang/Gelap) -->
      <div class="sidebar-controls-row flex items-center gap-1">
        <div class="flex-1 flex items-center justify-between bg-slate-800/80 border border-slate-700 rounded-lg overflow-hidden text-[11px]" title="Atur Ukuran Tampilan Layar">
          <button type="button" onclick="adjustUiZoom(-10)" class="px-1.5 py-1 font-bold text-slate-200 hover:bg-slate-700 cursor-pointer transition" title="Perkecil Tampilan">A-</button>
          <button type="button" onclick="adjustUiZoom(0)" id="header-zoom-pct" class="ui-zoom-pct-label px-1 py-1 font-mono font-bold text-sky-300 border-x border-slate-700 hover:bg-slate-700 cursor-pointer transition text-[10px]" title="Reset ke 100%">100%</button>
          <button type="button" onclick="adjustUiZoom(10)" class="px-1.5 py-1 font-bold text-slate-200 hover:bg-slate-700 cursor-pointer transition" title="Perbesar Tampilan">A+</button>
        </div>
        <button type="button" id="btn-theme-toggle" onclick="toggleAppTheme()" class="px-2 py-1 rounded-lg font-bold text-slate-200 bg-slate-800/80 border border-slate-700 hover:bg-slate-700 flex items-center justify-center gap-1 transition cursor-pointer text-[11px] shrink-0" title="Ganti Tema Terang / Gelap">
          <span>🌙</span><span class="sidebar-label">Gelap</span>
        </button>
      </div>

      <!-- Tombol Mode Tampilan (Advance vs Clean) -->
      <button type="button" id="btn-ui-mode-toggle" onclick="window.toggleUiMode && window.toggleUiMode()" class="w-full px-2 py-1.5 rounded-lg bg-slate-950/70 border border-slate-800 hover:border-sky-500/50 text-slate-300 hover:text-white font-semibold flex items-center justify-between gap-1.5 cursor-pointer transition text-[11px]" title="Beralih antara Mode Advance dan Mode Clean">
        <span id="btn-ui-mode-label" class="sidebar-label truncate">Mode Clean</span>
        <span class="sidebar-label text-[9px] font-mono text-sky-400 shrink-0">UI</span>
      </button>

      <!-- Tombol Bantuan / Panduan Fitur (Mengikuti Hak Akses Role) -->
      <button type="button" id="btn-sidebar-help" onclick="window.openHelpCenter && window.openHelpCenter()" class="w-full px-2 py-1.5 rounded-lg bg-sky-600/15 hover:bg-sky-600/25 border border-sky-500/40 text-sky-400 font-bold flex items-center justify-between gap-1.5 cursor-pointer transition" title="Pusat Bantuan & Panduan Fitur (F1)">
        <span class="flex items-center gap-1.5 min-w-0">
          <span class="w-4 h-4 rounded-full bg-sky-500 text-white text-[10px] font-black inline-flex items-center justify-center shrink-0">?</span>
          <span class="sidebar-label truncate text-[11px]">Bantuan / Panduan</span>
        </span>
        <span class="sidebar-label text-[9px] font-mono opacity-75 shrink-0">F1</span>
      </button>

      <!-- Profil User & Kunci PIN / Keluar -->
      <div class="sidebar-user-card flex items-center justify-between gap-1.5 bg-slate-950 px-2 py-1.5 rounded-lg border border-slate-800">
        <div class="sidebar-user-info flex items-center gap-1.5 min-w-0">
          <div id="header-user-avatar" class="w-6 h-6 rounded-md bg-sky-600 text-white font-bold flex items-center justify-center text-xs shrink-0">
            👑
          </div>
          <div class="sidebar-label min-w-0">
            <div id="header-user-name" class="text-[11px] font-bold text-white leading-tight truncate">Admin</div>
            <div id="header-user-role" class="text-[9px] text-sky-400 font-semibold leading-tight truncate">ADMINISTRATOR</div>
          </div>
        </div>
        <button type="button" onclick="window.confirmLogoutWithHistoryCheck ? window.confirmLogoutWithHistoryCheck() : setMainRole('login')" class="px-2 py-1 rounded-md font-bold text-rose-300 bg-rose-950/60 border border-rose-800 hover:bg-rose-900/70 flex items-center justify-center transition cursor-pointer text-[11px] shrink-0" title="Kunci PIN / Keluar">
          <span class="clean-hide-emoji">🔒</span><svg class="clean-nav-svg w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg><span class="clean-only-inline text-[10px] ml-1">Kunci</span>
        </button>
      </div>
    </div>
  </aside>
`;
}
