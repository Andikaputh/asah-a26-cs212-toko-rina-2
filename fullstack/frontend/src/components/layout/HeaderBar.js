export function renderHeaderBar() {
  return `
  <!-- 1. TOP BAR ROLE SWITCHER & STATUS SISTEM   -->
  <!-- ========================================== -->
  <header id="app-header-bar" class="bg-slate-900 border-b border-slate-800 px-3 sm:px-4 py-2 w-full max-w-full flex flex-wrap items-center justify-between gap-2 sm:gap-3">
    <div class="flex items-center gap-2.5 sm:gap-3 max-w-full min-w-0">
      <img src="./icon-192.png" alt="Toko Rina 2" class="w-9 h-9 rounded-lg object-cover border border-slate-700 shrink-0" />
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-2">
          <span class="font-bold text-white text-sm tracking-tight whitespace-nowrap">Toko Rina 2</span>
          <span class="text-[11px] font-mono font-semibold text-slate-400 whitespace-nowrap">F-POS26</span>
        </div>
        <div class="text-[11px] text-slate-400 flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <button type="button" onclick="bukaModalPairingKasir()" class="hover:text-emerald-300 text-emerald-400 font-semibold inline-flex flex-wrap items-center gap-1.5 cursor-pointer transition text-left" title="Buka QR Code Pairing untuk Menghubungkan HP Pencatat">
            <span class="inline-block w-2 h-2 rounded-full bg-emerald-400 shrink-0" aria-hidden="true"></span>
            <span id="header-wifi-text" class="whitespace-nowrap font-mono">Wi-Fi Direct: 192.168.18.25:5001</span>
            <span class="bg-sky-500/20 text-sky-300 px-1.5 py-0.5 rounded border border-sky-500/30 text-[11px] font-medium whitespace-nowrap">QR Pairing</span>
          </button>
          <span class="hidden sm:inline text-slate-400" aria-hidden="true">·</span>
          <button type="button" onclick="bukaModalPengelolaDatabase()" class="hover:text-sky-300 text-sky-400 font-semibold underline underline-offset-2 inline-flex items-center gap-1 cursor-pointer transition whitespace-nowrap" title="Buka Pengelola Database F-POS26 (Ekspor, Restore, Buat DB Baru)">
            <svg class="tr-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/></svg>
            <span>Kelola DB</span>
          </button>
        </div>
      </div>
    </div>

    <!-- USER SESSION PROFILE & SYSTEM ACTIONS -->
    <div class="flex flex-wrap items-center justify-start sm:justify-end gap-1.5 sm:gap-2 max-w-full">
      <!-- Info Karyawan yang Sedang Login -->
      <div class="flex items-center gap-2 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
        <div id="header-user-avatar" class="w-6 h-6 rounded-md bg-sky-600 text-white font-bold flex items-center justify-center text-xs" aria-hidden="true">
          👑
        </div>
        <div>
          <div id="header-user-name" class="text-xs font-bold text-white leading-tight">Admin</div>
          <div id="header-user-role" class="text-[11px] text-sky-400 font-semibold leading-tight">ADMINISTRATOR</div>
        </div>
      </div>

      <!-- Tombol Kembali ke Mode Sales HP (Khusus Pencatat dengan Izin Menu Ekstra) -->
      <button type="button" onclick="setMainRole('pencatat')" id="header-btn-back-pencatat" class="hidden px-3 py-1.5 rounded-lg font-semibold bg-sky-600 hover:bg-sky-500 text-white flex items-center gap-1.5 transition cursor-pointer text-xs">
        <span>Mode Sales HP</span>
      </button>

      <!-- Tombol Tutup Shift (Khusus Kasir) -->
      <button type="button" onclick="tutupShiftKasirModal()" id="header-btn-shift" class="hidden px-3 py-1.5 rounded-lg font-semibold bg-amber-600 hover:bg-amber-500 text-white flex items-center gap-1.5 transition cursor-pointer text-xs">
        <span>Tutup Shift</span>
      </button>

      <!-- Badge Notifikasi Pendaftar Karyawan Baru (Khusus Admin) -->
      <button type="button" id="header-btn-pending-users" onclick="bukaTabPersetujuanUser()" class="hidden px-2.5 py-1.5 rounded-lg font-semibold bg-sky-500/20 border border-sky-500/40 text-sky-300 hover:bg-sky-500/30 flex items-center gap-1.5 transition text-xs cursor-pointer" title="Klik untuk menyetujui pendaftaran karyawan baru">
        <span id="count-pending-users" class="font-mono font-bold">0</span> <span>Pendaftar Baru</span>
      </button>

      <!-- Badge Peringatan Stok Minimum -->
      <button type="button" id="header-warning-stok-min" onclick="bukaModalPeringatanStokMin()" class="hidden px-2.5 py-1.5 rounded-lg font-semibold bg-amber-500/20 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30 flex items-center gap-1.5 transition text-xs cursor-pointer" title="Klik untuk melihat daftar item yang stoknya mencapai batas minimum">
        <svg class="tr-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
        <span id="count-warning-stok-min" class="font-mono font-bold">0</span> <span>Item Menipis</span>
      </button>

      <!-- Kontrol Zoom Tampilan (A- / 100% / A+) -->
      <div class="flex items-center bg-slate-800/80 border border-slate-700 rounded-lg overflow-hidden text-xs" role="group" aria-label="Ukuran Tampilan">
        <button type="button" onclick="adjustUiZoom(-10)" class="px-2 py-1.5 font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer transition" title="Perkecil Tampilan" aria-label="Perkecil tampilan">A-</button>
        <button type="button" onclick="adjustUiZoom(0)" id="header-zoom-pct" class="ui-zoom-pct-label px-2 py-1.5 font-mono font-semibold text-sky-300 border-x border-slate-700 hover:bg-slate-700 cursor-pointer transition" title="Reset ke 100%" aria-label="Reset zoom ke 100 persen">100%</button>
        <button type="button" onclick="adjustUiZoom(10)" class="px-2 py-1.5 font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer transition" title="Perbesar Tampilan" aria-label="Perbesar tampilan">A+</button>
      </div>

      <!-- Tombol Ganti Tema (Terang / Gelap) -->
      <button type="button" id="btn-theme-toggle" onclick="toggleAppTheme()" class="px-2.5 py-1.5 rounded-lg font-semibold text-slate-200 bg-slate-800/80 border border-slate-700 hover:bg-slate-700 flex items-center gap-1.5 transition cursor-pointer text-xs" title="Ganti Tema Terang / Gelap" aria-label="Ganti tema terang atau gelap">
        🌙 Gelap
      </button>

      <!-- Tombol Kunci PIN / Keluar -->
      <button type="button" onclick="setMainRole('login')" class="px-3 py-1.5 rounded-lg font-semibold text-rose-300 bg-rose-950/40 border border-rose-800 hover:bg-rose-900/60 flex items-center gap-1.5 transition cursor-pointer text-xs">
        <svg class="tr-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
        <span>Kunci / Keluar</span>
      </button>
    </div>
  </header>

  <!-- ========================================== -->
`;
}
