export function renderPembelianTab() {
  return `
      <!-- TAB 2: PEMBELIAN                                         -->
      <!-- ======================================================== -->
      <section id="content-tab-pembelian" class="hidden space-y-4">
        
        <!-- SUB-VIEW 2.1: FORMULIR INPUT FAKTUR PEMBELIAN (F.OS 26 - FULL WORKSPACE, NO POPUP!) -->
        <div id="subview-beli-form" class="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
            <div>
              <h3 class="text-base font-bold text-white flex items-center gap-2" id="beli-form-header-title">
                <span>🚚</span> Formulir Faktur Pembelian Barang (Supplier F.OS 26)
              </h3>
              <p class="text-xs text-slate-400">Input pembelian barang masuk dari supplier dengan rincian item, kuantiti, harga beli, dan syarat pembayaran.</p>
            </div>
            <div class="flex items-center gap-2">
              <button onclick="switchPembelianSubView('daftar')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs px-3 py-1.5 rounded-lg border border-slate-700">
                📑 Lihat Daftar Faktur Beli
              </button>
              <button onclick="simpanFakturBeliAction(false)" class="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-4 py-1.5 rounded-lg shadow flex items-center gap-1">
                💾 Simpan Faktur (F8)
              </button>
              <button onclick="simpanFakturBeliAction(true)" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-1.5 rounded-lg shadow flex items-center gap-1">
                🖨️ Simpan & Cetak Faktur (F7)
              </button>
            </div>
          </div>

          <!-- HEADER DATA FORMULIR FAKTUR PEMBELIAN -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-950 p-4 rounded-xl border border-slate-800">
            <div>
              <label class="text-slate-400 block mb-1">No. Bukti / Faktur Beli:</label>
              <input type="text" id="beli-f-no" value="FB-20261118-0092" readonly class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 font-mono font-bold text-sky-400">
            </div>
            <div>
              <div class="flex items-center justify-between gap-1 mb-1">
                <label class="text-slate-400">Tanggal Transaksi:</label>
                <span id="beli-f-jam" class="live-form-clock-badge px-1.5 py-0.5 bg-slate-900 border border-slate-700 rounded font-mono font-bold text-sky-400 text-[10px] whitespace-nowrap" title="Jam saat faktur dibuat">🕒 --:--</span>
              </div>
              <input type="date" id="beli-f-tanggal" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white">
            </div>
            <div>
              <label class="text-slate-400 block mb-1">Lokasi Gudang Simpan:</label>
              <select id="beli-f-gudang" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold text-xs focus:border-sky-500 focus:outline-none">
                <option value="WH_01">WH_01 - Gudang Utama Toko</option>
                <option value="WH_02">WH_02 - Toko Depan</option>
                <option value="WH_03">WH_03 - Rak A (Kopi &amp; Minuman)</option>
                <option value="WH_04">WH_04 - Rak B (Sembako &amp; Minyak)</option>
              </select>
            </div>
            <div>
              <label class="text-slate-400 block mb-1">Supplier / Distributor:</label>
              <div class="relative custom-combobox" id="combo-beli-supplier">
                <div class="relative">
                  <input type="text" id="beli-f-supplier-inp" value="" placeholder="Ketik atau scroll cari supplier..." autocomplete="off" onfocus="bukaCombobox('combo-beli-supplier')" oninput="filterComboboxOptions('combo-beli-supplier', this.value)" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold text-xs pr-7 focus:border-sky-500 focus:outline-none">
                  <button type="button" onclick="toggleCombobox('combo-beli-supplier')" tabindex="-1" class="absolute right-2.5 top-2.5 text-slate-400 hover:text-white text-xs">▼</button>
                </div>
                <input type="hidden" id="beli-f-supplier" value="">
                <div id="combo-beli-supplier-list" class="combobox-list hidden absolute left-0 right-0 top-full mt-1 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl max-h-48 overflow-y-auto z-50 divide-y divide-slate-800 text-xs">
                  <div class="p-3 text-xs text-slate-500 text-center">Belum ada data supplier (Database Kosong).</div>
                </div>
              </div>
            </div>
            <input type="hidden" id="beli-f-syarat" value="cash">
          </div>

          <!-- BOX JATUH TEMPO (MUNCUL BILA KREDIT/TEMPO) -->
          <div id="beli-f-tempo-box" class="hidden bg-red-950/20 border border-red-500/40 p-3 rounded-xl flex items-center justify-between text-xs">
            <span class="text-red-300 font-bold flex items-center gap-1.5">
              <span>⏰</span> Tanggal Jatuh Tempo Pembayaran Hutang Supplier:
            </span>
            <input type="date" id="beli-f-tempo-date" class="bg-slate-900 border border-red-500 rounded px-3 py-1.5 text-red-300 font-bold">
          </div>

          <!-- 2-COLUMN SPLIT WRAPPER (Mode Clean: Kiri Katalog, Kanan Grid & Bayar; Mode Advance: 1 Kolom Penuh) -->
          <div class="clean-split-grid space-y-3">
            <!-- Katalog Kiri (Hanya tampil di Mode Clean) -->
            <div class="clean-only-catalog bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-bold text-white">Pilih Produk Toko</span>
                <span class="text-[10px] text-slate-400">Pilih satuan &amp; klik +</span>
              </div>
              <input id="clean-beli-search" type="search" placeholder="Scan barcode atau ketik nama item..." class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500">
              <div id="clean-beli-catalog-list" class="max-h-96 overflow-y-auto divide-y divide-slate-800"></div>
            </div>

            <div class="clean-split-right space-y-3 min-w-0">
          <!-- INPUT CEPAT BARCODE / TAMBAH ITEM PEMBELIAN -->
          <div class="clean-hide-in-split bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div class="flex flex-wrap sm:flex-nowrap items-center gap-2 flex-1 min-w-0">
              <span class="text-slate-400 font-bold whitespace-nowrap">Input Item:</span>
              <div class="relative flex-1 min-w-[180px]" id="beli-barcode-container">
                <input type="text" id="beli-f-barcode-input" placeholder="Scan Barcode (899...) atau ketik nama item (kopi, minyak...)" autocomplete="off" oninput="cariItemBeliDesktopDropdown(this.value)" onfocus="cariItemBeliDesktopDropdown(this.value)" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-sky-500" onkeydown="if(event.key==='Enter') tambahItemKeGridBeliManual()">
                <!-- AUTOCOMPLETE DROPDOWN PEMBELIAN -->
                <div id="beli-item-dropdown-list" class="hidden absolute left-0 right-0 top-full mt-1.5 bg-slate-950 border border-slate-700 rounded-xl shadow-2xl max-h-72 overflow-y-auto z-50 divide-y divide-slate-800 text-xs">
                </div>
              </div>
              <button type="button" onclick="tambahItemKeGridBeliManual()" class="bg-sky-600 hover:bg-sky-500 text-white font-bold px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0 cursor-pointer">
                ➕ Masukkan
              </button>
            </div>
            <div class="zoom-hide-hint flex items-center gap-1 text-[11px]">
              <span class="text-slate-400 mr-1">Pilih Cepat:</span>
              <span class="text-slate-500 italic text-[11px]">Pilih barang melalui barcode atau pencarian nama</span>
            </div>
          </div>

          <!-- TABEL ENTRY ITEM GRID PEMBELIAN ASLI F.OS 26 (SETIAP BARIS DAPAT DIUBAH-UBAH!) -->
          <div>
            <div class="flex justify-between items-center mb-1.5">
              <span class="text-xs font-bold text-slate-300 uppercase tracking-wider">Rincian Barang yang Dibeli (Dapat Diubah Manual):</span>
              <span class="text-[11px] text-slate-400">Ketik Qty atau Harga Satuan langsung di tabel</span>
            </div>
            <div class="overflow-x-auto border border-slate-800 rounded-xl">
              <table class="w-full text-left text-xs border-collapse">
                <thead>
                  <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800">
                    <th class="p-2.5 w-10">No</th>
                    <th class="p-2.5">Kode Item</th>
                    <th class="p-2.5">Nama Barang</th>
                    <th class="p-2.5">Satuan</th>
                    <th class="p-2.5 text-center">Jumlah / Qty</th>
                    <th class="p-2.5">Harga Beli Satuan (HPP)</th>
                    <th class="p-2.5 text-center">Potongan (%)</th>
                    <th class="p-2.5 text-right">Subtotal</th>
                    <th class="p-2.5 text-center w-12">Hapus</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-800 text-slate-300" id="beli-f-grid-tbody">
                  <!-- Baris faktur beli terisi saat memilih item produk -->
                </tbody>
              </table>
            </div>
          </div>

          <!-- FOOTER REKAPITULASI BIAYA & SISA HUTANG (F.OS 26) -->
          <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <div class="space-y-3">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-slate-400 font-semibold text-xs">Metode Pembayaran:</span>
                <div class="flex flex-wrap items-center bg-slate-900 p-1 rounded-lg border border-slate-800 gap-1 text-xs">
                  <button type="button" onclick="setMetodeBayarBeli('cash')" id="beli-metode-footer-cash" class="px-2.5 py-1 rounded font-bold bg-sky-600 text-white cursor-pointer">Tunai / Cash</button>
                  <button type="button" onclick="setMetodeBayarBeli('transfer')" id="beli-metode-footer-transfer" class="px-2.5 py-1 rounded font-bold text-slate-400 hover:text-white cursor-pointer">Transfer BCA</button>
                  <button type="button" onclick="setMetodeBayarBeli('qris')" id="beli-metode-footer-qris" class="px-2.5 py-1 rounded font-bold text-slate-400 hover:text-white cursor-pointer">QRIS</button>
                  <button type="button" onclick="setMetodeBayarBeli('kombinasi')" id="beli-metode-footer-kombinasi" class="px-2.5 py-1 rounded font-bold text-slate-400 hover:text-white cursor-pointer">🔀 Kombinasi</button>
                  <button type="button" onclick="setMetodeBayarBeli('tempo')" id="beli-metode-footer-tempo" class="px-2.5 py-1 rounded font-bold text-slate-400 hover:text-white cursor-pointer">Hutang (Tempo)</button>
                  <span id="beli-metode-custom-container" class="inline-flex flex-wrap items-center gap-1"></span>
                </div>
              </div>
              <!-- BOX PEMBAYARAN KOMBINASI PEMBELIAN -->
              <div id="beli-split-payment-box" class="hidden bg-slate-900/90 border border-cyan-500/40 rounded-xl p-3 space-y-2 text-xs">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-bold text-cyan-300">🔀 Rincian Pembayaran Kombinasi</span>
                  <button type="button" onclick="isiSisaSplitBeliKeTunai()" class="bg-emerald-700 hover:bg-emerald-600 text-white px-2 py-0.5 rounded font-bold text-[11px] cursor-pointer">⚡ Sisa → Tunai</button>
                </div>
                <div class="grid grid-cols-3 gap-2">
                  <div>
                    <label class="text-[10px] text-slate-400 block mb-0.5">💵 Tunai (Rp)</label>
                    <input type="number" id="beli-split-tunai" value="0" min="0" oninput="syncSplitPaymentBeli()" class="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-right font-bold text-emerald-300 focus:border-emerald-500 outline-none">
                  </div>
                  <div>
                    <label class="text-[10px] text-slate-400 block mb-0.5">📱 QRIS (Rp)</label>
                    <input type="number" id="beli-split-qris" value="0" min="0" oninput="syncSplitPaymentBeli()" class="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-right font-bold text-purple-300 focus:border-purple-500 outline-none">
                  </div>
                  <div>
                    <label class="text-[10px] text-slate-400 block mb-0.5">🏦 Transfer (Rp)</label>
                    <input type="number" id="beli-split-transfer" value="0" min="0" oninput="syncSplitPaymentBeli()" class="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-right font-bold text-sky-300 focus:border-sky-500 outline-none">
                  </div>
                </div>
                <div class="flex items-center justify-between text-[11px] text-slate-400 pt-0.5">
                  <span id="beli-split-summary">Total Kombinasi: Rp 0</span>
                  <span id="beli-split-sisa" class="font-bold text-amber-300">Kurang: Rp 0</span>
                </div>
              </div>
              <div>
                <label class="text-slate-400 block text-xs mb-1">Keterangan / Catatan Faktur Pembelian:</label>
                <input type="text" id="beli-f-catatan" placeholder="Catatan supplier, no resi pengiriman, dsb..." class="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-white text-xs">
              </div>
            </div>

            <div class="space-y-1.5 text-right text-xs">
              <div class="flex justify-between text-slate-400">
                <span>Subtotal Barang:</span>
                <span id="beli-f-subtotal-txt" class="font-bold text-white">Rp 0</span>
              </div>
              <div class="flex justify-between text-slate-400 items-center">
                <span>Potongan Faktur (Rp):</span>
                <input type="number" value="0" oninput="hitungTotalGridBeli()" id="beli-f-potongan-total" class="w-28 bg-slate-900 border border-slate-800 rounded p-1 text-right text-white">
              </div>
              <div class="flex justify-between text-sm font-black text-white border-t border-slate-800 pt-1.5">
                <span>TOTAL FAKTUR PEMBELIAN:</span>
                <span class="text-emerald-400 text-lg font-black" id="beli-f-grand-total">Rp 0</span>
              </div>
              <div class="flex justify-between text-slate-300 items-center">
                <span>Jumlah Bayar / DP:</span>
                <input type="number" id="beli-f-bayar" value="0" oninput="hitungSisaHutangBeli()" class="w-32 bg-slate-900 border border-slate-700 rounded p-1.5 text-right font-bold text-sky-400">
              </div>
              <div class="flex justify-between text-xs font-bold border-t border-slate-850 pt-1">
                <span id="beli-f-label-sisa">Sisa Hutang:</span>
                <span id="beli-f-sisa-txt" class="text-emerald-400 font-bold">Rp 0 (LUNAS)</span>
              </div>
            </div>
          </div>
            </div>
          </div>
        </div>

        <!-- SUB-VIEW 2.2: DAFTAR FAKTUR PEMBELIAN (F.OS 26) -->
        <div id="subview-beli-daftar" class="hidden space-y-4">
          <!-- PENGINGAT JATUH TEMPO OTOMATIS (TERSEMBUNYI JIKA KOSONG) -->
          <div id="beli-peringatan-tempo-box" class="hidden bg-red-500/10 border border-red-500/40 rounded-xl p-3.5 flex items-center justify-between">
            <div class="flex items-center gap-3">
              <span class="text-2xl">⏰</span>
              <div>
                <p class="text-xs font-bold text-red-300">Peringatan Jatuh Tempo: Faktur Pembelian Menunggu Pembayaran!</p>
                <p class="text-[11px] text-slate-400" id="beli-peringatan-tempo-desc">Memeriksa status tempo supplier...</p>
              </div>
            </div>
            <button onclick="bukaPopupPeringatanTempo('beli')" class="bg-red-600 hover:bg-red-500 text-white font-bold text-xs px-3.5 py-1.5 rounded-lg shadow cursor-pointer">
              Lihat Peringatan & Bayar
            </button>
          </div>

          <div class="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
            <!-- HEADER TOOLBAR AKSI PERSIS MASTER DATA -->
            <div class="border-b border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 class="text-base font-bold text-white flex items-center gap-2">
                  <span>📑</span> Daftar Faktur Pembelian (Riwayat Kulakan Toko)
                </h3>
                <p class="text-xs text-slate-400">Seluruh riwayat pembelian barang dari distributor/supplier toko.</p>
              </div>
              <div class="flex items-center gap-2 flex-wrap">
                <button type="button" onclick="bukaFormPembelianBaru()" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95" title="Input faktur pembelian baru (F2)">
                  <span>➕</span> Input Faktur Pembelian Baru (F2)
                </button>
                <button type="button" onclick="editSelectedFakturBeli()" id="btn-beli-edit-top" class="bg-slate-800 hover:bg-slate-700 text-purple-300 hover:text-white border border-purple-500/30 font-bold text-xs px-3 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95" title="Pilih baris faktur lalu klik Edit">
                  <span>✏️</span> Edit Faktur
                </button>
                <button type="button" onclick="hapusSelectedFakturBeli()" id="btn-beli-hapus-top" class="bg-slate-800 hover:bg-rose-950/80 text-rose-400 hover:text-rose-200 border border-rose-500/30 font-bold text-xs px-3 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95" title="Pilih baris faktur lalu klik Hapus">
                  <span>⛔</span> Hapus Faktur
                </button>
              </div>
            </div>

            <!-- PENCARIAN & FILTER PERIODE TANGGAL & STATUS (AKTIF) -->
            <div class="bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div class="flex flex-wrap items-center gap-3">
                <div class="flex items-center gap-2">
                  <span class="text-slate-400 font-bold">Cari:</span>
                  <input type="text" id="beli-search-keyword" oninput="filterDaftarFakturBeli()" placeholder="Ketik no faktur / nama supplier..." class="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-sky-500">
                </div>
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="text-slate-400 font-semibold">Periode:</span>
                  <input type="date" id="beli-filter-tgl-mulai" onchange="window._beliDateFilterTouched=true; filterDaftarFakturBeli(1)" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-200 cursor-pointer">
                  <span class="text-slate-500">s/d</span>
                  <input type="date" id="beli-filter-tgl-selesai" onchange="window._beliDateFilterTouched=true; filterDaftarFakturBeli(1)" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-200 cursor-pointer">
                  <button type="button" onclick="setDaftarBeliHariIni()" class="bg-sky-900/60 hover:bg-sky-800 text-sky-300 border border-sky-700/60 px-2 py-1 rounded text-[11px] font-bold cursor-pointer">Hari Ini</button>
                  <button type="button" onclick="setDaftarBeliSemuaTanggal()" class="bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 px-2 py-1 rounded text-[11px] font-bold cursor-pointer">Semua</button>
                </div>
                <div class="flex items-center gap-1.5">
                  <span class="text-slate-400 font-semibold">Status:</span>
                  <select id="beli-filter-status" onchange="filterDaftarFakturBeli()" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-200 cursor-pointer">
                    <option value="semua">Semua Status</option>
                    <option value="LUNAS">Lunas</option>
                    <option value="TEMPO">Belum Lunas (Tempo)</option>
                  </select>
                </div>
              </div>
              <div class="text-slate-400 text-xs">
                Total: <strong class="text-sky-400" id="total-beli-faktur-count">0 Faktur</strong> Tercatat
              </div>
            </div>

            <!-- TABEL DAFTAR FAKTUR PEMBELIAN -->
            <div class="overflow-x-auto border border-slate-800 rounded-xl">
              <table class="w-full text-left text-xs border-collapse">
                <thead>
                  <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800">
                    <th class="p-3">No</th>
                    <th class="p-3">No. Faktur Beli</th>
                    <th class="p-3">Tanggal Beli</th>
                    <th class="p-3">Nama Supplier</th>
                    <th class="p-3">Syarat</th>
                    <th class="p-3">Jatuh Tempo</th>
                    <th class="p-3">Total Beli</th>
                    <th class="p-3">Sisa Hutang</th>
                    <th class="p-3">Status</th>
                    <th class="p-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-800 text-slate-300" id="beli-daftar-tbody">
                  <!-- Terisi dinamis via loadDaftarFakturPembelian() -->
                </tbody>
              </table>
            </div>
            <div id="beli-daftar-pagination" class="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-slate-400"></div>
          </div>
        </div>

        <!-- SUB-VIEWS 2.3 & 2.4 -->
        <!-- SUB-VIEW 2.3: PEMBAYARAN HUTANG USAHA SUPPLIER (ASLI F.OS 26) -->
        <div id="subview-beli-bayar" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          
          <div id="ph-container-riwayat" class="space-y-4">
            <!-- HEADER DAFTAR PEMBAYARAN HUTANG -->
            <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-xl">💰</span>
                  <h3 class="text-base font-bold text-white">Daftar Pembayaran Hutang Usaha Supplier (F.OS 26)</h3>
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">BUKU HUTANG</span>
                </div>
                <p class="text-xs text-slate-400 mt-0.5">Histori pelunasan faktur pembelian tempo ke supplier/distributor toko.</p>
              </div>
              <div class="flex items-center gap-2">
                <button onclick="toggleHutangSubMode('form')" class="bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white font-black text-xs px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 border border-sky-400/30 cursor-pointer">
                  <span class="text-base font-bold">➕</span> Tambah Pembayaran Hutang (F2)
                </button>
              </div>
            </div>

            <!-- KARTU MONITORING SEMUA SUPPLIER YANG MASIH ADA HUTANG TEMPO -->
            <div class="bg-gradient-to-r from-amber-950/40 via-slate-900 to-slate-900 border border-amber-600/30 rounded-xl p-4 shadow space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b border-amber-600/20 pb-2">
                <div class="flex items-center gap-2">
                  <span class="text-lg">📢</span>
                  <div>
                    <h4 class="text-xs font-black text-amber-300 uppercase tracking-wide">Monitoring Supplier yang Menunggu Pelunasan Hutang Tempo</h4>
                    <p class="text-[11px] text-slate-400">Total Hutang Supplier Beredar: <span class="font-bold text-amber-400" id="ph-total-hutang-span">Rp 0</span>. Klik bayar pada baris untuk melunasi cicilan.</p>
                  </div>
                </div>
              </div>

              <!-- GRID KARTU SUPPLIER YANG BERHUTANG -->
              <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs" id="ph-grid-supplier-hutang">
                <!-- Terisi dinamis via loadDaftarHutangSupplier() -->
              </div>
            </div>

            <!-- TOOLBAR FILTER DAFTAR HUTANG (AKTIF REAL-TIME) -->
            <div class="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400 bg-slate-950 p-3 rounded-xl border border-slate-800">
              <div class="flex flex-wrap items-center gap-3">
                <div class="flex items-center gap-2">
                  <span class="font-bold text-slate-300">Cari:</span>
                  <input type="text" id="ph-search-keyword" oninput="filterDaftarHutangSupplier()" placeholder="Ketik no bukti kas / nama supplier..." class="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-white text-xs focus:outline-none focus:border-sky-500">
                </div>
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="font-semibold text-slate-300">Periode:</span>
                  <input type="date" id="ph-filter-tgl-mulai" onchange="window._phDateFilterTouched=true; filterDaftarHutangSupplier(1)" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-xs cursor-pointer">
                  <span class="text-slate-500">s/d</span>
                  <input type="date" id="ph-filter-tgl-selesai" onchange="window._phDateFilterTouched=true; filterDaftarHutangSupplier(1)" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-xs cursor-pointer">
                  <button type="button" onclick="setPhHariIni()" class="bg-sky-900/60 hover:bg-sky-800 text-sky-300 border border-sky-700/60 px-2 py-1 rounded text-[11px] font-bold cursor-pointer">Hari Ini</button>
                  <button type="button" onclick="setPhSemuaTanggal()" class="bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 px-2 py-1 rounded text-[11px] font-bold cursor-pointer">Semua</button>
                </div>
                <div class="flex items-center gap-1.5">
                  <span class="font-semibold text-slate-300">Filter Supplier:</span>
                  <select id="ph-filter-supplier" onchange="filterDaftarHutangSupplier()" class="bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-white text-xs cursor-pointer">
                    <option value="semua">Semua Supplier</option>
                  </select>
                </div>
              </div>
              <span class="text-slate-400 text-xs">Total Tercatat: <strong class="text-sky-400" id="ph-total-count">0 Bukti Kas Keluar</strong></span>
            </div>

            <!-- TABEL DAFTAR TRANSAKSI PEMBAYARAN HUTANG -->
            <div class="overflow-x-auto border border-slate-800 rounded-xl">
              <table class="w-full text-left text-xs border-collapse">
                <thead>
                  <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800 text-[11px]">
                    <th class="p-2.5">No. Bukti Kas</th>
                    <th class="p-2.5">Tanggal</th>
                    <th class="p-2.5">Nama Supplier</th>
                    <th class="p-2.5">Cara Bayar</th>
                    <th class="p-2.5">Sumber Dana Kas/Bank</th>
                    <th class="p-2.5 text-right">Total Kas Keluar</th>
                    <th class="p-2.5 text-center">Status</th>
                    <th class="p-2.5 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-800 text-slate-300" id="ph-hutang-tbody">
                  <!-- Terisi dinamis via loadDaftarHutangSupplier() -->
                </tbody>
              </table>
            </div>
            <div id="ph-hutang-pagination" class="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-slate-400"></div>
          </div>
          
          <!-- MODE 2: FORMULIR INPUT BAYAR HUTANG BARU (ASLI F.OS 26)   -->
          <!-- ======================================================== -->
          <div id="ph-container-form" class="hidden space-y-4">
            <!-- TOP BAR FORMULIR -->
            <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-xl">📝</span>
                  <h3 class="text-base font-bold text-white">Formulir Pembayaran Hutang Usaha Baru (F.OS 26)</h3>
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">ENTRI PEMBAYARAN</span>
                </div>
                <p class="text-xs text-slate-400 mt-0.5">Pilih nama supplier untuk memuat daftar faktur pembelian tempo, lalu atur jumlah pembayaran kas.</p>
              </div>
              <div class="flex items-center gap-2">
                <button onclick="toggleHutangSubMode('riwayat')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs px-3 py-2 rounded-lg border border-slate-700 flex items-center gap-1.5 shadow">
                  <span>❌</span> Batal / Kembali ke Daftar
                </button>
              </div>
            </div>

            <!-- HEADER DATA TRANSAKSI PEMBAYARAN -->
            <div class="grid grid-cols-1 md:grid-cols-4 gap-3 bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs">
              <div>
                <label class="text-slate-400 block mb-1">No. Bukti Kas Keluar:</label>
                <input type="text" id="ph-no-bukti" value="PH-20261118-001" readonly class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 font-mono font-bold text-sky-400">
              </div>
              <div>
                <div class="flex items-center justify-between gap-1 mb-1">
                  <label class="text-slate-400">Tanggal Bayar:</label>
                  <span id="ph-jam" class="live-form-clock-badge px-1.5 py-0.5 bg-slate-900 border border-slate-700 rounded font-mono font-bold text-sky-400 text-[10px] whitespace-nowrap" title="Jam bayar hutang">🕒 --:--</span>
                </div>
                <input type="date" id="ph-tgl-bayar" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white">
              </div>
              <div>
                <label class="text-slate-400 block mb-1">Pilih / Cari Supplier:</label>
                <div class="relative custom-combobox" id="combo-ph-supplier">
                  <div class="relative">
                    <input type="text" id="ph-supplier-input" value="🌟 SEMUA SUPPLIER (Semua Faktur Tempo)" placeholder="Ketik atau scroll pilih..." autocomplete="off" onfocus="bukaCombobox('combo-ph-supplier')" oninput="filterComboboxOptions('combo-ph-supplier', this.value)" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold text-xs pr-7 focus:border-amber-500 focus:outline-none">
                    <button type="button" onclick="toggleCombobox('combo-ph-supplier')" tabindex="-1" class="absolute right-2.5 top-2.5 text-slate-400 hover:text-white text-xs">▼</button>
                  </div>
                  <input type="hidden" id="ph-supplier-sel" value="semua">
                  <!-- SCROLLABLE LIST (BISA DIKETIK, BISA DISCROLL) -->
                  <div id="combo-ph-supplier-list" class="combobox-list hidden absolute left-0 right-0 top-full mt-1 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl max-h-48 overflow-y-auto z-50 divide-y divide-slate-800 text-xs">
                    <div class="p-2.5 hover:bg-amber-600/30 cursor-pointer transition text-white font-bold combo-opt" data-val="semua" onclick="pilihComboboxItem('combo-ph-supplier', 'semua', '🌟 SEMUA SUPPLIER (Semua Faktur Tempo)', gantiSupplierHutang)">
                      🌟 SEMUA SUPPLIER (Semua Faktur Tempo)
                    </div>
                  </div>
                </div>
              </div>
              <div>
                <label class="text-slate-400 block mb-1">Sumber Kas / Rekening Bank:</label>
                <select id="ph-kas-sel" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold">
                  <option value="kas">Kas Utama Toko (Laci Kasir)</option>
                  <option value="bca">Bank BCA Toko (No. Rek 8271-9921)</option>
                  <option value="bri">Bank BRI Toko (No. Rek 0122-3491)</option>
                </select>
              </div>
            </div>

            <!-- 2-COLUMN SPLIT: BAYAR HUTANG -->
            <div class="clean-split-grid space-y-4">
              <div class="clean-only-catalog bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2.5">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-bold text-white">Faktur Hutang Belum Lunas</span>
                  <div class="flex items-center gap-1">
                    <button type="button" onclick="bayarSemuaHutangQuick()" class="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] text-slate-200 cursor-pointer">Bayar Semua</button>
                    <button type="button" onclick="kosongkanBayarHutangQuick()" class="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[10px] text-slate-400 cursor-pointer">Kosongkan</button>
                  </div>
                </div>
                <input id="clean-ph-search" type="search" placeholder="Cari supplier / no. faktur..." class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none">
                <div id="clean-ph-catalog-list" class="max-h-80 overflow-y-auto divide-y divide-slate-800"></div>
              </div>
              <div class="clean-split-right space-y-4 min-w-0">
            <!-- CARA BAYAR KHAS F.OS 26 -->
            <div class="bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div id="ph-cara-bayar-group" class="flex flex-wrap items-center gap-3">
                <span class="text-slate-400 font-bold">Metode / Cara Bayar:</span>
                <label class="flex items-center gap-1.5 text-white font-medium cursor-pointer">
                  <input type="radio" name="ph-cara-bayar" value="CASH" checked class="text-sky-600 bg-slate-900 border-slate-700"> Tunai / Cash
                </label>
                <label class="flex items-center gap-1.5 text-slate-300 font-medium cursor-pointer">
                  <input type="radio" name="ph-cara-bayar" value="BCA" class="text-sky-600 bg-slate-900 border-slate-700"> Transfer BCA
                </label>
                <label class="flex items-center gap-1.5 text-slate-300 font-medium cursor-pointer">
                  <input type="radio" name="ph-cara-bayar" value="QRIS" class="text-sky-600 bg-slate-900 border-slate-700"> QRIS
                </label>
                <span id="ph-cara-bayar-custom" class="inline-flex flex-wrap items-center gap-3"></span>
              </div>
              <!-- TOMBOL OPSI CEPAT F.OS 26: BAYAR SEMUA, CICIL, KOSONGKAN -->
              <div class="flex items-center gap-1.5">
                <button onclick="bayarSemuaHutangQuick()" class="bg-sky-600/30 hover:bg-sky-600/50 text-sky-300 font-bold px-3 py-1.5 rounded-lg border border-sky-500/40 text-[11px] flex items-center gap-1">
                  <span>⚡</span> Bayar Semua (Lunas)
                </button>
                <button onclick="kosongkanBayarHutangQuick()" class="bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white font-bold px-2.5 py-1.5 rounded-lg border border-slate-700 text-[11px]">
                  Kosongkan
                </button>
              </div>
            </div>

            <!-- TABEL DAFTAR FAKTUR HUTANG YANG AKAN DILUNASI -->
            <div class="space-y-2">
              <div class="flex flex-wrap items-center justify-between gap-2 bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                <div class="flex items-center gap-2">
                  <span class="text-sm">📋</span>
                  <h4 class="text-xs font-black text-amber-400 uppercase tracking-wide">Faktur Pembelian Belum Lunas (Otomatis Menampilkan Semua Supplier Tempo):</h4>
                </div>
                <div class="flex items-center gap-2">
                  <input type="text" id="ph-search-inp" oninput="filterHutangTableLive(this.value)" placeholder="🔍 Cari nama supplier / no faktur..." class="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white placeholder-slate-500 w-56 focus:border-amber-400">
                  <span class="text-[10px] text-slate-500 hidden sm:inline">(Live Search)</span>
                </div>
              </div>
              <div class="overflow-x-auto border border-slate-800 rounded-xl">
                <table class="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800 text-[11px]">
                      <th class="p-2.5 text-center w-12">Pilih</th>
                      <th class="p-2.5">Nama Supplier</th>
                      <th class="p-2.5">No. Faktur Beli</th>
                      <th class="p-2.5">Tanggal</th>
                      <th class="p-2.5">Jatuh Tempo</th>
                      <th class="p-2.5">Total Tagihan</th>
                      <th class="p-2.5">Sisa Hutang</th>
                      <th class="p-2.5 text-center">Diskon</th>
                      <th class="p-2.5 text-right">Jumlah Bayar Dilunasi (Rp)</th>
                    </tr>
                  </thead>
                  <tbody id="ph-invoice-tbody" class="divide-y divide-slate-800 text-slate-300">
                    <tr>
                      <td colspan="8" class="p-8 text-center text-slate-500">Belum ada faktur hutang supplier yang dipilih (Database Kosong).</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <!-- FOOTER TOTAL & AKSI SIMPAN F.OS 26 -->
            <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-wrap justify-between items-center gap-4 text-xs">
              <div class="flex-1 min-w-0 sm:min-w-[240px]">
                <label class="text-slate-400 block mb-1">Keterangan / Memo Pembayaran:</label>
                <input type="text" id="ph-memo" placeholder="Catatan / memo pembayaran hutang..." class="w-full bg-slate-900 border border-slate-800 rounded p-2 text-white text-xs">
              </div>
              <div class="text-right">
                <span class="text-slate-400 block mb-0.5">TOTAL KAS KELUAR:</span>
                <span class="text-3xl font-black text-emerald-400" id="ph-total-txt">Rp 0</span>
              </div>
              <div class="flex items-center gap-2">
                <button onclick="simpanBayarHutangAction(false)" class="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow flex items-center gap-1.5">
                  💾 Simpan Pembayaran (F8)
                </button>
                <button onclick="simpanBayarHutangAction(true)" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow flex items-center gap-1.5">
                  🖨️ Simpan & Cetak Bukti Kas (F7)
                </button>
              </div>
            </div>
              </div>
            </div>
          </div>

        </div>

        
        <!-- SUB-VIEW 2.4: STATUS HUTANG SUPPLIER (BELUM LUNAS) - F.OS 26 -->
        <div id="subview-beli-hutang" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <!-- HEADER & EXPORT TOOLBAR -->
          <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
            <div>
              <div class="flex items-center gap-2">
                <span class="text-xl">📊</span>
                <h3 class="text-base font-bold text-white">Daftar Status Hutang Usaha Supplier Belum Lunas (F.OS 26)</h3>
                <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">KARTU HUTANG</span>
              </div>
              <p class="text-xs text-slate-400 mt-0.5">Monitoring seluruh faktur pembelian tempo ke distributor/supplier yang masih ada sisa hutang.</p>
            </div>
            <!-- TOMBOL CETAK & EKSPOR (F.OS 26: PDF, EXCEL, CSV) -->
            <div class="flex items-center gap-2 flex-wrap">
              <button type="button" onclick="cetakHutangBeredar()" class="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition">
                <span>🖨️</span> Cetak Rekap (F.OS 26)
              </button>
              <button type="button" onclick="eksporExcelHutangBeredar()" class="bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs px-3 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition">
                <span>📊</span> Excel (.xlsx)
              </button>
              <button type="button" onclick="eksporCsvHutangBeredar()" class="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs px-3 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition">
                <span>📑</span> CSV
              </button>
            </div>
          </div>

          <!-- KARTU SUMMARY TOTAL METRICS -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
              <span class="text-[11px] text-slate-400 font-medium block">Total Faktur Belum Lunas:</span>
              <span class="text-lg font-black text-amber-400" id="ph-unpaid-invoices-count">0 Faktur Belum Lunas</span>
            </div>
            <div class="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
              <span class="text-[11px] text-slate-400 font-medium block">Total Nilai Kulakan Tempo:</span>
              <span class="text-lg font-black text-white" id="ph-table-sum-total">Rp 0</span>
            </div>
            <div class="bg-slate-950 p-3.5 rounded-xl border border-rose-500/30 bg-rose-950/20">
              <span class="text-[11px] text-rose-300 font-medium block">Total Sisa Tagihan Hutang:</span>
              <span class="text-lg font-black text-rose-400" id="ph-table-sum-sisa">Rp 0</span>
            </div>
          </div>

          <!-- TOOLBAR FILTER PENCARIAN & STATUS -->
          <div class="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400 bg-slate-950 p-3 rounded-xl border border-slate-800">
            <div class="flex flex-wrap items-center gap-3">
              <div class="flex items-center gap-2">
                <span class="font-bold text-slate-300">Cari:</span>
                <input type="text" id="ph-filter-keyword" oninput="filterHutangBelumLunasLive()" placeholder="Ketik no faktur / nama supplier..." class="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-white text-xs focus:outline-none focus:border-amber-500">
              </div>
              <div class="flex items-center gap-1.5">
                <span class="font-semibold text-slate-300">Periode:</span>
                <input type="date" id="ph-unpaid-tgl-mulai" onchange="filterHutangBelumLunasLive()" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-xs cursor-pointer">
                <span>s/d</span>
                <input type="date" id="ph-unpaid-tgl-selesai" onchange="filterHutangBelumLunasLive()" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-xs cursor-pointer">
              </div>
              <div class="flex items-center gap-1.5">
                <span class="font-semibold text-slate-300">Status Tempo:</span>
                <select id="ph-filter-status" onchange="filterHutangBelumLunasLive()" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-xs cursor-pointer">
                  <option value="tempo">Semua Hutang Belum Lunas</option>
                  <option value="overdue">🚨 Sudah Lewat Jatuh Tempo</option>
                </select>
              </div>
            </div>
            <button onclick="renderTabelHutangBelumLunas()" class="bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white px-2.5 py-1 rounded text-xs border border-slate-700 cursor-pointer">
              🔄 Muat Ulang
            </button>
          </div>

          <!-- TABEL STATUS HUTANG BELUM LUNAS -->
          <div class="overflow-x-auto border border-slate-800 rounded-xl">
            <table class="w-full text-left text-xs border-collapse">
              <thead>
                <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800 text-[11px]">
                  <th class="p-2.5 text-center w-10">No</th>
                  <th class="p-2.5">No. Faktur Beli</th>
                  <th class="p-2.5">Tanggal Beli</th>
                  <th class="p-2.5">Jatuh Tempo</th>
                  <th class="p-2.5">Nama Supplier</th>
                  <th class="p-2.5 text-right">Total Faktur</th>
                  <th class="p-2.5 text-right">Sisa Hutang</th>
                  <th class="p-2.5 text-center">Umur / Tempo</th>
                  <th class="p-2.5 text-center">Status</th>
                  <th class="p-2.5 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody id="ph-invoice-unpaid-tbody" class="divide-y divide-slate-800 text-slate-300">
                <tr>
                  <td colspan="10" class="p-8 text-center text-slate-500 font-medium">
                    Tidak ada faktur hutang supplier yang belum lunas (Semua Pembelian Lunas / Database Kosong).
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- SUB-VIEW 2.5: DAFTAR & FORMULIR RETUR PEMBELIAN (ASLI F.OS 26) -->
        <div id="subview-beli-retur" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <!-- MODE 1: DAFTAR RIWAYAT RETUR PEMBELIAN -->
          <div id="rb-mode-riwayat" class="space-y-4">
            <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
              <div>
                <h3 class="text-base font-bold text-white flex items-center gap-2">
                  <span>↩️</span> Daftar Riwayat Retur Pembelian (F.OS 26)
                </h3>
                <p class="text-xs text-slate-400">Menampilkan seluruh transaksi retur pembelian ke supplier berdasarkan tanggal dilakukannya retur.</p>
              </div>
              <button type="button" onclick="toggleReturSubMode('RETUR_BELI', 'form')" class="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition">
                <span>➕</span> Tambah Retur Baru
              </button>
            </div>

            <div class="bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div class="flex flex-wrap items-center gap-2">
                <input type="text" id="rb-riwayat-search" oninput="renderRiwayatReturTable('RETUR_BELI')" placeholder="Cari no retur / faktur / supplier / barang..." class="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white w-56">
                <span class="text-slate-400 font-semibold">Tgl Retur:</span>
                <input type="date" id="rb-riwayat-tgl-mulai" onchange="renderRiwayatReturTable('RETUR_BELI')" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white cursor-pointer">
                <span class="text-slate-500">s/d</span>
                <input type="date" id="rb-riwayat-tgl-selesai" onchange="renderRiwayatReturTable('RETUR_BELI')" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white cursor-pointer">
                <button type="button" onclick="setReturRiwayatHariIni('RETUR_BELI')" class="bg-sky-900/60 hover:bg-sky-800 text-sky-300 border border-sky-700/60 px-2 py-1 rounded text-[11px] font-bold cursor-pointer">Hari Ini</button>
                <button type="button" onclick="setReturRiwayatSemua('RETUR_BELI')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 px-2 py-1 rounded text-[11px] font-bold cursor-pointer">Semua</button>
              </div>
              <span class="text-xs text-slate-400">Total: <strong class="text-sky-400" id="rb-riwayat-count">0 Retur</strong></span>
            </div>

            <div class="overflow-x-auto border border-slate-800 rounded-xl">
              <table class="w-full text-left text-xs border-collapse">
                <thead>
                  <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800">
                    <th class="p-2.5 w-10 text-center">No</th>
                    <th class="p-2.5">No. Retur</th>
                    <th class="p-2.5">Tgl Retur</th>
                    <th class="p-2.5">Faktur Beli Asal</th>
                    <th class="p-2.5">Supplier</th>
                    <th class="p-2.5">Rincian Barang</th>
                    <th class="p-2.5 text-right">Nilai Potong</th>
                    <th class="p-2.5 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody id="rb-riwayat-tbody" class="divide-y divide-slate-800 text-slate-300">
                  <tr><td colspan="8" class="p-6 text-center text-slate-500">Belum ada riwayat retur pembelian.</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- MODE 2: FORMULIR INPUT RETUR PEMBELIAN BARU -->
          <div id="rb-mode-form" class="hidden space-y-4">
            <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
              <div>
                <h3 class="text-base font-bold text-white flex items-center gap-2">
                  <span>↩️</span> Formulir Retur Pembelian Barang ke Supplier (F.OS 26)
                </h3>
                <p class="text-xs text-slate-400">Pengembalian barang rusak / bocor ke supplier dan otomatis memotong saldo hutang atau diganti barang baru.</p>
              </div>
              <div class="flex items-center gap-2">
                <button type="button" onclick="toggleReturSubMode('RETUR_BELI', 'riwayat')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs px-3 py-1.5 rounded-lg border border-slate-700 cursor-pointer">
                  ⬅️ Kembali ke Daftar Retur
                </button>
                <button type="button" onclick="simpanReturBeliAction(false)" class="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-4 py-1.5 rounded-lg shadow flex items-center gap-1 cursor-pointer">
                  💾 Simpan Retur (F8)
                </button>
                <button type="button" onclick="simpanReturBeliAction(true)" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-1.5 rounded-lg shadow flex items-center gap-1 cursor-pointer">
                  🖨️ Cetak Berita Acara Retur (F7)
                </button>
              </div>
            </div>

          <div class="grid grid-cols-1 md:grid-cols-4 gap-3 bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs">
            <div>
              <label class="text-slate-400 block mb-1">No. Bukti Retur:</label>
              <input type="text" id="retur-beli-no" value="RB-20261118-001" readonly class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 font-mono font-bold text-sky-400">
            </div>
            <div>
              <div class="flex items-center justify-between gap-1 mb-1">
                <label class="text-slate-400">Tanggal Retur:</label>
                <span id="rb-jam" class="live-form-clock-badge px-1.5 py-0.5 bg-slate-900 border border-slate-700 rounded font-mono font-bold text-sky-400 text-[10px] whitespace-nowrap" title="Jam retur pembelian">🕒 --:--</span>
              </div>
              <input type="date" id="retur-beli-tanggal" value="" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white">
            </div>
            <div>
              <label class="text-slate-400 block mb-1">Pilih Supplier:</label>
              <select id="retur-beli-supplier" onchange="onReturBeliSupplierChange()" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold">
                <option value="">⭐ Semua Supplier</option>
              </select>
            </div>
            <div>
              <label class="text-slate-400 block mb-1">Faktur Pembelian Asal:</label>
              <select id="retur-beli-faktur" onchange="onReturBeliFakturChange()" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-mono font-bold text-sky-400">
                <option value="">-- Pilih Faktur Pembelian --</option>
              </select>
            </div>
          </div>

          <div class="clean-split-grid space-y-4">
            <div class="clean-only-catalog bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-bold text-white">Item Faktur Beli Asal</span>
                <span class="text-[10px] text-slate-400">Klik +1 untuk retur</span>
              </div>
              <input id="clean-rb-search" type="search" placeholder="Cari barang faktur beli..." class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none">
              <div id="clean-rb-catalog-list" class="max-h-80 overflow-y-auto divide-y divide-slate-800"></div>
            </div>
            <div class="clean-split-right space-y-4 min-w-0">
          <div class="overflow-x-auto border border-slate-800 rounded-xl">
            <table class="w-full text-left text-xs border-collapse">
              <thead>
                <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800">
                  <th class="p-2.5 w-10">No</th>
                  <th class="p-2.5">Kode Item</th>
                  <th class="p-2.5">Nama Barang</th>
                  <th class="p-2.5">Satuan</th>
                  <th class="p-2.5 text-center">Qty Beli Asal</th>
                  <th class="p-2.5 text-center">Qty Retur</th>
                  <th class="p-2.5">Harga Beli Satuan</th>
                  <th class="p-2.5 text-right">Nilai Potong Retur</th>
                  <th class="p-2.5">Alasan Kerusakan</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-800 text-slate-300" id="retur-beli-tbody">
              <tr>
                <td colspan="9" class="p-8 text-center text-slate-500">Pilih faktur pembelian di atas untuk memuat item yang akan diretur.</td>
              </tr>
            </tbody>
            </table>
          </div>

          <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 flex justify-between items-center text-xs">
            <div>
              <p class="text-slate-400">Status Kompensasi:</p>
              <span class="text-emerald-400 font-bold">Status retur terhubung otomatis dengan buku hutang supplier</span>
            </div>
            <div class="text-right">
              <span class="text-slate-400 block mb-1">TOTAL NILAI RETUR:</span>
              <span class="text-2xl font-black text-emerald-400" id="retur-grand-total">Rp 0</span>
            </div>
          </div>
            </div>
          </div>
          </div>
        </div>

      </section>


      <!-- ======================================================== -->
`;
}
