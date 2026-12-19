export function renderKasirStandalone() {
  return `
  <main id="role-view-kasir" class="hidden flex-1 min-h-0 overflow-y-auto p-4 max-w-7xl w-full mx-auto space-y-4">
    <!-- TOP BAR KASIR SHIFT INFO -->
    <div class="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow">
      <div class="flex items-center gap-3">
        <div class="w-11 h-11 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xl border border-emerald-500/30">
          💳
        </div>
        <div>
          <div class="flex items-center gap-2">
            <h2 class="text-base font-bold text-white">Layar Kasir Operasional (Kasir: Budi Santoso)</h2>
            <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">SHIFT 1 AKTIF</span>
          </div>
          <p class="text-xs text-slate-400">Modal Awal Laci: <strong class="text-white">Rp 1.500.000</strong> • Transaksi Berhasil Shift Ini: <strong class="text-emerald-400">2 Bon</strong></p>
        </div>
      </div>
      <div class="flex items-center gap-2">
        <button onclick="bukaLaciKasirDirect()" class="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold px-3 py-2 rounded-lg border border-slate-700 flex items-center gap-1.5 shadow">
          <span>🗄️</span> Buka Laci Kas (F12)
        </button>
        <button onclick="tutupShiftKasirModal()" class="bg-amber-600/30 hover:bg-amber-600/50 text-amber-300 border border-amber-500/40 text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 shadow">
          <span>📊</span> Rekap & Tutup Shift
        </button>
        <button onclick="setMainRole('login')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs px-3 py-2 rounded-lg border border-slate-700 flex items-center gap-1">
          🔒 Kunci Kasir
        </button>
      </div>
    </div>

    <!-- SUB-TABS KASIR -->
    <div class="flex items-center gap-2 bg-slate-900 p-1.5 rounded-xl border border-slate-800 text-xs">
      <button id="ktab-btn-pos" onclick="switchKasirSubTab('pos')" class="px-3.5 py-1.5 rounded-lg font-bold bg-sky-600 text-white shadow">
        🛒 1. Layar Transaksi Penjualan (F2)
      </button>
      <button id="ktab-btn-antrean" onclick="switchKasirSubTab('antrean')" class="px-3.5 py-1.5 rounded-lg font-bold text-slate-400 hover:text-white flex items-center gap-1.5">
        <span>📥 2. Antrean Bon Masuk (HP Pencatat)</span>
        <span class="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
      </button>
      <button id="ktab-btn-riwayat" onclick="switchKasirSubTab('riwayat')" class="px-3.5 py-1.5 rounded-lg font-bold text-slate-400 hover:text-white">
        📑 3. Struk Terakhir Shift Ini
      </button>
    </div>

    <!-- KONTEN 1: LAYAR TRANSAKSI KASIR LENGKAP -->
    <div id="kasir-panel-pos" class="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <!-- KOLOM KIRI (7/12): SCANNER & KERANJANG BELANJA -->
      <div class="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow space-y-3">
        <!-- BARCODE & QUICK BUTTONS -->
        <div class="space-y-2">
          <div class="flex gap-2">
            <input type="text" id="k-barcode-inp" placeholder="Scan Barcode / Tekan F1 untuk Cari..." class="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs font-mono">
            <button onclick="kasirScanEnter()" class="bg-sky-600 hover:bg-sky-500 text-white font-bold px-4 py-2 rounded-lg text-xs shadow">
              Enter (Scan)
            </button>
          </div>
          <div class="flex flex-wrap gap-1.5 text-xs">
            <span class="text-slate-400 text-[11px] self-center mr-1">⚡ Quick Touch:</span>
            <button onclick="kasirQuickAdd('Kopi Kapal Api (Renceng)', '899275310001', 'RENCENG', 13000)" class="bg-slate-800 hover:bg-slate-700 text-white text-[11px] px-2.5 py-1 rounded-lg border border-slate-700 font-semibold">
              ☕ Kopi Renceng (13rb)
            </button>
            <button onclick="kasirQuickAdd('Kopi Kapal Api (DUS)', '899275312345', 'DUS', 126000)" class="bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] px-2.5 py-1 rounded-lg border border-amber-500/30 font-semibold">
              📦 Kopi 1 Dus (126rb)
            </button>
            <button onclick="kasirQuickAdd('Minyak Sania 2L (Pouch)', '899990912001', 'POUCH', 34500)" class="bg-slate-800 hover:bg-slate-700 text-white text-[11px] px-2.5 py-1 rounded-lg border border-slate-700 font-semibold">
              🌻 Sania Pouch (34.5rb)
            </button>
            
          </div>
        </div>

        <!-- TABEL KERANJANG KASIR AKTIF -->
        <div class="overflow-x-auto border border-slate-800 rounded-xl">
          <table class="w-full text-left text-xs border-collapse">
            <thead>
              <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800 text-[11px]">
                <th class="p-2 w-8 text-center">No</th>
                <th class="p-2">Nama Barang Produk</th>
                <th class="p-2">Satuan</th>
                <th class="p-2 text-center w-20">Qty</th>
                <th class="p-2 text-right">Harga (Rp)</th>
                <th class="p-2 text-right">Subtotal (Rp)</th>
                <th class="p-2 text-center w-10">Hapus</th>
              </tr>
            </thead>
            <tbody id="k-cart-tbody" class="divide-y divide-slate-800 text-slate-300">
              <tr>
                <td class="p-2 text-center font-mono text-slate-500">1</td>
                <td class="p-2 font-bold text-white">Kopi Kapal Api Special Mix (DUS)</td>
                <td class="p-2 font-semibold text-amber-300">DUS</td>
                <td class="p-2 text-center">
                  <input type="number" value="5" min="1" oninput="hitungKasirTotal()" class="w-14 bg-slate-950 border border-slate-700 rounded p-1 text-center font-bold text-white text-xs">
                </td>
                <td class="p-2 text-right font-mono">126.000</td>
                <td class="p-2 text-right font-mono font-bold text-white">630.000</td>
                <td class="p-2 text-center">
                  <button onclick="alert('Item dihapus dari keranjang!')" class="text-red-400 hover:text-red-300 font-bold">✕</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- FOOTER KERANJANG -->
        <div class="flex justify-between items-center text-xs text-slate-400 pt-1">
          <span>Shortcut Keyboard: <strong class="text-slate-300">F2 (Barang) • F7 (Bayar) • F9 (Pending) • F12 (Laci)</strong></span>
          <button onclick="kosongkanKeranjangKasir()" class="text-red-400 hover:underline">
            🗑️ Kosongkan Keranjang
          </button>
        </div>
      </div>

      <!-- KOLOM KANAN (5/12): PEMBAYARAN KASIR & KEMBALIAN OTOMATIS -->
      <div class="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow space-y-4 flex flex-col justify-between">
        <div class="space-y-3">
          <!-- INFO FAKTUR & PELANGGAN -->
          <div class="bg-slate-950 p-3 rounded-xl border border-slate-800 grid grid-cols-2 gap-2 text-xs">
            <div>
              <span class="text-slate-400 block mb-0.5">No. Faktur Jual:</span>
              <span class="font-mono font-bold text-sky-400 text-sm">#JL-20261118-0003</span>
            </div>
            <div>
              <span class="text-slate-400 block mb-0.5">Pilih Pelanggan:</span>
              <select class="w-full bg-slate-900 border border-slate-700 rounded p-1 text-white font-bold text-xs">
                <option>Umum / Eceran (Cash)</option>
                <option selected>Toko Berkah Pak Haji (Langganan)</option>
                <option>Toko Makmur (Langganan)</option>
              </select>
            </div>
          </div>

          <!-- GRAND TOTAL RAKSASA -->
          <div class="bg-slate-950 p-4 rounded-xl border border-emerald-500/40 text-right shadow-inner">
            <span class="text-xs text-slate-400 font-bold block mb-1 uppercase tracking-wider">TOTAL TAGIHAN BELANJA:</span>
            <div class="text-4xl font-black text-emerald-400" id="kasir-only-total">Rp 630.000</div>
          </div>

          <!-- METODE BAYAR -->
          <div>
            <label class="text-xs text-slate-400 font-bold block mb-1.5">METODE PEMBAYARAN:</label>
            <div class="grid grid-cols-3 gap-2 text-xs">
              <button onclick="setKasirMetode('tunai')" id="k-metode-tunai" class="p-2 rounded-lg font-bold bg-emerald-600 text-white border border-emerald-500 text-center shadow">
                💵 TUNAI
              </button>
              <button onclick="setKasirMetode('qris')" id="k-metode-qris" class="p-2 rounded-lg font-bold bg-slate-800 text-slate-300 hover:text-white border border-slate-700 text-center">
                📱 QRIS
              </button>
              <button onclick="setKasirMetode('tempo')" id="k-metode-tempo" class="p-2 rounded-lg font-bold bg-slate-800 text-slate-300 hover:text-white border border-slate-700 text-center">
                ⏱️ BON TEMPO
              </button>
            </div>
          </div>

          <!-- INPUT UANG TUNAI DITERIMA & TOMBOL PECAHAN CEPAT -->
          <div id="k-box-tunai" class="space-y-2">
            <div class="flex justify-between items-center">
              <label class="text-xs text-slate-400 font-bold">Uang Diterima (Rp):</label>
              <div class="flex gap-1">
                <button onclick="isiUangCepatKasir(630000)" class="text-[10px] bg-slate-800 hover:bg-slate-700 text-sky-300 px-2 py-0.5 rounded border border-slate-700 font-bold">Uang Pas</button>
                <button onclick="isiUangCepatKasir(700000)" class="text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 px-2 py-0.5 rounded border border-slate-700">700rb</button>
                <button onclick="isiUangCepatKasir(1000000)" class="text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 px-2 py-0.5 rounded border border-slate-700">1 Jt</button>
              </div>
            </div>
            <input type="number" id="k-uang-diterima" value="700000" oninput="hitungKasirKembalian()" class="w-full bg-slate-950 border border-emerald-500 rounded-xl p-2.5 text-2xl font-black text-emerald-400 text-right">
            
            <!-- KEMBALIAN -->
            <div class="bg-slate-950 p-3 rounded-xl border border-slate-800 flex justify-between items-center text-xs">
              <span class="text-slate-400 font-bold uppercase">UANG KEMBALIAN:</span>
              <span class="text-2xl font-black text-white" id="k-kembalian-txt">Rp 70.000</span>
            </div>
          </div>
        </div>

        <!-- TOMBOL BAYAR BESAR -->
        <div class="pt-2">
          <button onclick="prosesBayarKasirAction()" class="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black py-3.5 rounded-xl text-base shadow-xl flex items-center justify-center gap-2">
            <span>🖨️</span> PROSES BAYAR & CETAK STRUK (F7)
          </button>
        </div>
      </div>
    </div>

    <!-- KONTEN 2: ANTREAN NOTA DARI HP PENCATAT -->
    <div id="kasir-panel-antrean" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
      <div class="flex justify-between items-center border-b border-slate-800 pb-3">
        <div>
          <h3 class="text-base font-bold text-white flex items-center gap-2">
            <span>📥</span> Antrean Nota Bon Pesanan Masuk (Wi-Fi Direct P2P)
          </h3>
          <p class="text-xs text-slate-400">Pesanan yang dicatat pramuniaga/salesman di lorong toko langsung terkirim seketika tanpa internet.</p>
        </div>
        <span class="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
          1 Bon Siap Diproses Kasir
        </span>
      </div>

      <!-- KARTU NOTA BON MASUK -->
      <div class="bg-slate-950 p-4 rounded-xl border border-amber-500/40 flex flex-wrap items-center justify-between gap-4 shadow">
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <span class="font-mono text-sm font-bold text-sky-400">#ORD-20261118-092</span>
            <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300">GROSIR (MIN 5 DUS)</span>
            <span class="text-xs text-slate-400">• Sales: <strong>Andi</strong> (HP Samsung A15)</span>
          </div>
          <p class="text-sm font-bold text-white">Toko Berkah Pak Haji</p>
          <p class="text-xs text-slate-300">Rincian Barang: <strong class="text-amber-300">5 Dus Kopi Kapal Api Special Mix</strong> @ Rp 126.000</p>
          <p class="text-xs font-black text-emerald-400">Total Pesanan: Rp 630.000</p>
        </div>
        <button onclick="tarikNotaKeKasir()" class="bg-amber-600 hover:bg-amber-500 text-white font-black text-xs px-5 py-3 rounded-xl shadow-lg flex items-center gap-2">
          <span>⚡</span> Tarik ke Kasir & Cetak Struk
        </button>
      </div>
    </div>

    <!-- KONTEN 3: STRUK TERAKHIR HARI INI -->
    <div id="kasir-panel-riwayat" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
      <h3 class="text-base font-bold text-white border-b border-slate-800 pb-3 flex items-center gap-2">
        <span>📑</span> Daftar Struk Penjualan Kasir Hari Ini
      </h3>
      <div class="overflow-x-auto border border-slate-800 rounded-xl">
        <table class="w-full text-left text-xs border-collapse">
          <thead>
            <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800">
              <th class="p-2.5">No. Struk</th>
              <th class="p-2.5">Jam</th>
              <th class="p-2.5">Pelanggan</th>
              <th class="p-2.5">Metode</th>
              <th class="p-2.5 text-right">Total Transaksi</th>
              <th class="p-2.5 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800 text-slate-300">
            <tr>
              <td class="p-2.5 font-mono text-sky-400 font-bold">#JL-20261118-0001</td>
              <td class="p-2.5">09:15</td>
              <td class="p-2.5 font-bold text-white">Toko Berkah Pak Haji</td>
              <td class="p-2.5"><span class="px-2 py-0.5 rounded text-[10px] bg-purple-500/20 text-purple-300 border border-purple-500/30">QRIS</span></td>
              <td class="p-2.5 text-right font-black text-white">Rp 630.000</td>
              <td class="p-2.5 text-center">
                <button onclick="alert('Mencetak ulang struk thermal #JL-20261118-0001...')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 px-2 py-1 rounded text-[11px] border border-slate-700">🖨️ Cetak Ulang</button>
              </td>
            </tr>
            <tr>
              <td class="p-2.5 font-mono text-sky-400 font-bold">#JL-20261118-0002</td>
              <td class="p-2.5">09:42</td>
              <td class="p-2.5 font-bold text-white">Pelanggan Umum</td>
              <td class="p-2.5"><span class="px-2 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">TUNAI</span></td>
              <td class="p-2.5 text-right font-black text-white">Rp 669.000</td>
              <td class="p-2.5 text-center">
                <button onclick="alert('Mencetak ulang struk thermal #JL-20261118-0002...')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 px-2 py-1 rounded text-[11px] border border-slate-700">🖨️ Cetak Ulang</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </main>


    <!-- ========================================== -->
  <!-- 4. ROLE VIEW 3: PENCATAT (HP SALESMAN)     -->
  <!-- ========================================== -->
  <main id="role-view-pencatat" class="hidden flex-1 min-h-0 overflow-y-auto p-3 max-w-md w-full mx-auto flex flex-col space-y-3">
    <!-- SMARTPHONE TOP HEADER (OFFLINE WI-FI DIRECT STATUS) -->
    <div class="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 shadow space-y-1.5">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <div class="w-8 h-8 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center font-bold text-base">
            📱
          </div>
          <div>
            <h2 id="pencatat-header-title" class="text-xs font-bold text-white">HP Pencatat / Salesman</h2>
          </div>
        </div>
        <div class="flex items-center gap-1.5">
          <button type="button" id="btn-pencatat-theme" onclick="window.toggleAppTheme && window.toggleAppTheme()" class="text-[10px] bg-slate-800 text-slate-200 hover:text-white px-2 py-1 rounded border border-slate-700 cursor-pointer font-bold" title="Ganti Tema Terang / Gelap">
            🌓 Tema
          </button>
          <button type="button" id="btn-pencatat-help" onclick="window.openHelpCenter && window.openHelpCenter()" class="text-[10px] bg-sky-600/20 text-sky-300 hover:bg-sky-600/35 border border-sky-500/40 font-bold px-2 py-1 rounded cursor-pointer" title="Panduan Penggunaan Pencatat">
            ? Bantuan
          </button>
          <button onclick="setMainRole('login')" class="text-[10px] bg-slate-800 text-slate-300 hover:text-white px-2 py-1 rounded border border-slate-700 cursor-pointer">
            🔒 Kunci
          </button>
        </div>
      </div>

      <!-- KONEKSI & PAIRING QR CODE KE KASIR (OFFLINE) -->
      <div class="bg-gradient-to-r from-slate-950 to-slate-900 p-2.5 rounded-xl border border-sky-500/40 space-y-2 shadow">
        <div class="flex items-center justify-between text-[11px]">
          <span id="pencatat-wifi-status" class="text-amber-400 flex items-center gap-1.5 font-bold">
            <span id="pencatat-wifi-dot" class="w-2 h-2 rounded-full bg-amber-400"></span>
            Belum Terhubung (Klik Scan QR)
          </span>
          <span id="pencatat-wifi-ip" class="text-slate-400 font-mono text-[10px]">-</span>
        </div>
        <div class="grid grid-cols-1 gap-1.5">
          <button type="button" onclick="bukaModalKoneksiQRPencatat()" class="w-full bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white font-bold text-xs py-2 px-3 rounded-xl shadow-lg flex items-center justify-center gap-2 cursor-pointer transition transform active:scale-98">
            <span>📷</span> Hubungkan ke Kasir (Scan QR Code)
          </button>
        </div>
        <!-- BAR AKSES MENU EKSTRA DARI MATRIX ADMIN -->
        <div id="pencatat-extra-matrix-bar" class="hidden pt-1.5 border-t border-slate-800 space-y-1.5">
          <div class="flex items-center justify-between text-[10px]">
            <span class="text-emerald-400 font-bold">🛡️ Izin Tambahan Aktif:</span>
            <span id="pencatat-extra-matrix-badges" class="text-slate-300 font-mono truncate max-w-[180px]">-</span>
          </div>
          <button type="button" onclick="bukaWorkspaceEkstraPencatat()" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2 px-3 rounded-xl shadow flex items-center justify-center gap-1.5 cursor-pointer transition">
            <span>🖥️</span> Buka Menu Tambahan (Persediaan / Kasir / Laporan)
          </button>
        </div>
      </div>
    </div>

    <!-- TAB FITUR EKSKLUSIF PENCATAT (2 TAB OFFLINE / 3 TAB ONLINE) -->
    <div id="pencatat-tabs-bar" class="grid grid-cols-2 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
      <button onclick="switchPencatatSubTab('stok')" id="ptab-stok" class="py-2 rounded-lg font-bold bg-sky-600 text-white text-center shadow cursor-pointer transition">
        📦 1. Master Item (Tanpa Modal)
      </button>
      <button onclick="switchPencatatSubTab('nota')" id="ptab-nota" class="py-2 rounded-lg font-bold text-slate-400 hover:text-white text-center cursor-pointer transition">
        📝 2. Input Penjualan Kasir
      </button>
      <button onclick="switchPencatatSubTab('telegram')" id="ptab-telegram" class="hidden py-2 rounded-lg font-bold text-slate-400 hover:text-white text-center cursor-pointer transition">
        🤖 3. Antrean Telegram <span id="ptab-telegram-badge" class="hidden ml-1 px-1.5 py-0.5 text-[10px] rounded-full bg-emerald-500 text-white">0</span>
      </button>
    </div>

    <!-- FITUR 1: MASTER DATA ITEM (HARGA MODAL DIHILANGKAN, HANYA STOK & HARGA JUAL) -->
    <div id="pencatat-content-stok" class="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-3 flex-1 flex flex-col justify-between shadow">
      <div class="space-y-3">
        <!-- BANNER PROTEKSI HARGA MODAL -->
        <div class="bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
          <span class="flex items-center gap-1.5 font-bold text-amber-300">
            <span>🔒</span> Harga Modal / HPP Dirahasiakan
          </span>
          <span class="text-emerald-400 font-bold text-[10px] bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">Hanya Harga Jual</span>
        </div>

        <input type="text" id="p-search-stok" oninput="filterKatalogPencatat(this.value)" placeholder="🔍 Cari nama item / barcode barang..." class="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:ring-1 focus:ring-sky-500">

        <div class="flex items-center justify-between text-[11px] px-1">
          <span class="text-slate-400">Daftar Barang Toko</span>
          <span class="text-slate-300 font-semibold">Total: <span id="p-katalog-total-count" class="text-sky-400 font-bold">0 Item</span> Terdaftar</span>
        </div>

        <div class="space-y-2 text-xs" id="p-katalog-list">
          <div class="p-8 text-center text-slate-500">Memuat katalog barang toko...</div>
        </div>

        <div id="p-katalog-pagination" class="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-400"></div>
      </div>

      <div class="pt-2 border-t border-slate-800 text-center">
        <span class="text-[10px] text-slate-500">Data stok tersinkron otomatis via Wi-Fi Direct Tablet Kasir</span>
      </div>
    </div>

    <!-- FITUR 2: INPUT PENJUALAN KASIR (PORTRAIT F.OS 26 POS WORKSPACE) -->
    <div id="pencatat-content-nota" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-3.5 flex-1 flex flex-col justify-between shadow">
      <div class="space-y-3">
        <!-- 1. HEADER FAKTUR TRANSAKSI PENJUALAN KASIR (F.OS 26 PORTRAIT) -->
        <div class="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2.5 text-xs shadow-inner">
          <div class="flex items-center justify-between border-b border-slate-800/80 pb-2">
            <div>
              <span class="text-[10px] text-slate-400 block font-bold uppercase tracking-wider">No. Faktur Penjualan:</span>
              <span class="font-mono font-bold text-sky-400 text-sm" id="p-no-bon">ORD-DRAFT</span>
            </div>
            <div class="text-right">
              <span class="text-[10px] text-slate-400 block font-bold uppercase tracking-wider">Tanggal &amp; Kasir:</span>
              <span class="text-xs text-slate-300 font-medium" id="p-tgl-sales-label">Hari Ini • Sales</span>
            </div>
          </div>

          <!-- Pelanggan Combobox F.OS 26 -->
          <div class="space-y-1">
            <label class="text-[11px] text-slate-400 font-bold block">Pelanggan / Customer (F.OS 26):</label>
            <div class="relative custom-combobox" id="combo-nota-toko">
              <div class="relative">
                <input type="text" id="nota-nama-toko-inp" value="Toko Berkah Pak Haji (Grosir)" placeholder="Ketik atau scroll cari pelanggan..." autocomplete="off" onfocus="bukaCombobox('combo-nota-toko')" oninput="filterComboboxOptions('combo-nota-toko', this.value)" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs text-white font-bold pr-7 focus:border-sky-500 focus:outline-none">
                <button type="button" onclick="toggleCombobox('combo-nota-toko')" tabindex="-1" class="absolute right-2 top-2 text-slate-400 hover:text-white text-xs cursor-pointer">▼</button>
              </div>
              <input type="hidden" id="nota-nama-toko" value="Toko Berkah Pak Haji (Grosir)">
              <div id="combo-nota-toko-list" class="combobox-list hidden absolute left-0 right-0 top-full mt-1 bg-slate-950 border border-slate-700 rounded-xl shadow-2xl max-h-44 overflow-y-auto z-50 divide-y divide-slate-800 text-xs">
                <div class="p-2.5 hover:bg-sky-600/30 cursor-pointer transition text-white font-bold combo-opt" onclick="pilihComboboxItem('combo-nota-toko', 'Toko Berkah Pak Haji (Grosir)', 'Toko Berkah Pak Haji (Grosir)', gantiPelangganPencatat)">
                  🏪 Toko Berkah Pak Haji (Grosir)
                </div>
                <div class="p-2.5 hover:bg-sky-600/30 cursor-pointer transition text-white font-bold combo-opt" onclick="pilihComboboxItem('combo-nota-toko', 'Toko Makmur (Langganan)', 'Toko Makmur (Langganan)', gantiPelangganPencatat)">
                  🏪 Toko Makmur (Langganan)
                </div>
                <div class="p-2.5 hover:bg-sky-600/30 cursor-pointer transition text-white font-bold combo-opt" onclick="pilihComboboxItem('combo-nota-toko', 'Warung Bu Siti', 'Warung Bu Siti', gantiPelangganPencatat)">
                  🏪 Warung Bu Siti
                </div>
                <div class="p-2.5 hover:bg-sky-600/30 cursor-pointer transition text-white font-bold combo-opt" onclick="pilihComboboxItem('combo-nota-toko', 'Pelanggan Umum (Cash)', 'Pelanggan Umum (Cash)', gantiPelangganPencatat)">
                  👤 Pelanggan Umum (Cash)
                </div>
              </div>
            </div>
          </div>

          <!-- Gudang & Mode Tarif Harga (Eceran / Grosir) -->
          <div class="grid grid-cols-2 gap-2 pt-1 border-t border-slate-800/60">
            <div>
              <span class="text-[10px] text-slate-400 font-bold block mb-1">Gudang / Lokasi:</span>
              <div class="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-[11px] text-slate-300 font-medium">
                🏢 Toko Utama
              </div>
            </div>
            <div>
              <span class="text-[10px] text-slate-400 font-bold block mb-1">Tarif Penjualan:</span>
              <div class="flex items-center bg-slate-900 p-0.5 rounded-lg border border-slate-800 text-xs">
                <button type="button" onclick="setModePencatat('eceran')" id="mode-p-eceran" class="flex-1 py-1 rounded font-bold text-slate-400 hover:text-white cursor-pointer transition text-[11px]">Eceran</button>
                <button type="button" onclick="setModePencatat('grosir')" id="mode-p-grosir" class="flex-1 py-1 rounded font-bold bg-sky-600 text-white shadow cursor-pointer transition text-[11px]">Grosir</button>
              </div>
            </div>
          </div>
        </div>

        <!-- 2. SCAN BARCODE & INPUT CARI ITEM (ALA KASIR F.OS 26) -->
        <div class="bg-slate-950 p-2.5 rounded-xl border border-slate-800 space-y-2 text-xs">
          <div class="flex items-center justify-between text-[11px]">
            <span class="font-bold text-slate-300 flex items-center gap-1.5">
              <span>🔍</span> Scan Barcode / Ketik Nama Item:
            </span>
            <button type="button" onclick="switchPencatatSubTab('stok')" class="text-sky-400 hover:underline text-[10px] font-bold cursor-pointer">
              Buka Katalog Lengkap →
            </button>
          </div>

          <div class="flex items-center gap-1.5">
            <div class="relative flex-1" id="p-barcode-container">
              <input type="text" id="p-barcode-input" placeholder="Scan Barcode (899...) / Ketik 'kopi', 'sania'..." autocomplete="off" oninput="cariItemPencatatDropdown(this.value)" onfocus="cariItemPencatatDropdown(this.value)" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 font-medium" onkeydown="handleBarcodeKeydown(event)">
              <!-- AUTOCOMPLETE DROPDOWN HASIL PENCARIAN ITEM (F.OS 26) -->
              <div id="p-item-dropdown-list" class="hidden absolute left-0 right-0 top-full mt-1.5 bg-slate-950 border border-slate-700 rounded-xl shadow-2xl max-h-56 overflow-y-auto z-50 divide-y divide-slate-800 text-xs">
                <!-- Diisi otomatis saat user mengetik -->
              </div>
            </div>
            <button type="button" onclick="tambahItemPencatatManual()" class="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-3 py-2 rounded-lg flex items-center gap-1 shadow cursor-pointer whitespace-nowrap">
              <span>➕</span> Masukkan
            </button>
          </div>

          <!-- Quick Touch Horizontal Pills -->
          <div class="pt-1 border-t border-slate-800/80">
            <div class="flex items-center justify-between mb-1">
              <span class="text-[10px] text-slate-400 font-bold">⚡ Tombol Cepat Barang Laris:</span>
            </div>
            <div class="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px] no-scrollbar">
              <button type="button" onclick="tambahItemKePencatatCart('kopi-mix', 'Kopi Kapal Api Mix', 'RENCENG', 12500)" class="bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sky-300 font-bold px-2.5 py-1 rounded-lg whitespace-nowrap cursor-pointer shadow">
                ☕ Kopi Renceng
              </button>
              <button type="button" onclick="tambahItemKePencatatCart('kopi-mix', 'Kopi Kapal Api Mix', 'DUS', 126000)" class="bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-300 font-bold px-2.5 py-1 rounded-lg whitespace-nowrap cursor-pointer shadow">
                📦 Kopi Dus
              </button>
              <button type="button" onclick="tambahItemKePencatatCart('sania-2l', 'Minyak Sania 2L', 'POUCH', 33500)" class="bg-slate-900 hover:bg-slate-800 border border-slate-700 text-emerald-300 font-bold px-2.5 py-1 rounded-lg whitespace-nowrap cursor-pointer shadow">
                🍳 Sania Pouch
              </button>
              <button type="button" onclick="tambahItemKePencatatCart('sania-2l', 'Minyak Sania 2L', 'KARTON', 195000)" class="bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sky-300 font-bold px-2.5 py-1 rounded-lg whitespace-nowrap cursor-pointer shadow">
                📦 Sania Karton
              </button>
            </div>
          </div>
        </div>

        <!-- 3. TABEL DATA GRID RINCIAN TRANSAKSI PENJUALAN (F.OS 26 PORTRAIT) -->
        <div class="bg-slate-950 rounded-xl border border-slate-800 overflow-hidden text-xs shadow-inner">
          <div class="bg-slate-850 px-3 py-2 border-b border-slate-800 flex items-center justify-between text-[11px] font-bold text-slate-300 uppercase tracking-wider">
            <span class="flex items-center gap-1.5">
              <span>📋</span> Rincian Item Penjualan Kasir
            </span>
            <span id="p-cart-count-txt" class="text-sky-400 font-mono text-xs">1 Jenis (5 Qty)</span>
          </div>

          <div class="divide-y divide-slate-800/80 max-h-64 overflow-y-auto p-1.5 space-y-1.5" id="p-cart-items-container">
            <!-- Rendered dynamically by renderPencatatCart() -->
          </div>
        </div>
      </div>

      <!-- 4. FOOTER FINANSIAL, PEMBAYARAN KASIR & ACTION BUTTONS (F.OS 26) -->
      <div class="space-y-2.5 pt-2 border-t border-slate-800">
        <!-- Panel Perhitungan Kasir F.OS 26 -->
        <div class="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2 text-xs">
          <!-- Total Akhir Display -->
          <div class="flex justify-between items-center pb-2 border-b border-slate-800">
            <div>
              <span class="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">TOTAL TAGIHAN BELANJA:</span>
              <span class="text-[10px] text-slate-500" id="p-nota-subtotal-info">Subtotal: Rp 630.000 • Pot: Rp 0</span>
            </div>
            <span class="text-2xl font-black text-emerald-400 font-mono" id="p-nota-total-txt">Rp 630.000</span>
          </div>

          <!-- Metode Pembayaran F.OS 26 -->
          <div>
            <span class="text-[10px] text-slate-400 font-bold block mb-1">Metode Pembayaran:</span>
            <div class="grid grid-cols-4 gap-1 text-[11px]">
              <button type="button" onclick="setPencatatPayMethod('tunai')" id="p-btn-pay-tunai" class="py-1 rounded-lg font-bold bg-sky-600 text-white border border-sky-500 text-center cursor-pointer">
                Tunai
              </button>
              <button type="button" onclick="setPencatatPayMethod('bca')" id="p-btn-pay-bca" class="py-1 rounded-lg font-bold bg-slate-900 hover:bg-slate-800 text-slate-400 border border-slate-700 text-center cursor-pointer">
                BCA
              </button>
              <button type="button" onclick="setPencatatPayMethod('qris')" id="p-btn-pay-qris" class="py-1 rounded-lg font-bold bg-slate-900 hover:bg-slate-800 text-slate-400 border border-slate-700 text-center cursor-pointer">
                QRIS
              </button>
              <button type="button" onclick="setPencatatPayMethod('tempo')" id="p-btn-pay-tempo" class="py-1 rounded-lg font-bold bg-slate-900 hover:bg-slate-800 text-amber-400 border border-slate-700 text-center cursor-pointer">
                Tempo
              </button>
            </div>
          </div>

          <!-- Kalkulasi Tunai (Bayar & Kembalian) -->
          <div id="p-cash-calc-box" class="space-y-1.5 pt-1.5 border-t border-slate-800/80">
            <div class="flex items-center justify-between">
              <span class="text-[11px] text-slate-400 font-bold">Uang Diterima / Bayar (Rp):</span>
              <input type="number" id="p-bayar-inp" value="0" oninput="hitungKembalianPencatat()" class="w-36 bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-right font-mono font-black text-white text-sm focus:border-sky-500 focus:outline-none">
            </div>

            <!-- Tombol Pecahan Cepat -->
            <div class="flex items-center justify-end gap-1 text-[10px]">
              <button type="button" onclick="setPencatatQuickCash('pas')" class="bg-slate-850 hover:bg-slate-800 px-2 py-0.5 rounded border border-slate-700 text-slate-300 cursor-pointer font-bold">Uang Pas</button>
              <button type="button" onclick="setPencatatQuickCash(500000)" class="bg-slate-850 hover:bg-slate-800 px-2 py-0.5 rounded border border-slate-700 text-slate-300 cursor-pointer font-mono font-bold">500rb</button>
              <button type="button" onclick="setPencatatQuickCash(700000)" class="bg-slate-850 hover:bg-slate-800 px-2 py-0.5 rounded border border-slate-700 text-slate-300 cursor-pointer font-mono font-bold">700rb</button>
              <button type="button" onclick="setPencatatQuickCash(1000000)" class="bg-slate-850 hover:bg-slate-800 px-2 py-0.5 rounded border border-slate-700 text-slate-300 cursor-pointer font-mono font-bold">1 Jt</button>
            </div>

            <div class="flex items-center justify-between pt-1 border-t border-slate-800/60 font-bold">
              <span class="text-[11px] text-slate-400">Kembalian:</span>
              <span class="text-sm font-mono font-black text-sky-400" id="p-kembali-txt">Rp 70.000</span>
            </div>
          </div>

          <!-- Panel Tempo (Jika Tempo dipilih) -->
          <div id="p-tempo-calc-box" class="hidden space-y-1.5 pt-1.5 border-t border-slate-800/80">
            <div class="flex items-center justify-between text-[11px]">
              <span class="text-amber-400 font-bold">Jatuh Tempo:</span>
              <input type="date" id="p-tempo-date" value="2026-12-02" class="bg-slate-900 border border-slate-700 rounded p-1 text-white text-xs">
            </div>
            <div class="flex items-center justify-between text-[11px] font-bold">
              <span class="text-slate-400">Total Piutang Bon:</span>
              <span class="text-amber-300 font-mono" id="p-tempo-total-txt">Rp 630.000</span>
            </div>
          </div>
        </div>

        <!-- Tombol Aksi Kasir Portrait -->
        <div class="grid grid-cols-4 gap-2">
          <button type="button" onclick="kosongkanPencatatCart()" class="col-span-1 bg-slate-950 hover:bg-slate-850 text-rose-400 border border-rose-500/30 rounded-xl py-2.5 text-xs font-bold flex flex-col items-center justify-center cursor-pointer transition shadow" title="Batal Transaksi (F3)">
            <span>❌</span>
            <span class="text-[9px]">Batal</span>
          </button>
          <button type="button" onclick="kirimNotaSales()" class="col-span-3 bg-gradient-to-r from-emerald-600 to-sky-600 hover:from-emerald-500 hover:to-sky-500 text-white font-black py-2.5 px-3 rounded-xl text-xs shadow-xl flex items-center justify-center gap-2 cursor-pointer transition">
            <span>📡</span> KIRIM KE KASIR (WI-FI DIRECT)
          </button>
        </div>
        <p class="text-[10px] text-slate-500 text-center">Tersinkronisasi otomatis dengan server tablet kasir F.OS 26</p>
      </div>
    </div>

    <!-- FITUR 3 (MODE ONLINE): ANTREAN PESANAN TELEGRAM (NLP DRAFT CONVERTER) -->
    <div id="pencatat-content-telegram" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-3.5 flex-1 flex flex-col justify-between shadow">
      <div class="text-xs text-slate-400 p-6 text-center">Memuat Antrean Pesanan Telegram (NLP)...</div>
    </div>
  </main>


`;
}
