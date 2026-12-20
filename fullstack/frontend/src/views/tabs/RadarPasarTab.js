/**
 * RadarPasarTab.js [PERAN: FULLSTACK FRONTEND VIEW]
 * Tab 1 (saat Mode Online): Radar Harga & Peluang Pasar.
 * Menampilkan berita fluktuasi harga item yang ada di DB toko + rekomendasi item baru peluang laku.
 */

export function renderRadarPasarTab() {
  return `
      <!-- TAB 1 (MODE ONLINE): RADAR HARGA & PELUANG PASAR -->
      <section id="content-tab-radar-pasar" class="hidden space-y-4">
        <!-- HEADER & RINGKASAN ARSITEKTUR DS + AI + FS -->
        <div class="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <div class="flex flex-wrap items-center gap-2 mb-1">
                <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  🌐 MODE ONLINE AKTIF
                </span>
                <span class="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-sky-500/15 text-sky-300 border border-sky-500/30">
                  DS Analytics + AI Intelligence → Fullstack
                </span>
              </div>
              <h3 class="text-base font-bold text-white flex items-center gap-2">
                <span>📡</span> Radar Harga &amp; Peluang Pasar Toko
              </h3>
              <p class="text-xs text-slate-400">
                Berita kenaikan/penurunan harga terfilter otomatis sesuai item di database Anda, dilengkapi rekomendasi produk baru berpeluang laku.
              </p>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <button type="button" onclick="window.loadMarketRadarData && window.loadMarketRadarData(true)" id="btn-radar-refresh" class="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition">
                <span>🔄</span> Perbarui Berita Pasar
              </button>
            </div>
          </div>

          <!-- KPI RINGKAS -->
          <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-3">
              <div class="text-[11px] text-slate-400 font-semibold">Item DB Terpantau</div>
              <div id="radar-kpi-items" class="text-lg font-black text-white mt-0.5">-</div>
            </div>
            <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-3">
              <div class="text-[11px] text-slate-400 font-semibold">Sinyal Harga Naik</div>
              <div id="radar-kpi-naik" class="text-lg font-black text-rose-400 mt-0.5">-</div>
            </div>
            <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-3">
              <div class="text-[11px] text-slate-400 font-semibold">Sinyal Harga Turun</div>
              <div id="radar-kpi-turun" class="text-lg font-black text-emerald-400 mt-0.5">-</div>
            </div>
            <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-3">
              <div class="text-[11px] text-slate-400 font-semibold">Peluang Item Baru</div>
              <div id="radar-kpi-opp" class="text-lg font-black text-sky-400 mt-0.5">-</div>
            </div>
          </div>
        </div>

        <!-- STATUS LOADING / ERROR -->
        <div id="radar-status-banner" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-4 text-xs text-slate-300"></div>

        <!-- SUB-VIEW 1: BERITA HARGA ITEM TOKO -->
        <div id="subview-radar-news" class="space-y-4">
          <div class="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="flex flex-wrap gap-1.5" id="radar-news-filters">
              <button type="button" data-filter="ALL" class="radar-nf-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-sky-600 text-white cursor-pointer">Semua</button>
              <button type="button" data-filter="NAIK" class="radar-nf-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 text-slate-300 hover:text-white cursor-pointer">🔴 Harga Naik</button>
              <button type="button" data-filter="TURUN" class="radar-nf-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 text-slate-300 hover:text-white cursor-pointer">🟢 Harga Turun</button>
              <button type="button" data-filter="STABIL" class="radar-nf-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 text-slate-300 hover:text-white cursor-pointer">🔵 Info Pasar</button>
            </div>
            <input type="text" id="radar-news-search" placeholder="Cari item toko atau judul berita..." class="w-full sm:w-64 bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:border-sky-500 focus:outline-none" />
          </div>

          <div id="radar-news-grid" class="grid grid-cols-1 md:grid-cols-2 gap-4"></div>
        </div>

        <!-- SUB-VIEW 2: REKOMENDASI ITEM BARU PELUANG LAKU -->
        <div id="subview-radar-rec" class="hidden space-y-4">
          <div class="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="flex flex-wrap gap-1.5" id="radar-rec-filters">
              <button type="button" data-cat="ALL" class="radar-rf-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-sky-600 text-white cursor-pointer">Semua Kategori</button>
              <button type="button" data-cat="Sembako" class="radar-rf-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 text-slate-300 hover:text-white cursor-pointer">Sembako</button>
              <button type="button" data-cat="Minuman" class="radar-rf-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 text-slate-300 hover:text-white cursor-pointer">Minuman</button>
              <button type="button" data-cat="Kebutuhan Harian" class="radar-rf-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 text-slate-300 hover:text-white cursor-pointer">Kebutuhan Harian</button>
              <button type="button" data-cat="Snack Cepat Laku" class="radar-rf-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 text-slate-300 hover:text-white cursor-pointer">Snack Cepat Laku</button>
            </div>
            <span class="text-xs text-slate-400">Hanya menampilkan produk yang <b>belum ada</b> di database toko</span>
          </div>

          <div id="radar-rec-grid" class="grid grid-cols-1 md:grid-cols-2 gap-4"></div>
        </div>

        <!-- SUB-VIEW 3: PREDIKSI RESTOCK 7 HARI (DATA SCIENCE) -->
        <div id="subview-radar-restock" class="hidden space-y-4">
          <div id="radar-ds-restock-panel" class="space-y-4"></div>
        </div>

        <!-- SUB-VIEW 4: SENTIMEN PELANGGAN & RIWAYAT GEN AI -->
        <div id="subview-radar-ai-logs" class="hidden space-y-4">
          <div id="radar-ai-sentiment-panel" class="space-y-4"></div>
        </div>
      </section>
  `;
}
