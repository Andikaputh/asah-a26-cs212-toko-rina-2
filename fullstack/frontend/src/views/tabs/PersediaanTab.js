export function renderPersediaanTab() {
  return `
      <!-- TAB 4: PERSEDIAAN                                        -->
      <!-- ======================================================== -->
      <section id="content-tab-persediaan" class="hidden space-y-4">
        
        <!-- SUB-VIEW 4.0: SALDO AWAL ITEM / STOK AWAL (ASLI F-POS26) -->
        <div id="subview-stok-saldo-awal" class="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <div class="border-b border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div class="flex items-center gap-2">
                <span class="text-xl">📋</span>
                <h3 class="text-base font-bold text-white">Saldo Awal Item / Stok Awal Toko (F-POS26)</h3>
                <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">SETUP AWAL TOKO</span>
              </div>
              <p class="text-xs text-slate-400 mt-0.5">Input dan sesuaikan saldo stok fisik awal toko saat awal setup sistem tanpa lewat faktur pembelian.</p>
            </div>
            <div class="flex items-center gap-2">
              <button onclick="simpanSaldoAwalAction()" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95">
                <span>💾</span> Simpan Saldo Awal (F7)
              </button>
              <button onclick="loadSaldoAwalItemsTable()" class="bg-slate-800 hover:bg-slate-700 text-sky-400 border border-slate-700 font-bold text-xs px-3 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition">
                <span>🔄</span> Refresh
              </button>
            </div>
          </div>

          <!-- PANDUAN SALDO AWAL -->
          <div class="bg-blue-950/30 border border-blue-800/40 rounded-xl p-3 text-xs flex items-center gap-2.5 text-slate-300">
            <span class="text-lg">💡</span>
            <span><strong>Panduan Saldo Awal (F-POS26):</strong> Masukkan jumlah fisik barang yang sudah ada di toko/rak saat ini pada kolom <strong>Saldo Stok Fisik</strong> dan modal beli di <strong>HPP Modal</strong>. Setelah disimpan, stok barang akan terisi ke database SQLite dan siap ditransaksikan.</span>
          </div>

          <!-- FILTER PENCARIAN & TOOLBAR MUAT ITEM -->
          <div class="bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div class="flex items-center gap-2 flex-1 max-w-md">
              <span class="text-slate-400 font-bold whitespace-nowrap">Cari Produk:</span>
              <input type="text" id="cari-stok-saldo-awal" oninput="filterSaldoAwalTable()" placeholder="Ketik barcode atau nama barang..." class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white focus:border-sky-500 focus:outline-none">
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <select id="sa-pilih-item-dropdown" class="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white text-xs max-w-xs focus:border-sky-500">
                <option value="">-- Pilih Item dari Master Data --</option>
              </select>
              <button type="button" onclick="tambahItemKeSaldoAwalDariDropdown()" class="bg-sky-600 hover:bg-sky-500 text-white font-bold px-3 py-1.5 rounded-lg text-xs cursor-pointer shadow flex items-center gap-1">
                <span>➕</span> Tambah Item
              </button>
              <button type="button" onclick="muatSemuaMasterItemKeSaldoAwal()" class="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-3 py-1.5 rounded-lg text-xs cursor-pointer shadow flex items-center gap-1">
                <span>📥</span> Muat Semua Master Item
              </button>
              <div class="text-slate-400 ml-2">
                Total: <strong class="text-sky-400" id="count-saldo-awal-item">0 Item</strong>
              </div>
            </div>
          </div>

          <!-- TABEL SALDO AWAL ITEM -->
          <div class="overflow-x-auto border border-slate-800 rounded-xl">
            <table class="w-full text-left text-xs border-collapse">
              <thead>
                <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800">
                  <th class="p-3 w-12 text-center">No</th>
                  <th class="p-3">Kode / Barcode</th>
                  <th class="p-3">Nama Item Produk</th>
                  <th class="p-3">Satuan</th>
                  <th class="p-3 text-center">Saldo Stok Fisik</th>
                  <th class="p-3 text-right">Harga Pokok (HPP)</th>
                  <th class="p-3 text-right">Total Nilai Saldo (Rp)</th>
                  <th class="p-3 text-center">Status Stok</th>
                </tr>
              </thead>
              <tbody id="tbody-saldo-awal-item" class="divide-y divide-slate-800 text-slate-300">
                <!-- Diisi via loadSaldoAwalItemsTable() -->
              </tbody>
            </table>
          </div>

          <!-- SUMMARY FOOTER -->
          <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div class="flex items-center gap-6">
              <div>
                <span class="text-slate-400 block text-[11px]">Total Varian Item:</span>
                <strong class="text-white text-sm" id="sa-total-varian">0 Item</strong>
              </div>
              <div>
                <span class="text-slate-400 block text-[11px]">Total Fisik Unit:</span>
                <strong class="text-amber-400 text-sm" id="sa-total-qty">0 Unit</strong>
              </div>
            </div>
            <div class="text-right">
              <span class="text-slate-400 block text-[11px]">Total Nilai Aset Stok Toko:</span>
              <strong class="text-emerald-400 text-lg font-black font-mono" id="sa-total-aset">Rp 0</strong>
            </div>
          </div>
        </div>

        <!-- SUB-VIEW 4.1: FORMULIR PEMECAHAN SATUAN / KONVERSI ITEM (ASLI F-POS26) -->
        <div id="subview-stok-pecah" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <div class="border-b border-slate-800 pb-3 flex justify-between items-center">
            <div>
              <h3 class="text-base font-bold text-white flex items-center gap-2">
                <span>🔄</span> Formulir Pemecahan Satuan / Konversi Item (F-POS26)
              </h3>
              <p class="text-xs text-slate-400">Bongkar kemasan besar (Dus/Karton) menjadi kemasan pecahan (Renceng/Pcs) secara otomatis di SQLite.</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <div class="flex items-center gap-1.5 text-xs">
                <span class="text-slate-400">Tanggal:</span>
                <input type="date" id="pecah-tanggal" class="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white text-xs cursor-pointer">
              </div>
              <span class="text-xs font-mono bg-slate-800 px-2 py-1 rounded text-sky-400 font-bold" id="disp-no-bukti-pecah">BUKTI: #KV-20261123-001</span>
            </div>
          </div>

          <!-- BAGIAN ATAS: ITEM ASAL (DUS) -->
          <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
            <h4 class="text-xs font-bold text-amber-400 uppercase tracking-wider">1. Item Asal / Sumber yang Dipecah (Stok Berkurang):</h4>
            <div class="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
              <div>
                <label class="text-slate-400 block mb-1">Item Sumber &amp; Satuan (beserta sisa stok):</label>
                <div class="relative custom-combobox" id="combo-pecah-item">
                  <div class="relative">
                    <input type="text" id="pecah-item-inp" placeholder="🔍 Ketik nama / barcode barang..." autocomplete="off" onfocus="this.select(); bukaSearchItemDropdown('combo-pecah-item')" oninput="filterSearchItemDropdown('combo-pecah-item', this.value)" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold text-xs pr-7 focus:border-sky-500 focus:outline-none">
                    <button type="button" onclick="toggleSearchItemDropdown('combo-pecah-item')" tabindex="-1" class="absolute right-2.5 top-2 text-slate-400 hover:text-white text-xs cursor-pointer">▼</button>
                  </div>
                  <input type="hidden" id="pecah-item-select" value="">
                  <div id="combo-pecah-item-list" class="combobox-list hidden absolute left-0 right-0 top-full mt-1 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl max-h-56 overflow-y-auto z-50 divide-y divide-slate-800 text-xs"></div>
                </div>
              </div>
              <div>
                <label class="text-slate-400 block mb-1">Satuan Asal:</label>
                <input type="text" id="disp-satuan-asal" value="DUS" readonly class="w-full bg-slate-900 border border-slate-700 rounded p-1.5 text-slate-300 font-bold">
              </div>
              <div>
                <label class="text-slate-400 block mb-1">Jumlah Dipecah:</label>
                <input type="number" id="input-qty-pecah" value="1" min="1" oninput="updateKalkulasiPecah()" class="w-full bg-slate-900 border border-sky-500 rounded p-1.5 text-white font-black text-center text-sm">
              </div>
              <div>
                <label class="text-slate-400 block mb-1">Sisa Stok Kemasan Tersedia:</label>
                <input type="text" id="disp-stok-dus-asal" value="0 Dus" readonly class="w-full bg-slate-900 border border-slate-700 rounded p-1.5 text-emerald-400 font-bold">
              </div>
            </div>
          </div>

          <!-- BAGIAN TENGAH: PILIHAN ARAH & SATUAN TUJUAN KONVERSI -->
          <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 class="text-xs font-bold text-sky-400 uppercase tracking-wider">2. Pilih Arah &amp; Satuan Tujuan Konversi:</h4>
                <span class="text-[11px] text-slate-400">Pilih Pecah ke Bawah (satuan lebih kecil) atau Gabung ke Atas (satuan lebih besar)</span>
              </div>
              <div class="flex items-center gap-2 text-xs">
                <label for="pecah-arah-select" class="text-slate-400 font-bold">Arah Konversi:</label>
                <select id="pecah-arah-select" onchange="onPecahArahChanged()" class="bg-slate-900 border border-sky-500/60 rounded-lg px-3 py-1.5 text-white font-bold text-xs focus:border-sky-400 focus:outline-none">
                  <option value="bawah">⬇️ Ke Bawah (Pecah Satuan)</option>
                  <option value="atas">⬆️ Ke Atas (Gabung Satuan)</option>
                </select>
              </div>
            </div>
            <!-- Container Opsi Pecah Dinamis (Pills/Buttons) -->
            <div id="container-opsi-pecah" class="flex flex-wrap gap-2">
              <!-- Rendered via JS -->
            </div>
          </div>

          <!-- BAGIAN BAWAH: TABEL ITEM TUJUAN -->
          <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
            <div class="flex justify-between items-center">
              <h4 class="text-xs font-bold text-emerald-400 uppercase tracking-wider">3. Rincian Item Hasil Pecahan (Stok Bertambah Otomatis):</h4>
              <div class="text-[11px] text-slate-400" id="disp-simulasi-stok">
                Simulasi: <span class="text-emerald-400 font-bold" id="disp-simulasi-txt">-</span>
              </div>
            </div>

            <div class="overflow-x-auto border border-slate-800 rounded-lg">
              <table class="w-full text-left text-xs border-collapse">
                <thead>
                  <tr class="bg-slate-900 text-slate-400 uppercase border-b border-slate-800">
                    <th class="p-2">Kode Item Hasil</th>
                    <th class="p-2">Nama Item Tujuan</th>
                    <th class="p-2">Satuan Hasil</th>
                    <th class="p-2">Rasio Pengali</th>
                    <th class="p-2">Stok Saat Ini</th>
                    <th class="p-2">Jumlah Masuk (+)</th>
                    <th class="p-2">Estimasi Stok Baru</th>
                    <th class="p-2">HPP Pecahan</th>
                  </tr>
                </thead>
                <tbody id="tbody-pecah-hasil" class="divide-y divide-slate-800 text-slate-300">
                  <!-- Rendered via JS -->
                </tbody>
              </table>
            </div>
          </div>

          <!-- TOMBOL AKSI PEMROSESAN -->
          <div class="flex justify-between items-center pt-2">
            <div class="text-xs text-slate-400 flex items-center gap-1.5">
              <span>ℹ️</span> Stok kemasan dus asal akan berkurang, dan stok pecahan tujuan akan langsung bertambah di database SQLite.
            </div>
            <button onclick="prosesPecahSatuanFormal()" class="bg-sky-600 hover:bg-sky-500 text-white font-bold px-5 py-2.5 rounded-xl text-xs shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95">
              <span>⚡</span> Proses Pemecahan Satuan & Perbarui Stok
            </button>
          </div>
        </div>

        <!-- SUB-VIEW 4.2: FORMULIR STOK OPNAME FISIK (ASLI F-POS26) -->
                <div id="subview-stok-opname" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          
          <!-- ======================================================== -->
          <!-- MODE 1 (DEFAULT F-POS26): DAFTAR DATA STOK OPNAME          -->
          <!-- ======================================================== -->
          <div id="so-container-riwayat" class="space-y-4">
            <!-- HEADER DAFTAR STOK OPNAME -->
            <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-xl">📋</span>
                  <h3 class="text-base font-bold text-white">Daftar Stok Opname (F-POS26)</h3>
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">AUDIT PERIODIK</span>
                </div>
                <p class="text-xs text-slate-400 mt-0.5">Daftar riwayat berita acara penyesuaian stok fisik barang di rak toko dengan data stok komputer (adjustment kartu stok & jurnal akuntansi).</p>
              </div>
              <!-- TOMBOL TAMBAH TRANSAKSI BARU (UTAMA KHAS F-POS26) -->
              <div class="flex items-center gap-2">
                <button onclick="toggleOpnameSubMode('form', true)" class="bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white font-black text-xs px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 border border-sky-400/30 transition transform hover:scale-[1.02]">
                  <span class="text-base font-bold">➕</span> Tambah Opname Baru (F2)
                </button>
              </div>
            </div>

            <!-- TOOLBAR FILTER DAFTAR RIWAYAT (F-POS26) -->
            <div class="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400 bg-slate-950 p-3 rounded-xl border border-slate-800">
              <div class="flex flex-wrap items-center gap-3">
                <div class="flex items-center gap-1.5">
                  <span class="font-semibold text-slate-300">Periode:</span>
                  <input type="date" value="2026-11-01" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-xs">
                  <span class="text-slate-500">s/d</span>
                  <input type="date" value="2026-11-18" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-xs">
                </div>
                <div class="flex items-center gap-1.5">
                  <span class="font-semibold text-slate-300">Gudang:</span>
                  <select class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-xs font-bold">
                    <option>Semua Gudang</option>
                    <option selected>GUDANG UTAMA (Rak Toko Depan)</option>
                    <option>GUDANG BELAKANG (Stok Cadangan)</option>
                    <option>ETALASE KASIR</option>
                  </select>
                </div>
              </div>
              <!-- LIVE SEARCH RIWAYAT OPNAME -->
              <div class="flex items-center gap-2">
                <input type="text" id="so-riwayat-search-inp" oninput="filterRiwayatOpname(this.value)" placeholder="🔍 Cari no. bukti / kode akun / petugas..." class="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 w-64 focus:border-purple-400 focus:outline-none">
                <span class="text-xs text-slate-400">Total: <strong class="text-white" id="so-riwayat-count">2 Berita Acara</strong></span>
              </div>
            </div>

            <!-- TABEL DAFTAR BERITA ACARA OPNAME (F-POS26) -->
            <div class="overflow-x-auto border border-slate-800 rounded-xl">
              <table class="w-full text-left text-xs border-collapse">
                <thead>
                  <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800 text-[11px]">
                    <th class="p-2.5 w-10 text-center">No</th>
                    <th class="p-2.5">No. Bukti</th>
                    <th class="p-2.5">Tanggal</th>
                    <th class="p-2.5">Kode Akun</th>
                    <th class="p-2.5">Gudang</th>
                    <th class="p-2.5">Keterangan</th>
                    <th class="p-2.5 text-center">Total Item</th>
                    <th class="p-2.5 text-center">Selisih Fisik (+/-)</th>
                    <th class="p-2.5 text-right">Total Selisih (Rp)</th>
                    <th class="p-2.5 text-center">Status</th>
                    <th class="p-2.5 text-center w-36">Aksi</th>
                  </tr>
                </thead>
                <tbody id="so-riwayat-tbody" class="divide-y divide-slate-800 text-slate-300">
                  <tr>
                    <td colspan="11" class="p-8 text-center text-slate-500">
                      Belum ada riwayat berita acara stok opname (Database Kosong).
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- ======================================================== -->
          <!-- MODE 2: FORMULIR INPUT STOK OPNAME LENGKAP F-POS26        -->
          <!-- ======================================================== -->
          <div id="so-container-form" class="hidden space-y-4">
            <!-- TOP BAR FORMULIR -->
            <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-xl">📝</span>
                  <h3 class="text-base font-bold text-white">Formulir Input Stok Opname (F-POS26)</h3>
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">PENYESUAIAN STOK FISIK</span>
                </div>
                <p class="text-xs text-slate-400 mt-0.5">Ketik jumlah fisik riil di kolom <strong>Jumlah Fisik</strong>. Sistem otomatis menghitung selisih unit dan nilai finansial HPP.</p>
              </div>
              <div class="flex items-center gap-2">
                <button onclick="toggleOpnameSubMode('riwayat')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs px-3.5 py-2 rounded-lg border border-slate-700 flex items-center gap-1.5 shadow">
                  <span>📋</span> Tampil Data Opname (Daftar)
                </button>
                <button onclick="toggleOpnameSubMode('riwayat')" class="bg-rose-900/40 hover:bg-rose-900/60 text-rose-300 font-bold text-xs px-3 py-2 rounded-lg border border-rose-700/50 flex items-center gap-1.5 shadow">
                  <span>❌</span> Batal (ESC)
                </button>
              </div>
            </div>

            <!-- HEADER DATA TRANSAKSI OPNAME F-POS26 (2 BARIS x 3 KOLOM SEIMBANG) -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs">
              <!-- Baris 1: No Bukti, Tanggal, Kode Akun -->
              <div>
                <label class="text-slate-400 block mb-1 font-semibold">No. Bukti:</label>
                <input type="text" id="so-no-bukti" value="OP-20261118-0001" readonly class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 font-mono font-bold text-sky-400">
              </div>
              <div>
                <label class="text-slate-400 block mb-1 font-semibold">Tanggal:</label>
                <input type="date" id="so-tgl-audit" value="2026-11-18" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold">
              </div>
              <div>
                <label class="text-slate-400 block mb-1 font-semibold">Kode Akun (Penyesuaian):</label>
                <div class="relative custom-combobox" id="combo-so-akun">
                  <div class="relative">
                    <input type="text" id="so-akun-inp" value="5-2200 - Penyesuaian Persediaan" placeholder="Pilih akun akuntansi..." autocomplete="off" onfocus="bukaCombobox('combo-so-akun')" oninput="filterComboboxOptions('combo-so-akun', this.value)" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-purple-300 font-bold text-xs pr-7 focus:border-purple-500 focus:outline-none">
                    <button type="button" onclick="toggleCombobox('combo-so-akun')" tabindex="-1" class="absolute right-2.5 top-2.5 text-slate-400 hover:text-white text-xs">▼</button>
                  </div>
                  <input type="hidden" id="so-akun-sel" value="5-2200">
                  <div id="combo-so-akun-list" class="combobox-list hidden absolute left-0 right-0 top-full mt-1 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl max-h-48 overflow-y-auto z-50 divide-y divide-slate-800 text-xs">
                    <div class="p-2.5 hover:bg-purple-600/30 cursor-pointer transition text-white font-bold combo-opt" onclick="pilihComboboxItem('combo-so-akun', '5-2200', '5-2200 - Penyesuaian Persediaan', null)">
                      📊 5-2200 - Penyesuaian Persediaan (Default F-POS26)
                    </div>
                    <div class="p-2.5 hover:bg-purple-600/30 cursor-pointer transition text-white font-bold combo-opt" onclick="pilihComboboxItem('combo-so-akun', '5-2201', '5-2201 - Beban Kerusakan / Pecah Barang', null)">
                      ⚠️ 5-2201 - Beban Kerusakan / Pecah Barang
                    </div>
                    <div class="p-2.5 hover:bg-purple-600/30 cursor-pointer transition text-white font-bold combo-opt" onclick="pilihComboboxItem('combo-so-akun', '5-2202', '5-2202 - Beban Kehilangan Persediaan', null)">
                      🔍 5-2202 - Beban Kehilangan Persediaan
                    </div>
                    <div class="p-2.5 hover:bg-purple-600/30 cursor-pointer transition text-white font-bold combo-opt" onclick="pilihComboboxItem('combo-so-akun', '5-2203', '5-2203 - Selisih Koreksi Multi-Satuan', null)">
                      🔄 5-2203 - Selisih Koreksi Multi-Satuan
                    </div>
                  </div>
                </div>
              </div>

              <!-- Baris 2: Gudang, Keterangan, Petugas -->
              <div>
                <label class="text-slate-400 block mb-1 font-semibold">Gudang:</label>
                <div class="relative custom-combobox" id="combo-so-lokasi">
                  <div class="relative">
                    <input type="text" id="so-lokasi-inp" onchange="loadStokOpnameItemsTable()" onchange="loadStokOpnameItemsTable()" value="GUDANG UTAMA (Rak Toko Depan)" placeholder="Pilih lokasi gudang..." autocomplete="off" onfocus="bukaCombobox('combo-so-lokasi')" oninput="filterComboboxOptions('combo-so-lokasi', this.value)" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold text-xs pr-7 focus:border-purple-500 focus:outline-none">
                    <button type="button" onclick="toggleCombobox('combo-so-lokasi')" tabindex="-1" class="absolute right-2.5 top-2.5 text-slate-400 hover:text-white text-xs">▼</button>
                  </div>
                  <input type="hidden" id="so-lokasi-sel" value="gudang-utama">
                  <div id="combo-so-lokasi-list" class="combobox-list hidden absolute left-0 right-0 top-full mt-1 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl max-h-40 overflow-y-auto z-50 divide-y divide-slate-800 text-xs">
                    <div class="p-2.5 hover:bg-purple-600/30 cursor-pointer transition text-white font-bold combo-opt" onclick="pilihComboboxItem('combo-so-lokasi', 'gudang-utama', 'GUDANG UTAMA (Rak Toko Depan)', null)">
                      🏪 GUDANG UTAMA (Rak Toko Depan)
                    </div>
                    <div class="p-2.5 hover:bg-purple-600/30 cursor-pointer transition text-white font-bold combo-opt" onclick="pilihComboboxItem('combo-so-lokasi', 'gudang-belakang', 'GUDANG BELAKANG (Stok Cadangan)', null)">
                      📦 GUDANG BELAKANG (Stok Cadangan)
                    </div>
                    <div class="p-2.5 hover:bg-purple-600/30 cursor-pointer transition text-white font-bold combo-opt" onclick="pilihComboboxItem('combo-so-lokasi', 'etalase-kasir', 'ETALASE KASIR (Area Kasir)', null)">
                      🛒 ETALASE KASIR (Area Kasir)
                    </div>
                  </div>
                </div>
              </div>
              <div>
                <label class="text-slate-400 block mb-1 font-semibold">Keterangan / Catatan:</label>
                <input type="text" id="so-keterangan" value="Penyesuaian Fisik Stok Opname Toko" placeholder="Contoh: Audit stok bulanan / hitung fisik..." class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white focus:border-sky-500 focus:outline-none">
              </div>
              <div>
                <label class="text-slate-400 block mb-1 font-semibold">Petugas / Kasir:</label>
                <input type="text" value="Admin Toko / Kasir 1" readonly class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-300 font-bold">
              </div>
            </div>

            <!-- TOOLBAR OPERASIONAL KHAS F-POS26: SCAN BARCODE & SHORTCUT CEPAT -->
            <div class="bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div class="flex items-center gap-2 flex-1 min-w-[280px]">
                <span class="text-slate-400 font-bold whitespace-nowrap">🔍 Scan / Cari Item:</span>
                <input type="text" id="so-search-inp" oninput="filterTabelOpname(this.value)" placeholder="Scan Barcode / Ketik Kode atau Nama Barang (Kapal Api, Sania, dll)..." class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none">
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <button onclick="bukaModalTambahItemOpname()" class="bg-sky-600 hover:bg-sky-500 text-white font-bold px-3 py-1.5 rounded-lg shadow flex items-center gap-1">
                  <span>➕</span> Tambah Baris Item (F2)
                </button>
                <button onclick="samakanSemuaFisikOpname()" class="bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-300 font-bold px-3 py-1.5 rounded-lg border border-emerald-500/40 flex items-center gap-1">
                  ✅ Samakan Semua Fisik = Komputer
                </button>
                <button onclick="simulasiSelisihFisikOpname()" class="bg-amber-600/30 hover:bg-amber-600/50 text-amber-300 font-bold px-3 py-1.5 rounded-lg border border-amber-500/40 flex items-center gap-1">
                  🧪 Uji Simulasi Selisih (-1 Dus)
                </button>
                <button onclick="reloadStokKomputerOpname()" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold px-3 py-1.5 rounded-lg border border-slate-700 flex items-center gap-1">
                  🔄 Reload Stok Sistem
                </button>
              </div>
            </div>

            <!-- TABEL DATA GRID OPNAME LENGKAP RESMI F-POS26 -->
            <div class="overflow-x-auto border border-slate-800 rounded-xl">
              <table class="w-full text-left text-xs border-collapse">
                <thead>
                  <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800 text-[11px]">
                    <th class="p-2.5 w-10 text-center">No</th>
                    <th class="p-2.5">Kode Item</th>
                    <th class="p-2.5">Nama Item</th>
                    <th class="p-2.5">Satuan</th>
                    <th class="p-2.5 text-center">Stok Komputer</th>
                    <th class="p-2.5 text-center">Jumlah Fisik (Input)</th>
                    <th class="p-2.5 text-center">Selisih</th>
                    <th class="p-2.5">HPP Satuan</th>
                    <th class="p-2.5 text-right">Total Selisih (Rp)</th>
                    <th class="p-2.5">Keterangan / Alasan</th>
                    <th class="p-2.5 text-center w-12">Aksi</th>
                  </tr>
                </thead>
                <tbody id="so-table-tbody" class="divide-y divide-slate-800 text-slate-300">
                  <!-- Terisi dinamis dari Master Data SQLite via loadStokOpnameItemsTable() -->
                </tbody>
              </table>
            </div>

            <!-- REKAPITULASI HASIL OPNAME (F-POS26 FOOTER) -->
            <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-wrap justify-between items-center gap-4 text-xs">
              <div class="flex items-center gap-6">
                <div>
                  <span class="text-slate-400 block mb-0.5">Total Item Diperiksa:</span>
                  <span class="font-bold text-white text-sm" id="so-total-item-count">4 Jenis Item</span>
                </div>
                <div>
                  <span class="text-slate-400 block mb-0.5">Total Selisih Qty:</span>
                  <span class="font-bold text-emerald-400 text-sm" id="so-total-sel-txt">0 Item (Semua Cocok)</span>
                </div>
                <div>
                  <span class="text-slate-400 block mb-0.5">Selisih Nilai Finansial (HPP):</span>
                  <span class="text-lg font-black text-emerald-400" id="so-total-nom-txt">Rp 0</span>
                </div>
              </div>
              <div class="flex items-center gap-2">
                <button onclick="cetakBeritaAcaraOpnameModal('OP-20261118-0001')" class="bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs px-3.5 py-2.5 rounded-lg border border-slate-700 flex items-center gap-1.5 shadow">
                  <span>🖨️</span> Cetak Berita Acara (F7)
                </button>
                <button onclick="simpanOpnameAction(false)" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2.5 rounded-lg shadow flex items-center gap-1.5 transition transform hover:scale-[1.02]">
                  <span>💾</span> Simpan Opname (F8)
                </button>
              </div>
            </div>
          </div>
        </div>


        <!-- SUB-VIEW 4.3: LOG MUTASI STOK TOKO (ASLI F-POS26) -->
        <div id="subview-stok-mutasi" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
            <div>
              <div class="flex items-center gap-2">
                <span class="text-xl">📜</span>
                <h3 class="text-base font-bold text-white">Buku Log Mutasi Keluar Masuk Stok (F-POS26)</h3>
                <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">KARTU STOK LENGKAP</span>
              </div>
              <p class="text-xs text-slate-400 mt-0.5">Kartu jejak mutasi barang dari pembelian distributor, penjualan kasir toko, pemecahan satuan dus ke renceng, dan koreksi opname fisik.</p>
            </div>
            <div class="flex items-center gap-2">
              <button onclick="alert('📊 Mengekspor Log Mutasi Stok ke format Excel XLSX / PDF...')" class="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-3.5 py-1.5 rounded-lg shadow flex items-center gap-1.5">
                <span>📊</span> Export Log Mutasi
              </button>
            </div>
          </div>

          <!-- KETERANGAN / LEGENDA MUTASI STOK (MENJAWAB: KELUAR = TERJUAL / PECAH / OPNAME) -->
          <div class="bg-blue-950/30 border border-blue-800/40 rounded-xl p-3 text-xs flex flex-wrap items-center justify-between gap-3 text-slate-300">
            <div class="flex items-center gap-2">
              <span class="text-base">💡</span>
              <span><strong>Panduan Mutasi:</strong> Kolom <strong class="text-red-400">Keluar (-)</strong> mencatat barang terjual di kasir, retur pembelian ke supplier, dus yang dipecah ke renceng, atau barang berkurang saat opname. Kolom <strong class="text-emerald-400">Masuk (+)</strong> mencatat penerimaan barang dari supplier, retur penjualan dari pembeli, renceng hasil pecahan dus, atau kelebihan fisik opname.</span>
            </div>
          </div>

          <!-- FILTER LOG MUTASI -->
          <div class="bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div class="flex flex-wrap items-center gap-3">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-slate-400 font-semibold">Periode:</span>
                <input type="date" id="log-mutasi-tgl-mulai" onchange="window._logMutasiDateTouched=true; renderLogMutasiFiltered(1)" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-200 cursor-pointer">
                <span class="text-slate-500">s/d</span>
                <input type="date" id="log-mutasi-tgl-selesai" onchange="window._logMutasiDateTouched=true; renderLogMutasiFiltered(1)" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-200 cursor-pointer">
                <button type="button" onclick="setLogMutasiHariIni()" class="bg-sky-900/60 hover:bg-sky-800 text-sky-300 border border-sky-700/60 px-2 py-1 rounded text-[11px] font-bold cursor-pointer">Hari Ini</button>
                <button type="button" onclick="setLogMutasiSemuaTanggal()" class="bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 px-2 py-1 rounded text-[11px] font-bold cursor-pointer">Semua</button>
              </div>
              <div class="flex items-center gap-1.5">
                <span class="text-slate-400 font-semibold">Jenis Transaksi:</span>
                <select id="log-mutasi-filter-select" onchange="filterLogMutasiToko(this.value)" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-200 font-semibold">
                  <option value="semua">Semua Jenis Mutasi</option>
                  <option value="pembelian">Pembelian Supplier (Masuk)</option>
                  <option value="penjualan">Penjualan Kasir (Keluar / Terjual)</option>
                  <option value="retur_jual">Retur Penjualan (Masuk)</option>
                  <option value="retur_beli">Retur Pembelian (Keluar)</option>
                  <option value="pecahan">Pemecahan Satuan (Dus ↔ Renceng)</option>
                  <option value="opname">Penyesuaian Stok Opname (Koreksi Fisik)</option>
                </select>
              </div>
            </div>
            <!-- SEARCH BAR LIVE LOG MUTASI -->
            <div class="flex items-center gap-2">
              <input type="text" id="log-mutasi-search-inp" oninput="cariItemLogMutasi(this.value)" placeholder="🔍 Cari kode, nama barang, no. bukti..." class="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 w-64 focus:border-sky-500 focus:outline-none">
              <span class="text-slate-400 whitespace-nowrap">Total Log: <strong class="text-sky-400" id="log-mutasi-count">4 Entri</strong></span>
            </div>
          </div>

          <!-- TABEL LOG MUTASI F-POS26 -->
          <div class="overflow-auto max-h-[60vh] border border-slate-800 rounded-xl">
            <table class="w-full text-left text-xs border-collapse">
              <thead class="sticky top-0 z-10 bg-slate-900 shadow-sm">
                <tr class="bg-slate-900 text-slate-400 uppercase font-semibold border-b border-slate-800 text-[11px]">
                  <th class="p-2.5">Tanggal & Jam</th>
                  <th class="p-2.5">No. Bukti Transaksi</th>
                  <th class="p-2.5">Jenis Transaksi</th>
                  <th class="p-2.5">Kode Item</th>
                  <th class="p-2.5">Nama Barang</th>
                  <th class="p-2.5">Satuan</th>
                  <th class="p-2.5 text-center">Masuk (+)</th>
                  <th class="p-2.5 text-center">Keluar (-)</th>
                  <th class="p-2.5 text-right">Sisa Stok Saldo</th>
                  <th class="p-2.5 text-center">Petugas / Kasir</th>
                </tr>
              </thead>
              <tbody id="log-mutasi-tbody" class="divide-y divide-slate-800 text-slate-300">
                <tr>
                  <td colspan="10" class="p-8 text-center text-slate-500">
                    Belum ada riwayat mutasi keluar masuk stok (Database Kosong).
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div id="log-mutasi-pagination" class="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-slate-400"></div>
        </div>

        <!-- SUB-VIEW 4.4: TRANSFER / PEMINDAHAN STOK ANTAR GUDANG (F-POS26) -->
        <div id="subview-stok-transfer" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
            <div>
              <div class="flex items-center gap-2">
                <span class="text-xl">🚚</span>
                <h3 class="text-base font-bold text-white">Formulir Pemindahan / Transfer Stok Antar Gudang & Rak (F-POS26)</h3>
                <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">TRANSFER STOK</span>
              </div>
              <p class="text-xs text-slate-400 mt-0.5">Pindahkan posisi fisik barang dagangan antar gudang (misal dari Gudang Utama ke Toko Depan / Etalase Rak Kasir).</p>
            </div>
            <div class="flex items-center gap-2">
              <button onclick="simpanTransferStokAction()" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95">
                <span>💾</span> Simpan & Pindahkan Barang (F8)
              </button>
            </div>
          </div>

          <!-- FORMULIR INPUT TRANSFER -->
          <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
            <h4 class="text-xs font-bold text-sky-400 uppercase tracking-wider">1. Detail Pemindahan Barang:</h4>
            <div class="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
              <div>
                <label class="text-slate-400 block mb-1">No. Bukti Transfer:</label>
                <input type="text" id="disp-trf-no" value="TRF-20261123-001" readonly class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 font-mono font-bold text-sky-400">
              </div>
              <div>
                <label class="text-slate-400 block mb-1">Tanggal Transfer:</label>
                <input type="date" id="trf-tanggal" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white">
              </div>
              <div class="md:col-span-2">
                <label class="text-slate-400 block mb-1 font-bold">Pilih Barang yang Dipindahkan <span class="text-rose-400">*</span>:</label>
                <div class="relative custom-combobox" id="combo-trf-item">
                  <div class="relative">
                    <input type="text" id="trf-item-inp" placeholder="🔍 Ketik nama / barcode barang..." autocomplete="off" onfocus="this.select(); bukaSearchItemDropdown('combo-trf-item')" oninput="filterSearchItemDropdown('combo-trf-item', this.value)" class="w-full bg-slate-900 border border-sky-500 rounded-lg p-2 text-white font-bold text-xs pr-7 focus:outline-none">
                    <button type="button" onclick="toggleSearchItemDropdown('combo-trf-item')" tabindex="-1" class="absolute right-2.5 top-2 text-slate-400 hover:text-white text-xs cursor-pointer">▼</button>
                  </div>
                  <input type="hidden" id="trf-item-select" value="">
                  <div id="combo-trf-item-list" class="combobox-list hidden absolute left-0 right-0 top-full mt-1 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl max-h-56 overflow-y-auto z-50 divide-y divide-slate-800 text-xs"></div>
                </div>
              </div>
              <div>
                <label class="text-slate-400 block mb-1 font-semibold">Dari Lokasi Asal <span class="text-rose-400">*</span>:</label>
                <select id="trf-from-wh" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold">
                  <option value="WH_01">Gudang Utama Toko (GD-01)</option>
                  <option value="WH_02">Toko Depan / Rak Display (TK-01)</option>
                  <option value="WH_03">Rak A (Kopi & Minuman) (RAK-A)</option>
                  <option value="WH_04">Rak B (Sembako & Minyak) (RAK-B)</option>
                </select>
              </div>
              <div>
                <label class="text-slate-400 block mb-1 font-semibold">Ke Lokasi Tujuan <span class="text-rose-400">*</span>:</label>
                <select id="trf-to-wh" class="w-full bg-slate-900 border border-amber-500/80 rounded-lg p-2 text-amber-300 font-bold">
                  <option value="WH_02">Toko Depan / Rak Display (TK-01)</option>
                  <option value="WH_01">Gudang Utama Toko (GD-01)</option>
                  <option value="WH_03">Rak A (Kopi & Minuman) (RAK-A)</option>
                  <option value="WH_04">Rak B (Sembako & Minyak) (RAK-B)</option>
                </select>
              </div>
              <div>
                <label class="text-slate-400 block mb-1 font-bold">Jumlah / Qty Pindah:</label>
                <div class="flex items-center gap-1.5">
                  <input type="number" id="trf-qty" value="1" min="1" class="w-full bg-slate-900 border border-sky-500 rounded-lg p-2 text-white font-black text-center text-sm">
                  <span id="disp-trf-uom" class="px-2.5 py-2 bg-slate-800 text-sky-300 rounded-lg font-bold text-xs">DUS</span>
                </div>
              </div>
              <div>
                <label class="text-slate-400 block mb-1">Catatan / Alasan:</label>
                <input type="text" id="trf-notes" placeholder="Contoh: Stok etalase kasir habis..." class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white">
              </div>
            </div>
          </div>

          <!-- TABEL HISTORI TRANSFER STOK -->
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <h4 class="text-xs font-bold text-slate-300 uppercase tracking-wider">Histori Pemindahan Barang Terakhir:</h4>
              <span class="text-[11px] text-slate-400" id="count-trf-history">0 Transaksi Tercatat</span>
            </div>
            <div class="overflow-x-auto border border-slate-800 rounded-xl">
              <table class="w-full text-left text-xs border-collapse">
                <thead>
                  <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800">
                    <th class="p-3 w-12 text-center">No</th>
                    <th class="p-3">No. Bukti Transfer</th>
                    <th class="p-3">Waktu</th>
                    <th class="p-3">Nama Item Produk</th>
                    <th class="p-3">Dari Lokasi Asal</th>
                    <th class="p-3">Ke Lokasi Tujuan</th>
                    <th class="p-3 text-center">Qty Pindah</th>
                    <th class="p-3">Catatan</th>
                  </tr>
                </thead>
                <tbody id="tbody-trf-history" class="divide-y divide-slate-800 text-slate-300">
                  <tr>
                    <td colspan="8" class="p-8 text-center text-slate-500">
                      Belum ada riwayat transfer barang (Database Kosong).
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- SUB-VIEW 4.5: LAPORAN NILAI & MUTASI ITEM (VALUASI PERSEDIAAN F-POS26) -->
        <div id="subview-stok-mutasi-nilai" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
            <div>
              <div class="flex items-center gap-2">
                <span class="text-xl">📊</span>
                <h3 class="text-base font-bold text-white">Laporan Nilai & Mutasi Persediaan Item (Valuasi Toko Rina 2)</h3>
                <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">MONITORING KESEHATAN BISNIS</span>
              </div>
              <p class="text-xs text-slate-400 mt-0.5">Menjabarkan posisi saldo awal, penambahan dari faktur pembelian supplier, pengurangan dari penjualan kasir, saldo fisik akhir, serta total valuasi nilai aset barang.</p>
            </div>
            <div class="flex items-center gap-2">
              <button onclick="loadLaporanNilaiMutasiItem()" class="bg-slate-800 hover:bg-slate-700 text-sky-400 border border-slate-700 font-bold text-xs px-3.5 py-2 rounded-xl shadow flex items-center gap-1.5 transition">
                <span>🔄</span> Refresh Kalkulasi
              </button>
              <button onclick="alert('Mencetak Laporan Nilai & Mutasi Persediaan Toko...')" class="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow flex items-center gap-1.5 transition">
                <span>🖨️</span> Cetak Laporan
              </button>
            </div>
          </div>

          <!-- SUMMARY KPI CARDS: NILAI ASET & PERPUTARAN BARANG -->
          <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
            <div class="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-1">
              <span class="text-slate-400 block text-[11px]">Total Valuasi Nilai Aset Toko:</span>
              <div class="text-2xl font-black text-emerald-400 font-mono" id="mn-total-aset">Rp 0</div>
              <span class="text-[10px] text-slate-500">Saldo Akhir × HPP Modal Beli</span>
            </div>
            <div class="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-1">
              <span class="text-slate-400 block text-[11px]">Total Masuk (Pembelian Supplier):</span>
              <div class="text-2xl font-black text-sky-400 font-mono" id="mn-total-masuk">0 Unit</div>
              <span class="text-[10px] text-slate-500">Pasokan barang dari distributor</span>
            </div>
            <div class="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-1">
              <span class="text-slate-400 block text-[11px]">Total Keluar (Penjualan Kasir):</span>
              <div class="text-2xl font-black text-amber-400 font-mono" id="mn-total-keluar">0 Unit</div>
              <span class="text-[10px] text-slate-500">Barang laku terjual ke pembeli</span>
            </div>
            <div class="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-1">
              <span class="text-slate-400 block text-[11px]">Retur Penjualan (Masuk R):</span>
              <div class="text-2xl font-black text-cyan-400 font-mono" id="mn-total-retur-jual">0 Unit</div>
              <span class="text-[10px] text-slate-500">Barang kembali dari pembeli</span>
            </div>
            <div class="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-1">
              <span class="text-slate-400 block text-[11px]">Retur Pembelian (Keluar R):</span>
              <div class="text-2xl font-black text-rose-400 font-mono" id="mn-total-retur-beli">0 Unit</div>
              <span class="text-[10px] text-slate-500">Barang dikembalikan ke supplier</span>
            </div>
            <div class="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-1">
              <span class="text-slate-400 block text-[11px]">Status Perputaran Usaha:</span>
              <div class="text-lg font-black text-purple-400" id="mn-status-bisnis">🚀 Bisnis Bertumbuh</div>
              <span class="text-[10px] text-slate-500">Arus modal & barang lancar</span>
            </div>
          </div>

          <!-- TABEL NILAI & MUTASI ITEM -->
          <div class="overflow-auto max-h-[60vh] border border-slate-800 rounded-xl">
            <table class="w-full text-left text-xs border-collapse">
              <thead class="sticky top-0 z-10 bg-slate-900 shadow-sm">
                <tr class="bg-slate-900 text-slate-400 uppercase font-semibold border-b border-slate-800">
                  <th class="p-3 w-12 text-center">No</th>
                  <th class="p-3">Kode / Barcode</th>
                  <th class="p-3">Nama Item Produk</th>
                  <th class="p-3 text-center">Satuan</th>
                  <th class="p-3 text-center">Saldo Awal</th>
                  <th class="p-3 text-center text-sky-400">Masuk (+)</th>
                  <th class="p-3 text-center text-amber-400">Keluar (-)</th>
                  <th class="p-3 text-center text-cyan-400">Masuk (R)</th>
                  <th class="p-3 text-center text-rose-400">Keluar (R)</th>
                  <th class="p-3 text-center text-emerald-400 font-bold">Stok Akhir</th>
                  <th class="p-3 text-right">Harga Pokok (HPP)</th>
                  <th class="p-3 text-right">Nilai Aset (Rp)</th>
                  <th class="p-3 text-center">Status Perputaran</th>
                </tr>
              </thead>
              <tbody id="tbody-stok-mutasi-nilai" class="divide-y divide-slate-800 text-slate-300">
                <!-- Terisi dinamis via loadLaporanNilaiMutasiItem() -->
              </tbody>
            </table>
          </div>
          <div id="mn-pagination"></div>
        </div>

        <!-- SUB-VIEW 4.6: LOKASI ITEM & SEBARAN STOK PER GUDANG -->
        <div id="subview-stok-lokasi" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <div class="border-b border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div class="flex items-center gap-2">
                <span class="text-xl">📍</span>
                <h3 class="text-base font-bold text-white">Lokasi Item &amp; Sebaran Stok per Gudang / Rak</h3>
                <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">REALTIME SYNC</span>
              </div>
              <p class="text-xs text-slate-400 mt-0.5">Daftar posisi lokasi awal, lokasi akhir, jumlah stok, dan harga setiap item. Otomatis ikut berubah saat Pembelian, Penjualan Kasir, Pemecahan Satuan, dan Pemindahan Antar Gudang.</p>
            </div>
            <button type="button" onclick="loadLokasiItemView()" class="bg-slate-800 hover:bg-slate-700 text-sky-400 border border-slate-700 font-bold text-xs px-3 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition">
              <span>🔄</span> Segarkan Data Lokasi
            </button>
          </div>

          <div class="bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div class="flex flex-wrap items-center gap-2 flex-1">
              <div class="flex items-center gap-2 flex-1 min-w-[200px] max-w-md">
                <span class="text-slate-400 font-bold whitespace-nowrap">Cari Item:</span>
                <input type="text" id="lokasi-item-search" oninput="renderLokasiItemTable()" placeholder="Ketik nama barang atau barcode..." class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white focus:border-sky-500 focus:outline-none">
              </div>
              <div class="flex items-center gap-2">
                <span class="text-slate-400 font-bold whitespace-nowrap">Filter Lokasi:</span>
                <select id="lokasi-item-filter-wh" onchange="renderLokasiItemTable()" class="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white focus:border-sky-500 focus:outline-none">
                  <option value="">Semua Lokasi / Gudang</option>
                </select>
              </div>
            </div>
            <div class="text-slate-400">
              Menampilkan <strong class="text-sky-400" id="lokasi-item-count">0 Baris</strong>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div class="bg-slate-950 border border-slate-800 rounded-xl p-3">
              <div class="text-slate-400">Total Jenis Item Terdata</div>
              <div class="text-lg font-bold text-white mt-0.5" id="lokasi-kpi-items">0 Item</div>
            </div>
            <div class="bg-slate-950 border border-slate-800 rounded-xl p-3">
              <div class="text-slate-400">Total Unit Stok Semua Lokasi</div>
              <div class="text-lg font-bold text-sky-400 mt-0.5" id="lokasi-kpi-qty">0 Unit</div>
            </div>
            <div class="bg-slate-950 border border-slate-800 rounded-xl p-3">
              <div class="text-slate-400">Total Nilai Persediaan (HPP)</div>
              <div class="text-lg font-bold text-emerald-400 mt-0.5" id="lokasi-kpi-val">Rp 0</div>
            </div>
          </div>

          <div class="overflow-x-auto border border-slate-800 rounded-xl">
            <table class="w-full text-left text-xs border-collapse">
              <thead>
                <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800">
                  <th class="p-3 text-center w-10">No</th>
                  <th class="p-3">Kode / Barcode</th>
                  <th class="p-3">Nama Item Produk</th>
                  <th class="p-3 text-center">Satuan</th>
                  <th class="p-3">Lokasi Awal</th>
                  <th class="p-3">Lokasi Akhir / Posisi</th>
                  <th class="p-3 text-center text-sky-400">Jumlah (Qty)</th>
                  <th class="p-3 text-right">Harga Beli (HPP)</th>
                  <th class="p-3 text-right text-emerald-400">Harga Jual</th>
                  <th class="p-3 text-right">Nilai Stok (HPP)</th>
                </tr>
              </thead>
              <tbody id="tbody-stok-lokasi" class="divide-y divide-slate-800 text-slate-300">
                <!-- Terisi dinamis via loadLokasiItemView() / renderLokasiItemTable() -->
              </tbody>
            </table>
          </div>
        </div>

        <!-- SUB-VIEW 4.7: ITEM MASUK / KELUAR NON-TRANSAKSI (KHUSUS ADMIN) -->
        <div id="subview-stok-keluar-masuk" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <div class="border-b border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div class="flex items-center gap-2">
                <span class="text-xl">📥📤</span>
                <h3 class="text-base font-bold text-white">Item Masuk / Keluar Stok (Non-Transaksi)</h3>
                <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">KHUSUS ADMIN</span>
              </div>
              <p class="text-xs text-slate-400 mt-0.5">Catat barang masuk (bonus/temuan) atau keluar (rusak/kedaluwarsa/pakai sendiri/hilang) di luar faktur beli/jual.</p>
            </div>
            <button type="button" onclick="simpanStockAdjustmentAction()" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition">
              <span>💾</span> Simpan Mutasi Stok
            </button>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-4 gap-3 bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs">
            <div>
              <label class="text-slate-400 block mb-1">No. Bukti:</label>
              <input type="text" id="adj-no" value="IM-20261128-001" readonly class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 font-mono font-bold text-sky-400">
            </div>
            <div>
              <label class="text-slate-400 block mb-1">Tanggal:</label>
              <input type="date" id="adj-tanggal" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white">
            </div>
            <div>
              <label class="text-slate-400 block mb-1 font-bold">Jenis Mutasi <span class="text-rose-400">*</span>:</label>
              <select id="adj-type" onchange="onAdjTypeChange()" class="w-full bg-slate-900 border border-amber-500/60 rounded-lg p-2 text-white font-bold">
                <option value="MASUK">📥 Item Masuk (+ Tambah Stok)</option>
                <option value="KELUAR">📤 Item Keluar (- Kurangi Stok)</option>
              </select>
            </div>
            <div>
              <label class="text-slate-400 block mb-1">Gudang:</label>
              <select id="adj-warehouse" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold">
                <option value="WH_01">Gudang Utama (GD-01)</option>
              </select>
            </div>
            <div class="md:col-span-2">
              <label class="text-slate-400 block mb-1 font-bold">Pilih Barang / Item <span class="text-rose-400">*</span>:</label>
              <div class="relative custom-combobox" id="combo-adj-item">
                <div class="relative">
                  <input type="text" id="adj-item-inp" placeholder="🔍 Ketik nama / barcode barang..." autocomplete="off" onfocus="this.select(); bukaSearchItemDropdown('combo-adj-item')" oninput="filterSearchItemDropdown('combo-adj-item', this.value)" class="w-full bg-slate-900 border border-sky-500 rounded-lg p-2 text-white font-bold text-xs pr-7 focus:outline-none">
                  <button type="button" onclick="toggleSearchItemDropdown('combo-adj-item')" tabindex="-1" class="absolute right-2.5 top-2 text-slate-400 hover:text-white text-xs cursor-pointer">▼</button>
                </div>
                <input type="hidden" id="adj-item-select" value="">
                <div id="combo-adj-item-list" class="combobox-list hidden absolute left-0 right-0 top-full mt-1 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl max-h-56 overflow-y-auto z-50 divide-y divide-slate-800 text-xs"></div>
              </div>
            </div>
            <div>
              <label class="text-slate-400 block mb-1 font-bold">Qty &amp; Satuan <span class="text-rose-400">*</span>:</label>
              <div class="flex items-center gap-1.5">
                <input type="number" id="adj-qty" value="1" min="1" class="w-full bg-slate-900 border border-sky-500 rounded-lg p-2 text-white font-black text-center text-sm">
                <span id="disp-adj-uom" class="px-2.5 py-2 rounded-lg bg-slate-800 text-sky-300 font-bold whitespace-nowrap">PCS</span>
              </div>
            </div>
            <div>
              <label class="text-slate-400 block mb-1 font-bold">Alasan / Keterangan <span class="text-rose-400">*</span>:</label>
              <input type="text" id="adj-reason" placeholder="Contoh: Barang rusak / Bonus supplier / Pakai toko..." class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white">
            </div>
          </div>

          <!-- RIWAYAT ITEM MASUK / KELUAR -->
          <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h4 class="text-xs font-bold text-white uppercase tracking-wider">📋 Riwayat Item Masuk / Keluar</h4>
              <span class="text-xs text-slate-400">Total: <strong class="text-sky-400" id="adj-riwayat-count">0 Entri</strong></span>
            </div>
            <div class="flex flex-wrap items-center gap-2 text-xs">
              <input type="text" id="adj-riwayat-search" oninput="renderStockAdjustmentsTable()" placeholder="Cari no bukti / barang / alasan..." class="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white w-52">
              <select id="adj-riwayat-type" onchange="renderStockAdjustmentsTable()" class="bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-white font-semibold">
                <option value="">Semua Jenis</option>
                <option value="MASUK">Item Masuk (+)</option>
                <option value="KELUAR">Item Keluar (-)</option>
              </select>
              <span class="text-slate-400 font-semibold">Tgl:</span>
              <input type="date" id="adj-riwayat-tgl-mulai" onchange="renderStockAdjustmentsTable()" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white cursor-pointer">
              <span class="text-slate-500">s/d</span>
              <input type="date" id="adj-riwayat-tgl-selesai" onchange="renderStockAdjustmentsTable()" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white cursor-pointer">
              <button type="button" onclick="setAdjHariIni()" class="bg-sky-900/60 hover:bg-sky-800 text-sky-300 border border-sky-700/60 px-2 py-1 rounded text-[11px] font-bold cursor-pointer">Hari Ini</button>
              <button type="button" onclick="setAdjSemua()" class="bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 px-2 py-1 rounded text-[11px] font-bold cursor-pointer">Semua</button>
            </div>
            <div class="overflow-x-auto border border-slate-800 rounded-xl">
              <table class="w-full text-left text-xs border-collapse">
                <thead>
                  <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800">
                    <th class="p-2.5 w-10 text-center">No</th>
                    <th class="p-2.5">No. Bukti</th>
                    <th class="p-2.5">Tanggal</th>
                    <th class="p-2.5">Jenis</th>
                    <th class="p-2.5">Nama Barang</th>
                    <th class="p-2.5 text-center">Qty</th>
                    <th class="p-2.5">Alasan / Keterangan</th>
                    <th class="p-2.5">Admin</th>
                    <th class="p-2.5 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody id="adj-riwayat-tbody" class="divide-y divide-slate-800 text-slate-300">
                  <tr><td colspan="9" class="p-6 text-center text-slate-500">Belum ada data item masuk / keluar.</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </section>

`;
}
