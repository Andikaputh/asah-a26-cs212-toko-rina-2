export function renderPersediaanTab() {
  return `
      <!-- TAB 4: PERSEDIAAN                                        -->
      <!-- ======================================================== -->
      <section id="content-tab-persediaan" class="hidden space-y-4">
        
        <!-- SUB-VIEW 4.0: SALDO AWAL ITEM / STOK AWAL (ASLI F.OS 26) -->
        <div id="subview-stok-saldo-awal" class="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <div class="border-b border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div class="flex items-center gap-2">
                <span class="text-xl">📋</span>
                <h3 class="text-base font-bold text-white">Saldo Awal Item / Stok Awal Toko (F.OS 26)</h3>
                <span id="sa-lock-badge" class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">🔒 TERKUNCI</span>
              </div>
              <p class="text-xs text-slate-400 mt-0.5">Input dan sesuaikan saldo stok fisik awal toko. Terkunci otomatis agar tidak sengaja teredit — buka kunci dengan PIN/Password Admin.</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" id="btn-sa-lock-toggle" onclick="toggleSaldoAwalLock()" class="bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition">
                <span>🔓</span> Buka Kunci (PIN Admin)
              </button>
              <button type="button" id="btn-sa-simpan" onclick="simpanSaldoAwalAction()" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95">
                <span>💾</span> Simpan Saldo Awal (F7)
              </button>
              <button type="button" onclick="loadSaldoAwalItemsTable()" class="bg-slate-800 hover:bg-slate-700 text-sky-400 border border-slate-700 font-bold text-xs px-3 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition">
                <span>🔄</span> Refresh
              </button>
            </div>
          </div>

          <!-- PANDUAN SALDO AWAL -->
          <div class="bg-blue-950/30 border border-blue-800/40 rounded-xl p-3 text-xs flex items-center gap-2.5 text-slate-300">
            <span class="text-lg">💡</span>
            <span><strong>Panduan Saldo Awal (F.OS 26):</strong> Masukkan jumlah fisik barang yang sudah ada di toko/rak saat ini pada kolom <strong>Saldo Stok Fisik</strong> dan modal beli di <strong>HPP Modal</strong>. Setelah disimpan, stok barang akan terisi ke database SQLite dan siap ditransaksikan.</span>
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
              <button type="button" id="btn-sa-tambah-item" onclick="tambahItemKeSaldoAwalDariDropdown()" class="bg-sky-600 hover:bg-sky-500 text-white font-bold px-3 py-1.5 rounded-lg text-xs cursor-pointer shadow flex items-center gap-1">
                <span>➕</span> Tambah Item
              </button>
              <button type="button" id="btn-sa-muat-semua" onclick="muatSemuaMasterItemKeSaldoAwal()" class="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-3 py-1.5 rounded-lg text-xs cursor-pointer shadow flex items-center gap-1">
                <span>📥</span> Muat Semua Master Item
              </button>
              <div class="text-slate-400 ml-2">
                Total: <strong class="text-sky-400" id="count-saldo-awal-item">0 Item</strong>
              </div>
            </div>
          </div>

          <!-- TABEL SALDO AWAL ITEM (DENGAN OVERLAY KUNCI SAAT TERKUNCI) -->
          <div id="sa-table-wrapper" class="relative overflow-x-auto border border-slate-800 rounded-xl min-h-[240px]">
            <div id="sa-lock-overlay" class="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 text-center bg-slate-950/75 backdrop-blur-[2px] rounded-xl">
              <div class="max-w-md bg-slate-900 border border-amber-500/50 rounded-2xl p-5 shadow-2xl space-y-3">
                <div class="text-3xl">🔒</div>
                <div class="text-sm font-bold text-white">Saldo Awal Sedang Terkunci</div>
                <p class="text-xs text-slate-300 leading-relaxed">Untuk mencegah perubahan stok awal yang tidak disengaja, halaman ini terkunci otomatis. Masukkan <strong>Sandi Admin</strong> untuk membuka akses tambah/edit Saldo Awal.</p>
                <button type="button" onclick="toggleSaldoAwalLock()" class="w-full bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow flex items-center justify-center gap-2 cursor-pointer transition">
                  <span>🔓</span> Buka Kunci dengan Sandi Admin
                </button>
              </div>
            </div>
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

          <!-- MODAL BUKA KUNCI SALDO AWAL (SANDI ADMIN) -->
          <div id="modal-sa-unlock" class="hidden fixed inset-0 z-[9999] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div class="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl p-5 shadow-2xl space-y-4">
              <div class="flex items-center justify-between border-b border-slate-800 pb-3">
                <div class="flex items-center gap-2">
                  <span class="text-xl">🔐</span>
                  <h4 class="text-sm font-bold text-white">Buka Kunci Saldo Awal</h4>
                </div>
                <button type="button" onclick="closeSaldoAwalUnlockModal()" class="text-slate-400 hover:text-white text-lg font-bold px-2 cursor-pointer">&times;</button>
              </div>
              <p class="text-xs text-slate-400">Masukkan <strong>Password / PIN Admin</strong> (sama dengan sandi login Admin) untuk mengaktifkan mode edit Saldo Awal.</p>
              <div class="space-y-1.5">
                <label for="sa-unlock-password" class="block text-xs font-bold text-slate-300">Sandi / PIN Admin</label>
                <input type="password" id="sa-unlock-password" onkeydown="if(event.key==='Enter'){event.preventDefault();submitSaldoAwalUnlock();}" placeholder="Masukkan sandi admin..." class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none">
                <div id="sa-unlock-error" class="hidden text-xs font-bold text-rose-400 pt-1"></div>
              </div>
              <div class="flex items-center justify-end gap-2 pt-1">
                <button type="button" onclick="closeSaldoAwalUnlockModal()" class="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer">Batal</button>
                <button type="button" id="btn-sa-unlock-submit" onclick="submitSaldoAwalUnlock()" class="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow cursor-pointer">🔓 Buka Kunci</button>
              </div>
            </div>
          </div>

          <!-- PAGINATION SALDO AWAL -->
          <div id="sa-pagination-bar" class="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400"></div>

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

        <!-- SUB-VIEW 4.1: FORMULIR REPACK ANTAR ITEM (ZERO-SUM VALUATION + MOVING AVERAGE) -->
        <div id="subview-stok-pecah" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <div class="border-b border-slate-800 pb-3 flex flex-wrap justify-between items-center gap-2">
            <div>
              <h3 class="text-base font-bold text-white flex items-center gap-2">
                <span>⚖️</span> Formulir Repack / Konversi Antar Item (F.OS 26)
              </h3>
              <p class="text-xs text-slate-400">Pindahkan stok &amp; nilai modal (Zero-Sum + Moving Average) dari 1 item ke item berbeda (mis. 1 Kaleng Wisman → 2.000 Gram Curah).</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <div class="flex items-center gap-1.5 text-xs">
                <span class="text-slate-400">Tanggal:</span>
                <input type="date" id="pecah-tanggal" class="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white text-xs cursor-pointer">
                <span id="pecah-jam" class="live-form-clock-badge px-1.5 py-0.5 bg-slate-900 border border-slate-700 rounded font-mono font-bold text-sky-400 text-[10px] whitespace-nowrap" title="Jam pencatatan">🕒 --:--</span>
              </div>
              <span class="text-xs font-mono bg-slate-800 px-2 py-1 rounded text-emerald-400 font-bold" id="disp-no-bukti-pecah">BUKTI: #RP-20261123-001</span>
            </div>
          </div>

          <!-- PANEL REPACK ANTAR ITEM (ZERO-SUM VALUATION + MOVING AVERAGE) -->
          <div id="pecah-panel-repack" class="space-y-4">
            <div class="bg-slate-950 p-4 rounded-xl border border-amber-500/30 space-y-3">
              <h4 class="text-xs font-bold text-amber-400 uppercase tracking-wider">1. Item Sumber yang Dibuka / Dipecah (Stok Berkurang):</h4>
              <div class="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
                <div class="md:col-span-2">
                  <label class="text-slate-400 block mb-1">Pilih Item Sumber (contoh: Wisman 2 Kg):</label>
                  <div class="relative custom-combobox" id="combo-repack-src">
                    <div class="flex items-center bg-slate-900 border border-slate-700 rounded-lg focus-within:border-amber-500 transition">
                      <input type="text" id="repack-src-search" placeholder="🔍 Ketik nama / barcode item sumber..." oninput="filterRepackCombobox('src', this.value)" onfocus="filterRepackCombobox('src', this.value)" autocomplete="off" class="w-full bg-transparent p-2 text-white font-bold text-xs focus:outline-none">
                      <button type="button" onclick="toggleRepackCombobox('src')" tabindex="-1" class="px-2.5 text-slate-400 hover:text-white cursor-pointer text-[10px]">▼</button>
                    </div>
                    <input type="hidden" id="repack-src-item" value="">
                    <div id="combo-repack-src-list" class="combobox-list hidden absolute left-0 right-0 top-full mt-1 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl max-h-60 overflow-y-auto z-50"></div>
                  </div>
                </div>
                <div>
                  <label class="text-slate-400 block mb-1">Satuan Sumber:</label>
                  <select id="repack-src-uom" onchange="updateRepackPreview()" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-amber-300 font-bold text-xs focus:border-amber-500 focus:outline-none">
                    <option value="PCS|1">PCS (x1)</option>
                  </select>
                </div>
                <div>
                  <label class="text-slate-400 block mb-1">Jumlah Dipecah:</label>
                  <input type="number" id="repack-src-qty" value="1" min="1" oninput="updateRepackPreview()" class="w-full bg-slate-900 border border-amber-500 rounded-lg p-1.5 text-white font-black text-center text-sm">
                </div>
              </div>
              <div id="repack-src-info" class="text-[11px] text-slate-400 bg-slate-900/70 px-3 py-2 rounded-lg border border-slate-800">
                Pilih item sumber untuk melihat sisa stok &amp; harga modal (HPP) saat ini.
              </div>
            </div>

            <div class="bg-slate-950 p-4 rounded-xl border border-emerald-500/30 space-y-3">
              <h4 class="text-xs font-bold text-emerald-400 uppercase tracking-wider">2. Item Tujuan Hasil Repack (Stok Bertambah &amp; HPP Otomatis Moving Average):</h4>
              <div class="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
                <div class="md:col-span-2">
                  <label class="text-slate-400 block mb-1">Pilih Item Tujuan (contoh: Wisman Curah / Timbangan):</label>
                  <div class="relative custom-combobox" id="combo-repack-dst">
                    <div class="flex items-center bg-slate-900 border border-slate-700 rounded-lg focus-within:border-emerald-500 transition">
                      <input type="text" id="repack-dst-search" placeholder="🔍 Ketik nama / barcode item tujuan..." oninput="filterRepackCombobox('dst', this.value)" onfocus="filterRepackCombobox('dst', this.value)" autocomplete="off" class="w-full bg-transparent p-2 text-white font-bold text-xs focus:outline-none">
                      <button type="button" onclick="toggleRepackCombobox('dst')" tabindex="-1" class="px-2.5 text-slate-400 hover:text-white cursor-pointer text-[10px]">▼</button>
                    </div>
                    <input type="hidden" id="repack-dst-item" value="">
                    <div id="combo-repack-dst-list" class="combobox-list hidden absolute left-0 right-0 top-full mt-1 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl max-h-60 overflow-y-auto z-50"></div>
                  </div>
                </div>
                <div>
                  <label class="text-slate-400 block mb-1">Hasil per 1 Satuan Sumber:</label>
                  <input type="number" id="repack-ratio" value="2000" min="1" oninput="updateRepackPreview()" class="w-full bg-slate-900 border border-emerald-500 rounded-lg p-1.5 text-emerald-300 font-black text-center text-sm">
                </div>
                <div>
                  <label class="text-slate-400 block mb-1">Satuan Tujuan:</label>
                  <input type="text" id="repack-dst-uom" value="GRAM" readonly class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-emerald-400 font-bold text-center text-xs">
                </div>
              </div>
              <div id="repack-dst-info" class="text-[11px] text-slate-400 bg-slate-900/70 px-3 py-2 rounded-lg border border-slate-800">
                Pilih item tujuan untuk melihat stok lama, HPP lama, &amp; estimasi Moving Average baru.
              </div>
            </div>

            <!-- KARTU SIMULASI ZERO-SUM VALUATION -->
            <div class="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div class="bg-slate-950 p-3 rounded-xl border border-slate-800">
                <div class="text-[10px] text-slate-400 uppercase font-bold">Total Modal Dipindah (Zero-Sum)</div>
                <div id="repack-prev-modal" class="text-base font-black text-amber-400 mt-1">Rp 0</div>
              </div>
              <div class="bg-slate-950 p-3 rounded-xl border border-slate-800">
                <div class="text-[10px] text-slate-400 uppercase font-bold">Modal Baru / Unit Hasil</div>
                <div id="repack-prev-unit-hpp" class="text-base font-black text-sky-400 mt-1">Rp 0</div>
              </div>
              <div class="bg-slate-950 p-3 rounded-xl border border-slate-800">
                <div class="text-[10px] text-slate-400 uppercase font-bold">Stok Tujuan Setelah Repack</div>
                <div id="repack-prev-new-stock" class="text-base font-black text-emerald-400 mt-1">0</div>
              </div>
              <div class="bg-slate-950 p-3 rounded-xl border border-emerald-500/40">
                <div class="text-[10px] text-emerald-300 uppercase font-bold">HPP Rata-Rata Baru (Moving Avg)</div>
                <div id="repack-prev-avg-hpp" class="text-base font-black text-white mt-1">Rp 0</div>
              </div>
            </div>

            <div class="flex flex-wrap justify-between items-center gap-3 pt-1">
              <div class="text-xs text-slate-400">
                <span>🛡️</span> <strong>1 Transaksi Atomic:</strong> Stok sumber berkurang &amp; stok tujuan bertambah bersamaan dengan total aset gudang tetap sama (tidak masuk laporan barang rusak/hilang).
              </div>
              <button type="button" onclick="prosesRepackAntarItem()" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-5 py-2.5 rounded-xl text-xs shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95">
                <span>⚡</span> Simpan Repack Antar Item (Zero-Sum)
              </button>
            </div>
          </div> <!-- END PANEL MODE 2 -->

          <!-- RIWAYAT PEMECAHAN & PENGGABUNGAN BARANG (PERSIS TRANSFER GUDANG) -->
          <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3 mt-2">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 class="text-xs font-bold text-sky-400 uppercase tracking-wider flex items-center gap-1.5">
                  <span>📜</span> Riwayat Pemecahan &amp; Penggabungan Satuan
                </h4>
                <p class="text-[11px] text-slate-400">Catatan seluruh transaksi pecah &amp; gabung satuan yang tersimpan di database SQLite.</p>
              </div>
              <span id="count-riwayat-pecah" class="text-[11px] font-mono text-slate-400 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-lg">0 Riwayat</span>
            </div>
            <div class="overflow-x-auto border border-slate-800 rounded-lg">
              <table class="w-full text-left text-xs border-collapse">
                <thead>
                  <tr class="bg-slate-900 text-slate-400 uppercase border-b border-slate-800 text-[11px]">
                    <th class="p-2.5">Tanggal</th>
                    <th class="p-2.5">No. Bukti</th>
                    <th class="p-2.5">Mode</th>
                    <th class="p-2.5">Barang Asal (Berkurang)</th>
                    <th class="p-2.5 text-center">Rasio</th>
                    <th class="p-2.5">Barang Tujuan (Bertambah)</th>
                    <th class="p-2.5 text-center w-20">Aksi</th>
                  </tr>
                </thead>
                <tbody id="tbody-riwayat-pecah-satuan" class="divide-y divide-slate-800 text-slate-300">
                  <tr><td colspan="7" class="p-6 text-center text-slate-500">Belum ada riwayat pemecahan / penggabungan barang.</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- SUB-VIEW 4.2: FORMULIR STOK OPNAME FISIK (ASLI F.OS 26) -->
                <div id="subview-stok-opname" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          
          <!-- ======================================================== -->
          <!-- MODE 1 (DEFAULT F.OS 26): DAFTAR DATA STOK OPNAME          -->
          <!-- ======================================================== -->
          <div id="so-container-riwayat" class="space-y-4">
            <!-- HEADER DAFTAR STOK OPNAME -->
            <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-xl">📋</span>
                  <h3 class="text-base font-bold text-white">Daftar Stok Opname (F.OS 26)</h3>
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">AUDIT PERIODIK</span>
                </div>
                <p class="text-xs text-slate-400 mt-0.5">Daftar riwayat berita acara penyesuaian stok fisik barang di rak toko dengan data stok komputer (adjustment kartu stok & jurnal akuntansi).</p>
              </div>
              <!-- TOMBOL TAMBAH TRANSAKSI BARU (UTAMA KHAS F.OS 26) -->
              <div class="flex items-center gap-2">
                <button onclick="toggleOpnameSubMode('form', true)" class="bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white font-black text-xs px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 border border-sky-400/30 transition transform hover:scale-[1.02]">
                  <span class="text-base font-bold">➕</span> Tambah Opname Baru (F2)
                </button>
              </div>
            </div>

            <!-- TOOLBAR FILTER DAFTAR RIWAYAT (F.OS 26) -->
            <div class="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400 bg-slate-950 p-3 rounded-xl border border-slate-800">
              <div class="flex flex-wrap items-center gap-3">
                <div class="flex items-center gap-1.5">
                  <span class="font-semibold text-slate-300">Periode:</span>
                  <input type="date" value="${new Date().toISOString().slice(0, 8)}01" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-xs">
                  <span class="text-slate-500">s/d</span>
                  <input type="date" value="${new Date().toISOString().slice(0, 10)}" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-xs">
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

            <!-- TABEL DAFTAR BERITA ACARA OPNAME (F.OS 26) -->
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
          <!-- MODE 2: FORMULIR INPUT STOK OPNAME LENGKAP F.OS 26        -->
          <!-- ======================================================== -->
          <div id="so-container-form" class="hidden space-y-4">
            <!-- TOP BAR FORMULIR -->
            <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-xl">📝</span>
                  <h3 class="text-base font-bold text-white">Formulir Input Stok Opname (F.OS 26)</h3>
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

            <!-- HEADER DATA TRANSAKSI OPNAME F.OS 26 (2 BARIS x 3 KOLOM SEIMBANG) -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs">
              <!-- Baris 1: No Bukti, Tanggal, Kode Akun -->
              <div>
                <label class="text-slate-400 block mb-1 font-semibold">No. Bukti:</label>
                <input type="text" id="so-no-bukti" value="OP-20261118-0001" readonly class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 font-mono font-bold text-sky-400">
              </div>
              <div>
                <div class="flex items-center justify-between gap-1 mb-1">
                  <label class="text-slate-400 font-semibold">Tanggal:</label>
                  <span id="so-tgl-jam" class="live-form-clock-badge px-1.5 py-0.5 bg-slate-900 border border-slate-700 rounded font-mono font-bold text-sky-400 text-[10px] whitespace-nowrap" title="Jam stok opname">🕒 --:--</span>
                </div>
                <input type="date" id="so-tgl-audit" value="" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold">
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
                      📊 5-2200 - Penyesuaian Persediaan (Default F.OS 26)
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

            <!-- TOOLBAR OPERASIONAL KHAS F.OS 26: SCAN BARCODE & SHORTCUT CEPAT -->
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

            <!-- TABEL DATA GRID OPNAME LENGKAP RESMI F.OS 26 -->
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

            <!-- REKAPITULASI HASIL OPNAME (F.OS 26 FOOTER) -->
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


        <!-- SUB-VIEW 4.3: LOG MUTASI STOK TOKO (ASLI F.OS 26) -->
        <div id="subview-stok-mutasi" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
            <div>
              <div class="flex items-center gap-2">
                <span class="text-xl">📜</span>
                <h3 class="text-base font-bold text-white">Buku Log Mutasi Keluar Masuk Stok (F.OS 26)</h3>
                <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">KARTU STOK LENGKAP</span>
              </div>
              <p class="text-xs text-slate-400 mt-0.5">Kartu jejak mutasi barang dari pembelian distributor, penjualan kasir toko, transfer antar gudang, dan koreksi opname fisik.</p>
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
              <span><strong>Panduan Mutasi:</strong> Kolom <strong class="text-red-400">Keluar (-)</strong> mencatat barang terjual di kasir, item keluar (admin), retur pembelian ke supplier, atau barang berkurang saat opname. Kolom <strong class="text-emerald-400">Masuk (+)</strong> mencatat penerimaan barang pembelian supplier, retur penjualan dari pembeli, item masuk (admin), atau kelebihan fisik opname.</span>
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
                  <option value="keluar_masuk">Item Masuk / Keluar (Admin)</option>
                  <option value="transfer">Transfer Antar Gudang</option>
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

          <!-- TABEL LOG MUTASI F.OS 26 -->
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

        <!-- SUB-VIEW 4.4: TRANSFER / PEMINDAHAN STOK ANTAR GUDANG (F.OS 26) -->
        <div id="subview-stok-transfer" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
            <div>
              <div class="flex items-center gap-2">
                <span class="text-xl">🚚</span>
                <h3 class="text-base font-bold text-white">Formulir Pemindahan / Transfer Stok Antar Gudang & Rak (F.OS 26)</h3>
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
                <div class="flex items-center justify-between gap-1 mb-1">
                  <label class="text-slate-400">Tanggal Transfer:</label>
                  <span id="trf-jam" class="live-form-clock-badge px-1.5 py-0.5 bg-slate-900 border border-slate-700 rounded font-mono font-bold text-sky-400 text-[10px] whitespace-nowrap" title="Jam transfer stok">🕒 --:--</span>
                </div>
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
                  <input type="number" id="trf-qty" value="1" min="1" class="w-20 flex-1 min-w-[64px] bg-slate-900 border border-sky-500 rounded-lg p-2 text-white font-black text-center text-sm">
                  <select id="trf-uom-select" class="shrink-0 min-w-[96px] px-2.5 py-2 bg-slate-800 border border-slate-700 text-sky-300 rounded-lg font-bold text-xs cursor-pointer">
                    <option value="PCS" data-conv="1">PCS</option>
                  </select>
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
                    <th class="p-3 text-center w-20">Aksi</th>
                  </tr>
                </thead>
                <tbody id="tbody-trf-history" class="divide-y divide-slate-800 text-slate-300">
                  <tr>
                    <td colspan="9" class="p-8 text-center text-slate-500">
                      Belum ada riwayat transfer barang (Database Kosong).
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- SUB-VIEW 4.5: LAPORAN NILAI & MUTASI ITEM (VALUASI PERSEDIAAN F.OS 26) -->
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

          <!-- PENCARIAN NILAI & MUTASI ITEM -->
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="relative flex-1 max-w-md">
              <input type="search" id="inp-search-nilai-mutasi" oninput="renderNilaiMutasiFromCache()" placeholder="Cari nama barang atau kode barcode..." class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:border-sky-500 focus:outline-none">
            </div>
            <span id="mn-search-count" class="text-[11px] text-slate-400"></span>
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
              <p class="text-xs text-slate-400 mt-0.5">Daftar posisi lokasi awal, lokasi akhir, jumlah stok, dan harga setiap item. Otomatis ikut berubah saat Pembelian, Penjualan Kasir, Stok Opname, dan Pemindahan Antar Gudang.</p>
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
              <div class="flex items-center justify-between gap-1 mb-1">
                <label class="text-slate-400">Tanggal:</label>
                <span id="adj-jam" class="live-form-clock-badge px-1.5 py-0.5 bg-slate-900 border border-slate-700 rounded font-mono font-bold text-sky-400 text-[10px] whitespace-nowrap" title="Jam mutasi item masuk/keluar">🕒 --:--</span>
              </div>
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
              <select id="adj-warehouse" onchange="onAdjWarehouseChange()" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold">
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
                <input type="number" id="adj-qty" value="1" min="1" class="w-20 flex-1 min-w-[64px] bg-slate-900 border border-sky-500 rounded-lg p-2 text-white font-black text-center text-sm">
                <select id="adj-uom-select" class="shrink-0 min-w-[96px] px-2.5 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sky-300 font-bold text-xs cursor-pointer">
                  <option value="PCS" data-conv="1">PCS</option>
                </select>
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
