export function renderHeaderBar() {
  return `
  <!-- 1. TOP BAR ROLE SWITCHER & STATUS SISTEM   -->
  <!-- ========================================== -->
  <header id="app-header-bar" class="bg-slate-900 border-b border-slate-800 px-2.5 sm:px-4 py-2 sm:py-2.5 w-full max-w-full flex flex-wrap items-center justify-between gap-2 sm:gap-3 shadow-md">
    <div class="flex items-center gap-2.5 sm:gap-3 max-w-full">
      <img src="./icon-192.png" alt="F-POS26" class="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover border border-sky-500/40 shadow shrink-0" />
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <span class="font-extrabold text-white text-xs sm:text-sm tracking-wide whitespace-nowrap">F-POS26</span>
        </div>
        <p class="text-[11px] text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1">
          <button type="button" onclick="bukaModalPairingKasir()" class="hover:text-emerald-300 text-emerald-400 font-bold inline-flex flex-wrap items-center gap-1.5 cursor-pointer transition text-left" title="Buka QR Code Pairing untuk Menghubungkan HP Pencatat">
            <span class="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>
            <span id="header-wifi-text" class="whitespace-nowrap">Wi-Fi Direct: 192.168.18.25:5001</span>
            <span class="bg-sky-500/20 text-sky-300 px-1.5 py-0.5 rounded border border-sky-500/30 text-[10px] font-mono whitespace-nowrap">📱 QR Pairing</span>
          </button>
          <span class="hidden sm:inline">•</span>
          <button type="button" onclick="bukaModalPengelolaDatabase()" class="hover:text-sky-300 text-sky-400 font-bold underline inline-flex items-center gap-1 cursor-pointer transition whitespace-nowrap" title="Buka Pengelola Database F-POS26 (Ekspor, Restore, Buat DB Baru)">
            <span>💾 Database: pos_tokorina2.sqlite (Kelola DB)</span>
          </button>
        </p>
      </div>
    </div>

    <!-- USER SESSION PROFILE & LOGOUT -->
    <div class="flex flex-wrap items-center justify-start sm:justify-end gap-1.5 sm:gap-2 max-w-full">
      <!-- Info Karyawan yang Sedang Login -->
      <div class="flex items-center gap-2 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 shadow-inner">
        <div id="header-user-avatar" class="w-6 h-6 rounded-lg bg-sky-600 text-white font-bold flex items-center justify-center text-xs shadow">
          👑
        </div>
        <div>
          <div id="header-user-name" class="text-xs font-bold text-white leading-tight">Admin</div>
          <div id="header-user-role" class="text-[10px] text-sky-400 font-semibold leading-tight">ADMINISTRATOR</div>
        </div>
      </div>

      <!-- Tombol Kembali ke Mode Sales HP (Khusus Pencatat dengan Izin Menu Ekstra) -->
      <button type="button" onclick="setMainRole('pencatat')" id="header-btn-back-pencatat" class="hidden px-3 py-1.5 rounded-lg font-bold bg-sky-600 hover:bg-sky-500 text-white flex items-center gap-1.5 transition shadow cursor-pointer text-xs">
        <span>📱</span> Mode Sales HP
      </button>

      <!-- Tombol Tutup Shift (Khusus Kasir) -->
      <button type="button" onclick="tutupShiftKasirModal()" id="header-btn-shift" class="hidden px-3 py-1.5 rounded-lg font-bold bg-amber-600 hover:bg-amber-500 text-white flex items-center gap-1.5 transition shadow cursor-pointer text-xs">
        <span>💰</span> Tutup Shift
      </button>

      <!-- Badge Notifikasi Pendaftar Karyawan Baru (Khusus Admin) -->
      <button type="button" id="header-btn-pending-users" onclick="bukaTabPersetujuanUser()" class="hidden px-2.5 py-1.5 rounded-xl font-bold bg-sky-500/20 border border-sky-500/40 text-sky-300 hover:bg-sky-500/30 flex items-center gap-1.5 transition text-xs shadow cursor-pointer" title="Klik untuk menyetujui pendaftaran karyawan baru">
        <span>🔔</span> <span id="count-pending-users">0</span> Pendaftar Baru
      </button>

      <!-- Badge Peringatan Stok Minimum -->
      <button type="button" id="header-warning-stok-min" onclick="bukaModalPeringatanStokMin()" class="hidden px-2.5 py-1.5 rounded-xl font-bold bg-amber-500/20 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30 flex items-center gap-1.5 transition text-xs shadow cursor-pointer animate-pulse" title="Klik untuk melihat daftar item yang stoknya mencapai batas minimum">
        <span>⚠️</span> <span id="count-warning-stok-min">0</span> Item Menipis!
      </button>

      <!-- Kontrol Zoom Tampilan (A- / 100% / A+) -->
      <div class="flex items-center bg-slate-800/80 border border-slate-700 rounded-lg overflow-hidden text-xs shadow" title="Atur Ukuran Tampilan Layar">
        <button type="button" onclick="adjustUiZoom(-10)" class="px-2 py-1.5 font-bold text-slate-200 hover:bg-slate-700 cursor-pointer transition" title="Perkecil Tampilan">A-</button>
        <button type="button" onclick="adjustUiZoom(0)" id="header-zoom-pct" class="ui-zoom-pct-label px-2 py-1.5 font-mono font-bold text-sky-300 border-x border-slate-700 hover:bg-slate-700 cursor-pointer transition" title="Reset ke 100%">100%</button>
        <button type="button" onclick="adjustUiZoom(10)" class="px-2 py-1.5 font-bold text-slate-200 hover:bg-slate-700 cursor-pointer transition" title="Perbesar Tampilan">A+</button>
      </div>

      <!-- Tombol Ganti Tema (Terang / Gelap) -->
      <button type="button" id="btn-theme-toggle" onclick="toggleAppTheme()" class="px-2.5 py-1.5 rounded-lg font-bold text-slate-200 bg-slate-800/80 border border-slate-700 hover:bg-slate-700 flex items-center gap-1.5 transition cursor-pointer text-xs shadow" title="Ganti Tema Terang / Gelap">
        🌙 Gelap
      </button>

      <!-- Tombol Kunci PIN / Keluar -->
      <button type="button" onclick="setMainRole('login')" class="px-3 py-1.5 rounded-lg font-bold text-rose-300 bg-rose-950/40 border border-rose-800 hover:bg-rose-900/60 flex items-center gap-1.5 transition cursor-pointer text-xs shadow">
        <span>🔒</span> Kunci PIN / Keluar
      </button>
    </div>
  </header>

  <!-- ========================================== -->
`;
}
