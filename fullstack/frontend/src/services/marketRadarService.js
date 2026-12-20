/**
 * marketRadarService.js [PERAN: FULLSTACK FRONTEND SERVICE]
 * Mengatur visibilitas Tab 1 (Radar Pasar) khusus Mode Online,
 * mengambil data dari `/api/market-radar` & `/api/v1/analytics/ai-overview` via Axios (`apiClient`),
 * dengan fallback lokal Android dari `/api/items`.
 */
import { apiClient } from './apiClient.js';

function resolveApiBase() {
  if (typeof window.getApiBase === 'function') return window.getApiBase();
  const pairedIp = localStorage.getItem('tokorina_server_ip');
  const pairedPort = localStorage.getItem('tokorina_server_port') || '5002';
  const proto = window.location.protocol;
  const port = window.location.port;
  const host = window.location.hostname;
  if (proto.startsWith('http') && (port === '5000' || port === '5002' || port === '5173')) {
    if (!pairedIp || host === pairedIp || host === 'localhost' || host === '127.0.0.1') return '';
  }
  if (pairedIp && pairedIp.trim() !== '') return `http://${pairedIp.trim()}:${pairedPort}`;
  return 'http://localhost:5002';
}

const rp = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');

const escapeHtml = (str) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

let radarState = {
  payload: null,
  newsFilter: 'ALL',
  newsQuery: '',
  recCategory: 'ALL',
  openCalcIds: new Set(),
};

window.syncRadarTabVisibility = function syncRadarTabVisibility(mode, role) {
  const normalizedMode = String(mode || 'OFFLINE').toUpperCase() === 'ONLINE' ? 'ONLINE' : 'OFFLINE';
  window.__fposDbMode = normalizedMode;
  if (window.TelegramOrderQueue && typeof window.TelegramOrderQueue.syncModeVisibility === 'function') {
    window.TelegramOrderQueue.syncModeVisibility(normalizedMode);
  }

  const activeRole = String(role || (window.appState && window.appState.role) || 'admin').toLowerCase();
  const showRadar = normalizedMode === 'ONLINE' && activeRole === 'admin';

  const btn = document.getElementById('rtab-radar-pasar');
  const content = document.getElementById('content-tab-radar-pasar');
  if (btn) {
    btn.classList.toggle('hidden', !showRadar);
    btn.style.display = showRadar ? '' : 'none';
  }
  if (!showRadar && content) {
    content.classList.add('hidden');
  }
  const botBtn = document.getElementById('sbtn-a-bot');
  const botView = document.getElementById('subview-admin-bot');
  if (botBtn) {
    botBtn.classList.toggle('hidden', normalizedMode !== 'ONLINE');
    botBtn.style.display = normalizedMode === 'ONLINE' ? '' : 'none';
  }
  if (normalizedMode !== 'ONLINE' && botView) {
    botView.classList.add('hidden');
  }
  if (typeof window.renumberVisibleRibbonTabs === 'function') {
    window.renumberVisibleRibbonTabs();
  }
  const navBtns = document.querySelectorAll('#app-ribbon-nav > button');
  let seq = 1;
  navBtns.forEach((b) => {
    const hidden = b.classList.contains('hidden') || b.style.display === 'none';
    if (hidden) return;
    const lbl = b.querySelector('.sidebar-label');
    if (!lbl) return;
    const cleanText = lbl.textContent.replace(/^\d+\.\s*/, '').trim();
    lbl.textContent = `${seq}. ${cleanText}`;
    b.title = `${seq}. ${cleanText}`;
    seq++;
  });
};

window.switchRadarSubView = function switchRadarSubView(view) {
  const allowed = ['news', 'rec', 'restock', 'ai-logs'];
  const v = allowed.includes(view) ? view : 'news';
  const viewMap = {
    news: { el: 'subview-radar-news', btn: 'sbtn-radar-news' },
    rec: { el: 'subview-radar-rec', btn: 'sbtn-radar-rec' },
    restock: { el: 'subview-radar-restock', btn: 'sbtn-radar-restock' },
    'ai-logs': { el: 'subview-radar-ai-logs', btn: 'sbtn-radar-ai-logs' },
  };
  allowed.forEach((key) => {
    const el = document.getElementById(viewMap[key].el);
    if (el) el.classList.toggle('hidden', v !== key);
    const btn = document.getElementById(viewMap[key].btn);
    if (btn) btn.className = v === key
      ? 'px-2.5 py-1 rounded sub-btn-active'
      : 'px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium';
  });
};

function renderKpis(summary = {}) {
  const setTxt = (id, txt) => {
    const el = document.getElementById(id);
    if (el) el.textContent = txt;
  };
  setTxt('radar-kpi-items', `${summary.totalDbItems ?? 0} Item (${summary.monitoredCommodities ?? 0} Komoditas)`);
  setTxt('radar-kpi-naik', `${summary.naikCount ?? 0} Berita`);
  setTxt('radar-kpi-turun', `${summary.turunCount ?? 0} Berita`);
  setTxt('radar-kpi-opp', `${summary.opportunityCount ?? 0} Produk`);
}

function formatItemDisplayMetrics(item = {}) {
  const baseStock = Number(item.stock) || 0;
  const baseBuy = Number(item.buy_price) || 0;
  const baseSell = Number(item.sell_price) || 0;
  const baseUom = item.base_uom || 'PCS';
  const uoms = Array.isArray(item.uoms) ? [...item.uoms].sort((a, b) => (Number(b.conversion) || 1) - (Number(a.conversion) || 1)) : [];

  if (uoms.length === 0 || (Number(uoms[0]?.conversion) || 1) <= 1) {
    return {
      stockText: `${baseStock} ${baseUom}`,
      buyPrice: baseBuy,
      sellPrice: baseSell,
      uomLabel: baseUom,
    };
  }

  // Hitung pemecahan stok bertingkat seperti di Master Data (misal: 2 DUS atau 5 DUS, 11 RENCENG, 7 PCS)
  let rem = baseStock;
  const parts = [];
  for (const u of uoms) {
    const conv = Number(u.conversion) || 1;
    if (conv > 1 && rem >= conv) {
      const q = Math.floor(rem / conv);
      rem = rem % conv;
      parts.push(`${q} ${u.code}`);
    }
  }
  if (rem > 0 || parts.length === 0) {
    parts.push(`${rem} ${baseUom}`);
  }

  const topUom = uoms[0];
  const topConv = Number(topUom.conversion) || 1;
  const buyPrice = (Number(topUom.buy_price) > 0) ? Number(topUom.buy_price) : (baseBuy * topConv);
  const sellPrice = (Number(topUom.price) > 0) ? Number(topUom.price) : (baseSell * topConv);

  return {
    stockText: parts.join(', '),
    buyPrice,
    sellPrice,
    uomLabel: topUom.code || baseUom,
  };
}

function renderNewsGrid() {
  const grid = document.getElementById('radar-news-grid');
  if (!grid) return;

  const newsList = Array.isArray(radarState.payload?.news) ? radarState.payload.news : [];
  const q = radarState.newsQuery.trim().toLowerCase();
  const filtered = newsList.filter((n) => {
    const matchTrend = radarState.newsFilter === 'ALL' || n.trend === radarState.newsFilter;
    const itemNm = String(n.matchedItem?.name || '').toLowerCase();
    const matchQ = !q || n.title.toLowerCase().includes(q) || itemNm.includes(q) || String(n.commodityLabel || '').toLowerCase().includes(q);
    return matchTrend && matchQ;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="col-span-full bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center text-xs text-slate-400">Belum ada berita harga yang cocok dengan filter saat ini.</div>`;
    return;
  }

  grid.innerHTML = filtered
    .map((n) => {
      const badgeCls =
        n.trend === 'NAIK'
          ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
          : n.trend === 'TURUN'
            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
            : 'bg-sky-500/15 text-sky-300 border-sky-500/40';
      const item = n.matchedItem || {};
      const metrics = formatItemDisplayMetrics(item);
      const buyPrice = metrics.buyPrice;
      const sellPrice = metrics.sellPrice;
      const margin = sellPrice - buyPrice;
      const isOpen = radarState.openCalcIds.has(n.id);
      const estNewBuy = n.trend === 'NAIK' ? Math.round(buyPrice * 1.05) : n.trend === 'TURUN' ? Math.round(buyPrice * 0.96) : buyPrice;
      const estNewMargin = sellPrice - estNewBuy;

      return `
        <article class="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between gap-3 shadow">
          <div class="space-y-2.5">
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span class="px-2.5 py-0.5 rounded-full font-bold border ${badgeCls}">${escapeHtml(n.badge)}</span>
              <span class="text-slate-400">${escapeHtml(n.source)} • ${escapeHtml(n.time)}</span>
            </div>
            <h4 class="text-sm font-bold text-white leading-snug">${escapeHtml(n.title)}</h4>
            <div class="bg-slate-950/80 border border-slate-800 rounded-xl p-3 space-y-1 text-xs">
              <div class="flex items-center justify-between gap-2">
                <span class="font-bold text-sky-300">Item DB: ${escapeHtml(item.name || n.commodityLabel)}</span>
                <span class="text-slate-400">Stok: <b class="${item.isLowStock ? 'text-rose-400' : 'text-white'}">${escapeHtml(metrics.stockText)}</b></span>
              </div>
              <div class="flex flex-wrap gap-x-4 gap-y-1 text-slate-400">
                <span>HPP: <b class="text-slate-200">${rp(buyPrice)} / ${escapeHtml(metrics.uomLabel)}</b></span>
                <span>Jual: <b class="text-slate-200">${rp(sellPrice)} / ${escapeHtml(metrics.uomLabel)}</b></span>
                <span>Margin: <b class="text-emerald-400">${rp(margin)}</b></span>
              </div>
            </div>
            <p class="text-xs text-slate-300 leading-relaxed"><b class="text-amber-300">Saran AI:</b> ${escapeHtml(n.advice)}</p>
          </div>
          <div class="pt-2 border-t border-slate-800 space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <button type="button" data-calc="${escapeHtml(n.id)}" class="radar-calc-btn px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer">
                ${isOpen ? 'Tutup Simulasi Margin' : '🧮 Cek Dampak Margin'}
              </button>
              ${n.link ? `<a href="${escapeHtml(n.link)}" target="_blank" rel="noopener noreferrer" class="text-xs font-bold text-sky-400 hover:underline">Baca Sumber Berita ↗</a>` : ''}
            </div>
            <div class="${isOpen ? '' : 'hidden'} bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs space-y-1 text-slate-300">
              <div>Simulasi HPP baru (±5%): <b class="text-white">${rp(estNewBuy)}</b></div>
              <div>Margin jika harga jual tetap (${rp(sellPrice)}): <b class="${estNewMargin > 0 ? 'text-emerald-400' : 'text-rose-400'}">${rp(estNewMargin)}</b></div>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  grid.querySelectorAll('.radar-calc-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.calc;
      if (radarState.openCalcIds.has(id)) radarState.openCalcIds.delete(id);
      else radarState.openCalcIds.add(id);
      renderNewsGrid();
    });
  });
}

function renderRecGrid() {
  const grid = document.getElementById('radar-rec-grid');
  if (!grid) return;

  const list = Array.isArray(radarState.payload?.opportunities) ? radarState.payload.opportunities : [];
  const filtered = list.filter((o) => radarState.recCategory === 'ALL' || o.category === radarState.recCategory);

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="col-span-full bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center text-xs text-slate-400">Semua produk rekomendasi pada kategori ini sudah tersedia di database toko Anda.</div>`;
    return;
  }

  grid.innerHTML = filtered
    .map((o) => `
      <article class="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between gap-3 shadow">
        <div class="space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span class="px-2.5 py-0.5 rounded-full font-bold bg-sky-500/15 text-sky-300 border border-sky-500/30">${escapeHtml(o.category)}</span>
            <span class="font-bold text-emerald-400">Skor Peluang: ${o.opportunityScore}/100 • ${escapeHtml(o.demandLevel)}</span>
          </div>
          <h4 class="text-sm font-bold text-white">${escapeHtml(o.name)}</h4>
          <p class="text-xs text-slate-300 leading-relaxed">${escapeHtml(o.reason)}</p>
          <div class="grid grid-cols-3 gap-2 bg-slate-950/80 border border-slate-800 rounded-xl p-3 text-xs">
            <div><div class="text-slate-400">Est. Kulakan</div><div class="font-bold text-white mt-0.5">${rp(o.estBuy)}</div></div>
            <div><div class="text-slate-400">Est. Jual</div><div class="font-bold text-white mt-0.5">${rp(o.estSell)}</div></div>
            <div><div class="text-slate-400">Est. Margin</div><div class="font-bold text-emerald-400 mt-0.5">+${o.marginPct}%</div></div>
          </div>
        </div>
        <div class="pt-2 border-t border-slate-800 flex items-center justify-between gap-2 text-xs">
          <span class="text-slate-400">Eceran: ${escapeHtml(o.unitSell)}</span>
          <button type="button" data-add-item="${escapeHtml(o.id)}" class="radar-add-master-btn px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer transition">
            + Tambah ke Master Item
          </button>
        </div>
      </article>
    `)
    .join('');

  grid.querySelectorAll('.radar-add-master-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const opp = list.find((x) => x.id === btn.dataset.addItem);
      if (!opp) return;
      if (typeof window.switchRibbonTab === 'function') window.switchRibbonTab('master');
      if (typeof window.bukaFormInputItemBaru === 'function') window.bukaFormInputItemBaru();
      setTimeout(() => {
        const nm = document.getElementById('inp-f-nama');
        const kat = document.getElementById('inp-f-kategori');
        if (nm) {
          nm.value = opp.name;
          nm.focus();
        }
        if (kat) kat.value = opp.category || 'Sembako';
      }, 200);
    });
  });
}

function bindRadarFilterEvents() {
  const newsFilterWrap = document.getElementById('radar-news-filters');
  if (newsFilterWrap && newsFilterWrap.dataset.bound !== '1') {
    newsFilterWrap.dataset.bound = '1';
    newsFilterWrap.querySelectorAll('.radar-nf-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        radarState.newsFilter = btn.dataset.filter;
        newsFilterWrap.querySelectorAll('.radar-nf-btn').forEach((b) => {
          b.className = b.dataset.filter === radarState.newsFilter
            ? 'radar-nf-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-sky-600 text-white cursor-pointer'
            : 'radar-nf-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 text-slate-300 hover:text-white cursor-pointer';
        });
        renderNewsGrid();
      });
    });
  }

  const searchInp = document.getElementById('radar-news-search');
  if (searchInp && searchInp.dataset.bound !== '1') {
    searchInp.dataset.bound = '1';
    searchInp.addEventListener('input', (e) => {
      radarState.newsQuery = e.target.value;
      renderNewsGrid();
    });
  }

  const recFilterWrap = document.getElementById('radar-rec-filters');
  if (recFilterWrap && recFilterWrap.dataset.bound !== '1') {
    recFilterWrap.dataset.bound = '1';
    recFilterWrap.querySelectorAll('.radar-rf-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        radarState.recCategory = btn.dataset.cat;
        recFilterWrap.querySelectorAll('.radar-rf-btn').forEach((b) => {
          b.className = b.dataset.cat === radarState.recCategory
            ? 'radar-rf-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-sky-600 text-white cursor-pointer'
            : 'radar-rf-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 text-slate-300 hover:text-white cursor-pointer';
        });
        renderRecGrid();
      });
    });
  }
}

async function buildAndroidLocalRadarFallback() {
  let items = [];
  try {
    const r = await fetch(`${resolveApiBase()}/api/items`, { cache: 'no-store' });
    if (r.ok) {
      const parsed = await r.json();
      items = Array.isArray(parsed) ? parsed : (parsed.items || []);
    }
  } catch (_) {}

  const news = items.slice(0, 6).map((it, idx) => {
    const trend = idx % 3 === 0 ? 'NAIK' : idx % 3 === 1 ? 'TURUN' : 'STABIL';
    const badge = trend === 'NAIK' ? 'Sinyal Harga Naik +4%' : trend === 'TURUN' ? 'Sinyal Harga Turun -3%' : 'Info Pasar (Stabil)';
    const buy = Number(it.buy_price) || 0;
    const sell = Number(it.sell_price) || 0;
    const nm = it.name || 'Produk Toko';
    const title = trend === 'NAIK'
      ? `Permintaan Pasar untuk ${nm} Meningkat, Distributor Sesuaikan Harga`
      : trend === 'TURUN'
        ? `Promo Grosir & Penyesuaian Harga Supplier untuk ${nm}`
        : `Pasokan & Harga Eceran ${nm} Terpantau Stabil di Pasar`;
    const advice = trend === 'NAIK'
      ? `Pantau stok ${nm} (${it.stock ?? 0} ${it.base_uom || 'PCS'}) dan siapkan restok sebelum HPP naik dari ${rp(buy)}.`
      : trend === 'TURUN'
        ? `Manfaatkan potongan harga grosir supplier untuk memperbesar margin (${rp(sell - buy)}).`
        : `Pertahankan ritme stok normal sesuai perputaran harian toko.`;
    return {
      id: `and_news_${idx}`,
      commodityLabel: nm,
      trend,
      badge,
      source: 'Radar Pasar Lokal',
      time: 'Hari ini',
      title,
      link: `https://news.google.com/search?q=${encodeURIComponent('harga ' + nm)}&hl=id&gl=ID`,
      matchedItem: {
        id: it.id,
        name: nm,
        base_uom: it.base_uom || 'PCS',
        stock: Number(it.stock) || 0,
        isLowStock: (Number(it.stock) || 0) <= (Number(it.min_stock) || 2),
        buy_price: buy,
        sell_price: sell,
      },
      advice,
    };
  });

  const existingNames = items.map((i) => String(i.name || '').toLowerCase());
  const catalog = [
    { id: 'REC-01', name: 'Indomie Goreng Original (DUS / 40 Pcs)', category: 'Sembako', base_uom: 'DUS', estBuy: 112000, estSell: 128000, unitSell: 'Rp 3.200 / pcs', demandLevel: 'Sangat Tinggi', opportunityScore: 95, kw: ['indomie', 'mie'] },
    { id: 'REC-02', name: 'Telur Ayam Ras Curah (Kg)', category: 'Sembako', base_uom: 'KG', estBuy: 26500, estSell: 29500, unitSell: 'Rp 29.500 / kg', demandLevel: 'Sangat Tinggi', opportunityScore: 93, kw: ['telur'] },
    { id: 'REC-03', name: 'Minyak Goreng Sania 2 Liter (POUCH)', category: 'Sembako', base_uom: 'POUCH', estBuy: 31000, estSell: 34500, unitSell: 'Rp 34.500 / pouch', demandLevel: 'Sangat Tinggi', opportunityScore: 91, kw: ['minyak', 'sania'] },
    { id: 'REC-04', name: 'Air Mineral Botol 600ml (DUS / 24 Btl)', category: 'Minuman', base_uom: 'DUS', estBuy: 42000, estSell: 72000, unitSell: 'Rp 3.000 / btl', demandLevel: 'Tinggi', opportunityScore: 88, kw: ['aqua', 'air mineral'] },
    { id: 'REC-05', name: 'Deterjen Cair Sachet (Renceng / 12 Pcs)', category: 'Kebutuhan Harian', base_uom: 'RENCENG', estBuy: 10000, estSell: 12000, unitSell: 'Rp 1.000 / sachet', demandLevel: 'Tinggi', opportunityScore: 85, kw: ['deterjen', 'rinso', 'soklin'] },
    { id: 'REC-06', name: 'Biskuit / Wafer Kemasan 2000-an (Pak)', category: 'Snack Cepat Laku', base_uom: 'PAK', estBuy: 16500, estSell: 20000, unitSell: 'Rp 2.000 / pcs', demandLevel: 'Sedang - Tinggi', opportunityScore: 82, kw: ['biskuit', 'wafer'] },
  ];
  const opportunities = catalog
    .filter((c) => !c.kw.some((k) => existingNames.some((nm) => nm.includes(k))))
    .map((c) => ({
      ...c,
      marginPct: Math.round(((c.estSell - c.estBuy) / c.estSell) * 100),
      reason: `Produk cepat laku (${c.demandLevel.toLowerCase()}) yang belum terdaftar di antara ${items.length} item toko Anda.`,
    }));

  return {
    success: true,
    enabled: true,
    sourceStatus: 'android_local_items',
    summary: {
      totalDbItems: items.length,
      monitoredCommodities: news.length,
      naikCount: news.filter((n) => n.trend === 'NAIK').length,
      turunCount: news.filter((n) => n.trend === 'TURUN').length,
      opportunityCount: opportunities.length,
    },
    news,
    opportunities,
  };
}

async function loadDsAiInsightsPanel() {
  const restockContainer = document.getElementById('radar-ds-restock-panel');
  const aiLogsContainer = document.getElementById('radar-ai-sentiment-panel');
  if (!restockContainer && !aiLogsContainer) return;
  try {
    const resp = await apiClient.get(`/api/v1/analytics/ai-overview?_t=${Date.now()}`);
    const payload = resp?.data;
    if (!payload || !payload.success) return;

    const forecasts = (payload.restock_forecasts || []).slice(0, 15);
    const aiStats = payload.ai_stats || {};
    const sent = aiStats.sentiment_distribution || {};
    const logs = (payload.recent_ai_logs || []).slice(0, 15);

    const forecastRowsHtml = forecasts.length
      ? forecasts.map((f) => {
          const badge = f.urgency === 'KRITIS'
            ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
            : f.urgency === 'PERLU_RESTOCK'
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
              : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
          return `<tr class="border-b border-slate-800/70 text-xs">
            <td class="py-2 pr-2 font-semibold text-white">${escapeHtml(f.name)}</td>
            <td class="py-2 px-2 text-right text-slate-300">${f.current_stock} ${escapeHtml(f.base_uom)}</td>
            <td class="py-2 px-2 text-right font-bold text-sky-300">${f.forecast_7d_qty}</td>
            <td class="py-2 px-2 text-right font-bold text-amber-300">+${f.recommended_restock_qty}</td>
            <td class="py-2 pl-2 text-right"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge}">${escapeHtml(f.urgency)}</span></td>
          </tr>`;
        }).join('')
      : '<tr><td colspan="5" class="py-3 text-center text-xs text-slate-400">Belum ada data prediksi stok.</td></tr>';

    const logsHtml = logs.length
      ? logs.map((l) => {
          const sBadge = l.sentiment === 'NEGATIF'
            ? 'text-rose-300 bg-rose-500/15 border-rose-500/30'
            : l.sentiment === 'POSITIF'
              ? 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30'
              : 'text-slate-300 bg-slate-800 border-slate-700';
          return `<div class="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 text-xs space-y-1">
            <div class="flex items-center justify-between gap-2">
              <span class="font-mono text-[10px] text-sky-300">${escapeHtml(l.service_type)} • ${escapeHtml(l.intent || '-')}</span>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${sBadge}">${escapeHtml(l.sentiment || 'NETRAL')}</span>
            </div>
            <div class="text-slate-200 truncate">${escapeHtml(l.query_text || '')}</div>
          </div>`;
        }).join('')
      : '<div class="text-xs text-slate-400 py-3">Belum ada riwayat interaksi AI tercatat di database.</div>';

    if (restockContainer) {
      restockContainer.innerHTML = `
        <div class="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <div>
              <h4 class="text-sm font-bold text-white">📦 Prediksi Restock 7 Hari (Data Science)</h4>
              <p class="text-[11px] text-slate-400">Model Exponential Smoothing • Prioritas kulakan toko</p>
            </div>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
              ${payload.restock_summary?.kritis_count || 0} Kritis
            </span>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left">
              <thead>
                <tr class="text-[10px] uppercase text-slate-400 border-b border-slate-800">
                  <th class="pb-1.5">Produk</th>
                  <th class="pb-1.5 text-right">Stok</th>
                  <th class="pb-1.5 text-right">Pred 7H</th>
                  <th class="pb-1.5 text-right">Saran</th>
                  <th class="pb-1.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody>${forecastRowsHtml}</tbody>
            </table>
          </div>
        </div>
      `;
    }

    if (aiLogsContainer) {
      aiLogsContainer.innerHTML = `
        <div class="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <div>
              <h4 class="text-sm font-bold text-white">💬 Sentimen Pelanggan &amp; Riwayat Gen AI</h4>
              <p class="text-[11px] text-slate-400">Tersimpan persisten di DB • Avg ${aiStats.avg_latency_ms || 0} ms</p>
            </div>
            <div class="flex items-center gap-1.5 text-[10px] font-bold">
              <span class="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">+${sent.POSITIF || 0}</span>
              <span class="px-2 py-0.5 rounded bg-slate-800 text-slate-300">=${sent.NETRAL || 0}</span>
              <span class="px-2 py-0.5 rounded bg-rose-500/15 text-rose-300">-${sent.NEGATIF || 0}</span>
            </div>
          </div>
          <div class="space-y-2">${logsHtml}</div>
        </div>
      `;
    }
  } catch (_) {}
}

window.loadMarketRadarData = async function loadMarketRadarData(forceRefresh = false) {
  bindRadarFilterEvents();
  const banner = document.getElementById('radar-status-banner');
  if (banner) {
    banner.classList.remove('hidden');
    banner.textContent = '📡 Mengambil berita harga pasar terbaru & analisis DS/AI...';
  }
  try {
    const resp = await apiClient.get(`/api/v1/market-radar${forceRefresh ? '?refresh=1&_t=' : '?_t='}${Date.now()}`);
    let data = resp?.data || null;

    if (!data || !data.success || !data.enabled) {
      if (banner) banner.textContent = data?.message || 'Radar Pasar hanya aktif pada Mode Online.';
      return;
    }
    radarState.payload = data;
    renderKpis(data.summary);
    renderNewsGrid();
    renderRecGrid();
    loadDsAiInsightsPanel();
    if (banner) {
      if (data.sourceStatus === 'rss_unavailable') {
        banner.textContent = '⚠️ Berita live RSS sedang tidak terjangkau; rekomendasi peluang item baru tetap tersedia.';
      } else {
        banner.classList.add('hidden');
      }
    }
  } catch (err) {
    if (err && err.status === 404) {
      const fallback = await buildAndroidLocalRadarFallback();
      radarState.payload = fallback;
      renderKpis(fallback.summary);
      renderNewsGrid();
      renderRecGrid();
      if (banner) banner.classList.add('hidden');
      return;
    }
    // Fallback otomatis untuk Android PosLocalServer
    const fallback = await buildAndroidLocalRadarFallback();
    radarState.payload = fallback;
    renderKpis(fallback.summary);
    renderNewsGrid();
    renderRecGrid();
    if (banner) banner.classList.add('hidden');
  }
};

async function loadOrderBotConfig() {
  const badge = document.getElementById('sys-order-bot-badge');
  const tokEl = document.getElementById('sys-order-bot-token');
  const whEl = document.getElementById('sys-order-bot-webhook');
  const fb = document.getElementById('sys-order-bot-feedback');
  try {
    const resp = await apiClient.get(`/api/v1/telegram-orders/bot-config?_t=${Date.now()}`);
    const d = resp?.data || {};
    if (badge) {
      if (d.configured) {
        badge.className = 'px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 self-start sm:self-center';
        badge.textContent = `🟢 Aktif (@${d.bot_username || 'tokorina2_order_bot'})`;
      } else {
        badge.className = 'px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700 self-start sm:self-center';
        badge.textContent = '⚪ Belum Dikonfigurasi';
      }
    }
    if (tokEl && d.configured && d.token_masked) {
      tokEl.placeholder = `Tersimpan (${d.token_masked}) — isi jika ingin ganti`;
    }
    if (whEl && d.webhook_url) whEl.textContent = d.webhook_url;
    if (fb && d.configured) {
      fb.textContent = `Bot Order aktif (@${d.bot_username || 'tokorina2_order_bot'}) • Sumber: ${d.source === 'admin_panel' ? 'Panel Admin' : 'Environment Default'}.`;
    }
  } catch (_) {}
}

window.saveOrderBotConfig = async function saveOrderBotConfig() {
  const tokEl = document.getElementById('sys-order-bot-token');
  const fb = document.getElementById('sys-order-bot-feedback');
  const btn = document.getElementById('btn-sys-order-bot-save');
  const bot_token = String(tokEl?.value || '').trim();
  if (!bot_token) {
    if (fb) fb.textContent = '❌ Masukkan HTTP API Token Bot Order dari @BotFather terlebih dahulu.';
    return;
  }
  if (fb) fb.textContent = '⏳ Memvalidasi token & mendaftarkan webhook Telegram...';
  if (btn) btn.disabled = true;
  try {
    const resp = await apiClient.post('/api/v1/telegram-orders/bot-config', { bot_token });
    const d = resp?.data || {};
    if (!d.success) {
      if (fb) fb.textContent = `❌ ${d.message || 'Gagal menyimpan Bot Order.'}`;
      return;
    }
    if (tokEl) tokEl.value = '';
    await loadOrderBotConfig();
    if (fb) fb.textContent = `✅ Bot Order (@${d.bot_username}) aktif & webhook terhubung!`;
  } catch (err) {
    if (fb) fb.textContent = `❌ ${err?.response?.data?.message || err?.message || 'Gagal menyimpan Bot Order.'}`;
  } finally {
    if (btn) btn.disabled = false;
  }
};

async function loadMarketBotConfig() {
  const badge = document.getElementById('radar-bot-status-badge');
  const tokEl = document.getElementById('radar-bot-token');
  const chatEl = document.getElementById('radar-bot-chat-id');
  const schedEl = document.getElementById('radar-bot-schedule');
  const fb = document.getElementById('radar-bot-feedback');
  try {
    const resp = await apiClient.get(`/api/v1/market-radar/bot-config?_t=${Date.now()}`);
    const d = resp?.data || {};
    const uname = d.bot_username || 'RinaInsightTokoRina2Bot';
    if (badge) {
      if (d.configured) {
        badge.className = 'px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 self-start sm:self-center';
        badge.textContent = `🟢 Bot Terhubung (@${uname})`;
      } else {
        badge.className = 'px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700 self-start sm:self-center';
        badge.textContent = `⚪ Belum Dikonfigurasi (@${uname})`;
      }
    }
    if (tokEl && d.configured && d.token_masked) {
      tokEl.placeholder = `Tersimpan (${d.token_masked}) — isi jika ingin ganti`;
    }
    if (chatEl && d.chat_id) chatEl.value = d.chat_id;
    if (schedEl && d.schedule) schedEl.value = d.schedule;
    if (fb && d.configured) {
      fb.textContent = `Token aktif (@${uname}). Kirim /start ke @${uname} lalu klik "Kirim Tes Berita" untuk uji pengiriman.`;
    }
  } catch (_) {}
}

window.loadAllTelegramBotConfigs = async function loadAllTelegramBotConfigs() {
  await Promise.all([loadOrderBotConfig(), loadMarketBotConfig()]);
};

window.saveMarketBotConfig = async function saveMarketBotConfig() {
  const tokEl = document.getElementById('radar-bot-token');
  const chatEl = document.getElementById('radar-bot-chat-id');
  const schedEl = document.getElementById('radar-bot-schedule');
  const fb = document.getElementById('radar-bot-feedback');
  const btn = document.getElementById('btn-radar-bot-save');
  const bot_token = String(tokEl?.value || '').trim();
  const chat_id = String(chatEl?.value || '').trim();
  const schedule = String(schedEl?.value || '06:00, 12:00, 18:00 WIB').trim();
  if (fb) fb.textContent = '⏳ Memvalidasi & menyimpan konfigurasi bot...';
  if (btn) btn.disabled = true;
  try {
    const resp = await apiClient.post('/api/v1/market-radar/bot-config', { bot_token, chat_id, schedule });
    const d = resp?.data || {};
    if (!d.success) {
      if (fb) fb.textContent = `❌ ${d.message || 'Gagal menyimpan konfigurasi bot.'}`;
      return;
    }
    if (tokEl) tokEl.value = '';
    await loadMarketBotConfig();
    if (fb) {
      fb.textContent = `✅ Berhasil disimpan${d.bot_username ? ` (@${d.bot_username})` : ''}! Jadwal: ${d.schedule}`;
    }
  } catch (err) {
    if (fb) fb.textContent = `❌ ${err?.response?.data?.message || err?.message || 'Gagal menyimpan token bot.'}`;
  } finally {
    if (btn) btn.disabled = false;
  }
};

window.sendMarketBotTest = async function sendMarketBotTest() {
  const fb = document.getElementById('radar-bot-feedback');
  const btn = document.getElementById('btn-radar-bot-test');
  if (fb) fb.textContent = '⏳ Mengirim ringkasan berita pasar ke Telegram...';
  if (btn) btn.disabled = true;
  try {
    const resp = await apiClient.post('/api/v1/market-radar/bot-test', {});
    const d = resp?.data || {};
    if (!d.success) {
      if (fb) fb.textContent = `❌ ${d.message || 'Gagal mengirim pesan tes.'}`;
      return;
    }
    await loadMarketBotConfig();
    if (fb) {
      fb.textContent = `✅ Pesan tes berita berhasil dikirim ke Chat ID ${d.chat_id}${d.bot_username ? ` via @${d.bot_username}` : ''}!`;
    }
  } catch (err) {
    if (fb) fb.textContent = `❌ ${err?.response?.data?.message || err?.message || 'Gagal mengirim tes ke Telegram.'}`;
  } finally {
    if (btn) btn.disabled = false;
  }
};

async function initMarketRadarService() {
  bindRadarFilterEvents();
  const initMode = window.__fposDbMode || 'ONLINE';
  window.syncRadarTabVisibility(initMode);
  try {
    const resp = await apiClient.get(`/api/v1/mode?_t=${Date.now()}`);
    const data = resp?.data;
    if (data && data.success) {
      window.syncRadarTabVisibility(data.mode);
    }
  } catch (_) {}
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMarketRadarService);
} else {
  initMarketRadarService();
}
