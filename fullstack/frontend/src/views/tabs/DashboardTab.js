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
            <div class="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs">
              <button class="px-2.5 py-1 rounded font-bold bg-sky-600 text-white">Semua</button>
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
            <div class="bg-slate-950 border border-slate-800 p-4 rounded-xl">
              <p class="text-xs text-slate-400">Biaya Operasional Toko:</p>
              <h4 id="dash-beban-val" class="text-xl font-black text-amber-300 mt-1">Rp 0</h4>
              <p class="text-[11px] text-slate-500 mt-1">Biaya berjalan</p>
            </div>
            <div class="bg-slate-950 border border-emerald-500/30 p-4 rounded-xl">
              <p class="text-xs text-emerald-400 font-bold">Laba Bersih Riil Toko:</p>
              <h4 id="dash-laba-val" class="text-xl font-black text-emerald-400 mt-1">Rp 0</h4>
              <p id="dash-laba-pct" class="text-[11px] text-emerald-300 mt-1">Margin: 0% (Net Profit)</p>
            </div>
          </div>

          <!-- DIAGRAM VISUAL TIME SERIES DINAMIS -->
          <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
            <div class="flex justify-between items-center text-xs">
              <span class="font-bold text-white">Tren Omzet Penjualan vs Laba Bersih:</span>
              <div class="flex items-center gap-3">
                <span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded bg-sky-400"></span> Garis Biru: Omzet</span>
                <span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded bg-emerald-400"></span> Garis Hijau: Laba Bersih</span>
              </div>
            </div>

            <!-- CONTAINER GRAFIK TIME SERIES DINAMIS -->
            <div id="dash-chart-container" class="h-44 w-full flex items-center justify-center pt-4 border-b border-slate-800 text-slate-500 text-xs">
              Belum ada aktivitas transaksi (Database Kosong). Transaksi baru kasir akan otomatis membentuk grafik time-series.
            </div>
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
              <label class="text-slate-400 block mb-1 font-semibold">Tanggal Mutasi:</label>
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
