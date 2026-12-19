export function renderDashboardTab() {
  return `
<!-- TAB 5: DASHBOARD LABA RUGI TIME SERIES                   -->
      <!-- ======================================================== -->
      <section id="content-tab-dashboard" class="hidden space-y-4">
        <div id="subview-dash-overview" class="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h3 class="text-base font-bold text-white flex items-center gap-2">
                <span>📈</span> Dashboard Performa Laba Rugi (Time Series Offline)
              </h3>
              <p class="text-xs text-slate-400">Analisis tren penjualan, modal HPP, dan laba bersih riil toko 100% otomatis dari data SQLite.</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <div class="flex items-center gap-1.5 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800 text-xs">
                <span class="text-slate-400 font-semibold">📅</span>
                <input type="date" id="dash-flt-tgl-mulai" onchange="setDashboardLabaCustomDate()" class="bg-slate-900 border border-slate-700 rounded px-2 py-0.5 text-white text-xs focus:border-sky-500 outline-none" title="Dari Tanggal">
                <span class="text-slate-500">s/d</span>
                <input type="date" id="dash-flt-tgl-selesai" onchange="setDashboardLabaCustomDate()" class="bg-slate-900 border border-slate-700 rounded px-2 py-0.5 text-white text-xs focus:border-sky-500 outline-none" title="Sampai Tanggal">
                <button type="button" onclick="setDashboardLabaCustomDate()" class="bg-sky-600 hover:bg-sky-500 text-white font-bold px-2.5 py-0.5 rounded cursor-pointer">🔍</button>
              </div>
              <div class="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs">
                <button type="button" id="dash-flt-today" onclick="setDashboardLabaFilter('today')" class="px-2.5 py-1 rounded font-bold text-slate-400 hover:text-white cursor-pointer">Hari Ini</button>
                <button type="button" id="dash-flt-7d" onclick="setDashboardLabaFilter('7d')" class="px-2.5 py-1 rounded font-bold text-slate-400 hover:text-white cursor-pointer">7 Hari</button>
                <button type="button" id="dash-flt-month" onclick="setDashboardLabaFilter('month')" class="px-2.5 py-1 rounded font-bold text-slate-400 hover:text-white cursor-pointer">Bulan Ini</button>
                <button type="button" id="dash-flt-all" onclick="setDashboardLabaFilter('all')" class="px-2.5 py-1 rounded font-bold bg-sky-600 text-white cursor-pointer">Semua</button>
              </div>
            </div>
          </div>

          <!-- KARTU METRIK UTAMA DINAMIS -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div class="bg-slate-950 border border-slate-800 p-4 rounded-xl">
              <p class="text-xs text-slate-400">Total Omzet Penjualan:</p>
              <h4 id="dash-omzet-val" class="text-xl font-black text-white mt-1">Rp 0</h4>
              <p id="dash-omzet-count" class="text-[11px] text-emerald-400 mt-1">0 Transaksi Berhasil</p>
            </div>
            <div class="bg-slate-950 border border-slate-800 p-4 rounded-xl">
              <p class="text-xs text-slate-400">Harga Pokok Penjualan (HPP):</p>
              <h4 id="dash-hpp-val" class="text-xl font-black text-slate-300 mt-1">Rp 0</h4>
              <p id="dash-hpp-pct" class="text-[11px] text-slate-500 mt-1">0% dari total omzet</p>
            </div>
            <div class="bg-slate-950 border border-rose-500/30 p-4 rounded-xl flex flex-col justify-between">
              <div class="flex items-start justify-between gap-2">
                <p class="text-xs text-rose-300 font-semibold">Biaya Operasional Toko:</p>
                <button type="button" onclick="bukaCatatBiayaOperasional()" class="px-2 py-0.5 rounded-md bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-[10px] font-bold transition cursor-pointer shrink-0">➕ Catat Biaya</button>
              </div>
              <h4 id="dash-beban-val" class="text-xl font-black text-rose-400 mt-1">Rp 0</h4>
              <p id="dash-beban-meta" class="text-[11px] text-slate-400 mt-1">0 Catatan • 0% dari omzet</p>
            </div>
            <div id="dash-laba-card" class="bg-slate-950 border border-emerald-500/30 p-4 rounded-xl">
              <p id="dash-laba-label" class="text-xs text-emerald-400 font-bold">Laba Bersih Riil Toko:</p>
              <h4 id="dash-laba-val" class="text-xl font-black text-emerald-400 mt-1">Rp 0</h4>
              <p id="dash-laba-pct" class="text-[11px] text-emerald-300 mt-1">Margin: 0% (Net Profit)</p>
            </div>
          </div>

          <!-- DIAGRAM VISUAL TIME SERIES DINAMIS -->
          <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
            <div class="flex flex-wrap justify-between items-center gap-2 text-xs">
              <span class="font-bold text-white">Tren Omzet Penjualan, Biaya Operasional &amp; Laba Bersih:</span>
              <div class="flex flex-wrap items-center gap-3">
                <span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded bg-sky-400"></span> Omzet</span>
                <span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded bg-rose-400"></span> Biaya Ops</span>
                <span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded bg-emerald-400"></span> Laba Bersih</span>
              </div>
            </div>

            <!-- CONTAINER GRAFIK TIME SERIES DINAMIS -->
            <div id="dash-chart-container" class="min-h-[260px] w-full pt-2 text-slate-500 text-xs">
              Belum ada aktivitas transaksi (Database Kosong). Transaksi baru kasir akan otomatis membentuk grafik time-series.
            </div>
          </div>
        </div>

        <!-- SUB-VIEW 5.1B: BIAYA OPERASIONAL HARIAN -->
        <div id="subview-dash-beban" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h3 class="text-base font-bold text-white flex items-center gap-2">
                <span>💸</span> Biaya Operasional Harian Toko
              </h3>
              <p class="text-xs text-slate-400">Catat pengeluaran harian (listrik, plastik, bensin, gaji, konsumsi, dll). Otomatis mengurangi Laba Bersih Riil pada Dashboard Laba Rugi.</p>
            </div>
            <button type="button" onclick="switchDashboardSubView('overview')" class="px-3 py-1.5 rounded-lg bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/40 text-sky-300 text-xs font-bold transition cursor-pointer">
              📈 Lihat Dampak di Dashboard Laba Rugi
            </button>
          </div>

          <!-- RINGKASAN BIAYA OPERASIONAL -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="bg-slate-950 border border-amber-500/30 rounded-xl p-3.5">
              <p class="text-[11px] text-amber-300 font-semibold">Biaya Rutin / Hari Toko Buka:</p>
              <h4 id="bop-sum-fixed" class="text-lg font-black text-amber-300 mt-0.5">Rp 0 / hari</h4>
              <p id="bop-sum-fixed-status" class="text-[11px] text-slate-400 mt-0.5">Belum diatur</p>
            </div>
            <div class="bg-slate-950 border border-slate-800 rounded-xl p-3.5">
              <p class="text-[11px] text-slate-400">Biaya Insidental Bulan Ini:</p>
              <h4 id="bop-sum-month" class="text-lg font-black text-rose-400 mt-0.5">Rp 0</h4>
              <p id="bop-sum-month-cnt" class="text-[11px] text-slate-500 mt-0.5">0 catatan insidental</p>
            </div>
            <div class="bg-slate-950 border border-rose-500/30 rounded-xl p-3.5">
              <p class="text-[11px] text-rose-300 font-semibold">Total Insidental Sesuai Filter:</p>
              <h4 id="bop-sum-filtered" class="text-lg font-black text-white mt-0.5">Rp 0</h4>
              <p id="bop-sum-filtered-cnt" class="text-[11px] text-slate-400 mt-0.5">0 catatan ditampilkan</p>
            </div>
          </div>

          <!-- 1. PENGATURAN BIAYA OPERASIONAL RUTIN (DIISI 1 KALI UNTUK SETIAP HARI TOKO BUKA) -->
          <div class="bg-slate-950 p-4 rounded-xl border border-amber-500/35 space-y-3 text-xs">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span class="font-bold text-amber-300">🏪 Biaya Operasional Rutin (Setiap Hari Toko Buka)</span>
                <p class="text-[11px] text-slate-400 mt-0.5">Cukup diisi 1 kali. Otomatis dihitung pada setiap tanggal yang ada transaksi penjualan (hari toko buka) di Dashboard Laba Rugi.</p>
              </div>
              <label class="inline-flex items-center gap-2 cursor-pointer bg-slate-900 border border-slate-700 px-3 py-1.5 rounded-lg font-bold text-white">
                <input type="checkbox" id="bop-fixed-enabled" checked class="rounded border-slate-600 text-amber-500">
                Aktifkan Otomatis
              </label>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div class="sm:col-span-4">
                <label class="text-slate-400 block mb-1 font-semibold">Nominal Rutin per Hari Buka (Rp):</label>
                <input type="number" id="bop-fixed-amount" min="0" placeholder="Contoh: 50000" onkeydown="if(event.key==='Enter'){simpanBiayaRutinHarianAction();}" class="w-full bg-slate-900 border border-amber-500/70 rounded-lg p-2 text-amber-300 font-black">
              </div>
              <div class="sm:col-span-5">
                <label class="text-slate-400 block mb-1 font-semibold">Keterangan Biaya Rutin:</label>
                <input type="text" id="bop-fixed-note" placeholder="Contoh: Listrik, air, konsumsi & gaji harian" onkeydown="if(event.key==='Enter'){simpanBiayaRutinHarianAction();}" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white">
              </div>
              <div class="sm:col-span-3">
                <button type="button" onclick="simpanBiayaRutinHarianAction()" class="w-full bg-amber-600 hover:bg-amber-500 text-white font-bold py-2 px-3 rounded-lg shadow cursor-pointer">
                  💾 Simpan Biaya Rutin
                </button>
              </div>
            </div>
          </div>

          <!-- 2. FORM INPUT / EDIT BIAYA INSIDENTAL (PER TANGGAL TERTENTU) -->
          <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3 text-xs">
            <div class="flex items-center justify-between">
              <span id="bop-form-title" class="font-bold text-emerald-400">➕ Tambah Biaya Insidental / Tambahan (Per Tanggal)</span>
              <button type="button" id="bop-btn-batal-edit" onclick="resetFormBiayaOperasional()" class="hidden px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold cursor-pointer">✕ Batal Edit</button>
            </div>
            <input type="hidden" id="bop-edit-id" value="">
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <div class="flex items-center justify-between gap-1 mb-1">
                  <label class="text-slate-400 font-semibold">Tanggal Biaya:</label>
                  <span id="bop-jam" class="live-form-clock-badge px-1.5 py-0.5 bg-slate-900 border border-slate-700 rounded font-mono font-bold text-sky-400 text-[10px] whitespace-nowrap" title="Jam pencatatan biaya">🕒 --:--</span>
                </div>
                <input type="date" id="bop-tanggal" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white">
              </div>
              <div>
                <label class="text-slate-400 block mb-1 font-semibold">Kategori Biaya:</label>
                <select id="bop-kategori" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-semibold">
                  <option value="Listrik & Air">⚡ Listrik &amp; Air</option>
                  <option value="Plastik & Kemasan">🛍️ Plastik &amp; Kemasan</option>
                  <option value="Gaji / Upah">👥 Gaji / Upah Karyawan</option>
                  <option value="Transport & Bensin">⛽ Transport &amp; Bensin</option>
                  <option value="Konsumsi / Makan">🍱 Konsumsi / Makan</option>
                  <option value="Sewa & Perawatan">🏠 Sewa &amp; Perawatan</option>
                  <option value="Internet & Pulsa">📶 Internet &amp; Pulsa</option>
                  <option value="Lain-lain">📦 Lain-lain</option>
                </select>
              </div>
              <div>
                <label class="text-slate-400 block mb-1 font-semibold">Sumber Dana:</label>
                <select id="bop-sumber" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-semibold">
                  <option value="CASH">💵 Kas Tunai (Laci Kasir)</option>
                  <option value="BCA">🏦 Bank BCA</option>
                  <option value="QRIS">📱 QRIS / E-Wallet</option>
                </select>
              </div>
              <div>
                <label class="text-slate-400 block mb-1 font-semibold">Nominal (Rp):</label>
                <input type="number" id="bop-nominal" min="1" placeholder="Contoh: 50000" onkeydown="if(event.key==='Enter'){simpanBiayaOperasionalAction();}" class="w-full bg-slate-900 border border-rose-500/70 rounded-lg p-2 text-rose-300 font-black">
              </div>
              <div class="flex items-end">
                <button type="button" id="bop-btn-simpan" onclick="simpanBiayaOperasionalAction()" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-3 rounded-lg shadow cursor-pointer">
                  💾 Simpan Biaya
                </button>
              </div>
              <div class="sm:col-span-2 lg:col-span-5">
                <label class="text-slate-400 block mb-1 font-semibold">Keterangan / Rincian:</label>
                <input type="text" id="bop-keterangan" placeholder="Contoh: Beli token listrik toko, beli kantong kresek 2 pak, uang makan karyawan" onkeydown="if(event.key==='Enter'){simpanBiayaOperasionalAction();}" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white">
              </div>
            </div>
          </div>

          <!-- FILTER DAFTAR BIAYA -->
          <div class="flex flex-wrap items-center justify-between gap-2 bg-slate-950/70 p-3 rounded-xl border border-slate-800 text-xs">
            <div class="flex flex-wrap items-center gap-2">
              <div class="flex items-center gap-1.5">
                <span class="text-slate-400">📅</span>
                <input type="date" id="bop-flt-mulai" onchange="renderTabelBiayaOperasional()" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-xs">
                <span class="text-slate-500">s/d</span>
                <input type="date" id="bop-flt-selesai" onchange="renderTabelBiayaOperasional()" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-xs">
              </div>
              <select id="bop-flt-kategori" onchange="renderTabelBiayaOperasional()" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-xs">
                <option value="">Semua Kategori</option>
                <option value="Listrik & Air">⚡ Listrik &amp; Air</option>
                <option value="Plastik & Kemasan">🛍️ Plastik &amp; Kemasan</option>
                <option value="Gaji / Upah">👥 Gaji / Upah</option>
                <option value="Transport & Bensin">⛽ Transport &amp; Bensin</option>
                <option value="Konsumsi / Makan">🍱 Konsumsi / Makan</option>
                <option value="Sewa & Perawatan">🏠 Sewa &amp; Perawatan</option>
                <option value="Internet & Pulsa">📶 Internet &amp; Pulsa</option>
                <option value="Lain-lain">📦 Lain-lain</option>
              </select>
              <input type="text" id="bop-flt-cari" oninput="renderTabelBiayaOperasional()" placeholder="Cari keterangan..." class="bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-white text-xs w-44">
            </div>
            <div class="flex items-center gap-1">
              <button type="button" onclick="setFilterPresetBiayaOps('today')" class="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold cursor-pointer">Hari Ini</button>
              <button type="button" onclick="setFilterPresetBiayaOps('7d')" class="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold cursor-pointer">7 Hari</button>
              <button type="button" onclick="setFilterPresetBiayaOps('month')" class="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold cursor-pointer">Bulan Ini</button>
              <button type="button" onclick="setFilterPresetBiayaOps('all')" class="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold cursor-pointer">Semua</button>
            </div>
          </div>

          <!-- TABEL DAFTAR BIAYA OPERASIONAL -->
          <div class="overflow-x-auto border border-slate-800 rounded-xl">
            <table class="w-full text-left text-xs border-collapse">
              <thead>
                <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800 text-[11px]">
                  <th class="p-3 text-center w-10">No</th>
                  <th class="p-3">Tanggal</th>
                  <th class="p-3">Kategori</th>
                  <th class="p-3">Keterangan</th>
                  <th class="p-3">Sumber Dana</th>
                  <th class="p-3 text-right">Nominal</th>
                  <th class="p-3 text-center w-28">Aksi</th>
                </tr>
              </thead>
              <tbody id="tbody-biaya-operasional" class="divide-y divide-slate-800 text-slate-300">
                <tr>
                  <td colspan="7" class="p-8 text-center text-slate-500">Belum ada catatan biaya operasional harian. Tambahkan biaya di formulir atas.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- SUB-VIEW 5.2: MUTASI SETOR ANTAR KAS & BANK -->
        <div id="subview-dash-kas-mutasi" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h3 class="text-base font-bold text-white flex items-center gap-2">
                <span>🔄</span> Mutasi Setor &amp; Pemindahan Saldo Antar Kas / Bank
              </h3>
              <p class="text-xs text-slate-400">Catat setor tunai laci kasir ke Rekening Bank BCA, tarik tunai untuk uang kembalian, atau pindah dana QRIS ke Bank.</p>
            </div>
          </div>

          <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 grid grid-cols-1 md:grid-cols-5 gap-3 text-xs">
            <div>
              <div class="flex items-center justify-between gap-1 mb-1">
                <label class="text-slate-400 font-semibold">Tanggal Mutasi:</label>
                <span id="kas-trf-jam" class="live-form-clock-badge px-1.5 py-0.5 bg-slate-900 border border-slate-700 rounded font-mono font-bold text-sky-400 text-[10px] whitespace-nowrap" title="Jam transfer kas/bank">🕒 --:--</span>
              </div>
              <input type="date" id="kas-trf-tanggal" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white">
            </div>
            <div>
              <label class="text-slate-400 block mb-1 font-semibold">Dari Akun (Keluar -):</label>
              <select id="kas-trf-dari" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold">
                <option value="CASH">💵 Kas Laci Kasir Utama (Tunai)</option>
                <option value="BCA">🏦 Rekening Bank BCA</option>
                <option value="QRIS">📱 QRIS &amp; Dompet Digital</option>
              </select>
            </div>
            <div>
              <label class="text-slate-400 block mb-1 font-semibold">Ke Akun (Masuk +):</label>
              <select id="kas-trf-ke" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold">
                <option value="BCA" selected>🏦 Rekening Bank BCA</option>
                <option value="CASH">💵 Kas Laci Kasir Utama (Tunai)</option>
                <option value="QRIS">📱 QRIS &amp; Dompet Digital</option>
              </select>
            </div>
            <div>
              <label class="text-slate-400 block mb-1 font-semibold">Nominal Setor (Rp):</label>
              <input type="number" id="kas-trf-nominal" min="1" placeholder="Contoh: 500000" class="w-full bg-slate-900 border border-emerald-500/70 rounded-lg p-2 text-emerald-400 font-black">
            </div>
            <div class="flex items-end">
              <button type="button" onclick="simpanCashTransferAction()" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-3 rounded-lg shadow cursor-pointer">
                💾 Simpan Mutasi Kas
              </button>
            </div>
            <div class="md:col-span-5">
              <label class="text-slate-400 block mb-1 font-semibold">Keterangan / Catatan:</label>
              <input type="text" id="kas-trf-ket" placeholder="Contoh: Setoran tunai kasir sore hari ke BCA" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white">
            </div>
          </div>

          <div class="overflow-x-auto border border-slate-800 rounded-xl">
            <table class="w-full text-left text-xs border-collapse">
              <thead>
                <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800 text-[11px]">
                  <th class="p-3 text-center w-10">No</th>
                  <th class="p-3">Tanggal</th>
                  <th class="p-3">No. Bukti</th>
                  <th class="p-3">Dari Akun</th>
                  <th class="p-3">Ke Akun</th>
                  <th class="p-3 text-right">Nominal</th>
                  <th class="p-3">Keterangan</th>
                  <th class="p-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody id="tbody-cash-transfers" class="divide-y divide-slate-800 text-slate-300">
                <tr>
                  <td colspan="8" class="p-8 text-center text-slate-500">Belum ada riwayat mutasi setor antar kas &amp; bank.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- ======================================================== -->
`;
}
