export function renderPenjualanTab() {
  return `
      <!-- TAB 3: PENJUALAN                                         -->
      <!-- ======================================================== -->
      <section id="content-tab-penjualan" class="hidden space-y-4">
        
        <!-- SUB-VIEW 3.1: LAYAR TRANSAKSI PENJUALAN / KASIR ASLI F.OS 26 (FULL WORKSPACE, NO POPUP!) -->
        <div id="subview-pj-kasir" class="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          
          <!-- BANNER NOTIFIKASI NOTA BON DARI HP PENCATAT (WI-FI DIRECT, DINAMIS) -->
          <div id="banner-nota-masuk-pencatat" class="hidden bg-amber-500/10 border border-amber-500/40 rounded-xl p-3 flex items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <span class="w-8 h-8 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center font-bold text-sm">🔔</span>
              <div>
                <p id="banner-nota-masuk-title" class="text-xs font-bold text-amber-200"></p>
                <p id="banner-nota-masuk-desc" class="text-[11px] text-slate-400"></p>
              </div>
            </div>
            <button id="banner-nota-masuk-btn" onclick="tarikNotaSalesKeTransaksi()" class="bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs px-3.5 py-1.5 rounded-lg shadow cursor-pointer shrink-0">
              Tarik ke Transaksi Kasir →
            </button>
          </div>

          <!-- HEADER TRANSAKSI PENJUALAN F.OS 26 -->
          <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
            <div>
              <h3 class="text-base font-bold text-white flex items-center gap-2">
                <span>🛒</span> Layar Transaksi Penjualan (Kasir POS F.OS 26)
              </h3>
              <p class="text-xs text-slate-400">Daftar item belanja tersusun dalam tabel grid F.OS 26. Setiap baris barang dapat diubah kuantiti, harga, potongan, atau langsung cetak pembayaran.</p>
            </div>
            <div class="flex items-center gap-2">
              <button onclick="switchPenjualanSubView('daftar')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs px-3 py-1.5 rounded-lg border border-slate-700">
                📑 Lihat Daftar Penjualan
              </button>
              <button type="button" onclick="batalTransaksiKasir(true)" class="bg-red-950/60 hover:bg-red-900 text-red-300 font-bold text-xs px-3 py-1.5 rounded-lg border border-red-800 cursor-pointer">
                ❌ Batal Transaksi (F3)
              </button>
            </div>
          </div>

          <!-- INFORMASI DATA TRANSAKSI PENJUALAN -->
          <div class="grid grid-cols-1 md:grid-cols-4 gap-3 bg-slate-950 p-3.5 rounded-xl border border-slate-800 text-xs">
            <div>
              <label class="text-slate-400 block mb-1">No. Faktur Penjualan:</label>
              <input type="text" id="pj-f-no" value="JL-20261118-0001" readonly class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 font-mono font-bold text-sky-400">
            </div>
            <div>
              <div class="flex items-center justify-between gap-1 mb-1">
                <label class="text-slate-400">Tanggal Transaksi:</label>
                <span id="pj-f-jam" class="live-form-clock-badge px-1.5 py-0.5 bg-slate-900 border border-slate-700 rounded font-mono font-bold text-sky-400 text-[10px] whitespace-nowrap" title="Jam saat nota dibuat">🕒 --:--</span>
              </div>
              <input type="date" id="pj-f-tanggal" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white">
            </div>
            <div>
              <label class="text-slate-400 block mb-1">Pelanggan:</label>
              <div class="relative custom-combobox" id="combo-pj-pelanggan">
                <div class="relative">
                  <input type="text" id="pj-f-pelanggan-inp" value="Umum (Eceran Langsung)" placeholder="Ketik atau scroll cari pelanggan..." autocomplete="off" onfocus="bukaCombobox('combo-pj-pelanggan')" oninput="filterComboboxOptions('combo-pj-pelanggan', this.value)" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold text-xs pr-7 focus:border-sky-500 focus:outline-none">
                  <button type="button" onclick="toggleCombobox('combo-pj-pelanggan')" tabindex="-1" class="absolute right-2.5 top-2.5 text-slate-400 hover:text-white text-xs">▼</button>
                </div>
                <input type="hidden" id="pj-f-pelanggan" value="umum">
                <div id="combo-pj-pelanggan-list" class="combobox-list hidden absolute left-0 right-0 top-full mt-1 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl max-h-48 overflow-y-auto z-50 divide-y divide-slate-800 text-xs">
                  <div class="p-2.5 hover:bg-sky-600/30 cursor-pointer transition font-bold combo-opt" style="color: var(--ipos-text, inherit)" onclick="pilihComboboxItem('combo-pj-pelanggan', 'umum', 'Umum (Eceran Langsung)', gantiPelangganKasir)">
                    👤 Umum (Eceran Langsung)
                  </div>
                </div>
              </div>
            </div>
            <div>
              <label class="text-slate-400 block mb-1">Mode Tarif Harga:</label>
              <div class="flex items-center bg-slate-900 p-1 rounded-lg border border-slate-700 gap-1">
                <button onclick="setModeKasir('eceran')" id="mode-k-eceran" class="flex-1 py-1 rounded font-bold text-slate-400 hover:text-white">Eceran</button>
                <button onclick="setModeKasir('grosir')" id="mode-k-grosir" class="flex-1 py-1 rounded font-bold bg-sky-600 text-white">Grosir</button>
              </div>
            </div>
          </div>

          <!-- 2-COLUMN SPLIT WRAPPER (Mode Clean: Kiri Katalog, Kanan Keranjang & Bayar; Mode Advance: 1 Kolom Penuh) -->
          <div class="clean-split-grid space-y-3">
            <!-- Katalog Kiri (Hanya tampil di Mode Clean) -->
            <div class="clean-only-catalog bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-bold text-white">Pilih Produk Toko</span>
                <span class="text-[10px] text-slate-400">Pilih satuan &amp; klik +</span>
              </div>
              <input id="clean-kasir-search" type="search" placeholder="Scan barcode atau cari nama produk..." class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500">
              <div id="clean-kasir-catalog-list" class="max-h-96 overflow-y-auto divide-y divide-slate-800"></div>
            </div>

            <div class="clean-split-right space-y-3 min-w-0">
          <!-- SCANNER BARCODE & QUICK PICK BUTTONS UNTUK TABLET -->
          <div class="clean-hide-in-split bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div class="flex flex-wrap sm:flex-nowrap items-center gap-2 flex-1 min-w-0">
              <span class="text-slate-400 font-bold whitespace-nowrap">Scan Barcode:</span>
              <div class="relative flex-1 min-w-[180px]" id="pj-barcode-container">
                <input type="text" id="pj-barcode-input" placeholder="Scan Barcode (899...) atau ketik nama item..." autocomplete="off" oninput="cariItemKasirDesktopDropdown(this.value)" onfocus="cariItemKasirDesktopDropdown(this.value)" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-sky-500" onkeydown="if(event.key==='Enter'){event.preventDefault();tambahItemKeKasirManual();}">
                <!-- AUTOCOMPLETE DROPDOWN DESKTOP KASIR -->
                <div id="pj-item-dropdown-list" class="hidden absolute left-0 right-0 top-full mt-1.5 bg-slate-950 border border-slate-700 rounded-xl shadow-2xl max-h-72 overflow-y-auto z-50 divide-y divide-slate-800 text-xs">
                </div>
              </div>
              <button onclick="tambahItemKeKasirManual()" class="bg-sky-600 hover:bg-sky-500 text-white font-bold px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0">
                ➕ Masukkan
              </button>
            </div>
            <div class="zoom-hide-hint flex items-center gap-1.5 text-[11px]">
              <span class="text-slate-400 mr-1">Tombol Cepat:</span>
              <span class="text-slate-500 italic text-[11px]">Pilih barang melalui barcode atau nama produk</span>
            </div>
          </div>

          <!-- TABEL GRID TRANSAKSI PENJUALAN ASLI F.OS 26 (SETIAP BARIS DAPAT DIUBAH-UBAH!) -->
          <div>
            <div class="flex justify-between items-center mb-1.5">
              <span class="text-xs font-bold text-slate-300 uppercase tracking-wider">Rincian Barang yang Dijual (Grid Asli F.OS 26):</span>
              <span class="text-[11px] text-slate-400">Qty, Satuan, dan Harga dapat diedit bebas oleh kasir sebelum dibayar</span>
            </div>
            <div class="overflow-x-auto border border-slate-800 rounded-xl">
              <table class="w-full text-left text-xs border-collapse">
                <thead>
                  <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800">
                    <th class="p-2 w-10">No</th>
                    <th class="p-2">Kode / Barcode</th>
                    <th class="p-2">Nama Item Produk</th>
                    <th class="p-2">Satuan</th>
                    <th class="p-2 text-center">Jumlah / Qty</th>
                    <th class="p-2">Harga Satuan (Rp)</th>
                    <th class="p-2 text-right">Diskon (Rp)</th>
                    <th class="p-2 text-right">Subtotal</th>
                    <th class="p-2 text-center w-12 sticky right-0 bg-slate-850 z-10">Hapus</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-800 text-slate-300" id="pj-grid-tbody">
                  <!-- Baris transaksi kasir terisi saat memilih item produk -->
                </tbody>
              </table>
            </div>
          </div>

          <!-- FOOTER PEMBAYARAN KASIR POS F.OS 26 -->
          <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
            <div class="space-y-3">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-slate-400 font-semibold">Metode Pembayaran:</span>
                <div class="flex flex-wrap items-center bg-slate-900 p-1 rounded-lg border border-slate-800 gap-1 text-xs">
                  <button onclick="setMetodeBayarKasir('tunai')" id="bayar-metode-tunai" class="px-2.5 py-1 rounded font-bold bg-sky-600 text-white cursor-pointer">Tunai / Cash</button>
                  <button onclick="setMetodeBayarKasir('bca')" id="bayar-metode-bca" class="px-2.5 py-1 rounded font-bold text-slate-400 hover:text-white cursor-pointer">Transfer BCA</button>
                  <button onclick="setMetodeBayarKasir('qris')" id="bayar-metode-qris" class="px-2.5 py-1 rounded font-bold text-slate-400 hover:text-white cursor-pointer">QRIS</button>
                  <button onclick="setMetodeBayarKasir('kombinasi')" id="bayar-metode-kombinasi" class="px-2.5 py-1 rounded font-bold text-slate-400 hover:text-white cursor-pointer">🔀 Kombinasi</button>
                  <button onclick="setMetodeBayarKasir('tempo')" id="bayar-metode-tempo" class="px-2.5 py-1 rounded font-bold text-slate-400 hover:text-white cursor-pointer">Piutang (Tempo)</button>
                  <span id="bayar-metode-custom-container" class="inline-flex flex-wrap items-center gap-1"></span>
                </div>
              </div>
              <!-- BOX PEMBAYARAN KOMBINASI (SPLIT PAYMENT: QRIS + TUNAI + TRANSFER) -->
              <div id="pj-split-payment-box" class="hidden bg-slate-900/90 border border-cyan-500/40 rounded-xl p-3 space-y-2 text-xs">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-bold text-cyan-300">🔀 Rincian Pembayaran Kombinasi</span>
                  <button type="button" onclick="isiSisaSplitKasirKeTunai()" class="bg-emerald-700 hover:bg-emerald-600 text-white px-2 py-0.5 rounded font-bold text-[11px] cursor-pointer">⚡ Sisa → Tunai</button>
                </div>
                <div class="grid grid-cols-3 gap-2">
                  <div>
                    <label class="text-[10px] text-slate-400 block mb-0.5">💵 Tunai (Rp)</label>
                    <input type="number" id="pj-split-tunai" value="0" min="0" oninput="syncSplitPaymentKasir()" class="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-right font-bold text-emerald-300 focus:border-emerald-500 outline-none">
                  </div>
                  <div>
                    <label class="text-[10px] text-slate-400 block mb-0.5">📱 QRIS (Rp)</label>
                    <input type="number" id="pj-split-qris" value="0" min="0" oninput="syncSplitPaymentKasir()" class="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-right font-bold text-purple-300 focus:border-purple-500 outline-none">
                  </div>
                  <div>
                    <label class="text-[10px] text-slate-400 block mb-0.5">🏦 Transfer (Rp)</label>
                    <input type="number" id="pj-split-transfer" value="0" min="0" oninput="syncSplitPaymentKasir()" class="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-right font-bold text-sky-300 focus:border-sky-500 outline-none">
                  </div>
                </div>
                <div class="flex items-center justify-between text-[11px] text-slate-400 pt-0.5">
                  <span id="pj-split-summary">Total Kombinasi: Rp 0</span>
                  <span id="pj-split-sisa" class="font-bold text-amber-300">Kurang: Rp 0</span>
                </div>
              </div>
              <div class="flex items-center gap-2">
                <span class="text-slate-400">Catatan Struk:</span>
                <input type="text" id="pj-f-catatan" placeholder="Catatan transaksi..." class="flex-1 bg-slate-900 border border-slate-800 rounded px-3 py-1 text-white text-xs">
              </div>
            </div>

            <!-- PERHITUNGAN SUBTOTAL, POTONGAN, BIAYA LAIN, TOTAL, BAYAR & KEMBALIAN -->
            <div class="space-y-2 text-right">
              <div class="flex justify-between items-center text-xs text-slate-400">
                <span>Subtotal Barang:</span>
                <span class="font-mono font-bold text-slate-200" id="pj-f-subtotal-txt">Rp 0</span>
              </div>
              <div class="flex justify-between items-center text-xs">
                <span class="text-rose-400 font-semibold">Potongan / Diskon (Rp):</span>
                <input type="number" id="pj-f-potongan" value="0" min="0" oninput="hitungTotalGridJual()" class="w-40 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-right font-bold text-rose-400 text-xs focus:border-rose-500 focus:outline-none">
              </div>
              <div class="flex justify-between items-center text-xs">
                <span class="text-amber-400 font-semibold">Biaya Lain (Ongkir/Dll Rp):</span>
                <input type="number" id="pj-f-biaya-lain" value="0" min="0" oninput="hitungTotalGridJual()" class="w-40 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-right font-bold text-amber-400 text-xs focus:border-amber-500 focus:outline-none">
              </div>
              <div class="flex justify-between items-center text-sm font-bold text-slate-300 border-t border-slate-800 pt-1.5">
                <span>TOTAL AKHIR TRANSAKSI:</span>
                <span class="text-2xl font-black text-emerald-400" id="pj-f-grand-total">Rp 0</span>
              </div>
              <div class="flex justify-between items-center text-xs">
                <span class="text-slate-400">Uang Diterima / Bayar (Rp):</span>
                <input type="number" id="pj-f-bayar" value="0" oninput="hitungKembalianJual()" class="w-40 bg-slate-900 border border-slate-700 rounded p-1.5 text-right font-black text-white text-base">
              </div>
              <div class="flex justify-between items-center text-xs border-t border-slate-850 pt-1.5 font-bold">
                <span class="text-slate-400">Kembalian:</span>
                <span class="text-base font-black text-sky-400" id="pj-f-kembali-txt">Rp 0</span>
              </div>
              <div class="flex justify-end gap-2 pt-2">
                <button onclick="simpanFakturJualAction(false)" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold px-3 py-2 rounded-lg border border-slate-700">
                  💾 Simpan Saja (F8)
                </button>
                <button onclick="simpanFakturJualAction(true)" class="bg-emerald-600 hover:bg-emerald-500 text-white font-black px-5 py-2 rounded-lg shadow-lg flex items-center gap-1.5">
                  🖨️ Bayar & Cetak Struk (End / F7)
                </button>
              </div>
            </div>
          </div>
            </div>
          </div>

        </div>

        <!-- SUB-VIEW 3.2: DAFTAR FAKTUR PENJUALAN (F.OS 26) -->
        <div id="subview-pj-daftar" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <!-- HEADER & TOOLBAR AKSI (PERSIS MASTER DATA) -->
          <div class="border-b border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 class="text-base font-bold text-white flex items-center gap-2">
                <span>📄</span> Daftar Faktur Penjualan (Riwayat Nota Toko)
              </h3>
              <p class="text-xs text-slate-400">Seluruh transaksi penjualan yang telah diproses kasir toko.</p>
            </div>
            <!-- TOOLBAR AKSI ATAS PERSIS MASTER DATA -->
            <div class="flex items-center gap-2 flex-wrap">
              <button type="button" onclick="bukaFormPenjualanBaru()" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95" title="Buka transaksi kasir baru (F2)">
                <span>➕</span> Buka Layar Kasir POS (F2)
              </button>
              <button type="button" onclick="editSelectedFakturJual()" id="btn-pj-edit-top" class="bg-slate-800 hover:bg-slate-700 text-purple-300 hover:text-white border border-purple-500/30 font-bold text-xs px-3 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95" title="Pilih baris faktur dari tabel lalu klik Edit">
                <span>✏️</span> Edit Faktur
              </button>
              <button type="button" onclick="hapusSelectedFakturJual()" id="btn-pj-hapus-top" class="bg-slate-800 hover:bg-rose-950/80 text-rose-400 hover:text-rose-200 border border-rose-500/30 font-bold text-xs px-3 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95" title="Pilih baris faktur lalu klik Hapus">
                <span>⛔</span> Hapus Faktur
              </button>
            </div>
          </div>

          <!-- PENCARIAN & FILTER PERIODE TANGGAL & STATUS (AKTIF) -->
          <div class="bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div class="flex flex-wrap items-center gap-3">
              <div class="flex items-center gap-2">
                <span class="text-slate-400 font-bold">Cari:</span>
                <input type="text" id="pj-search-keyword" oninput="filterDaftarPenjualan()" placeholder="Ketik no faktur / pelanggan / kasir..." class="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-sky-500">
              </div>
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-slate-400 font-semibold">Periode:</span>
                <input type="date" id="pj-filter-tgl-mulai" onchange="window._pjDateFilterTouched=true; filterDaftarPenjualan(1)" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-200 cursor-pointer">
                <span class="text-slate-500">s/d</span>
                <input type="date" id="pj-filter-tgl-selesai" onchange="window._pjDateFilterTouched=true; filterDaftarPenjualan(1)" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-200 cursor-pointer">
                <button type="button" onclick="setDaftarJualHariIni()" class="bg-sky-900/60 hover:bg-sky-800 text-sky-300 border border-sky-700/60 px-2 py-1 rounded text-[11px] font-bold cursor-pointer">Hari Ini</button>
                <button type="button" onclick="setDaftarJualSemuaTanggal()" class="bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 px-2 py-1 rounded text-[11px] font-bold cursor-pointer">Semua</button>
              </div>
              <div class="flex items-center gap-1.5">
                <span class="text-slate-400 font-semibold">Status:</span>
                <select id="pj-filter-status" onchange="filterDaftarPenjualan()" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-200 cursor-pointer">
                  <option value="semua">Semua Status</option>
                  <option value="LUNAS">Lunas</option>
                  <option value="TEMPO">Belum Lunas (Tempo)</option>
                </select>
              </div>
            </div>
            <div class="text-slate-400 text-xs">
              Total: <strong class="text-sky-400" id="total-pj-faktur-count">0 Faktur</strong> Tercatat
            </div>
          </div>

          <!-- TABEL DAFTAR FAKTUR PENJUALAN -->
          <div class="overflow-x-auto border border-slate-800 rounded-xl">
            <table class="w-full text-left text-xs border-collapse">
              <thead>
                <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800">
                  <th class="p-3">No</th>
                  <th class="p-3">No. Faktur Jual</th>
                  <th class="p-3">Tanggal</th>
                  <th class="p-3">Nama Pelanggan</th>
                  <th class="p-3">Kasir</th>
                  <th class="p-3">Total Jual</th>
                  <th class="p-3">Metode Bayar</th>
                  <th class="p-3">Status</th>
                  <th class="p-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-800 text-slate-300" id="pj-daftar-tbody">
                <!-- Diisi dinamis via loadDaftarFakturPenjualan() -->
              </tbody>
            </table>
          </div>
          <div id="pj-daftar-pagination" class="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-slate-400"></div>
        </div>

        <!-- SUB-VIEWS 3.3 & 3.4 -->
        <div id="subview-pj-antrean" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-2">
            <div>
              <div class="flex items-center gap-2">
                <span class="text-xl">📥</span>
                <h3 class="text-base font-bold text-white">Antrean Nota Bon Masuk dari HP Salesman (Wi-Fi Direct)</h3>
                <span id="antrean-badge-count" class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">0 Siap Diproses</span>
              </div>
              <p class="text-xs text-slate-400 mt-0.5">Pesanan dari luar toko yang dikirim oleh salesman HP secara nirkabel offline. Kasir cukup klik "Tarik ke Kasir" untuk memproses pembayaran dan cetak struk.</p>
            </div>
            <div class="flex items-center gap-2">
              <button type="button" onclick="bukaModalPairingKasir()" class="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-3 py-1.5 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition">
                <span>📱</span> Tampilkan QR Code Pairing Sales
              </button>
              <div class="text-[11px] text-emerald-400 flex items-center gap-1.5 bg-slate-950 px-3 py-1.5 rounded-xl border border-emerald-500/30">
                <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span id="antrean-socket-port-txt">Wi-Fi Socket Aktif (Port 5002)</span>
              </div>
            </div>
          </div>

          <!-- LIST ANTREAN KARTU NOTA -->
          <div id="antrean-sales-list" class="space-y-3">
            <div id="antrean-empty-state" class="p-8 text-center text-slate-500">
              Belum ada antrean nota dari HP Salesman. Salesman dapat menghubungkan HP via QR Code dan mengirim pesanan.
            </div>
          </div>
        </div>

        <!-- SUB-VIEW 3.4: PEMBAYARAN PIUTANG USAHA PELANGGAN (ASLI F.OS 26) -->
        <div id="subview-pj-bayar" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          
          <div id="pp-container-riwayat" class="space-y-4">
            <!-- HEADER DAFTAR PEMBAYARAN PIUTANG -->
            <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-xl">💵</span>
                  <h3 class="text-base font-bold text-white">Daftar Pembayaran Piutang Pelanggan (F.OS 26)</h3>
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">BUKU PIUTANG</span>
                </div>
                <p class="text-xs text-slate-400 mt-0.5">Histori kuitansi pembayaran bon tempo dari warung/toko langganan yang masuk ke kas atau bank toko.</p>
              </div>
              <div class="flex items-center gap-2">
                <button onclick="togglePiutangSubMode('form')" class="bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white font-black text-xs px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 border border-sky-400/30 cursor-pointer">
                  <span class="text-base font-bold">➕</span> Tambah Pembayaran Piutang (F2)
                </button>
              </div>
            </div>

            <!-- KARTU MONITORING SEMUA PELANGGAN YANG MASIH HUTANG TEMPO -->
            <div class="bg-gradient-to-r from-sky-950/40 via-slate-900 to-slate-900 border border-sky-600/30 rounded-xl p-4 shadow space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b border-sky-600/20 pb-2">
                <div class="flex items-center gap-2">
                  <span class="text-lg">📢</span>
                  <div>
                    <h4 class="text-xs font-black text-sky-300 uppercase tracking-wide">Monitoring Pelanggan yang Masih Punya Bon / Piutang Belum Lunas</h4>
                    <p class="text-[11px] text-slate-400">Total Piutang Pelanggan Beredar: <span class="font-bold text-sky-400" id="pp-total-piutang-span">Rp 0</span>. Klik bayar pada baris untuk melunasi.</p>
                  </div>
                </div>
              </div>

              <!-- GRID KARTU PELANGGAN YANG BERHUTANG -->
              <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs" id="pp-grid-pelanggan-piutang">
                <!-- Terisi dinamis via loadDaftarPiutangPelanggan() -->
              </div>
            </div>

            <!-- TOOLBAR FILTER DAFTAR PIUTANG (AKTIF REAL-TIME) -->
            <div class="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400 bg-slate-950 p-3 rounded-xl border border-slate-800">
              <div class="flex flex-wrap items-center gap-3">
                <div class="flex items-center gap-2">
                  <span class="font-bold text-slate-300">Cari:</span>
                  <input type="text" id="pp-search-keyword" oninput="filterDaftarPiutangPelanggan()" placeholder="Ketik no kuitansi / nama pelanggan..." class="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-white text-xs focus:outline-none focus:border-sky-500">
                </div>
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="font-semibold text-slate-300">Periode:</span>
                  <input type="date" id="pp-filter-tgl-mulai" onchange="window._ppDateFilterTouched=true; filterDaftarPiutangPelanggan(1)" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-xs cursor-pointer">
                  <span class="text-slate-500">s/d</span>
                  <input type="date" id="pp-filter-tgl-selesai" onchange="window._ppDateFilterTouched=true; filterDaftarPiutangPelanggan(1)" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-xs cursor-pointer">
                  <button type="button" onclick="setPpHariIni()" class="bg-sky-900/60 hover:bg-sky-800 text-sky-300 border border-sky-700/60 px-2 py-1 rounded text-[11px] font-bold cursor-pointer">Hari Ini</button>
                  <button type="button" onclick="setPpSemuaTanggal()" class="bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 px-2 py-1 rounded text-[11px] font-bold cursor-pointer">Semua</button>
                </div>
                <div class="flex items-center gap-1.5">
                  <span class="font-semibold text-slate-300">Filter Pelanggan:</span>
                  <select id="pp-filter-pelanggan" onchange="filterDaftarPiutangPelanggan()" class="bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-white text-xs cursor-pointer">
                    <option value="semua">Semua Pelanggan</option>
                  </select>
                </div>
              </div>
              <span class="text-slate-400 text-xs">Total Tercatat: <strong class="text-sky-400" id="pp-total-count">0 Kuitansi</strong></span>
            </div>

            <!-- TABEL DAFTAR TRANSAKSI PEMBAYARAN PIUTANG -->
            <div class="overflow-x-auto border border-slate-800 rounded-xl">
              <table class="w-full text-left text-xs border-collapse">
                <thead>
                  <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800 text-[11px]">
                    <th class="p-2.5">No. Kuitansi</th>
                    <th class="p-2.5">Tanggal</th>
                    <th class="p-2.5">Nama Pelanggan</th>
                    <th class="p-2.5">Cara Bayar</th>
                    <th class="p-2.5">Disetor Ke Akun</th>
                    <th class="p-2.5 text-right">Total Uang Diterima</th>
                    <th class="p-2.5 text-center">Status</th>
                    <th class="p-2.5 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-800 text-slate-300" id="pp-piutang-tbody">
                  <!-- Terisi dinamis via loadDaftarPiutangPelanggan() -->
                </tbody>
              </table>
            </div>
            <div id="pp-piutang-pagination" class="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-slate-400"></div>
          </div>
          
          <!-- MODE 2: FORMULIR INPUT BAYAR PIUTANG BARU (ASLI F.OS 26)  -->
          <!-- ======================================================== -->
          <div id="pp-container-form" class="hidden space-y-4">
            <!-- TOP BAR FORMULIR -->
            <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-xl">📝</span>
                  <h3 class="text-base font-bold text-white">Formulir Penerimaan Pembayaran Piutang Baru (F.OS 26)</h3>
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">ENTRI PEMBAYARAN</span>
                </div>
                <p class="text-xs text-slate-400 mt-0.5">Pilih nama pelanggan untuk memuat daftar nota bon yang belum lunas, lalu atur jumlah pembayaran.</p>
              </div>
              <div class="flex items-center gap-2">
                <button onclick="togglePiutangSubMode('riwayat')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs px-3 py-2 rounded-lg border border-slate-700 flex items-center gap-1.5 shadow">
                  <span>❌</span> Batal / Kembali ke Daftar
                </button>
              </div>
            </div>

            <!-- HEADER DATA TRANSAKSI PEMBAYARAN -->
            <div class="grid grid-cols-1 md:grid-cols-4 gap-3 bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs">
              <div>
                <label class="text-slate-400 block mb-1">No. Bukti Kas Masuk:</label>
                <input type="text" id="pp-no-bukti" value="PP-20261118-001" readonly class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 font-mono font-bold text-sky-400">
              </div>
              <div>
                <div class="flex items-center justify-between gap-1 mb-1">
                  <label class="text-slate-400">Tanggal Terima Uang:</label>
                  <span id="pp-jam" class="live-form-clock-badge px-1.5 py-0.5 bg-slate-900 border border-slate-700 rounded font-mono font-bold text-sky-400 text-[10px] whitespace-nowrap" title="Jam terima piutang">🕒 --:--</span>
                </div>
                <input type="date" id="pp-tgl-terima" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white">
              </div>
              <div>
                <label class="text-slate-400 block mb-1">Pilih / Cari Pelanggan:</label>
                <div class="relative custom-combobox" id="combo-pp-pelanggan">
                  <div class="relative">
                    <input type="text" id="pp-pelanggan-input" value="🌟 SEMUA PELANGGAN (Semua Nota Nunggak)" placeholder="Ketik atau scroll pilih..." autocomplete="off" onfocus="bukaCombobox('combo-pp-pelanggan')" oninput="filterComboboxOptions('combo-pp-pelanggan', this.value)" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold text-xs pr-7 focus:border-sky-500 focus:outline-none">
                    <button type="button" onclick="toggleCombobox('combo-pp-pelanggan')" tabindex="-1" class="absolute right-2.5 top-2.5 text-slate-400 hover:text-white text-xs">▼</button>
                  </div>
                  <input type="hidden" id="pp-pelanggan-sel" value="semua">
                  <!-- SCROLLABLE LIST (BISA DIKETIK, BISA DISCROLL) -->
                  <div id="combo-pp-pelanggan-list" class="combobox-list hidden absolute left-0 right-0 top-full mt-1 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl max-h-48 overflow-y-auto z-50 divide-y divide-slate-800 text-xs">
                    <div class="p-2.5 hover:bg-sky-600/30 cursor-pointer transition text-white font-bold combo-opt" data-val="semua" onclick="pilihComboboxItem('combo-pp-pelanggan', 'semua', '🌟 SEMUA PELANGGAN (Semua Nota Nunggak)', gantiPelangganPiutang)">
                      🌟 SEMUA PELANGGAN (Semua Nota Nunggak)
                    </div>
                  </div>
                </div>
              </div>
              <div>
                <label class="text-slate-400 block mb-1">Disetor ke Kas / Bank:</label>
                <select id="pp-kas-sel" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold">
                  <option value="kas">Kas Laci Kasir Utama (Cash)</option>
                  <option value="bca">Bank BCA Toko (Transfer)</option>
                  <option value="qris">Rekening QRIS Toko</option>
                </select>
              </div>
            </div>

            <!-- 2-COLUMN SPLIT: BAYAR PIUTANG -->
            <div class="clean-split-grid space-y-4">
              <div class="clean-only-catalog bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2.5">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-bold text-white">Faktur Piutang Belum Lunas</span>
                  <div class="flex items-center gap-1">
                    <button type="button" onclick="bayarSemuaPiutangQuick()" class="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] text-slate-200 cursor-pointer">Bayar Semua</button>
                    <button type="button" onclick="kosongkanBayarPiutangQuick()" class="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[10px] text-slate-400 cursor-pointer">Kosongkan</button>
                  </div>
                </div>
                <input id="clean-pp-search" type="search" placeholder="Cari pelanggan / no. faktur..." class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none">
                <div id="clean-pp-catalog-list" class="max-h-80 overflow-y-auto divide-y divide-slate-800"></div>
              </div>
              <div class="clean-split-right space-y-4 min-w-0">
            <!-- CARA BAYAR KHAS F.OS 26 -->
            <div class="bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div id="pp-cara-bayar-group" class="flex flex-wrap items-center gap-3">
                <span class="text-slate-400 font-bold">Metode / Cara Bayar:</span>
                <label class="flex items-center gap-1.5 text-white font-medium cursor-pointer">
                  <input type="radio" name="pp-cara-bayar" value="CASH" checked class="text-sky-600 bg-slate-900 border-slate-700"> Tunai / Cash
                </label>
                <label class="flex items-center gap-1.5 text-slate-300 font-medium cursor-pointer">
                  <input type="radio" name="pp-cara-bayar" value="BCA" class="text-sky-600 bg-slate-900 border-slate-700"> Transfer BCA
                </label>
                <label class="flex items-center gap-1.5 text-slate-300 font-medium cursor-pointer">
                  <input type="radio" name="pp-cara-bayar" value="QRIS" class="text-sky-600 bg-slate-900 border-slate-700"> QRIS
                </label>
                <span id="pp-cara-bayar-custom" class="inline-flex flex-wrap items-center gap-3"></span>
              </div>
              <!-- TOMBOL OPSI CEPAT F.OS 26: BAYAR SEMUA, CICIL, KOSONGKAN -->
              <div class="flex items-center gap-1.5">
                <button onclick="bayarSemuaPiutangQuick()" class="bg-sky-600/30 hover:bg-sky-600/50 text-sky-300 font-bold px-3 py-1.5 rounded-lg border border-sky-500/40 text-[11px] flex items-center gap-1">
                  <span>⚡</span> Bayar Semua (Lunas)
                </button>
                <button onclick="kosongkanBayarPiutangQuick()" class="bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white font-bold px-2.5 py-1.5 rounded-lg border border-slate-700 text-[11px]">
                  Kosongkan
                </button>
              </div>
            </div>

            <!-- TABEL DAFTAR NOTA BON BELUM LUNAS -->
            <div>
              <div class="flex justify-between items-center mb-1.5">
                <span class="text-xs font-bold text-slate-300 uppercase tracking-wider">Faktur Bon Belum Lunas (Centang & Atur Pembayaran):</span>
                <span class="text-[11px] text-slate-400">💡 Anda dapat melunasi seluruh tagihan atau menginput cicilan sebagian</span>
              </div>
              <div class="overflow-x-auto border border-slate-800 rounded-xl">
                <table class="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800 text-[11px]">
                      <th class="p-2.5 text-center w-12">Pilih</th>
                      <th class="p-2.5">Nama Pelanggan</th>
                      <th class="p-2.5">No. Faktur Jual</th>
                      <th class="p-2.5">Tanggal</th>
                      <th class="p-2.5">Jatuh Tempo</th>
                      <th class="p-2.5">Total Bon</th>
                      <th class="p-2.5">Sisa Piutang</th>
                      <th class="p-2.5 text-center">Potongan Retur</th>
                      <th class="p-2.5 text-right">Jumlah Bayar / Terima (Rp)</th>
                    </tr>
                  </thead>
                  <tbody id="pp-invoice-tbody" class="divide-y divide-slate-800 text-slate-300">
                    <tr>
                      <td colspan="9" class="p-8 text-center text-slate-500">Belum ada nota piutang yang dipilih (Database Kosong).</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <!-- FOOTER TOTAL & AKSI SIMPAN F.OS 26 -->
            <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-wrap justify-between items-center gap-4 text-xs">
              <div class="flex-1 min-w-[280px]">
                <label class="text-slate-400 block mb-1">Keterangan / Catatan Bon:</label>
                <input type="text" id="pp-memo" placeholder="Catatan / memo pembayaran piutang..." class="w-full bg-slate-900 border border-slate-800 rounded p-2 text-white text-xs">
              </div>
              <div class="text-right">
                <span class="text-slate-400 block mb-0.5">TOTAL UANG KAS MASUK:</span>
                <span class="text-3xl font-black text-emerald-400" id="pp-total-txt">Rp 0</span>
              </div>
              <div class="flex items-center gap-2">
                <button onclick="simpanBayarPiutangAction(false)" class="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow flex items-center gap-1.5">
                  💾 Simpan Penerimaan (F8)
                </button>
                <button onclick="simpanBayarPiutangAction(true)" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow flex items-center gap-1.5">
                  🖨️ Simpan & Cetak Kuitansi (F7)
                </button>
              </div>
            </div>
              </div>
            </div>
          </div>

        </div>

        
        <!-- SUB-VIEW 3.5: STATUS PIUTANG PELANGGAN (BELUM LUNAS) - F.OS 26 -->
        <div id="subview-pj-piutang" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <!-- HEADER & EXPORT TOOLBAR -->
          <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
            <div>
              <div class="flex items-center gap-2">
                <span class="text-xl">💳</span>
                <h3 class="text-base font-bold text-white">Status Piutang Usaha Pelanggan Belum Lunas (F.OS 26)</h3>
                <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">KARTU PIUTANG</span>
              </div>
              <p class="text-xs text-slate-400 mt-0.5">Monitoring seluruh bon penjualan tempo pelanggan / warung yang masih memiliki saldo piutang.</p>
            </div>
            <!-- TOMBOL CETAK & EKSPOR (F.OS 26: PDF, EXCEL, CSV) -->
            <div class="flex items-center gap-2 flex-wrap">
              <button type="button" onclick="cetakPiutangBeredar()" class="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition">
                <span>🖨️</span> Cetak Rekap (F.OS 26)
              </button>
              <button type="button" onclick="eksporExcelPiutangBeredar()" class="bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs px-3 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition">
                <span>📊</span> Excel (.xlsx)
              </button>
              <button type="button" onclick="eksporCsvPiutangBeredar()" class="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs px-3 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition">
                <span>📑</span> CSV
              </button>
            </div>
          </div>

          <!-- KARTU SUMMARY TOTAL METRICS -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
              <span class="text-[11px] text-slate-400 font-medium block">Total Bon Belum Lunas:</span>
              <span class="text-lg font-black text-sky-400" id="pp-unpaid-invoices-count">0 Faktur Belum Lunas</span>
            </div>
            <div class="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
              <span class="text-[11px] text-slate-400 font-medium block">Total Penjualan Bon Tempo:</span>
              <span class="text-lg font-black text-white" id="pp-table-sum-total">Rp 0</span>
            </div>
            <div class="bg-slate-950 p-3.5 rounded-xl border border-amber-500/30 bg-amber-950/20">
              <span class="text-[11px] text-amber-300 font-medium block">Total Sisa Bon Piutang:</span>
              <span class="text-lg font-black text-amber-400" id="pp-table-sum-sisa">Rp 0</span>
            </div>
          </div>

          <!-- TOOLBAR FILTER PENCARIAN & STATUS -->
          <div class="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400 bg-slate-950 p-3 rounded-xl border border-slate-800">
            <div class="flex flex-wrap items-center gap-3">
              <div class="flex items-center gap-2">
                <span class="font-bold text-slate-300">Cari:</span>
                <input type="text" id="pp-filter-keyword" oninput="filterPiutangBelumLunasLive()" placeholder="Ketik no faktur / nama pelanggan..." class="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-white text-xs focus:outline-none focus:border-sky-500">
              </div>
              <div class="flex items-center gap-1.5">
                <span class="font-semibold text-slate-300">Periode:</span>
                <input type="date" id="pp-unpaid-tgl-mulai" onchange="filterPiutangBelumLunasLive()" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-xs cursor-pointer">
                <span>s/d</span>
                <input type="date" id="pp-unpaid-tgl-selesai" onchange="filterPiutangBelumLunasLive()" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-xs cursor-pointer">
              </div>
              <div class="flex items-center gap-1.5">
                <span class="font-semibold text-slate-300">Status Tempo:</span>
                <select id="pp-filter-status" onchange="filterPiutangBelumLunasLive()" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-xs cursor-pointer">
                  <option value="tempo">Semua Piutang Belum Lunas</option>
                  <option value="overdue">🚨 Sudah Lewat Jatuh Tempo</option>
                </select>
              </div>
            </div>
            <button onclick="renderTabelPiutangBelumLunas()" class="bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white px-2.5 py-1 rounded text-xs border border-slate-700 cursor-pointer">
              🔄 Muat Ulang
            </button>
          </div>

          <!-- TABEL STATUS PIUTANG BELUM LUNAS -->
          <div class="overflow-x-auto border border-slate-800 rounded-xl">
            <table class="w-full text-left text-xs border-collapse">
              <thead>
                <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800 text-[11px]">
                  <th class="p-2.5 text-center w-10">No</th>
                  <th class="p-2.5">No. Faktur Jual</th>
                  <th class="p-2.5">Tanggal</th>
                  <th class="p-2.5">Jatuh Tempo</th>
                  <th class="p-2.5">Nama Pelanggan</th>
                  <th class="p-2.5 text-right">Total Transaksi</th>
                  <th class="p-2.5 text-right">Sisa Piutang</th>
                  <th class="p-2.5 text-center">Umur / Tempo</th>
                  <th class="p-2.5 text-center">Status</th>
                  <th class="p-2.5 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody id="pp-invoice-unpaid-tbody" class="divide-y divide-slate-800 text-slate-300">
                <tr>
                  <td colspan="10" class="p-8 text-center text-slate-500 font-medium">
                    Tidak ada faktur piutang pelanggan yang belum lunas (Semua Transaksi Lunas / Database Kosong).
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- SUB-VIEW 3.6: DAFTAR & FORMULIR RETUR PENJUALAN KASIR (F.OS 26) -->
        <div id="subview-pj-retur" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <!-- MODE 1: DAFTAR RIWAYAT RETUR PENJUALAN -->
          <div id="rj-mode-riwayat" class="space-y-4">
            <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
              <div>
                <h3 class="text-base font-bold text-white flex items-center gap-2">
                  <span>↩️</span> Daftar Riwayat Retur Penjualan (F.OS 26)
                </h3>
                <p class="text-xs text-slate-400">Menampilkan seluruh transaksi retur penjualan dari pelanggan berdasarkan tanggal dilakukannya retur.</p>
              </div>
              <button type="button" onclick="toggleReturSubMode('RETUR_JUAL', 'form')" class="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition">
                <span>➕</span> Tambah Retur Baru
              </button>
            </div>

            <div class="bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div class="flex flex-wrap items-center gap-2">
                <input type="text" id="rj-riwayat-search" oninput="renderRiwayatReturTable('RETUR_JUAL')" placeholder="Cari no retur / nota / pelanggan / barang..." class="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white w-56">
                <span class="text-slate-400 font-semibold">Tgl Retur:</span>
                <input type="date" id="rj-riwayat-tgl-mulai" onchange="renderRiwayatReturTable('RETUR_JUAL')" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white cursor-pointer">
                <span class="text-slate-500">s/d</span>
                <input type="date" id="rj-riwayat-tgl-selesai" onchange="renderRiwayatReturTable('RETUR_JUAL')" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white cursor-pointer">
                <button type="button" onclick="setReturRiwayatHariIni('RETUR_JUAL')" class="bg-sky-900/60 hover:bg-sky-800 text-sky-300 border border-sky-700/60 px-2 py-1 rounded text-[11px] font-bold cursor-pointer">Hari Ini</button>
                <button type="button" onclick="setReturRiwayatSemua('RETUR_JUAL')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 px-2 py-1 rounded text-[11px] font-bold cursor-pointer">Semua</button>
              </div>
              <span class="text-xs text-slate-400">Total: <strong class="text-sky-400" id="rj-riwayat-count">0 Retur</strong></span>
            </div>

            <div class="overflow-x-auto border border-slate-800 rounded-xl">
              <table class="w-full text-left text-xs border-collapse">
                <thead>
                  <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800">
                    <th class="p-2.5 w-10 text-center">No</th>
                    <th class="p-2.5">No. Retur</th>
                    <th class="p-2.5">Tgl Retur</th>
                    <th class="p-2.5">No. Nota Asal</th>
                    <th class="p-2.5">Pelanggan</th>
                    <th class="p-2.5">Rincian Barang</th>
                    <th class="p-2.5 text-right">Total Retur</th>
                    <th class="p-2.5 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody id="rj-riwayat-tbody" class="divide-y divide-slate-800 text-slate-300">
                  <tr><td colspan="8" class="p-6 text-center text-slate-500">Belum ada riwayat retur penjualan.</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- MODE 2: FORMULIR INPUT RETUR PENJUALAN BARU -->
          <div id="rj-mode-form" class="hidden space-y-4">
            <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-xl">↩️</span>
                  <h3 class="text-base font-bold text-white">Formulir Retur Penjualan dari Pelanggan (F.OS 26)</h3>
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">PENGEMBALIAN BARANG KASIR</span>
                </div>
                <p class="text-xs text-slate-400 mt-0.5">Retur barang dari pembeli: stok otomatis bertambah kembali ke toko dan uang kasir dikembalikan / piutang dipotong.</p>
              </div>
              <button type="button" onclick="toggleReturSubMode('RETUR_JUAL', 'riwayat')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs px-3 py-1.5 rounded-lg border border-slate-700 cursor-pointer">
                ⬅️ Kembali ke Daftar Retur
              </button>
            </div>

          <!-- CARI NOTA TRANSAKSI ASAL -->
          <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
            <h4 class="text-xs font-bold text-sky-400 uppercase tracking-wider">1. Cari Transaksi / Nota Penjualan Kasir Asal:</h4>
            <div class="flex flex-wrap items-center gap-3 text-xs">
              <div class="flex-1 min-w-[260px]">
                <select id="retur-jual-nota-inp" onchange="cariNotaUntukReturJual()" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono focus:border-sky-500 focus:outline-none cursor-pointer">
                  <option value="">-- Pilih Nota Penjualan Kasir --</option>
                </select>
              </div>
              <button type="button" onclick="cariNotaUntukReturJual()" class="bg-sky-600 hover:bg-sky-500 text-white font-bold px-4 py-2 rounded-lg shadow flex items-center gap-1.5 cursor-pointer">
                <span>🔍</span> Periksa Nota
              </button>
              <button type="button" onclick="bukaNotaTerbaruUntukRetur()" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold px-3 py-2 rounded-lg border border-slate-700 cursor-pointer">
                <span>📑</span> Pilih dari Transaksi Terakhir
              </button>
            </div>
          </div>

          <!-- DETAIL NOTA & ITEM YANG INGIN DIRETUR -->
          <div id="retur-jual-detail-box" class="space-y-4">
            <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
              <div>
                <label class="text-slate-400 block mb-1">No. Bukti Retur:</label>
                <input type="text" id="disp-retur-jual-no" value="RJ-20261123-001" readonly class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 font-mono font-bold text-sky-400">
              </div>
              <div>
                <div class="flex items-center justify-between gap-1 mb-1">
                  <label class="text-slate-400">Tanggal Retur:</label>
                  <span id="rj-jam" class="live-form-clock-badge px-1.5 py-0.5 bg-slate-900 border border-slate-700 rounded font-mono font-bold text-sky-400 text-[10px] whitespace-nowrap" title="Jam retur penjualan">🕒 --:--</span>
                </div>
                <input type="date" id="retur-jual-tanggal" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white">
              </div>
              <div>
                <label class="text-slate-400 block mb-1">Nama Pelanggan:</label>
                <input type="text" id="disp-retur-jual-pelanggan" value="Pelanggan Umum (Cash)" readonly class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold">
              </div>
              <div>
                <label class="text-slate-400 block mb-1">Metode Pengembalian:</label>
                <select id="retur-jual-metode" class="w-full bg-slate-900 border border-amber-500/50 rounded-lg p-2 text-white font-bold">
                  <option value="CASH">💵 Kembalikan Uang Kas Tunai</option>
                  <option value="POTONG_PIUTANG">📝 Potong Saldo Bon / Piutang</option>
                </select>
              </div>
            </div>

            <!-- TABEL ITEM BARANG YANG AKAN DIRETUR -->
            <div class="clean-split-grid space-y-4">
              <div class="clean-only-catalog bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2.5">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-bold text-white">Item Nota Penjualan Asal</span>
                  <span class="text-[10px] text-slate-400">Klik +1 untuk retur</span>
                </div>
                <input id="clean-rj-search" type="search" placeholder="Cari barang di nota..." class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none">
                <div id="clean-rj-catalog-list" class="max-h-80 overflow-y-auto divide-y divide-slate-800"></div>
              </div>
              <div class="clean-split-right space-y-4 min-w-0">
            <div class="overflow-x-auto border border-slate-800 rounded-xl">
              <table class="w-full text-left text-xs border-collapse">
                <thead>
                  <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800">
                    <th class="p-3 w-10 text-center">Pilih</th>
                    <th class="p-3">Nama Produk</th>
                    <th class="p-3 text-center">Satuan</th>
                    <th class="p-3 text-center">Qty Dibeli</th>
                    <th class="p-3 text-center">Qty Retur</th>
                    <th class="p-3 text-right">Harga Jual</th>
                    <th class="p-3 text-right">Subtotal Retur</th>
                    <th class="p-3">Alasan Retur</th>
                  </tr>
                </thead>
                <tbody id="tbody-retur-jual-items" class="divide-y divide-slate-800 text-slate-300">
                  <tr>
                    <td colspan="8" class="p-8 text-center text-slate-500">Ketik nomor nota kasir di atas untuk memuat item yang akan diretur (Database Kosong).</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- FOOTER AKSI SIMPAN RETUR -->
            <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs">
              <div class="text-slate-400">
                <span>Total Pengembalian Uang / Piutang: </span>
                <strong class="text-emerald-400 text-xl font-black font-mono ml-2" id="disp-retur-jual-total">Rp 0</strong>
              </div>
              <div class="flex items-center gap-2">
                <button type="button" onclick="simpanReturPenjualanAction()" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-5 py-2.5 rounded-xl shadow-lg flex items-center gap-2 transition cursor-pointer">
                  <span>💾</span> Simpan Retur Penjualan (Stok Kembali Masuk)
                </button>
              </div>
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
