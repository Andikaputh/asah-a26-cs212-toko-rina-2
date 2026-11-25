export function renderHeaderBar() {
  return `
  <!-- 1. TOP BAR ROLE SWITCHER & STATUS SISTEM   -->
  <!-- ========================================== -->
  <header id="app-header-bar" class="bg-slate-900 border-b border-slate-800 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-md">
    <div class="flex items-center gap-3">
      <div class="bg-sky-600 text-white font-black px-2.5 py-1 rounded text-sm tracking-wider shadow">
        iP5
      </div>
      <div>
        <div class="flex items-center gap-2">
          <span class="font-extrabold text-white text-sm tracking-wide">iPOS 5 STANDARD ANDROID</span>
          <span class="bg-sky-500/20 text-sky-300 text-[10px] px-2 py-0.5 rounded border border-sky-500/30 font-bold">EDISI KHUSUS UMKM TOKO</span>
        </div>
        <p class="text-[11px] text-slate-400 flex flex-wrap items-center gap-2">
          <button type="button" onclick="bukaModalPairingKasir()" class="hover:text-emerald-300 text-emerald-400 font-bold flex items-center gap-1.5 cursor-pointer transition" title="Buka QR Code Pairing untuk Menghubungkan HP Pencatat">
            <span class="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span id="header-wifi-text">Wi-Fi Direct: 192.168.18.25:5001</span>
            <span class="bg-sky-500/20 text-sky-300 px-1.5 py-0.5 rounded border border-sky-500/30 text-[10px] ml-1 font-mono">📱 QR Pairing</span>
          </button>
          <span>•</span>
          <button type="button" onclick="bukaModalPengelolaDatabase()" class="hover:text-sky-300 text-sky-400 font-bold underline flex items-center gap-1 cursor-pointer transition" title="Buka Pengelola Database iPOS 5 (Ekspor, Restore, Buat DB Baru)">
            <span>💾 Database: pos_tokorina2.sqlite (Kelola DB)</span>
          </button>
          <span>•</span>
          <span id="role-indicator-badge" class="font-bold text-emerald-300 bg-slate-950 px-2 py-0.5 rounded border border-emerald-500/30">👑 Mode: Administrator (Lengkap Semua Tab)</span>
        </p>
      </div>
    </div>

    <!-- USER SESSION PROFILE & LOGOUT -->
    <div class="flex items-center gap-2.5">
      <!-- Info Karyawan yang Sedang Login -->
      <div class="flex items-center gap-2 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 shadow-inner">
        <div id="header-user-avatar" class="w-6 h-6 rounded-lg bg-sky-600 text-white font-bold flex items-center justify-center text-xs shadow">
          👑
        </div>
        <div>
          <div id="header-user-name" class="text-xs font-bold text-white leading-tight">Ibu Rina (Owner)</div>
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

      <!-- Badge Peringatan Stok Minimum -->
      <button type="button" id="header-warning-stok-min" onclick="bukaModalPeringatanStokMin()" class="hidden px-2.5 py-1.5 rounded-xl font-bold bg-amber-500/20 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30 flex items-center gap-1.5 transition text-xs shadow cursor-pointer animate-pulse" title="Klik untuk melihat daftar item yang stoknya mencapai batas minimum">
        <span>⚠️</span> <span id="count-warning-stok-min">0</span> Item Menipis!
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
