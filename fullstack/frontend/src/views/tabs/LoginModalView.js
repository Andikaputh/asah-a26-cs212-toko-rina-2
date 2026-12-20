export function renderLoginModal() {
  return `
  <div id="role-view-login" class="fixed inset-0 bg-slate-950/95 flex items-center justify-center p-4 z-50 overflow-y-auto">
    <div class="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 my-auto">
      
      <!-- HEADER AUTH TOKO -->
      <div class="text-center space-y-1.5 border-b border-slate-800 pb-3">
        <div class="flex items-center justify-between gap-2">
          <div class="inline-flex items-center gap-2 bg-slate-950 px-2.5 py-1 rounded-xl border border-sky-500/30 text-sky-400 font-bold text-xs">
            <img src="./logo-fpos26-light.svg" alt="RinaFlow" class="fpos-brand-logo w-6 h-6 rounded-md object-cover" /> RinaFlow <span class="text-[10px] font-mono opacity-80">v1.1.5</span>
          </div>
          <div class="flex items-center bg-slate-950 border border-slate-700 rounded-lg overflow-hidden text-xs shadow" title="Atur Ukuran Tampilan Layar">
            <button type="button" onclick="adjustUiZoom(-10)" class="px-2 py-1 font-bold text-slate-200 hover:bg-slate-800 cursor-pointer transition" title="Perkecil Tampilan">A-</button>
            <button type="button" onclick="adjustUiZoom(0)" class="ui-zoom-pct-label px-2 py-1 font-mono font-bold text-sky-300 border-x border-slate-700 hover:bg-slate-800 cursor-pointer transition" title="Reset ke 100%">100%</button>
            <button type="button" onclick="adjustUiZoom(10)" class="px-2 py-1 font-bold text-slate-200 hover:bg-slate-800 cursor-pointer transition" title="Perbesar Tampilan">A+</button>
          </div>
        </div>
        <h2 class="text-lg font-black text-white">Portal Masuk &amp; Pendaftaran Toko</h2>
        <p class="text-xs text-slate-400">Sistem Kasir POS &amp; Manajemen Toko Offline</p>
      </div>

      <!-- TAB PILIHAN: MASUK vs DAFTAR BARU -->
      <div class="grid grid-cols-2 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-bold">
        <button type="button" onclick="switchAuthTab('login')" id="auth-tab-btn-login" class="py-2 rounded-lg bg-sky-600 text-white shadow transition cursor-pointer flex items-center justify-center gap-1.5">
          <span>🔑</span> Masuk (Login)
        </button>
        <button type="button" onclick="switchAuthTab('register')" id="auth-tab-btn-register" class="py-2 rounded-lg text-slate-400 hover:text-white transition cursor-pointer flex items-center justify-center gap-1.5">
          <span>🏪</span> Daftar Toko / Akun
        </button>
      </div>

      <!-- TAB 1: FORM LOGIN -->
      <div id="auth-panel-login" class="space-y-3.5 text-xs">
        <div class="space-y-1">
          <label class="text-[11px] font-bold text-slate-300 block">Username / ID Pengguna:</label>
          <div class="relative">
            <input type="text" id="auth-login-username" value="" placeholder="Masukkan username toko Anda..." class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs font-bold focus:border-sky-500 focus:outline-none" onkeydown="if(event.key==='Enter') authSubmitLogin()">
          </div>
        </div>

        <div class="space-y-1">
          <label class="text-[11px] font-bold text-slate-300 block">Password / PIN:</label>
          <div class="relative">
            <input type="password" id="auth-login-password" value="" placeholder="Masukkan password / PIN..." class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs font-bold focus:border-sky-500 focus:outline-none pr-8" onkeydown="if(event.key==='Enter') authSubmitLogin()">
            <button type="button" onclick="togglePasswordVisibility('auth-login-password', this)" class="absolute right-2.5 top-2 text-slate-400 hover:text-white text-xs cursor-pointer">👁️</button>
          </div>
        </div>

        <button type="button" onclick="authSubmitLogin()" class="w-full py-2.5 bg-gradient-to-r from-sky-600 to-emerald-600 hover:from-sky-500 hover:to-emerald-500 text-white font-black rounded-xl text-xs shadow-lg transition flex items-center justify-center gap-2 cursor-pointer">
          <span>🚀</span> Masuk ke Aplikasi Toko
        </button>

        <!-- STATUS / KONFIGURASI SERVER LAPTOP (KHUSUS APK OFFLINE) -->
        <div id="auth-apk-server-bar" class="pt-2 border-t border-slate-800 flex items-center justify-between gap-2 text-[11px]">
          <div class="flex items-center gap-1.5 min-w-0">
            <span id="auth-server-dot" class="w-2 h-2 rounded-full bg-amber-400 shrink-0"></span>
            <span class="text-slate-400 truncate">Server: <b id="auth-server-label" class="text-slate-200 font-mono">localhost:5002</b></span>
          </div>
          <button type="button" onclick="bukaModalKoneksiQRPencatat()" class="shrink-0 bg-slate-800 hover:bg-slate-700 text-sky-400 font-bold px-2.5 py-1 rounded-lg border border-slate-700 cursor-pointer transition">
            📶 Scan QR / Atur IP
          </button>
        </div>

        <!-- INFO SINGKAT PANDUAN PENGGUNA BARU -->
        <div class="bg-sky-500/10 border border-sky-500/25 rounded-xl px-3 py-2 flex items-start gap-2 text-[11px] text-slate-300 leading-relaxed">
          <span class="w-4 h-4 rounded-full bg-sky-500 text-white text-[10px] font-black inline-flex items-center justify-center shrink-0 mt-0.5">?</span>
          <span>Baru pertama kali pakai? Setelah masuk, klik <strong class="text-sky-300">Bantuan / Panduan</strong> di kiri bawah sidebar untuk panduan lengkap tiap fitur.</span>
        </div>
      </div>

      <!-- TAB 2: FORM REGISTRASI TOKO BARU / KARYAWAN -->
      <div id="auth-panel-register" class="hidden space-y-3 text-xs">
        <div class="space-y-1">
          <label class="text-[11px] font-bold text-slate-300 block">Jenis Pendaftaran:</label>
          <select id="auth-reg-mode" onchange="window.onChangeAuthRegMode && window.onChangeAuthRegMode(this.value)" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sky-300 text-xs font-bold focus:border-sky-500 focus:outline-none cursor-pointer">
            <option value="store">🏪 Daftar Toko Baru (Pemilik / Admin)</option>
            <option value="staff">👤 Daftar Karyawan (Gabung Toko Existing)</option>
          </select>
        </div>

        <div id="auth-reg-info-store" class="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-2.5 text-[11px] text-emerald-200">
          <p class="font-bold flex items-center gap-1.5"><span>🏪</span> Buat Ruang Toko Mandiri:</p>
          <p class="text-slate-400 text-[10px] mt-0.5">Toko Anda mendapat database &amp; Kode Toko terisolasi sendiri. Anda otomatis menjadi Admin pemilik toko.</p>
        </div>

        <div id="auth-reg-info-staff" class="hidden bg-amber-500/10 border border-amber-500/30 rounded-xl p-2.5 text-[11px] text-amber-200">
          <p class="font-bold flex items-center gap-1.5"><span>ℹ️</span> Wajib Disetujui Admin:</p>
          <p class="text-slate-400 text-[10px] mt-0.5">Masukkan Kode Toko dari pemilik toko Anda. Akun berstatus <b>Pending</b> sampai disetujui Admin toko.</p>
        </div>

        <div id="auth-reg-staff-code-wrap" class="hidden space-y-1">
          <label class="text-[11px] font-bold text-slate-300 block">Kode Toko Tujuan:</label>
          <input type="text" id="auth-reg-store-code" placeholder="Contoh: TOKO-RINA-2" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs font-mono uppercase focus:border-sky-500 focus:outline-none">
        </div>

        <div class="space-y-1">
          <label id="auth-reg-nama-label" class="text-[11px] font-bold text-slate-300 block">Nama Lengkap Pemilik:</label>
          <input type="text" id="auth-reg-nama" placeholder="Contoh: Dewi Lestari" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:border-sky-500 focus:outline-none">
        </div>

        <div id="auth-reg-store-fields" class="space-y-3">
          <div class="space-y-1">
            <label class="text-[11px] font-bold text-slate-300 block">Nama Toko / Usaha:</label>
            <input type="text" id="auth-reg-toko" placeholder="Contoh: Toko Sumber Rejeki" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:border-sky-500 focus:outline-none">
          </div>

          <div class="space-y-1">
            <label class="text-[11px] font-bold text-slate-300 block">Alamat Toko (Opsional):</label>
            <input type="text" id="auth-reg-toko-alamat" placeholder="Contoh: Jl. Merdeka No. 12, Pasar Baru" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:border-sky-500 focus:outline-none">
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2">
          <div class="space-y-1">
            <label class="text-[11px] font-bold text-slate-300 block">Username Login:</label>
            <input type="text" id="auth-reg-username" placeholder="Contoh: dewi" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs font-mono focus:border-sky-500 focus:outline-none">
          </div>
          <div class="space-y-1">
            <label class="text-[11px] font-bold text-slate-300 block">Password / PIN:</label>
            <input type="password" id="auth-reg-password" placeholder="Min. 4 digit" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:border-sky-500 focus:outline-none">
          </div>
        </div>

        <div class="space-y-1">
          <label class="text-[11px] font-bold text-slate-300 block">No. HP / WhatsApp:</label>
          <input type="text" id="auth-reg-nohp" placeholder="Contoh: 0812-3456-7890" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:border-sky-500 focus:outline-none">
        </div>

        <div id="auth-reg-role-wrap" class="hidden space-y-1">
          <label class="text-[11px] font-bold text-slate-300 block">Permohonan Posisi / Tugas (Admin hanya 1 akun utama):</label>
          <select id="auth-reg-role" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs font-bold focus:border-sky-500">
            <option value="kasir">💳 Kasir POS (Layar Transaksi Meja Kasir Toko)</option>
            <option value="pencatat">📱 Pencatat / Salesman Lapangan (HP Android)</option>
          </select>
        </div>

        <button type="button" onclick="authSubmitRegister()" id="auth-reg-submit-btn" class="w-full py-2.5 bg-sky-600 hover:bg-sky-500 text-white font-black rounded-xl text-xs shadow-lg transition flex items-center justify-center gap-2 cursor-pointer mt-1">
          <span>🏪</span> Daftarkan Toko Baru
        </button>
      </div>

    </div>
  </div>

  <!-- ======================================================== -->
  <!-- MODAL: TAMBAH USER KASIR BARU (F.OS 26 SECURITY)          -->
  <!-- ======================================================== -->
  <div id="modal-tambah-user" class="hidden fixed inset-0 bg-black/85 flex items-center justify-center p-3 z-50 overflow-y-auto">
    <div class="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl text-xs text-slate-200 my-8">
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <div class="flex items-center gap-2">
          <span class="text-xl">➕</span>
          <h4 class="font-bold text-white text-sm" id="modal-user-title">Tambah Akun Pengguna Baru (F.OS 26)</h4>
        </div>
        <button type="button" onclick="tutupModalTambahUser()" class="text-slate-400 hover:text-white font-bold text-lg cursor-pointer">✕</button>
      </div>

      <div class="space-y-3">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="text-slate-400 font-bold block mb-1">Kode / User ID:</label>
            <input type="text" id="mu-kode" value="KASIR-02" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono font-bold focus:ring-1 focus:ring-sky-500">
          </div>
          <div>
            <label class="text-slate-400 font-bold block mb-1">Kelompok Akses / Role:</label>
            <select id="mu-role" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-bold focus:ring-1 focus:ring-sky-500">
              <option value="Kasir POS" selected>💳 Kasir POS</option>
              <option value="Salesman Pencatat">📱 Salesman Pencatat</option>
              <option value="Supervisor Toko">🛡️ Supervisor Toko</option>
              <option value="Administrator">👑 Administrator</option>
            </select>
          </div>
        </div>

        <div>
          <label class="text-slate-400 font-bold block mb-1">Nama Lengkap Karyawan:</label>
          <input type="text" id="mu-nama" placeholder="Contoh: Siti Rahmawati" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-bold focus:ring-1 focus:ring-sky-500">
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="text-slate-400 font-bold block mb-1">PIN Login Cepat (4-6 Digit):</label>
            <input type="password" id="mu-pin" maxlength="6" placeholder="Contoh: 2468" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-center font-bold focus:ring-1 focus:ring-sky-500">
          </div>
          <div>
            <label class="text-slate-400 font-bold block mb-1">Batas Diskon Kasir (%):</label>
            <input type="number" id="mu-diskon" value="10" min="0" max="100" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-bold text-center focus:ring-1 focus:ring-sky-500">
          </div>
        </div>

        <div class="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1.5">
          <span class="text-[11px] text-slate-400 font-bold block">Hak Izin Kasir Tambahan:</span>
          <label class="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" id="mu-izin-reprint" checked class="rounded border-slate-700 text-sky-500">
            <span>Izinkan Cetak Ulang Nota Struk Kasir</span>
          </label>
          <label class="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" id="mu-izin-void" class="rounded border-slate-700 text-sky-500">
            <span>Izinkan Batal Transaksi (Void) tanpa PIN Admin</span>
          </label>
          <label class="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" id="mu-izin-harga" class="rounded border-slate-700 text-sky-500">
            <span>Izinkan Ubah Harga Jual Satuan di Layar Kasir</span>
          </label>
        </div>
      </div>

      <div class="flex justify-end gap-2 pt-3 border-t border-slate-800">
        <button type="button" onclick="tutupModalTambahUser()" class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold cursor-pointer">
          Batal
        </button>
        <button type="button" onclick="simpanUserBaruAction()" class="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold flex items-center gap-1.5 shadow-lg cursor-pointer">
          <span>💾</span> Simpan Akun Pengguna (F8)
        </button>
      </div>
    </div>
  </div>

`;
}
