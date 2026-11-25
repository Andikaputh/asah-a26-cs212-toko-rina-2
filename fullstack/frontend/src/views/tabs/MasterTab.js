export function renderMasterTab() {
  return `
      <!-- TAB 1: MASTER DATA                                       -->
      <!-- ======================================================== -->
      <section id="content-tab-master" class="space-y-4">
        
        <!-- SUB-VIEW 1.1: DAFTAR ITEM / BARANG -->
        <div id="subview-master-item" class="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 class="text-base font-bold text-white flex items-center gap-2">
                <span>📦</span> Daftar Item / Produk Toko (Master Data)
              </h3>
              <p class="text-xs text-slate-400">Kemasan Eceran (Renceng/Pcs) dan Grosir (Dus/Karton) berdiri sebagai baris item dengan stok, barcode, dan harga masing-masing.</p>
            </div>
            <!-- TOOLBAR AKSI ITEM (TAMBAH, EDIT, DUPLIKASI, HAPUS - SESUAI IPOS 5) -->
            <div class="flex items-center gap-2 flex-wrap">
              <!-- 1. Tambah Item Baru -->
              <button type="button" onclick="bukaFormInputItemBaru()" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95" title="Tambah item produk baru (F2)">
                <span>➕</span> Item Baru (F2)
              </button>
              
              <!-- 2. Edit Item Terpilih -->
              <button type="button" onclick="editSelectedMasterItem()" id="btn-master-item-edit" class="bg-slate-800 hover:bg-slate-700 text-purple-300 hover:text-white border border-purple-500/30 font-bold text-xs px-3 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95" title="Edit item terpilih dari tabel">
                <span>✏️</span> Edit Item
              </button>
              
              <!-- 3. Duplikasi Item Terpilih -->
              <button type="button" onclick="duplikatSelectedMasterItem()" id="btn-master-item-dup" class="bg-slate-800 hover:bg-slate-700 text-amber-300 hover:text-white border border-amber-500/30 font-bold text-xs px-3 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95" title="Duplikasi item terpilih">
                <span>📑</span> Duplikasi
              </button>
              
              <!-- 4. Hapus Item Terpilih -->
              <button type="button" onclick="hapusSelectedMasterItem()" id="btn-master-item-del" class="bg-slate-800 hover:bg-rose-950/80 text-rose-400 hover:text-rose-200 border border-rose-500/30 font-bold text-xs px-3 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95" title="Hapus item terpilih">
                <span>⛔</span> Hapus Item
              </button>
            </div>
          </div>

          <!-- PENCARIAN & FILTER DAFTAR ITEM -->
          <div class="bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div class="flex items-center gap-2 flex-1 max-w-md">
              <span class="text-slate-400 font-bold">Cari Item:</span>
              <input type="text" id="cari-master-item" oninput="filterMasterItemTable()" placeholder="Ketik barcode (899...) atau nama produk..." class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white">
            </div>
            <div class="flex items-center gap-2 text-slate-400">
              <span>Total: <strong class="text-sky-400" id="total-master-item-count">0 Item</strong> Terdaftar</span>
            </div>
          </div>

          <!-- TABEL MASTER ITEM ASLI iPOS 5 -->
          <div class="overflow-x-auto border border-slate-800 rounded-xl">
            <table class="w-full text-left text-xs border-collapse" id="table-master-item">
              <thead>
                <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800">
                  <th class="p-3">Kode / Barcode</th>
                  <th class="p-3">Nama Item Produk</th>
                  <th class="p-3">Jenis</th>
                  <th class="p-3">Satuan</th>
                  <th class="p-3">Harga Pokok (HPP)</th>
                  <th class="p-3">Harga Jual Toko</th>
                  <th class="p-3">Sisa Stok Fisik</th>
                  <th class="p-3">Status</th>
                  <th class="p-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-800 text-slate-300" id="tbody-master-item">
                <tr id="row-empty-master-item">
                  <td colspan="9" class="p-12 text-center text-slate-400">
                    <div class="flex flex-col items-center justify-center gap-2">
                      <span class="text-3xl text-slate-600">📦</span>
                      <span class="text-base text-slate-300 font-bold">Belum Ada Item Produk (Database Kosong)</span>
                      <span class="text-xs text-slate-500">Database saat ini kosong. Klik "+ Item Baru (F2)" untuk menambah barang atau "Pulihkan (Restore)" dari file cadangan .sqlite.</span>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- SUB-VIEW 1.2: FORMULIR INPUT / EDIT MASTER DATA ITEM (iPOS 5 - FULL SCREEN WORKSPACE, NO POPUP!) -->
        <div id="subview-master-form" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
            <div>
              <h3 class="text-base font-bold text-white flex items-center gap-2" id="form-item-header-title">
                <span>📦</span> Formulir Input Master Data Item Baru (iPOS 5)
              </h3>
              <p class="text-xs text-slate-400">Form input langsung di layar (bukan pop up). Isi data barang, barcode, satuan bertingkat, dan level harga grosir secara manual.</p>
            </div>
            <div class="flex items-center gap-2">
              <button onclick="switchMasterSubView('item')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs px-3 py-1.5 rounded-lg border border-slate-700">
                ↩️ Kembali ke Daftar Item
              </button>
              <button onclick="simpanItemManualAction(false)" class="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-4 py-1.5 rounded-lg shadow flex items-center gap-1">
                💾 Simpan Item (F7)
              </button>
              <button onclick="simpanItemManualAction(true)" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-1.5 rounded-lg shadow flex items-center gap-1">
                ➕ Simpan & Buat Baru (F8)
              </button>
            </div>
          </div>

          <!-- TAB NAVIGASI INTERNAL FORM ITEM iPOS 5 -->
          <div class="flex items-center gap-2 border-b border-slate-800 pb-2">
            <button onclick="switchFormItemTab('umum')" id="ftab-btn-umum" class="px-3 py-1.5 rounded-lg bg-sky-600 text-white font-bold text-xs">1. Umum & Klasifikasi</button>
            <button onclick="switchFormItemTab('satuan')" id="ftab-btn-satuan" class="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white font-medium text-xs">2. Satuan & Multi-UOM (Dus vs Renceng)</button>
            <button onclick="switchFormItemTab('harga')" id="ftab-btn-harga" class="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white font-medium text-xs">3. Harga Jual & Level Grosir</button>
            <button onclick="switchFormItemTab('stok')" id="ftab-btn-stok" class="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white font-medium text-xs">4. Stok & Limit Reorder</button>
          </div>

          <!-- TAB 1: UMUM & KLASIFIKASI -->
          <div id="ftab-content-umum" class="space-y-4">
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-950 p-4 rounded-xl border border-slate-800">
              <div>
                <label class="text-slate-400 block mb-1">Kode Item Barang:</label>
                <input type="text" id="inp-f-kode" placeholder="Contoh: 899275310001 / BRG-001" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 font-mono text-sky-400 font-bold">
              </div>
              <div>
                <label class="text-slate-400 block mb-1">Scan Barcode Utama:</label>
                <input type="text" id="inp-f-barcode" placeholder="Scan Barcode Kemasan..." class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white">
              </div>
              <div>
                <label class="text-slate-400 block mb-1">Tipe Item:</label>
                <select id="inp-f-tipe" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold">
                  <option value="barang">Barang Jadi (Inventory Toko)</option>
                  <option value="bahan">Bahan Baku</option>
                  <option value="jasa">Non-Inventory / Jasa Ongkir</option>
                </select>
              </div>
              <div class="md:col-span-2">
                <label class="text-slate-400 block mb-1">Nama Item Produk Toko:</label>
                <input type="text" id="inp-f-nama" placeholder="Contoh: Kopi Kapal Api Special Mix" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold">
              </div>
              <div>
                <label class="text-slate-400 block mb-1">Jenis / Kategori:</label>
                <input type="text" id="inp-f-kategori" placeholder="Contoh: Minuman / Kopi Sachet" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-200">
              </div>
              <div>
                <label class="text-slate-400 block mb-1">Merek Dagang:</label>
                <input type="text" id="inp-f-merek" placeholder="Contoh: Kapal Api" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-200">
              </div>
              <div>
                <label class="text-slate-400 block mb-1">Lokasi Gudang / Rak Toko:</label>
                <select id="inp-f-rak" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold text-xs focus:border-sky-500 focus:outline-none">
                  <option value="WH_01">Gudang Utama Toko (GD-01)</option>
                  <option value="WH_02">Toko Depan / Rak Display (TK-01)</option>
                  <option value="WH_03">Rak A (Kopi & Minuman) (RAK-A)</option>
                  <option value="WH_04">Rak B (Sembako & Minyak) (RAK-B)</option>
                </select>
              </div>
              <div>
                <label class="text-slate-400 block mb-1">Keterangan Tambahan:</label>
                <input type="text" id="inp-f-ket" placeholder="Keterangan opsional..." class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-200">
              </div>
            </div>
          </div>

          <!-- TAB 2: SATUAN & MULTI-UOM (KONVERSI BERTINGKAT REAL INPUT) -->
          <div id="ftab-content-satuan" class="hidden space-y-4">
            <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
              <div class="flex justify-between items-center">
                <p class="text-xs font-bold text-amber-300">Konfigurasi Satuan Bertingkat (Multi-UOM iPOS 5):</p>
                <span class="text-[11px] text-slate-400">Kemasan Beli Utama (Dus) dipecah ke kemasan turunan (Renceng & Pcs)</span>
              </div>

              <!-- BARIS SATUAN 1: KEMASAN BELI UTAMA / INDUK TERBESAR (DUS / KARTON) -->
              <div class="p-3 bg-slate-900 border border-slate-800 rounded-xl space-y-2">
                <div class="flex items-center justify-between">
                  <span class="text-xs font-bold text-sky-400">Satuan 1 (Kemasan Beli Utama / Induk Terbesar - Misal: DUS / KARTON):</span>
                  <span class="text-[10px] bg-sky-950 text-sky-300 px-2 py-0.5 rounded font-bold">Satuan Utama (1)</span>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div>
                    <label class="text-slate-400 block mb-1 text-[11px]">Nama Satuan 1 (Kemasan Utama):</label>
                    <input type="text" list="datalist-master-satuan" id="inp-f-sat1-nama" value="DUS" placeholder="Pilih / ketik satuan (DUS, KARTON, PCS...)" class="w-full bg-slate-950 border border-slate-700 rounded p-1.5 font-bold text-white focus:border-sky-500">
                    <div id="quick-pills-sat1" class="flex flex-wrap gap-1 mt-1"></div>
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 text-[11px]">Rasio Pengali:</label>
                    <input type="number" id="inp-f-sat1-rasio" value="1" readonly class="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-slate-400 font-mono">
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 text-[11px]">Barcode Satuan Utama:</label>
                    <input type="text" id="inp-f-sat1-barcode" placeholder="Scan Barcode Kemasan Utama..." class="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-emerald-400 font-mono">
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 text-[11px]">HPP Pokok Beli Satuan 1 (Rp):</label>
                    <input type="number" id="inp-f-sat1-hpp" placeholder="Rp" oninput="autoHitungHppTurunan()" class="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-white font-bold">
                  </div>
                </div>
              </div>

              <!-- BARIS SATUAN 2: PECAHAN TURUNAN 1 (RENCENG / PACK) -->
              <div class="p-3 bg-slate-900 border border-slate-800 rounded-xl space-y-2">
                <div class="flex items-center justify-between">
                  <span class="text-xs font-bold text-amber-400">Satuan 2 (Pecahan Turunan Tingkat 1 - Misal: Renceng / Pack):</span>
                  <span class="text-[10px] bg-amber-950 text-amber-300 px-2 py-0.5 rounded font-bold">Pecahan Menengah</span>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div>
                    <label class="text-slate-400 block mb-1 text-[11px]">Nama Satuan 2 (Pecahan Menengah):</label>
                    <input type="text" list="datalist-master-satuan" id="inp-f-sat2-nama" placeholder="Pilih / ketik satuan (RENCENG, PACK...)" class="w-full bg-slate-950 border border-slate-700 rounded p-1.5 font-bold text-white focus:border-amber-500">
                    <div id="quick-pills-sat2" class="flex flex-wrap gap-1 mt-1"></div>
                    <datalist id="datalist-master-satuan"></datalist>
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 text-[11px]">Isi (1 Satuan Utama = Berapa Satuan 2):</label>
                    <input type="number" id="inp-f-sat2-rasio" value="12" placeholder="e.g. 12" oninput="autoHitungHppTurunan()" class="w-full bg-slate-950 border border-sky-500 rounded p-1.5 text-sky-300 font-bold font-mono">
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 text-[11px]">Barcode Satuan 2:</label>
                    <input type="text" id="inp-f-sat2-barcode" placeholder="Scan Barcode Kemasan Renceng..." class="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-emerald-400 font-mono">
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 text-[11px]">HPP Satuan 2 (Rp):</label>
                    <input type="number" id="inp-f-sat2-hpp" placeholder="Otomatis HPP Utama / Isi" class="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-white font-bold">
                  </div>
                </div>
              </div>

              <!-- BARIS SATUAN 3: PECAHAN TURUNAN 2 (ECERAN TERKECIL / PCS / SACHET) -->
              <div id="baris-satuan-3" class="hidden p-3 bg-slate-900 border border-purple-500/40 rounded-xl space-y-2">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-2">
                    <span class="text-xs font-bold text-purple-400">Satuan 3 (Pecahan Turunan Tingkat 2 - Eceran Terkecil / Pcs / Sachet):</span>
                    <span class="text-[10px] bg-purple-950 text-purple-300 border border-purple-800 px-2 py-0.5 rounded font-bold">Eceran Terkecil</span>
                  </div>
                  <button type="button" onclick="hapusSatuan3FormItem()" class="text-rose-400 hover:text-rose-300 text-xs flex items-center gap-1 font-bold cursor-pointer">
                    <span>✕</span> Hapus Satuan 3
                  </button>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div>
                    <label class="text-slate-400 block mb-1 text-[11px]">Nama Satuan 3 (Eceran Terkecil):</label>
                    <input type="text" list="datalist-master-satuan" id="inp-f-sat3-nama" placeholder="e.g. PCS / SACHET / BIJI" class="w-full bg-slate-950 border border-slate-700 rounded p-1.5 font-bold text-white focus:border-purple-500">
                    <div id="quick-pills-sat3" class="flex flex-wrap gap-1 mt-1"></div>
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 text-[11px]">Isi (1 Satuan Utama = Berapa Pcs):</label>
                    <input type="number" id="inp-f-sat3-rasio" value="120" placeholder="e.g. 120" oninput="autoHitungHppTurunan()" class="w-full bg-slate-950 border border-purple-500 rounded p-1.5 text-purple-300 font-bold font-mono">
                    <span class="text-[10px] text-slate-500 block mt-0.5">Misal: 1 Dus = 12 Renceng = 120 Pcs</span>
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 text-[11px]">Barcode Satuan 3:</label>
                    <input type="text" id="inp-f-sat3-barcode" placeholder="Scan Barcode Sachet/Pcs..." class="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-purple-300 font-mono">
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 text-[11px]">HPP Satuan 3 (Rp):</label>
                    <input type="number" id="inp-f-sat3-hpp" placeholder="Otomatis HPP Utama / Isi" class="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-white font-bold">
                  </div>
                </div>
              </div>

              <div class="pt-1 flex justify-between items-center text-[11px] text-slate-400">
                <p>💡 Saat disimpan, sistem otomatis mendaftarkan item untuk masing-masing satuan (Dus, Renceng, Pcs) di Master Data.</p>
                <button type="button" id="btn-tambah-satuan-3" onclick="tambahSatuan3FormItem()" class="text-sky-400 hover:text-sky-300 border border-slate-700 hover:border-sky-500 px-2.5 py-1 rounded flex items-center gap-1 font-bold transition cursor-pointer">
                  <span>➕</span> Tambah Satuan 3 (Pcs/Eceran)
                </button>
              </div>
            </div>
          </div>

          <!-- TAB 3: HARGA JUAL BERTINGKAT (REAL EDITABLE INPUTS) -->
          <div id="ftab-content-harga" class="hidden space-y-4">
            <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
              <div class="flex justify-between items-center">
                <p class="text-xs font-bold text-sky-300">Tingkatan Harga Jual Toko (Ketik & Sesuaikan Manual):</p>
                <span class="text-[11px] text-slate-400">Semua kolom harga dapat diubah sesuai kebijakan toko</span>
              </div>

              <div class="overflow-x-auto border border-slate-800 rounded-lg">
                <table class="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr class="bg-slate-900 text-slate-400 uppercase font-semibold border-b border-slate-800">
                      <th class="p-2.5">Level Penjualan</th>
                      <th class="p-2.5">Satuan Dikenakan</th>
                      <th class="p-2.5">Syarat Min. Order</th>
                      <th class="p-2.5">Harga Jual Satuan (Rp)</th>
                      <th class="p-2.5">Margin Laba</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-800 text-slate-300">
                    <!-- LEVEL 1: SATUAN 1 (KEMASAN BELI UTAMA / DUS) -->
                    <tr>
                      <td class="p-2.5 font-bold text-white" id="label-f-harga-1">1. Harga Jual Satuan 1 (Kemasan Beli Utama)</td>
                      <td class="p-2.5">
                        <span class="bg-sky-950 text-sky-300 px-2.5 py-1 rounded font-bold text-xs" id="badge-f-sat1">DUS</span>
                      </td>
                      <td class="p-2.5">
                        <input type="number" id="inp-f-min-1" value="1" min="1" class="w-16 bg-slate-900 border border-slate-700 rounded p-1 text-center font-bold text-white">
                      </td>
                      <td class="p-2.5">
                        <input type="number" id="inp-f-harga-1" value="126000" oninput="hitungMarginForm(1)" class="w-36 bg-slate-900 border border-emerald-500 rounded p-1 font-bold text-emerald-400">
                      </td>
                      <td class="p-2.5 font-bold text-sky-300" id="inp-f-margin-1">+5.0%</td>
                    </tr>
                    <!-- LEVEL 2: SATUAN 2 (PECAHAN TURUNAN 1 / RENCENG) -->
                    <tr>
                      <td class="p-2.5 font-bold text-white" id="label-f-harga-2">2. Harga Jual Satuan 2 (Pecahan Turunan 1)</td>
                      <td class="p-2.5">
                        <span class="bg-amber-950 text-amber-300 px-2.5 py-1 rounded font-bold text-xs" id="badge-f-sat2">RENCENG</span>
                      </td>
                      <td class="p-2.5">
                        <input type="number" id="inp-f-min-2" value="1" min="1" class="w-16 bg-slate-900 border border-amber-500 rounded p-1 text-center font-bold text-amber-300">
                      </td>
                      <td class="p-2.5">
                        <input type="number" id="inp-f-harga-2" value="13000" oninput="hitungMarginForm(2)" class="w-36 bg-slate-900 border border-emerald-500 rounded p-1 font-bold text-emerald-400">
                      </td>
                      <td class="p-2.5 font-bold text-sky-300" id="inp-f-margin-2">+30.0%</td>
                    </tr>
                    <!-- LEVEL 3: SATUAN 3 (PECAHAN TURUNAN 2 / PCS) -->
                    <tr id="row-f-harga-3" class="hidden">
                      <td class="p-2.5 font-bold text-white" id="label-f-harga-3">3. Harga Jual Satuan 3 (Eceran Terkecil)</td>
                      <td class="p-2.5">
                        <span class="bg-purple-950 text-purple-300 px-2.5 py-1 rounded font-bold text-xs" id="badge-f-sat3">PCS</span>
                      </td>
                      <td class="p-2.5">
                        <input type="number" id="inp-f-min-3" value="1" min="1" class="w-16 bg-slate-900 border border-purple-500 rounded p-1 text-center font-bold text-purple-300">
                      </td>
                      <td class="p-2.5">
                        <input type="number" id="inp-f-harga-3" value="1500" oninput="hitungMarginForm(3)" class="w-36 bg-slate-900 border border-emerald-500 rounded p-1 font-bold text-emerald-400">
                      </td>
                      <td class="p-2.5 font-bold text-sky-300" id="inp-f-margin-3">+50.0%</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- TAB 4: STOK & LIMIT REORDER -->
          <div id="ftab-content-stok" class="hidden space-y-4">
            <!-- PANDUAN STANDAR iPOS 5 -->
            <div class="bg-blue-950/30 border border-blue-800/40 rounded-xl p-3 text-xs flex items-center gap-2.5 text-slate-300">
              <span class="text-lg">💡</span>
              <span><strong>Standar iPOS 5:</strong> Nilai stok fisik barang tidak diedit secara bebas di Master Data, melainkan bertambah dari Transaksi Pembelian Supplier, berkurang dari Penjualan Kasir, atau dikonversi via Pemecahan Satuan & Saldo Awal di Menu Persediaan. Tab ini mengatur <strong>Batas Stok Minimum</strong> agar sistem otomatis memunculkan pesan peringatan saat barang menipis.</span>
            </div>

            <!-- BAGIAN 1: PENGATURAN BATAS STOK MINIMUM & MAKSIMUM (EDITABLE) -->
            <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
              <div class="flex justify-between items-center">
                <h4 class="text-xs font-bold text-amber-400 uppercase tracking-wider">1. Pengaturan Batas Stok Minimum (Reorder Point) & Maksimum:</h4>
                <span class="text-[11px] text-slate-400">Peringatan otomatis muncul jika stok ≤ batas minimum</span>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
                <div>
                  <label class="text-slate-300 font-bold block mb-1" id="label-f-min-sat1">Batas Min. Satuan 1 (DUS):</label>
                  <input type="number" id="inp-f-stok-min" value="2" min="0" oninput="updateStatusStokTab4()" class="w-full bg-slate-900 border border-sky-500 rounded-lg p-2 font-black text-sky-400 text-sm focus:border-sky-400 focus:outline-none">
                  <span class="text-[10px] text-slate-500 block mt-1">Peringatan order supplier jika Dus ≤ angka ini</span>
                </div>
                <div>
                  <label class="text-slate-300 font-bold block mb-1" id="label-f-min-sat2">Batas Min. Satuan 2 (RENCENG):</label>
                  <input type="number" id="inp-f-stok-min-sat2" value="5" min="0" oninput="updateStatusStokTab4()" class="w-full bg-slate-900 border border-amber-500 rounded-lg p-2 font-black text-amber-400 text-sm focus:border-amber-400 focus:outline-none">
                  <span class="text-[10px] text-slate-500 block mt-1">Peringatan pecah dus jika Renceng ≤ angka ini</span>
                </div>
                <div id="box-f-min-sat3" class="hidden">
                  <label class="text-slate-300 font-bold block mb-1" id="label-f-min-sat3">Batas Min. Satuan 3 (PCS):</label>
                  <input type="number" id="inp-f-stok-min-sat3" value="10" min="0" oninput="updateStatusStokTab4()" class="w-full bg-slate-900 border border-purple-500 rounded-lg p-2 font-black text-purple-400 text-sm focus:border-purple-400 focus:outline-none">
                  <span class="text-[10px] text-slate-500 block mt-1">Peringatan eceran jika Pcs ≤ angka ini</span>
                </div>
                <div>
                  <label class="text-slate-300 font-bold block mb-1">Batas Maks. Kapasitas Toko:</label>
                  <input type="number" id="inp-f-stok-max" value="50" min="0" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 font-black text-white text-sm focus:border-slate-500 focus:outline-none">
                  <span class="text-[10px] text-slate-500 block mt-1">Batas maksimum kapasitas rak penyimpanan</span>
                </div>
              </div>
            </div>

            <!-- BAGIAN 2: STATUS & SISA STOK FISIK SAAT INI (REAL-TIME READ-ONLY MONITOR) -->
            <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
              <div class="flex justify-between items-center">
                <h4 class="text-xs font-bold text-sky-400 uppercase tracking-wider">2. Pantau Sisa Stok Fisik Toko Saat Ini (Read-Only):</h4>
                <span class="text-[11px] text-slate-500 font-mono">Sumber: pos_tokorina2.sqlite</span>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                <!-- Card Stok Satuan 1 -->
                <div class="bg-slate-900 border border-slate-800 p-3.5 rounded-xl space-y-1.5">
                  <div class="flex justify-between items-center text-xs">
                    <span class="text-slate-400 font-bold" id="card-title-sat1">Kemasan Utama (DUS):</span>
                    <span id="badge-f-status-sat1" class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">✅ Stok Aman</span>
                  </div>
                  <div class="text-2xl font-black text-sky-400 font-mono" id="disp-f-real-stok-sat1">0 DUS</div>
                  <p class="text-[10px] text-slate-500">Batas Minimum: <strong id="disp-f-min-label-sat1" class="text-sky-300">2 DUS</strong></p>
                </div>

                <!-- Card Stok Satuan 2 -->
                <div class="bg-slate-900 border border-slate-800 p-3.5 rounded-xl space-y-1.5">
                  <div class="flex justify-between items-center text-xs">
                    <span class="text-slate-400 font-bold" id="card-title-sat2">Pecahan Turunan (RENCENG):</span>
                    <span id="badge-f-status-sat2" class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">✅ Stok Aman</span>
                  </div>
                  <div class="text-2xl font-black text-amber-400 font-mono" id="disp-f-real-stok-sat2">0 RENCENG</div>
                  <p class="text-[10px] text-slate-500">Batas Minimum: <strong id="disp-f-min-label-sat2" class="text-amber-300">5 RENCENG</strong></p>
                </div>

                <!-- Card Stok Satuan 3 -->
                <div id="card-box-sat3" class="hidden bg-slate-900 border border-slate-800 p-3.5 rounded-xl space-y-1.5">
                  <div class="flex justify-between items-center text-xs">
                    <span class="text-slate-400 font-bold" id="card-title-sat3">Eceran Terkecil (PCS):</span>
                    <span id="badge-f-status-sat3" class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">✅ Stok Aman</span>
                  </div>
                  <div class="text-2xl font-black text-purple-400 font-mono" id="disp-f-real-stok-sat3">0 PCS</div>
                  <p class="text-[10px] text-slate-500">Batas Minimum: <strong id="disp-f-min-label-sat3" class="text-purple-300">10 PCS</strong></p>
                </div>
              </div>
            </div>
          </div>

        </div>

        <!-- SUB-VIEWS 1.3: SATUAN & MULTI-UOM (iPOS 5 STANDARD) -->
        <div id="subview-master-satuan" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <!-- MODE 1: DAFTAR SATUAN & MULTI-UOM -->
          <div id="satuan-container-daftar" class="space-y-4">
            <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-xl">📐</span>
                  <h3 class="text-base font-bold text-white">Pengaturan Satuan & Tingkat Konversi Multi-UOM (iPOS 5)</h3>
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">MASTER DATA</span>
                </div>
                <p class="text-xs text-slate-400 mt-0.5">Daftar satuan unit barang yang terdaftar di toko: Pcs, Renceng, Pack, Dus, Karton, Bal.</p>
              </div>

              <!-- TOOLBAR AKSI SATUAN (TAMBAH, EDIT, DUPLIKASI, HAPUS - SESUAI IPOS 5) -->
              <div class="flex items-center gap-2 flex-wrap">
                <!-- 1. Tambah Satuan Baru -->
                <button type="button" onclick="tambahSatuanBaruAction()" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95" title="Tambah Satuan Baru (F2)">
                  <span>➕</span> Satuan Baru (F2)
                </button>
                
                <!-- 2. Edit Satuan Terpilih -->
                <button type="button" onclick="editSelectedSatuan()" id="btn-satuan-edit" class="bg-slate-800 hover:bg-slate-700 text-purple-300 hover:text-white border border-purple-500/30 font-bold text-xs px-3 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95" title="Edit satuan yang dipilih dari tabel">
                  <span>✏️</span> Edit Satuan
                </button>
                
                <!-- 3. Duplikasi Satuan Terpilih -->
                <button type="button" onclick="duplikatSelectedSatuan()" id="btn-satuan-dup" class="bg-slate-800 hover:bg-slate-700 text-amber-300 hover:text-white border border-amber-500/30 font-bold text-xs px-3 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95" title="Duplikasi satuan yang dipilih">
                  <span>📋</span> Duplikasi
                </button>
                
                <!-- 4. Hapus Satuan Terpilih -->
                <button type="button" onclick="hapusSelectedSatuan()" id="btn-satuan-del" class="bg-slate-800 hover:bg-rose-950/80 text-rose-400 hover:text-rose-200 border border-rose-500/30 font-bold text-xs px-3 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95" title="Hapus satuan yang dipilih">
                  <span>⛔</span> Hapus Satuan
                </button>
              </div>
            </div>

            <!-- PENCARIAN & FILTER SATUAN -->
            <div class="bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div class="flex items-center gap-2 flex-1 max-w-md">
                <span class="text-slate-400 font-bold">Cari Satuan:</span>
                <input type="text" id="cari-master-satuan" oninput="filterMasterSatuanTable()" placeholder="Ketik kode atau nama satuan (PCS, DUS, Karton...)..." class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white focus:border-sky-500 focus:outline-none">
              </div>
              <div class="flex items-center gap-2 text-slate-400">
                <span>Total: <strong class="text-sky-400" id="total-master-satuan-count">0 Satuan</strong> Terdaftar</span>
              </div>
            </div>

            <!-- TABEL SATUAN -->
            <div class="overflow-x-auto border border-slate-800 rounded-xl">
              <table class="w-full text-left text-xs border-collapse">
                <thead>
                  <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800">
                    <th class="p-3">Kode Satuan</th>
                    <th class="p-3">Nama Satuan</th>
                    <th class="p-3">Tingkat Hierarki</th>
                    <th class="p-3">Keterangan Standar</th>
                    <th class="p-3">Jumlah Item Menggunakan</th>
                    <th class="p-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody id="master-satuan-tbody" class="divide-y divide-slate-800 text-slate-300">
                  <!-- Diisi secara dinamis oleh JS -->
                </tbody>
              </table>
            </div>
          </div>

          <!-- MODE 2: FORMULIR INPUT / EDIT SATUAN -->
          <div id="satuan-container-form" class="hidden space-y-4">
            <div class="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 class="text-base font-bold text-white flex items-center gap-2" id="satuan-form-title">
                  <span>➕</span> Formulir Satuan & Multi-UOM Baru
                </h3>
                <p class="text-xs text-slate-400 mt-0.5">Definisikan kode satuan unit, tingkat hierarki kemasan, dan keterangan standar.</p>
              </div>
              <button onclick="toggleSatuanMode('daftar')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs px-3.5 py-2 rounded-xl border border-slate-700 flex items-center gap-1.5">
                <span>↩️</span> Kembali ke Daftar (ESC)
              </button>
            </div>

            <div class="bg-slate-950 p-5 rounded-xl border border-slate-800 space-y-4">
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label class="text-slate-400 block mb-1 font-semibold">Kode Satuan (UOM Code) <span class="text-rose-500">*</span>:</label>
                  <input type="text" id="inp-satuan-kode" placeholder="Contoh: PCS, DUS, RENCENG, PACK, BAL, BOTOL" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-mono font-bold uppercase focus:border-sky-500 focus:outline-none">
                  <span class="text-[10px] text-slate-500 block mt-0.5">Huruf kapital unik tanpa spasi (misal: DUS, PACK, BAL)</span>
                </div>
                <div>
                  <label class="text-slate-400 block mb-1 font-semibold">Nama Lengkap Satuan <span class="text-rose-500">*</span>:</label>
                  <input type="text" id="inp-satuan-nama" placeholder="Contoh: Dus / Karton Pabrik (Isi 40 Pcs)" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-bold focus:border-sky-500 focus:outline-none">
                  <span class="text-[10px] text-slate-500 block mt-0.5">Nama deskriptif untuk ditampilkan di nota kasir & katalog</span>
                </div>
                <div>
                  <label class="text-slate-400 block mb-1 font-semibold">Tingkat Hierarki Kemasan <span class="text-rose-500">*</span>:</label>
                  <select id="inp-satuan-hierarki" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-bold focus:border-sky-500 focus:outline-none">
                    <option value="Level 1 (Dasar)">Level 1 (Dasar / Eceran Terkecil)</option>
                    <option value="Level 1 (Ecer Toko)">Level 1 (Ecer Toko / Renceng / Pack)</option>
                    <option value="Level 2 (Grosir)" selected>Level 2 (Grosir / Dus / Karton)</option>
                    <option value="Level 3 (Distributor)">Level 3 (Distributor / Bal / Krat Besar)</option>
                  </select>
                  <span class="text-[10px] text-slate-500 block mt-0.5">Tingkatan hierarki konversi harga berjenjang</span>
                </div>
                <div>
                  <label class="text-slate-400 block mb-1 font-semibold">Estimasi Jumlah Item Pengguna:</label>
                  <input type="number" id="inp-satuan-count" value="0" min="0" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sky-400 font-mono font-bold focus:border-sky-500 focus:outline-none">
                  <span class="text-[10px] text-slate-500 block mt-0.5">Jumlah barang yang menggunakan satuan ini</span>
                </div>
                <div class="md:col-span-2">
                  <label class="text-slate-400 block mb-1 font-semibold">Keterangan Standar Satuan:</label>
                  <input type="text" id="inp-satuan-keterangan" placeholder="Contoh: Kemasan kardus bersegel dari distributor resmi" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:border-sky-500 focus:outline-none">
                </div>
              </div>
            </div>

            <!-- FOOTER TOMBOL SIMPAN / BATAL -->
            <div class="flex items-center justify-between bg-slate-950 p-4 rounded-xl border border-slate-800">
              <span class="text-xs text-slate-400">
                💡 Satuan baru akan langsung tersimpan dan dapat digunakan pada Item Produk Toko.
              </span>
              <div class="flex items-center gap-2">
                <button onclick="toggleSatuanMode('daftar')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs px-4 py-2.5 rounded-lg border border-slate-700">
                  Batal (ESC)
                </button>
                <button onclick="simpanSatuanBaruAction()" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-5 py-2.5 rounded-lg shadow-lg flex items-center gap-1.5 transition transform hover:scale-[1.02]">
                  <span>💾</span> Simpan Satuan (F8)
                </button>
              </div>
            </div>
          </div>
        </div>

                <div id="subview-master-pelanggan" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <!-- MODE 1: DAFTAR DATA PELANGGAN -->
          <div id="pelanggan-container-daftar" class="space-y-4">
            <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-xl">👥</span>
                  <h3 class="text-base font-bold text-white">Data Pelanggan Toko & Warung Langganan (iPOS 5 Standard)</h3>
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">MASTER DATA</span>
                </div>
                <p class="text-xs text-slate-400 mt-0.5">Daftar pelanggan tetap, warung binaan grosir, plafon hutang piutang, dan batas tempo pembayaran kredit.</p>
              </div>
              <!-- TOOLBAR AKSI PELANGGAN (TAMBAH, EDIT, DUPLIKASI, HAPUS - SESUAI IPOS 5) -->
              <div class="flex items-center gap-2 flex-wrap">
                <!-- 1. Tambah Pelanggan Baru -->
                <button type="button" onclick="tambahPelangganBaruAction()" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95" title="Tambah pelanggan baru (F2)">
                  <span>➕</span> Pelanggan Baru (F2)
                </button>
                
                <!-- 2. Edit Pelanggan Terpilih -->
                <button type="button" onclick="editSelectedPelanggan()" id="btn-pelanggan-edit" class="bg-slate-800 hover:bg-slate-700 text-purple-300 hover:text-white border border-purple-500/30 font-bold text-xs px-3 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95" title="Edit pelanggan yang dipilih dari tabel">
                  <span>✏️</span> Edit Pelanggan
                </button>
                
                <!-- 3. Duplikasi Pelanggan Terpilih -->
                <button type="button" onclick="duplikatSelectedPelanggan()" id="btn-pelanggan-dup" class="bg-slate-800 hover:bg-slate-700 text-amber-300 hover:text-white border border-amber-500/30 font-bold text-xs px-3 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95" title="Duplikasi pelanggan yang dipilih">
                  <span>📑</span> Duplikasi
                </button>
                
                <!-- 4. Hapus Pelanggan Terpilih -->
                <button type="button" onclick="hapusSelectedPelanggan()" id="btn-pelanggan-del" class="bg-slate-800 hover:bg-rose-950/80 text-rose-400 hover:text-rose-200 border border-rose-500/30 font-bold text-xs px-3 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95" title="Hapus pelanggan yang dipilih">
                  <span>⛔</span> Hapus Pelanggan
                </button>
              </div>
            </div>

            <!-- PENCARIAN & FILTER DAFTAR PELANGGAN -->
            <div class="bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div class="flex items-center gap-2 flex-1 max-w-md">
                <span class="text-slate-400 font-bold whitespace-nowrap">Cari Pelanggan:</span>
                <input type="text" id="cari-master-pelanggan" oninput="filterMasterPelangganTable(this.value)" placeholder="Ketik nama pelanggan, toko, alamat, atau no WA..." class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none">
              </div>
              <div class="flex items-center gap-2 text-slate-400">
                <span>Total: <strong class="text-white" id="count-master-pelanggan">0 Pelanggan Terdaftar</strong></span>
              </div>
            </div>

            <!-- TABEL DAFTAR PELANGGAN iPOS 5 -->
            <div class="overflow-x-auto border border-slate-800 rounded-xl">
              <table class="w-full text-left text-xs border-collapse">
                <thead>
                  <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800 text-[11px]">
                    <th class="p-3">Kode Pelanggan</th>
                    <th class="p-3">Nama Pelanggan / Toko</th>
                    <th class="p-3">Tipe / Kelompok</th>
                    <th class="p-3">Alamat</th>
                    <th class="p-3">No. Telepon / WA</th>
                    <th class="p-3">Plafon Piutang</th>
                    <th class="p-3">Saldo Piutang Berjalan</th>
                    <th class="p-3">Status</th>
                    <th class="p-3 text-center w-20">Aksi</th>
                  </tr>
                </thead>
                <tbody id="master-pelanggan-tbody" class="divide-y divide-slate-800 text-slate-300">
                  <tr id="row-empty-master-pelanggan">
                    <td colspan="9" class="p-12 text-center text-slate-400">
                      <div class="flex flex-col items-center justify-center gap-2">
                        <span class="text-3xl text-slate-600">👥</span>
                        <span class="text-base text-slate-300 font-bold">Belum Ada Data Pelanggan (Database Kosong)</span>
                        <span class="text-xs text-slate-500">Database saat ini kosong. Klik "+ Tambah Pelanggan" untuk mendaftarkan pelanggan baru.</span>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- MODE 2: FORMULIR INPUT PELANGGAN BARU (iPOS 5 STANDARD) -->
          <div id="pelanggan-container-form" class="hidden space-y-4">
            <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-xl">📝</span>
                  <h3 class="text-base font-bold text-white" id="pelanggan-form-title">Formulir Data Pelanggan Baru (iPOS 5 Standard)</h3>
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">ENTRI MASTER DATA</span>
                </div>
                <p class="text-xs text-slate-400 mt-0.5">Input identitas toko pelanggan, kontak WA, plafon batas limit piutang, dan syarat jatuh tempo kredit nota.</p>
              </div>
              <div class="flex items-center gap-2">
                <button onclick="togglePelangganMode('daftar')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs px-3.5 py-2 rounded-lg border border-slate-700 flex items-center gap-1.5 shadow">
                  <span>📋</span> Kembali ke Daftar Pelanggan
                </button>
              </div>
            </div>

            <!-- FORM GRID 2 SEKSI: PROFIL & ATURAN PIUTANG -->
            <div class="space-y-4 text-xs">
              <!-- Seksi 1: Profil & Identitas Kontak -->
              <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                <h4 class="font-bold text-sky-400 border-b border-slate-800 pb-2 flex items-center gap-1.5">
                  <span>🏢</span> 1. Profil Pelanggan & Kontak Warung
                </h4>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label class="text-slate-400 block mb-1 font-semibold">Kode Pelanggan:</label>
                    <div class="flex items-center gap-2">
                      <input type="text" id="inp-cust-kode" value="CUST-0003" readonly class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 font-mono font-bold text-sky-400">
                      <span class="px-2 py-1 bg-slate-800 text-slate-400 border border-slate-700 rounded text-[10px] font-bold">AUTO</span>
                    </div>
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 font-semibold">Nama Pelanggan / Toko <span class="text-rose-400">*</span>:</label>
                    <input type="text" id="inp-cust-nama" placeholder="Contoh: Toko Barokah Jaya / Warung Bu Siti" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold focus:border-sky-500 focus:outline-none">
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 font-semibold">Kelompok / Tipe:</label>
                    <select id="inp-cust-tipe" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold focus:border-sky-500 focus:outline-none">
                      <option value="Grosir Warung" selected>Grosir Warung (Langganan Toko)</option>
                      <option value="Langganan Tempo">Langganan Tempo (Bon Mingguan)</option>
                      <option value="Eceran Umum">Eceran Umum (Konsumen Langsung)</option>
                      <option value="Resto / Katering">Resto / Katering / UMKM</option>
                    </select>
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 font-semibold">Nama Kontak Person (PIC):</label>
                    <input type="text" id="inp-cust-pic" placeholder="Nama Pemilik / Pengelola Warung" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white focus:border-sky-500 focus:outline-none">
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 font-semibold">No. Telepon / WhatsApp:</label>
                    <input type="text" id="inp-cust-telp" placeholder="Contoh: 0812-3456-7890" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-mono focus:border-sky-500 focus:outline-none">
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 font-semibold">Wilayah / Kota:</label>
                    <input type="text" id="inp-cust-kota" value="Jakarta Barat" placeholder="Wilayah pengiriman barang" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white focus:border-sky-500 focus:outline-none">
                  </div>
                  <div class="md:col-span-3">
                    <label class="text-slate-400 block mb-1 font-semibold">Alamat Lengkap Toko / Pengiriman:</label>
                    <input type="text" id="inp-cust-alamat" placeholder="Jalan, Nomor Toko, RT/RW, Patokan lokasi..." class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white focus:border-sky-500 focus:outline-none">
                  </div>
                </div>
              </div>

              <!-- Seksi 2: Aturan Plafon Piutang, Tempo & Pajak (Khas iPOS 5) -->
              <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                <h4 class="font-bold text-amber-400 border-b border-slate-800 pb-2 flex items-center gap-1.5">
                  <span>💳</span> 2. Aturan Plafon Piutang & Jatuh Tempo Kredit (Standar iPOS 5)
                </h4>
                <div class="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div>
                    <label class="text-slate-400 block mb-1 font-semibold">Plafon / Limit Piutang (Rp):</label>
                    <input type="number" id="inp-cust-plafon" value="5000000" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold focus:border-sky-500 focus:outline-none">
                    <span class="text-[10px] text-slate-500 block mt-0.5">Isi 0 jika tanpa batasan limit</span>
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 font-semibold">Limit Hari Piutang (Hari):</label>
                    <input type="number" id="inp-cust-limit-hari" value="30" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold focus:border-sky-500 focus:outline-none">
                    <span class="text-[10px] text-slate-500 block mt-0.5">Batas hari jika ada nota belum lunas</span>
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 font-semibold">Jatuh Tempo Nota (Hari):</label>
                    <input type="number" id="inp-cust-tempo" value="14" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold focus:border-sky-500 focus:outline-none">
                    <span class="text-[10px] text-slate-500 block mt-0.5">Default tempo kredit per faktur</span>
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 font-semibold">Maks. Kredit per Nota (Rp):</label>
                    <input type="number" id="inp-cust-maks-nota" value="2500000" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold focus:border-sky-500 focus:outline-none">
                    <span class="text-[10px] text-slate-500 block mt-0.5">Limit bon sekali belanja</span>
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 font-semibold">Menggunakan Pajak:</label>
                    <select id="inp-cust-pajak" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white focus:border-sky-500 focus:outline-none">
                      <option value="Non" selected>Non (Tanpa Pajak / UMKM)</option>
                      <option value="Include">Include Pajak (Sudah Termasuk)</option>
                      <option value="Exclude">Exclude Pajak (Pajak Ditambahkan)</option>
                    </select>
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 font-semibold">Status Pelanggan:</label>
                    <select id="inp-cust-status" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-emerald-400 font-bold focus:border-sky-500 focus:outline-none">
                      <option value="Aktif" selected>Aktif (Bisa Transaksi)</option>
                      <option value="Nonaktif">Nonaktif / Diblokir</option>
                    </select>
                  </div>
                  <div class="md:col-span-2">
                    <label class="text-slate-400 block mb-1 font-semibold">Catatan / Keterangan Toko:</label>
                    <input type="text" id="inp-cust-catatan" placeholder="Catatan preferensi langganan..." class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white focus:border-sky-500 focus:outline-none">
                  </div>
                </div>
              </div>
            </div>

            <!-- FOOTER TOMBOL SIMPAN / BATAL -->
            <div class="flex items-center justify-between bg-slate-950 p-4 rounded-xl border border-slate-800">
              <span class="text-xs text-slate-400">
                💡 Data pelanggan baru akan langsung tersinkronisasi ke Layar Kasir, HP Pencatat, dan Pembayaran Piutang.
              </span>
              <div class="flex items-center gap-2">
                <button onclick="togglePelangganMode('daftar')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs px-4 py-2.5 rounded-lg border border-slate-700">
                  Batal (ESC)
                </button>
                <button onclick="simpanPelangganBaru()" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-5 py-2.5 rounded-lg shadow-lg flex items-center gap-1.5 transition transform hover:scale-[1.02]">
                  <span>💾</span> Simpan Pelanggan (F8)
                </button>
              </div>
            </div>
          </div>
        </div>


        <div id="subview-master-supplier" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <!-- MODE 1: DAFTAR DATA SUPPLIER -->
          <div id="supplier-container-daftar" class="space-y-4">
            <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-xl">🏭</span>
                  <h3 class="text-base font-bold text-white">Data Supplier & Distributor Resmi (iPOS 5 Standard)</h3>
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">MASTER DATA</span>
                </div>
                <p class="text-xs text-slate-400 mt-0.5">Daftar distributor penyalur barang toko, kontak sales/pengiriman, saldo hutang tempo toko, dan nomor rekening pembayaran.</p>
              </div>
              <!-- TOOLBAR AKSI SUPPLIER (TAMBAH, EDIT, DUPLIKASI, HAPUS - SESUAI IPOS 5) -->
              <div class="flex items-center gap-2 flex-wrap">
                <!-- 1. Tambah Supplier Baru -->
                <button type="button" onclick="tambahSupplierBaruAction()" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95" title="Tambah supplier baru (F2)">
                  <span>➕</span> Supplier Baru (F2)
                </button>
                
                <!-- 2. Edit Supplier Terpilih -->
                <button type="button" onclick="editSelectedSupplier()" id="btn-supplier-edit" class="bg-slate-800 hover:bg-slate-700 text-purple-300 hover:text-white border border-purple-500/30 font-bold text-xs px-3 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95" title="Edit supplier yang dipilih dari tabel">
                  <span>✏️</span> Edit Supplier
                </button>
                
                <!-- 3. Duplikasi Supplier Terpilih -->
                <button type="button" onclick="duplikatSelectedSupplier()" id="btn-supplier-dup" class="bg-slate-800 hover:bg-slate-700 text-amber-300 hover:text-white border border-amber-500/30 font-bold text-xs px-3 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95" title="Duplikasi supplier yang dipilih">
                  <span>📑</span> Duplikasi
                </button>
                
                <!-- 4. Hapus Supplier Terpilih -->
                <button type="button" onclick="hapusSelectedSupplier()" id="btn-supplier-del" class="bg-slate-800 hover:bg-rose-950/80 text-rose-400 hover:text-rose-200 border border-rose-500/30 font-bold text-xs px-3 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95" title="Hapus supplier yang dipilih">
                  <span>⛔</span> Hapus Supplier
                </button>
              </div>
            </div>

            <!-- PENCARIAN & FILTER DAFTAR SUPPLIER -->
            <div class="bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div class="flex items-center gap-2 flex-1 max-w-md">
                <span class="text-slate-400 font-bold whitespace-nowrap">Cari Supplier:</span>
                <input type="text" id="cari-master-supplier" oninput="filterMasterSupplierTable(this.value)" placeholder="Ketik nama distributor, kategori produk, atau kontak sales..." class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none">
              </div>
              <div class="flex items-center gap-2 text-slate-400">
                <span>Total: <strong class="text-white" id="count-master-supplier">0 Distributor Terdaftar</strong></span>
              </div>
            </div>

            <!-- TABEL DAFTAR SUPPLIER iPOS 5 -->
            <div class="overflow-x-auto border border-slate-800 rounded-xl">
              <table class="w-full text-left text-xs border-collapse">
                <thead>
                  <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800 text-[11px]">
                    <th class="p-3">Kode Supplier</th>
                    <th class="p-3">Nama Perusahaan Distributor</th>
                    <th class="p-3">Kategori Produk</th>
                    <th class="p-3">Kontak Salesman / WA</th>
                    <th class="p-3">Termin Tempo</th>
                    <th class="p-3">Saldo Hutang Toko</th>
                    <th class="p-3">Status</th>
                    <th class="p-3 text-center w-20">Aksi</th>
                  </tr>
                </thead>
                <tbody id="master-supplier-tbody" class="divide-y divide-slate-800 text-slate-300">
                  <tr id="row-empty-master-supplier">
                    <td colspan="8" class="p-12 text-center text-slate-400">
                      <div class="flex flex-col items-center justify-center gap-2">
                        <span class="text-3xl text-slate-600">🏭</span>
                        <span class="text-base text-slate-300 font-bold">Belum Ada Data Supplier / Distributor (Database Kosong)</span>
                        <span class="text-xs text-slate-500">Database saat ini kosong. Klik "+ Tambah Supplier" untuk mendaftarkan distributor baru.</span>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- MODE 2: FORMULIR INPUT SUPPLIER BARU (iPOS 5 STANDARD) -->
          <div id="supplier-container-form" class="hidden space-y-4">
            <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-xl">📝</span>
                  <h3 class="text-base font-bold text-white" id="supplier-form-title">Formulir Data Supplier / Distributor Baru (iPOS 5 Standard)</h3>
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">ENTRI MASTER DATA</span>
                </div>
                <p class="text-xs text-slate-400 mt-0.5">Pendaftaran distributor rekanan toko, kontak sales representative, termin pembayaran hutang, dan rekening transfer.</p>
              </div>
              <div class="flex items-center gap-2">
                <button onclick="toggleSupplierMode('daftar')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs px-3.5 py-2 rounded-lg border border-slate-700 flex items-center gap-1.5 shadow">
                  <span>📋</span> Kembali ke Daftar Supplier
                </button>
              </div>
            </div>

            <!-- FORM GRID 2 SEKSI: PROFIL & ATURAN PEMBELIAN -->
            <div class="space-y-4 text-xs">
              <!-- Seksi 1: Profil Distributor & Kontak Sales -->
              <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                <h4 class="font-bold text-sky-400 border-b border-slate-800 pb-2 flex items-center gap-1.5">
                  <span>🏭</span> 1. Profil Perusahaan Distributor & Kontak Sales
                </h4>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label class="text-slate-400 block mb-1 font-semibold">Kode Supplier:</label>
                    <div class="flex items-center gap-2">
                      <input type="text" id="inp-supp-kode" value="SUP-0003" readonly class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 font-mono font-bold text-sky-400">
                      <span class="px-2 py-1 bg-slate-800 text-slate-400 border border-slate-700 rounded text-[10px] font-bold">AUTO</span>
                    </div>
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 font-semibold">Nama Distributor / Supplier <span class="text-rose-400">*</span>:</label>
                    <input type="text" id="inp-supp-nama" placeholder="Contoh: PT Mayora Indah / CV Sinar Pangan" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold focus:border-sky-500 focus:outline-none">
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 font-semibold">Kategori Komoditas Produk:</label>
                    <input type="text" id="inp-supp-kategori" placeholder="Contoh: Biskuit, Kopi, Sembako, Sabun..." class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-semibold focus:border-sky-500 focus:outline-none">
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 font-semibold">Nama Kontak Salesman (Sales):</label>
                    <input type="text" id="inp-supp-sales" placeholder="Nama sales representative / order" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white focus:border-sky-500 focus:outline-none">
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 font-semibold">No. Telepon / WhatsApp Sales:</label>
                    <input type="text" id="inp-supp-telp" placeholder="Contoh: 0812-3344-5566" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-mono focus:border-sky-500 focus:outline-none">
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 font-semibold">Kota / Wilayah Depo:</label>
                    <input type="text" id="inp-supp-kota" value="Jakarta Barat" placeholder="Area kantor/gudang cabang" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white focus:border-sky-500 focus:outline-none">
                  </div>
                  <div class="md:col-span-3">
                    <label class="text-slate-400 block mb-1 font-semibold">Alamat Kantor / Depo Pengiriman:</label>
                    <input type="text" id="inp-supp-alamat" placeholder="Alamat lengkap depo distributor..." class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white focus:border-sky-500 focus:outline-none">
                  </div>
                </div>
              </div>

              <!-- Seksi 2: Aturan Pembelian, Tempo & Rekening Bank (Khas iPOS 5) -->
              <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                <h4 class="font-bold text-amber-400 border-b border-slate-800 pb-2 flex items-center gap-1.5">
                  <span>💰</span> 2. Aturan Pembelian, Termin Tempo & Rekening Bank (Standar iPOS 5)
                </h4>
                <div class="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div>
                    <label class="text-slate-400 block mb-1 font-semibold">Termin Jatuh Tempo (Hari):</label>
                    <input type="number" id="inp-supp-tempo" value="14" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold focus:border-sky-500 focus:outline-none">
                    <span class="text-[10px] text-slate-500 block mt-0.5">Default tempo faktur beli kredit</span>
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 font-semibold">No. Rekening Bank Transfer:</label>
                    <input type="text" id="inp-supp-rek" placeholder="Contoh: BCA 880-1234-567 a.n PT..." class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-mono focus:border-sky-500 focus:outline-none">
                    <span class="text-[10px] text-slate-500 block mt-0.5">Untuk transfer pelunasan hutang</span>
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 font-semibold">Sistem Pajak Pembelian:</label>
                    <select id="inp-supp-pajak" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white focus:border-sky-500 focus:outline-none">
                      <option value="Non" selected>Non-Pajak (Standar Toko)</option>
                      <option value="Include">Include PPN (Harga Sudah Pajak)</option>
                      <option value="Exclude">Exclude PPN (PPN Ditambahkan)</option>
                    </select>
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 font-semibold">Saldo Awal Hutang (Rp):</label>
                    <input type="number" id="inp-supp-saldo-awal" value="0" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold focus:border-sky-500 focus:outline-none">
                    <span class="text-[10px] text-slate-500 block mt-0.5">Isi jika ada hutang lama belum lunas</span>
                  </div>
                  <div>
                    <label class="text-slate-400 block mb-1 font-semibold">Status Supplier:</label>
                    <select id="inp-supp-status" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-emerald-400 font-bold focus:border-sky-500 focus:outline-none">
                      <option value="Aktif" selected>Aktif (Distributor Resmi)</option>
                      <option value="Nonaktif">Nonaktif / Tidak Digunakan</option>
                    </select>
                  </div>
                  <div class="md:col-span-3">
                    <label class="text-slate-400 block mb-1 font-semibold">Catatan / Jadwal Kunjungan Salesman:</label>
                    <input type="text" id="inp-supp-catatan" placeholder="Contoh: Sales kunjungan order tiap Senin, pengiriman dropping barang tiap Rabu..." class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white focus:border-sky-500 focus:outline-none">
                  </div>
                </div>
              </div>
            </div>

            <!-- FOOTER TOMBOL SIMPAN / BATAL -->
            <div class="flex items-center justify-between bg-slate-950 p-4 rounded-xl border border-slate-800">
              <span class="text-xs text-slate-400">
                💡 Data supplier baru akan langsung tersedia di Formulir Faktur Pembelian dan Pembayaran Hutang Usaha.
              </span>
              <div class="flex items-center gap-2">
                <button onclick="toggleSupplierMode('daftar')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs px-4 py-2.5 rounded-lg border border-slate-700">
                  Batal (ESC)
                </button>
                <button onclick="simpanSupplierBaru()" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-5 py-2.5 rounded-lg shadow-lg flex items-center gap-1.5 transition transform hover:scale-[1.02]">
                  <span>💾</span> Simpan Supplier (F8)
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- SUB-VIEWS 1.6: DATA GUDANG & LOKASI RAK (iPOS 5 STANDARD) -->
        <div id="subview-master-gudang" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <!-- MODE 1: DAFTAR GUDANG & LOKASI RAK -->
          <div id="gudang-container-daftar" class="space-y-4">
            <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-xl">🏪</span>
                  <h3 class="text-base font-bold text-white">Data Gudang & Lokasi Rak Penyimpanan (iPOS 5)</h3>
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">MASTER DATA</span>
                </div>
                <p class="text-xs text-slate-400 mt-0.5">Daftar lokasi fisik penyimpanan stok toko: Gudang Utama, Etalase Depan, Rak Kategori, dan Rak Display.</p>
              </div>
              <div class="flex items-center gap-2 flex-wrap">
                <button type="button" onclick="tambahGudangBaruAction()" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition transform active:scale-95">
                  <span>➕</span> Tambah Gudang / Rak (F2)
                </button>
                <button type="button" onclick="editSelectedGudang()" id="btn-gudang-edit" class="bg-slate-800 hover:bg-slate-700 text-purple-300 hover:text-white border border-purple-500/30 font-bold text-xs px-3 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition">
                  <span>✏️</span> Edit
                </button>
                <button type="button" onclick="hapusSelectedGudang()" id="btn-gudang-del" class="bg-slate-800 hover:bg-slate-700 text-rose-300 hover:text-white border border-rose-500/30 font-bold text-xs px-3 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition">
                  <span>🗑️</span> Hapus
                </button>
              </div>
            </div>

            <!-- TABEL DAFTAR GUDANG -->
            <div class="overflow-x-auto border border-slate-800 rounded-xl">
              <table class="w-full text-left text-xs border-collapse">
                <thead>
                  <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800">
                    <th class="p-3 w-12 text-center">No</th>
                    <th class="p-3">Kode Lokasi</th>
                    <th class="p-3">Nama Gudang / Rak</th>
                    <th class="p-3">Area / Alamat</th>
                    <th class="p-3">Keterangan</th>
                    <th class="p-3 text-center">Status Default</th>
                    <th class="p-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody id="master-gudang-tbody" class="divide-y divide-slate-800 text-slate-300">
                  <!-- Diisi via loadMasterWarehouses() -->
                </tbody>
              </table>
            </div>
          </div>

          <!-- MODE 2: FORMULIR INPUT GUDANG / LOKASI BARU -->
          <div id="gudang-container-form" class="hidden space-y-4">
            <div class="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-xl">🏪</span>
                  <h3 class="text-base font-bold text-white" id="gudang-form-title">Formulir Gudang / Lokasi Baru (iPOS 5)</h3>
                </div>
                <p class="text-xs text-slate-400 mt-0.5">Tambah atau edit lokasi rak / gudang untuk pengelompokan penempatan barang dagangan.</p>
              </div>
              <button onclick="toggleGudangMode('daftar')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs px-3 py-1.5 rounded-lg border border-slate-700">
                Kembali ke Daftar (ESC)
              </button>
            </div>

            <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div>
                <label class="text-slate-400 block mb-1 font-semibold">Kode Gudang / Rak:</label>
                <input type="text" id="inp-wh-code" placeholder="Contoh: GD-02 / RAK-C" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-mono font-bold focus:border-sky-500 focus:outline-none">
              </div>
              <div>
                <label class="text-slate-400 block mb-1 font-semibold">Nama Gudang / Rak <span class="text-rose-400">*</span>:</label>
                <input type="text" id="inp-wh-name" placeholder="Contoh: Rak C (Bumbu & Mie Instan)" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold focus:border-sky-500 focus:outline-none">
              </div>
              <div>
                <label class="text-slate-400 block mb-1 font-semibold">Area / Posisi Toko:</label>
                <input type="text" id="inp-wh-address" placeholder="Contoh: Lorong Tengah Depan Kasir" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white focus:border-sky-500 focus:outline-none">
              </div>
              <div class="md:col-span-2">
                <label class="text-slate-400 block mb-1 font-semibold">Keterangan Tambahan:</label>
                <input type="text" id="inp-wh-desc" placeholder="Keterangan opsional kapasitas atau fungsi..." class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white focus:border-sky-500 focus:outline-none">
              </div>
              <div class="flex items-center gap-2 pt-6">
                <label class="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input type="checkbox" id="inp-wh-default" class="w-4 h-4 text-sky-600 rounded bg-slate-900 border-slate-700">
                  <span>Jadikan Gudang / Lokasi Utama (Default)</span>
                </label>
              </div>
            </div>

            <div class="flex items-center justify-end gap-2 bg-slate-950 p-3 rounded-xl border border-slate-800">
              <button onclick="toggleGudangMode('daftar')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs px-4 py-2 rounded-lg">
                Batal
              </button>
              <button onclick="simpanGudangAction()" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-5 py-2 rounded-lg shadow font-bold">
                💾 Simpan Gudang / Rak (F8)
              </button>
            </div>
          </div>
        </div>

  </section>


      <!-- ======================================================== -->
`;
}
