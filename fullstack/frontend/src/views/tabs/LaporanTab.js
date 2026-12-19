export function renderLaporanTab() {
  return `
      <!-- TAB 6: LAPORAN (HUB LAPORAN RESMI F.OS 26)                -->
      <!-- ======================================================== -->
      <section id="content-tab-laporan" class="hidden space-y-4">
        <div class="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <!-- HEADER & PUSAT DROPDOWN SELECTOR LAPORAN (F.OS 26) -->
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h3 class="text-base font-bold text-white flex items-center gap-2">
                <span>📑</span> Pusat Modul Laporan Toko (F.OS 26 Hub)
              </h3>
              <p class="text-xs text-slate-400">Pilih laporan langsung melalui Dropdown Selector di bawah atau melalui menu kategori folder.</p>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <button onclick="toggleSidebarLaporan()" id="btn-toggle-sidebar" class="bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-white px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition shadow cursor-pointer whitespace-nowrap">
                <span id="btn-toggle-sidebar-icon">📐</span>
                <span id="btn-toggle-sidebar-txt">Buka Lebar Penuh (Tutup Sidebar)</span>
              </button>
              <div class="flex flex-nowrap items-center gap-1.5 shrink-0">
                <button type="button" onclick="cetakLaporanLangsungAktif()" class="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-3 py-1.5 rounded-lg shadow flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap" title="Cetak langsung sesuai ukuran kertas & printer di Profil Toko (USB/Bluetooth/Printer Biasa)">
                  <span>🖨️</span> Cetak
                </button>
                <button type="button" onclick="cetakLaporanAktif()" class="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-3 py-1.5 rounded-lg shadow flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap" title="Pratinjau & Simpan PDF (A4)">
                  <span>📄</span> PDF (F7)
                </button>
                <button type="button" onclick="eksporExcelLaporanAktif()" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-2.5 py-1.5 rounded-lg shadow flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap" title="Ekspor data ke Microsoft Excel (.xls)">
                  <span>📊</span> Excel
                </button>
                <button type="button" onclick="eksporCsvLaporanAktif()" class="bg-slate-800 hover:bg-slate-700 text-sky-400 font-bold text-xs px-2.5 py-1.5 rounded-lg border border-slate-700 shadow flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap" title="Ekspor berkas CSV">
                  <span>📑</span> CSV
                </button>
              </div>
            </div>
          </div>

          <!-- TOOLBAR DROPDOWN SELECTOR RESMI (AGAR TIDAK MANJANG) -->
          <div class="bg-slate-950 p-3 rounded-xl border border-sky-500/30 flex flex-wrap items-center justify-between gap-3 text-xs shadow-inner">
            <div class="flex flex-wrap items-center gap-3">
              <!-- Dropdown 1: Kategori Utama -->
              <div class="flex items-center gap-2">
                <span class="text-slate-400 font-bold flex items-center gap-1">
                  <span>📂</span> Kategori:
                </span>
                <select id="sel-kategori-laporan" onchange="gantiKategoriLaporan(this.value)" class="bg-slate-900 border border-slate-700 hover:border-sky-500 rounded-lg px-2.5 py-1.5 text-white font-bold text-xs focus:ring-2 focus:ring-sky-500 cursor-pointer">
                  <option value="penjualan" selected>🛒 1. LAPORAN PENJUALAN (10 Laporan)</option>
                  <option value="pembelian">🚚 2. LAPORAN PEMBELIAN (10 Laporan)</option>
                  <option value="persediaan">🔄 3. LAPORAN PERSEDIAAN (9 Laporan)</option>
                  <option value="master">📦 4. MASTER DATA (3 Laporan)</option>
                  <option value="kas">🏦 5. KAS & BANK (5 Akun Terpisah)</option>
                </select>
              </div>

              <!-- Dropdown 2: Jenis Laporan Spesifik -->
              <div class="flex items-center gap-2">
                <span class="text-sky-400 font-bold flex items-center gap-1">
                  <span>📑</span> Jenis Laporan:
                </span>
                <select id="sel-jenis-laporan" onchange="bukaLaporanFormal(this.value)" class="bg-slate-900 border border-sky-500 hover:border-sky-400 rounded-lg px-3 py-1.5 text-sky-300 font-bold text-xs focus:ring-2 focus:ring-sky-500 cursor-pointer w-full sm:w-auto sm:min-w-[260px] max-w-full">
                  <!-- Terisi otomatis lewat JavaScript sesuai kategori -->
                </select>
              </div>
            </div>

            <div class="flex items-center gap-2">
              <span class="text-[11px] text-slate-400">Status Modul:</span>
              <span class="px-2 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold font-mono">AKTIF & SIAP CETAK</span>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-12 gap-4">
            <!-- PANEL KIRI: TREE ACCORDION DROPDOWN KATEGORI LAPORAN (KOMPAK & DAPAT DILIPAT) -->
            <div id="panel-kiri-laporan" class="md:col-span-4 bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2 text-xs">
              <div class="flex items-center justify-between pb-1 border-b border-slate-800/80 mb-2">
                <span class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">📁 Menu Kategori Laporan</span>
                <span class="text-[10px] text-slate-500">Klik header untuk buka/tutup</span>
              </div>

              <!-- FOLDER 1: PENJUALAN (ACCORDION DROPDOWN) -->
              <div class="border border-slate-800/80 rounded-lg overflow-hidden bg-slate-900/40">
                <button type="button" onclick="toggleLaporanAccordion('penjualan')" class="w-full flex items-center justify-between p-2 bg-slate-900 hover:bg-slate-850 text-sky-400 font-bold text-xs transition text-left cursor-pointer">
                  <span class="flex items-center gap-1.5">
                    <span id="acc-icon-penjualan">▼</span>
                    <span>🛒 1. LAPORAN PENJUALAN</span>
                  </span>
                  <span class="text-[10px] bg-sky-500/20 text-sky-300 px-1.5 py-0.5 rounded font-mono font-bold">10 Laporan</span>
                </button>
                <div id="acc-body-penjualan" class="p-1 space-y-1 bg-slate-950">
                  <button onclick="bukaLaporanFormal('jual-per-transaksi')" id="rlink-jual-per-transaksi" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition flex items-center justify-between text-xs cursor-pointer">
                    <span>• 🧾 Laporan Penjualan Per Transaksi</span>
                    <span class="text-[9px] bg-emerald-500/20 text-emerald-300 px-1 py-0.5 rounded font-bold">PER NOTA</span>
                  </button>
                  <button onclick="bukaLaporanFormal('jual-kasir')" id="rlink-jual-kasir" class="w-full text-left p-1.5 rounded report-item-active transition flex items-center justify-between text-xs cursor-pointer">
                    <span>• 📅 Laporan Penjualan Harian</span>
                    <span class="text-[9px] bg-sky-500/20 text-sky-300 px-1 py-0.5 rounded font-bold">HARIAN</span>
                  </button>
                  <button onclick="bukaLaporanFormal('jual-pelanggan')" id="rlink-jual-pelanggan" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition text-xs cursor-pointer">
                    • 👥 Laporan Jual per Pelanggan
                  </button>
                  <button onclick="bukaLaporanFormal('jual-bulanan')" id="rlink-jual-bulanan" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition flex items-center justify-between text-xs cursor-pointer">
                    <span>• 📆 Laporan Penjualan Bulanan</span>
                    <span class="text-[9px] bg-blue-500/20 text-blue-300 px-1 py-0.5 rounded font-bold">BULANAN</span>
                  </button>
                  <button onclick="bukaLaporanFormal('jual-tahunan')" id="rlink-jual-tahunan" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition flex items-center justify-between text-xs cursor-pointer">
                    <span>• 📊 Laporan Penjualan Tahunan</span>
                    <span class="text-[9px] bg-indigo-500/20 text-indigo-300 px-1 py-0.5 rounded font-bold">TAHUNAN</span>
                  </button>
                  <button onclick="bukaLaporanFormal('jual-item')" id="rlink-jual-item" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition text-xs cursor-pointer">
                    • 📦 Laporan Penjualan per Item per Pelanggan
                  </button>
                  <button onclick="bukaLaporanFormal('jual-piutang')" id="rlink-jual-piutang" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition text-xs cursor-pointer">
                    • 📑 Laporan Piutang Beredar & Cicilan
                  </button>
                  <button onclick="bukaLaporanFormal('bayar-piutang-lap')" id="rlink-bayar-piutang-lap" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition text-xs cursor-pointer">
                    • 💵 Laporan Pembayaran Piutang
                  </button>
                  <button onclick="bukaLaporanFormal('retur-jual-lap')" id="rlink-retur-jual-lap" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition text-xs cursor-pointer">
                    • ↩️ Laporan Retur Penjualan (Kasir)
                  </button>
                  <button onclick="bukaLaporanFormal('retur-jual-item')" id="rlink-retur-jual-item" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition text-xs cursor-pointer">
                    • 📦 Laporan Retur Penjualan per Item
                  </button>
                </div>
              </div>

              <!-- FOLDER 2: PEMBELIAN (ACCORDION DROPDOWN) -->
              <div class="border border-slate-800/80 rounded-lg overflow-hidden bg-slate-900/40">
                <button type="button" onclick="toggleLaporanAccordion('pembelian')" class="w-full flex items-center justify-between p-2 bg-slate-900 hover:bg-slate-850 text-amber-400 font-bold text-xs transition text-left cursor-pointer">
                  <span class="flex items-center gap-1.5">
                    <span id="acc-icon-pembelian">▶</span>
                    <span>🚚 2. LAPORAN PEMBELIAN</span>
                  </span>
                  <span class="text-[10px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded font-mono font-bold">10 Laporan</span>
                </button>
                <div id="acc-body-pembelian" class="hidden p-1 space-y-1 bg-slate-950">
                  <button onclick="bukaLaporanFormal('beli-per-transaksi')" id="rlink-beli-per-transaksi" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition flex items-center justify-between text-xs cursor-pointer">
                    <span>• 🧾 Laporan Pembelian Per Transaksi</span>
                    <span class="text-[9px] bg-emerald-500/20 text-emerald-300 px-1 py-0.5 rounded font-bold">PER NOTA</span>
                  </button>
                  <button onclick="bukaLaporanFormal('beli-harian')" id="rlink-beli-harian" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition flex items-center justify-between text-xs cursor-pointer">
                    <span>• 📅 Laporan Pembelian Harian</span>
                    <span class="text-[9px] bg-amber-500/20 text-amber-300 px-1 py-0.5 rounded font-bold">HARIAN</span>
                  </button>
                  <button onclick="bukaLaporanFormal('beli-bulanan')" id="rlink-beli-bulanan" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition flex items-center justify-between text-xs cursor-pointer">
                    <span>• 📆 Laporan Pembelian Bulanan</span>
                    <span class="text-[9px] bg-orange-500/20 text-orange-300 px-1 py-0.5 rounded font-bold">BULANAN</span>
                  </button>
                  <button onclick="bukaLaporanFormal('beli-tahunan')" id="rlink-beli-tahunan" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition flex items-center justify-between text-xs cursor-pointer">
                    <span>• 📊 Laporan Pembelian Tahunan</span>
                    <span class="text-[9px] bg-yellow-500/20 text-yellow-300 px-1 py-0.5 rounded font-bold">TAHUNAN</span>
                  </button>
                  <button onclick="bukaLaporanFormal('beli-item')" id="rlink-beli-item" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition text-xs cursor-pointer">
                    • 📦 Laporan Pembelian per Item per Supplier
                  </button>
                  <button onclick="bukaLaporanFormal('beli-rekap')" id="rlink-beli-rekap" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition text-xs cursor-pointer">
                    • 📋 Rekap Faktur Pembelian Supplier
                  </button>
                  <button onclick="bukaLaporanFormal('beli-hutang')" id="rlink-beli-hutang" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition text-xs cursor-pointer">
                    • 💳 Laporan Hutang Beredar & Cicilan
                  </button>
                  <button onclick="bukaLaporanFormal('bayar-hutang-lap')" id="rlink-bayar-hutang-lap" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition text-xs cursor-pointer">
                    • 💵 Laporan Pembayaran Hutang
                  </button>
                  <button onclick="bukaLaporanFormal('retur-beli-lap')" id="rlink-retur-beli-lap" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition text-xs cursor-pointer">
                    • ↩️ Laporan Retur Pembelian (Distributor)
                  </button>
                  <button onclick="bukaLaporanFormal('retur-beli-item')" id="rlink-retur-beli-item" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition text-xs cursor-pointer">
                    • 📦 Laporan Retur Pembelian per Item
                  </button>
                </div>
              </div>

              <!-- FOLDER 3: PERSEDIAAN (ACCORDION DROPDOWN) -->
              <div class="border border-slate-800/80 rounded-lg overflow-hidden bg-slate-900/40">
                <button type="button" onclick="toggleLaporanAccordion('persediaan')" class="w-full flex items-center justify-between p-2 bg-slate-900 hover:bg-slate-850 text-emerald-400 font-bold text-xs transition text-left cursor-pointer">
                  <span class="flex items-center gap-1.5">
                    <span id="acc-icon-persediaan">▶</span>
                    <span>🔄 3. LAPORAN PERSEDIAAN</span>
                  </span>
                  <span class="text-[10px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded font-mono font-bold">9 Laporan</span>
                </button>
                <div id="acc-body-persediaan" class="hidden p-1 space-y-1 bg-slate-950">
                  <button onclick="bukaLaporanFormal('stok-saldo-awal')" id="rlink-stok-saldo-awal" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition flex items-center justify-between text-xs font-bold text-sky-300 cursor-pointer">
                    <span>• 📦 Laporan Saldo Awal Item</span>
                    <span class="text-[9px] bg-sky-500/20 text-sky-300 px-1 py-0.5 rounded font-bold">SETUP AWAL</span>
                  </button>
                  <button onclick="bukaLaporanFormal('stok-posisi')" id="rlink-stok-posisi" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition text-xs cursor-pointer">
                    • 📋 Daftar Posisi Stok Item
                  </button>
                  <button onclick="bukaLaporanFormal('stok-mutasi-nilai')" id="rlink-stok-mutasi-nilai" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition flex items-center justify-between text-xs font-bold text-purple-300 cursor-pointer">
                    <span>• 📊 Laporan Nilai & Mutasi Item</span>
                    <span class="text-[9px] bg-purple-500/20 text-purple-300 px-1 py-0.5 rounded font-bold">VALUASI</span>
                  </button>
                  <button onclick="bukaLaporanFormal('stok-transfer-lap')" id="rlink-stok-transfer-lap" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition text-xs cursor-pointer">
                    • 🚚 Laporan Pemindahan Antar Gudang
                  </button>
                  <button onclick="bukaLaporanFormal('stok-opname-lap')" id="rlink-stok-opname-lap" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition flex items-center justify-between text-xs font-bold text-emerald-300 cursor-pointer">
                    <span>• 📋 Laporan Stok Opname Fisik</span>
                    <span class="text-[9px] bg-emerald-500/20 text-emerald-300 px-1 py-0.5 rounded font-bold">AUDIT</span>
                  </button>
                  <button onclick="bukaLaporanFormal('stok-tanggal')" id="rlink-stok-tanggal" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition flex items-center justify-between text-xs cursor-pointer">
                    <span>• 🌅 Stok Per Tanggal (Saldo Awal)</span>
                    <span class="text-[9px] bg-emerald-500/20 text-emerald-300 px-1 py-0.5 rounded font-bold">AWAL HARI</span>
                  </button>
                  <button onclick="bukaLaporanFormal('stok-kartu')" id="rlink-stok-kartu" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition text-xs cursor-pointer">
                    • 📦 Kartu Stok Barang (In/Out)
                  </button>
                  <button onclick="bukaLaporanFormal('stok-valuasi')" id="rlink-stok-valuasi" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition text-xs cursor-pointer">
                    • 💰 Nilai Aset Stok Fisik Toko
                  </button>
                  <button onclick="bukaLaporanFormal('stok-keluar-masuk')" id="rlink-stok-keluar-masuk" class="admin-only-laporan w-full text-left p-1.5 rounded hover:bg-slate-800 text-amber-300 font-bold transition flex items-center justify-between text-xs cursor-pointer">
                    <span>• 📥📤 Laporan Item Masuk / Keluar</span>
                    <span class="text-[9px] bg-amber-500/20 text-amber-300 px-1 py-0.5 rounded font-bold">ADMIN</span>
                  </button>
                </div>
              </div>

              <!-- FOLDER 4: MASTER DATA (ACCORDION DROPDOWN) -->
              <div class="border border-slate-800/80 rounded-lg overflow-hidden bg-slate-900/40">
                <button type="button" onclick="toggleLaporanAccordion('master')" class="w-full flex items-center justify-between p-2 bg-slate-900 hover:bg-slate-850 text-cyan-400 font-bold text-xs transition text-left cursor-pointer">
                  <span class="flex items-center gap-1.5">
                    <span id="acc-icon-master">▶</span>
                    <span>📦 4. MASTER DATA</span>
                  </span>
                  <span class="text-[10px] bg-cyan-500/20 text-cyan-300 px-1.5 py-0.5 rounded font-mono font-bold">3 Laporan</span>
                </button>
                <div id="acc-body-master" class="hidden p-1 space-y-1 bg-slate-950">
                  <button onclick="bukaLaporanFormal('daftar-item')" id="rlink-daftar-item" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition text-xs cursor-pointer">
                    • 📋 Daftar Master Item / Produk
                  </button>
                  <button onclick="bukaLaporanFormal('daftar-pelanggan')" id="rlink-daftar-pelanggan" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition text-xs cursor-pointer">
                    • 👥 Daftar Kontak Pelanggan
                  </button>
                  <button onclick="bukaLaporanFormal('daftar-supplier')" id="rlink-daftar-supplier" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition text-xs cursor-pointer">
                    • 🏭 Daftar Distributor / Supplier
                  </button>
                </div>
              </div>

              <!-- FOLDER 5: KAS & BANK (ACCORDION DROPDOWN) -->
              <div class="border border-slate-800/80 rounded-lg overflow-hidden bg-slate-900/40">
                <button type="button" onclick="toggleLaporanAccordion('kas')" class="w-full flex items-center justify-between p-2 bg-slate-900 hover:bg-slate-850 text-purple-400 font-bold text-xs transition text-left cursor-pointer">
                  <span class="flex items-center gap-1.5">
                    <span id="acc-icon-kas">▶</span>
                    <span>🏦 5. KAS & BANK (TERPISAH)</span>
                  </span>
                  <span class="text-[10px] bg-purple-500/20 text-purple-300 px-1.5 py-0.5 rounded font-mono font-bold">5 Akun</span>
                </button>
                <div id="acc-body-kas" class="hidden p-1 space-y-1 bg-slate-950">
                  <button onclick="bukaLaporanFormal('kas-ringkasan')" id="rlink-kas-ringkasan" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition flex items-center justify-between text-xs font-bold text-white cursor-pointer">
                    <span>• Ringkasan Kas (Tunai, Bank, QRIS)</span>
                    <span class="text-[9px] bg-purple-500/20 text-purple-300 px-1 py-0.5 rounded">UTAMA</span>
                  </button>
                  <button onclick="bukaLaporanFormal('kas-tunai')" id="rlink-kas-tunai" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition text-xs cursor-pointer">
                    • 💵 Kas Tunai (Laci Kasir)
                  </button>
                  <button onclick="bukaLaporanFormal('kas-bank-bca')" id="rlink-kas-bank-bca" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition text-xs cursor-pointer">
                    • 🏦 Rekening Bank BCA
                  </button>
                  <button onclick="bukaLaporanFormal('kas-qris')" id="rlink-kas-qris" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition text-xs cursor-pointer">
                    • 📱 QRIS & Digital (Lainnya)
                  </button>
                  <button onclick="bukaLaporanFormal('kas-transfer')" id="rlink-kas-transfer" class="w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition text-xs text-amber-300 cursor-pointer">
                    • 🔄 Mutasi Setor Antar Kas
                  </button>
                </div>
              </div>
            </div>

            <!-- PANEL KANAN: DOKUMEN LAPORAN RESMI F.OS 26 -->
            <div id="panel-kanan-laporan" class="md:col-span-8 bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3 transition-all">
              <div class="flex flex-wrap justify-between items-center border-b border-slate-800 pb-2 gap-2">
                <div>
                  <h4 class="font-bold text-white text-sm" id="report-sheet-title">LAPORAN PENJUALAN HARIAN</h4>
                  <p class="text-[11px] text-slate-400" id="report-sheet-subtitle">Periode: Semua Tanggal • Petugas: Semua Kasir</p>
                </div>
                <div class="flex flex-wrap items-center gap-1.5">
                  <button type="button" onclick="cetakLaporanLangsungAktif()" class="bg-indigo-600/30 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/40 text-[11px] font-bold px-2 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition" title="Cetak sesuai ukuran kertas & printer di Profil Toko">
                    <span>🖨️</span> Cetak
                  </button>
                  <button type="button" onclick="cetakLaporanAktif()" class="bg-sky-600/30 hover:bg-sky-600 text-sky-300 hover:text-white border border-sky-500/40 text-[11px] font-bold px-2 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition" title="Pratinjau & Simpan PDF (A4)">
                    <span>📄</span> PDF
                  </button>
                  <button type="button" onclick="eksporExcelLaporanAktif()" class="bg-emerald-600/30 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/40 text-[11px] font-bold px-2 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition">
                    <span>📊</span> Excel
                  </button>
                  <button type="button" onclick="eksporCsvLaporanAktif()" class="bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold px-2 py-1 rounded-lg border border-slate-700 cursor-pointer transition">
                    CSV
                  </button>
                </div>
              </div>

              <!-- PARAMETER FILTER PER TANGGAL & PERIODE (KHAS F.OS 26) -->
              <div class="bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 flex flex-wrap items-end gap-2 text-[11px]">
                <div class="lap-date-only">
                  <label class="text-slate-400 font-bold block mb-0.5 whitespace-nowrap">Filter Periode:</label>
                  <select id="lap-filter-preset" onchange="terapkanPresetTanggalLaporan(this.value)" class="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white font-semibold cursor-pointer">
                    <option value="all">📅 Semua Tanggal</option>
                    <option value="today" selected>☀️ Hari Ini</option>
                    <option value="7days">7 Hari Terakhir</option>
                    <option value="month">Bulan Ini</option>
                    <option value="year">Tahun Ini</option>
                  </select>
                </div>
                <div class="lap-date-only">
                  <label class="text-slate-400 font-bold block mb-0.5 whitespace-nowrap">Dari Tgl:</label>
                  <input type="date" id="lap-filter-tgl-mulai" onclick="try{if(this.showPicker)this.showPicker()}catch(_){}" onchange="window._lapDateFilterTouched=true; bukaLaporanFormal(appState.currentReportType || 'jual-kasir')" class="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white cursor-pointer">
                </div>
                <div class="lap-date-only">
                  <label class="text-slate-400 font-bold block mb-0.5 whitespace-nowrap">Sampai Tgl:</label>
                  <input type="date" id="lap-filter-tgl-selesai" onclick="try{if(this.showPicker)this.showPicker()}catch(_){}" onchange="window._lapDateFilterTouched=true; bukaLaporanFormal(appState.currentReportType || 'jual-kasir')" class="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white cursor-pointer">
                </div>
                <div>
                  <label class="text-slate-400 font-bold block mb-0.5 whitespace-nowrap">Departemen:</label>
                  <select id="lap-filter-dept" onchange="bukaLaporanFormal(appState.currentReportType || 'jual-kasir')" class="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white cursor-pointer">
                    <option value="UTM" selected>UTM (Utama)</option>
                  </select>
                </div>
                <div>
                  <label class="text-slate-400 font-bold block mb-0.5 whitespace-nowrap">Search By:</label>
                  <select id="lap-filter-col" onchange="bukaLaporanFormal(appState.currentReportType || 'jual-kasir', true)" class="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white font-semibold cursor-pointer max-w-[170px]">
                    <option value="all" selected>Semua Kolom</option>
                  </select>
                </div>
                <div class="flex-1 min-w-[180px]">
                  <label class="text-slate-400 font-bold block mb-0.5 whitespace-nowrap">Kata Kunci:</label>
                  <input type="text" id="lap-filter-keyword" oninput="bukaLaporanFormal(appState.currentReportType || 'jual-kasir', true)" placeholder="Cari apa saja di laporan ini..." class="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white placeholder-slate-500">
                </div>
                <button type="button" onclick="bukaLaporanFormal(appState.currentReportType || 'jual-kasir')" class="bg-sky-600 hover:bg-sky-500 text-white font-bold px-3 py-1 rounded shadow cursor-pointer flex items-center gap-1 shrink-0 whitespace-nowrap">
                  <span>🔍</span> Tampilkan
                </button>
              </div>

              <div id="report-sheet-content" class="overflow-x-auto">
                <!-- Isi laporan dinamis -->
              </div>
              <div id="lap-pagination-bar" class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800 text-xs text-slate-400"></div>
            </div>
          </div>
        </div>
      </section>


      <!-- ======================================================== -->
`;
}
