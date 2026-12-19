/**
 * cleanModeService.js
 * Dual UI Mode controller (Mode Advance vs Mode Clean) for F.OS 26.
 * Zero DB changes, zero feature removal, 100% reversible DOM adjustments.
 */

const UI_MODE_KEY = 'fpos26_ui_mode';
const PHOTO_STORAGE_KEY = 'fpos26_product_photos';
const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{2712}\u{2717}-\u{27BF}\u{FE0F}]/gu;

const originalTextMap = new WeakMap();
let cleanObserver = null;
let stripScheduled = false;
let beliCatUom = {};
let kasirCatUom = {};

function readPhotoMap() {
  try {
    return JSON.parse(localStorage.getItem(PHOTO_STORAGE_KEY) || '{}') || {};
  } catch (_) {
    return {};
  }
}

function writePhotoMap(map) {
  try {
    localStorage.setItem(PHOTO_STORAGE_KEY, JSON.stringify(map));
  } catch (_) {}
}

export function getProductPhoto(code) {
  if (!code) return '';
  const map = readPhotoMap();
  return map[String(code)] || '';
}

export function setProductPhoto(code, dataUrl) {
  if (!code) return;
  const map = readPhotoMap();
  if (dataUrl) map[String(code)] = dataUrl;
  else delete map[String(code)];
  writePhotoMap(map);
}

function renderPhotoPreviewBox(dataUrl) {
  const box = document.getElementById('item-f-foto-preview');
  if (!box) return;
  if (dataUrl) {
    box.innerHTML = `<img src="${dataUrl}" alt="" class="w-full h-full object-cover" />`;
  } else {
    box.innerHTML = '<svg class="w-5 h-5 opacity-70" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>';
  }
}

export function loadItemPhotoPreview(code) {
  const existing = code ? getProductPhoto(code) : '';
  window._pendingItemPhoto = existing || null;
  const inp = document.getElementById('item-f-foto-input');
  if (inp) inp.value = '';
  renderPhotoPreviewBox(existing);
}

export function commitPendingItemPhoto(code) {
  if (!code) return;
  if (window._pendingItemPhoto === '') {
    setProductPhoto(code, '');
  } else if (typeof window._pendingItemPhoto === 'string' && window._pendingItemPhoto.startsWith('data:')) {
    setProductPhoto(code, window._pendingItemPhoto);
  }
  window._pendingItemPhoto = null;
  refreshCleanCatalogs();
}

const NAV_SVGS = {
  'rtab-radar-pasar': '<svg class="clean-nav-svg w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19"/></svg>',
  'rtab-master': '<svg class="clean-nav-svg w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>',
  'rtab-pembelian': '<svg class="clean-nav-svg w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>',
  'rtab-penjualan': '<svg class="clean-nav-svg w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>',
  'rtab-persediaan': '<svg class="clean-nav-svg w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>',
  'rtab-dashboard': '<svg class="clean-nav-svg w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>',
  'rtab-laporan': '<svg class="clean-nav-svg w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/></svg>',
  'rtab-admin-sys': '<svg class="clean-nav-svg w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>'
};

function isCleanMode() {
  return document.documentElement.classList.contains('ui-mode-clean');
}

function injectNavIcons() {
  Object.entries(NAV_SVGS).forEach(([id, svg]) => {
    const btn = document.getElementById(id);
    if (!btn || btn.querySelector('.clean-nav-svg')) return;
    btn.insertAdjacentHTML('afterbegin', svg);
  });
}

function setupSidebarCleanLayout(clean) {
  const sidebar = document.getElementById('app-header-bar');
  const brand = sidebar?.querySelector('.sidebar-brand-header');
  const nav = document.getElementById('app-ribbon-nav');
  const footer = sidebar?.querySelector('.sidebar-footer-stack');
  const userCard = sidebar?.querySelector('.sidebar-user-card');
  const helpBtn = document.getElementById('btn-sidebar-help');
  if (!sidebar || !brand || !nav || !footer || !userCard) return;

  let toolsSlot = document.getElementById('clean-tools-slot');
  if (!toolsSlot) {
    toolsSlot = document.createElement('div');
    toolsSlot.id = 'clean-tools-slot';
    toolsSlot.className = 'relative hidden';
    toolsSlot.innerHTML = `
      <button type="button" id="clean-tools-btn" class="w-full px-2.5 py-1.5 rounded-lg bg-slate-950/70 border border-slate-800 hover:border-slate-600 text-slate-200 font-semibold flex items-center justify-between gap-2 cursor-pointer transition text-[11px]">
        <span class="flex items-center gap-2 min-w-0">
          <svg class="w-3.5 h-3.5 shrink-0 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>
          <span class="sidebar-label truncate">Alat &amp; Sistem</span>
        </span>
        <span class="sidebar-label text-[10px] text-slate-400">▴</span>
      </button>
      <div id="clean-tools-popover" class="hidden absolute left-0 right-0 bottom-full mb-1.5 z-50 bg-slate-900 border border-slate-700 rounded-xl p-2 shadow-2xl space-y-1.5"></div>
    `;
    if (helpBtn && helpBtn.parentElement === footer) {
      footer.insertBefore(toolsSlot, helpBtn);
    } else {
      footer.prepend(toolsSlot);
    }
    const toolsBtn = document.getElementById('clean-tools-btn');
    const toolsPop = document.getElementById('clean-tools-popover');
    toolsBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      toolsPop?.classList.toggle('hidden');
    });
    document.addEventListener('click', (e) => {
      if (toolsPop && !toolsPop.contains(e.target) && !toolsBtn?.contains(e.target)) {
        toolsPop.classList.add('hidden');
      }
    });
  }

  const toolsPop = document.getElementById('clean-tools-popover');
  const wifiBtn = footer.querySelector('button[onclick*="bukaModalPairingKasir"]') || toolsPop?.querySelector('button[onclick*="bukaModalPairingKasir"]');
  const dbBtn = footer.querySelector('button[onclick*="bukaModalPengelolaDatabase"]') || toolsPop?.querySelector('button[onclick*="bukaModalPengelolaDatabase"]');
  const ctrlRow = footer.querySelector('.sidebar-controls-row') || toolsPop?.querySelector('.sidebar-controls-row');
  const modeBtn = document.getElementById('btn-ui-mode-toggle');

  if (clean) {
    if (userCard.previousElementSibling !== brand) {
      brand.insertAdjacentElement('afterend', userCard);
    }
    userCard.classList.add('clean-user-card-top');
    toolsSlot.classList.remove('hidden');
    [wifiBtn, dbBtn, ctrlRow, modeBtn].forEach((el) => {
      if (el && toolsPop && el.parentElement !== toolsPop) toolsPop.appendChild(el);
    });
  } else {
    toolsSlot.classList.add('hidden');
    toolsPop?.classList.add('hidden');
    [wifiBtn, dbBtn, ctrlRow, modeBtn].forEach((el) => {
      if (el && el.parentElement !== footer) {
        if (helpBtn && helpBtn.parentElement === footer) footer.insertBefore(el, helpBtn);
        else footer.appendChild(el);
      }
    });
    userCard.classList.remove('clean-user-card-top');
    if (userCard.parentElement !== footer) {
      footer.appendChild(userCard);
    }
  }
}

function setupHistoryPopover() {
  const slot = document.getElementById('clean-history-slot');
  if (!slot || slot.dataset.wired === '1') return;
  slot.dataset.wired = '1';
  slot.innerHTML = `
    <button type="button" id="clean-history-btn" class="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[11px] font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition">
      <svg class="w-3.5 h-3.5 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>
      <span>History</span>
      <span id="clean-history-count" class="px-1.5 py-0.2 rounded bg-slate-900 text-slate-300 font-mono text-[10px]">0</span>
    </button>
    <div id="clean-history-popover" class="hidden absolute right-2 top-full mt-1 z-50 w-64 bg-slate-900 border border-slate-700 rounded-xl p-2 shadow-2xl space-y-1">
      <div class="px-2 py-1 flex items-center justify-between gap-2 border-b border-slate-800">
        <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tab Terbuka</span>
        <button type="button" onclick="event.stopPropagation(); window.closeAllWorkspaceTabs && window.closeAllWorkspaceTabs();" class="text-[10px] font-semibold text-rose-400 hover:text-rose-300 cursor-pointer">Tutup Semua</button>
      </div>
      <div id="clean-history-list" class="max-h-64 overflow-y-auto space-y-1 pt-1"></div>
    </div>
  `;

  const btn = document.getElementById('clean-history-btn');
  const pop = document.getElementById('clean-history-popover');
  btn?.addEventListener('click', (e) => {
    e.stopPropagation();
    syncHistoryPopover();
    pop?.classList.toggle('hidden');
  });
  document.addEventListener('click', (e) => {
    if (pop && !pop.contains(e.target) && !btn?.contains(e.target)) {
      pop.classList.add('hidden');
    }
  });
}

function syncHistoryPopover() {
  const tabs = Array.isArray(window._openTabs) ? window._openTabs : [];
  const countEl = document.getElementById('clean-history-count');
  const listEl = document.getElementById('clean-history-list');
  if (countEl) countEl.textContent = String(tabs.length);
  if (!listEl) return;

  if (tabs.length === 0) {
    listEl.innerHTML = '<div class="p-2 text-[11px] text-slate-500 text-center">Belum ada tab aktif.</div>';
    return;
  }

  listEl.innerHTML = tabs.map((tab) => {
    const active = tab.id === window._activeOpenTabId;
    const label = tab.seq > 1 ? `${tab.label} #${tab.seq}` : tab.label;
    return `
      <div class="flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg text-xs cursor-pointer transition ${active ? 'bg-sky-600 text-white font-semibold' : 'text-slate-300 hover:bg-slate-800'}" onclick="window.selectOpenWorkspaceTab && window.selectOpenWorkspaceTab('${tab.id}'); document.getElementById('clean-history-popover')?.classList.add('hidden');">
        <span class="truncate">${label}</span>
        <button type="button" onclick="event.stopPropagation(); window.closeOpenWorkspaceTab && window.closeOpenWorkspaceTab('${tab.id}');" class="px-1.5 rounded hover:bg-black/20 text-[10px] cursor-pointer" title="Tutup tab">&times;</button>
      </div>
    `;
  }).join('');
}

function applyEmojiMode(clean) {
  const root = document.getElementById('app-shell');
  if (!root) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    const parent = node.parentElement;
    if (!parent) continue;
    const tag = parent.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'INPUT' || tag === 'TEXTAREA') continue;

    if (clean) {
      if (!originalTextMap.has(node)) {
        originalTextMap.set(node, node.nodeValue);
      }
      const cleaned = node.nodeValue.replace(EMOJI_RE, '').replace(/^\s{2,}/g, ' ');
      if (cleaned !== node.nodeValue) {
        node.nodeValue = cleaned;
      }
    } else if (originalTextMap.has(node)) {
      const orig = originalTextMap.get(node);
      if (orig !== undefined && node.nodeValue !== orig) {
        node.nodeValue = orig;
      }
    }
  }
}

function scheduleCleanSync() {
  if (stripScheduled) return;
  stripScheduled = true;
  requestAnimationFrame(() => {
    stripScheduled = false;
    if (isCleanMode()) {
      applyEmojiMode(true);
    }
    syncHistoryPopover();
  });
}

function getItemUoms(item, forBuy) {
  const baseCode = String(item.base_uom || 'PCS').toUpperCase();
  const list = Array.isArray(item.uomList) && item.uomList.length > 0
    ? item.uomList
    : (Array.isArray(item.uoms) && item.uoms.length > 0 ? item.uoms : null);
  if (list) {
    const mapped = list.map((u) => {
      const conv = Math.max(1, parseFloat(u.conversion) || 1);
      return {
        code: String(u.code || u.uom_code || u.uom_name || baseCode).toUpperCase(),
        conversion: conv,
        buy: parseInt(u.buy_price, 10) || Math.round((parseInt(item.buy_price, 10) || 0) * conv),
        sell: parseInt(u.price ?? u.sell_price, 10) || Math.round((parseInt(item.sell_price, 10) || 0) * conv)
      };
    });
    if (!mapped.some(u => u.code === baseCode)) {
      mapped.push({
        code: baseCode,
        conversion: 1,
        buy: parseInt(item.buy_price, 10) || 0,
        sell: parseInt(item.sell_price, 10) || 0
      });
    }
    mapped.sort((a, b) => b.conversion - a.conversion);
    return mapped;
  }
  return [{
    code: baseCode,
    conversion: 1,
    buy: parseInt(item.buy_price, 10) || 0,
    sell: parseInt(item.sell_price, 10) || 0
  }];
}

function renderThumbHtml(item) {
  const code = String(item.barcode || item.id || '');
  const src = getProductPhoto(code) || item.photo_url || item.image_url || item.foto || '';
  if (src) {
    return `<img src="${src}" alt="" class="w-9 h-9 rounded-lg object-cover border border-slate-700 shrink-0" />`;
  }
  return `
    <div class="w-9 h-9 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center text-slate-400 shrink-0">
      <svg class="w-4 h-4 opacity-75" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
    </div>
  `;
}

function renderCleanBeliCatalog() {
  const listEl = document.getElementById('clean-beli-catalog-list');
  if (!listEl) return;
  const q = (document.getElementById('clean-beli-search')?.value || '').trim().toLowerCase();
  const items = (window.cachedMasterItems || []).filter((it) => {
    const name = String(it.name || '').toLowerCase();
    const bc = String(it.barcode || it.id || '').toLowerCase();
    return !q || name.includes(q) || bc.includes(q);
  });

  if (items.length === 0) {
    listEl.innerHTML = '<div class="py-6 text-center text-xs text-slate-500">Belum ada produk ditemukan.</div>';
    return;
  }

  listEl.innerHTML = items.slice(0, 60).map((it) => {
    const bc = String(it.barcode || it.id || '');
    const uoms = getItemUoms(it, true);
    const curCode = (beliCatUom[bc] && uoms.some(u => u.code === beliCatUom[bc])) ? beliCatUom[bc] : uoms[0].code;
    const curObj = uoms.find(u => u.code === curCode) || uoms[0];
    return `
      <div class="py-2 px-2 flex items-center justify-between gap-2 hover:bg-slate-800/40 transition">
        <div class="flex items-center gap-2.5 min-w-0 flex-1">
          ${renderThumbHtml(it)}
          <div class="min-w-0">
            <div class="font-semibold text-white text-xs truncate">${it.name || '-'}</div>
            <div class="text-[10px] text-slate-400 font-mono truncate">${bc} &middot; Stok: ${parseInt(it.stock, 10) || 0} ${it.base_uom || 'PCS'}</div>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <select data-clean-beli-uom="${bc}" class="bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-[11px] font-semibold text-white">
            ${uoms.map(u => `<option value="${u.code}" ${u.code === curCode ? 'selected' : ''}>${u.code}</option>`).join('')}
          </select>
          <button type="button" data-clean-beli-add="${bc}" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-sky-600 border border-slate-700 hover:border-sky-500 text-slate-200 hover:text-white font-mono font-bold text-[11px] cursor-pointer transition">
            Rp ${curObj.buy.toLocaleString('id-ID')} +
          </button>
        </div>
      </div>
    `;
  }).join('');

  listEl.querySelectorAll('select[data-clean-beli-uom]').forEach((sel) => {
    sel.addEventListener('change', () => {
      const bc = sel.getAttribute('data-clean-beli-uom');
      beliCatUom[bc] = sel.value;
      const it = (window.cachedMasterItems || []).find(x => String(x.barcode || x.id) === bc);
      const btn = listEl.querySelector(`button[data-clean-beli-add="${CSS.escape(bc)}"]`);
      if (it && btn) {
        const uoms = getItemUoms(it, true);
        const uomObj = uoms.find(u => u.code === sel.value) || uoms[0];
        btn.textContent = `Rp ${uomObj.buy.toLocaleString('id-ID')} +`;
      }
    });
  });

  listEl.querySelectorAll('button[data-clean-beli-add]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bc = btn.getAttribute('data-clean-beli-add');
      const it = (window.cachedMasterItems || []).find(x => String(x.barcode || x.id) === bc);
      if (!it) return;
      const uoms = getItemUoms(it, true);
      const uomCode = beliCatUom[bc] || uoms[0].code;
      const uomObj = uoms.find(u => u.code === uomCode) || uoms[0];
      if (window.tambahItemKeGridBeli) {
        window.tambahItemKeGridBeli(bc, it.name || '-', uomObj.code, uomObj.buy, true);
      }
    });
  });
}

function renderCleanKasirCatalog() {
  const listEl = document.getElementById('clean-kasir-catalog-list');
  if (!listEl) return;
  const q = (document.getElementById('clean-kasir-search')?.value || '').trim().toLowerCase();
  const items = (window.cachedMasterItems || []).filter((it) => {
    const name = String(it.name || '').toLowerCase();
    const bc = String(it.barcode || it.id || '').toLowerCase();
    return !q || name.includes(q) || bc.includes(q);
  });

  if (items.length === 0) {
    listEl.innerHTML = '<div class="py-6 text-center text-xs text-slate-500">Belum ada produk ditemukan.</div>';
    return;
  }

  listEl.innerHTML = items.slice(0, 60).map((it) => {
    const bc = String(it.barcode || it.id || '');
    const uoms = getItemUoms(it, false);
    const curCode = (kasirCatUom[bc] && uoms.some(u => u.code === kasirCatUom[bc])) ? kasirCatUom[bc] : uoms[0].code;
    const curObj = uoms.find(u => u.code === curCode) || uoms[0];
    return `
      <div class="py-2 px-2 flex items-center justify-between gap-2 hover:bg-slate-800/40 transition">
        <div class="flex items-center gap-2.5 min-w-0 flex-1">
          ${renderThumbHtml(it)}
          <div class="min-w-0">
            <div class="font-semibold text-white text-xs truncate">${it.name || '-'}</div>
            <div class="text-[10px] text-slate-400 font-mono truncate">${bc} &middot; Stok: ${parseInt(it.stock, 10) || 0} ${it.base_uom || 'PCS'}</div>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <select data-clean-kasir-uom="${bc}" class="bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-[11px] font-semibold text-white">
            ${uoms.map(u => `<option value="${u.code}" ${u.code === curCode ? 'selected' : ''}>${u.code}</option>`).join('')}
          </select>
          <button type="button" data-clean-kasir-add="${bc}" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-sky-600 border border-slate-700 hover:border-sky-500 text-slate-200 hover:text-white font-mono font-bold text-[11px] cursor-pointer transition">
            Rp ${curObj.sell.toLocaleString('id-ID')} +
          </button>
        </div>
      </div>
    `;
  }).join('');

  listEl.querySelectorAll('select[data-clean-kasir-uom]').forEach((sel) => {
    sel.addEventListener('change', () => {
      const bc = sel.getAttribute('data-clean-kasir-uom');
      kasirCatUom[bc] = sel.value;
      const it = (window.cachedMasterItems || []).find(x => String(x.barcode || x.id) === bc);
      const btn = listEl.querySelector(`button[data-clean-kasir-add="${CSS.escape(bc)}"]`);
      if (it && btn) {
        const uoms = getItemUoms(it, false);
        const uomObj = uoms.find(u => u.code === sel.value) || uoms[0];
        btn.textContent = `Rp ${uomObj.sell.toLocaleString('id-ID')} +`;
      }
    });
  });

  listEl.querySelectorAll('button[data-clean-kasir-add]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bc = btn.getAttribute('data-clean-kasir-add');
      const it = (window.cachedMasterItems || []).find(x => String(x.barcode || x.id) === bc);
      if (!it) return;
      const uoms = getItemUoms(it, false);
      const uomCode = kasirCatUom[bc] || uoms[0].code;
      const uomObj = uoms.find(u => u.code === uomCode) || uoms[0];
      if (window.tambahItemKeranjang) {
        window.tambahItemKeranjang(it.name || '-', uomObj.sell, uomObj.code, bc);
      }
    });
  });
}

function renderCleanMirrorList(tbodyId, listId, searchId, mode) {
  const tbody = document.getElementById(tbodyId);
  const listEl = document.getElementById(listId);
  if (!tbody || !listEl) return;
  const q = (document.getElementById(searchId)?.value || '').trim().toLowerCase();
  const rows = Array.from(tbody.querySelectorAll('tr')).filter(r => r.querySelectorAll('td').length >= 4);

  if (rows.length === 0) {
    listEl.innerHTML = '<div class="py-6 text-center text-xs text-slate-500">Belum ada data untuk dipilih.</div>';
    return;
  }

  const html = rows.map((tr, idx) => {
    const cells = tr.querySelectorAll('td');
    const title = (cells[1]?.innerText || '').trim();
    const sub = (cells[2]?.innerText || '').trim();
    const extra = (cells[4]?.innerText || cells[3]?.innerText || '').trim();
    const matchText = (title + ' ' + sub + ' ' + extra).toLowerCase();
    if (q && !matchText.includes(q)) return '';

    if (mode === 'check') {
      const cb = tr.querySelector('input[type="checkbox"]');
      const checked = !!cb?.checked;
      return `
        <div data-mirror-idx="${idx}" class="py-2 px-2 flex items-center justify-between gap-2 hover:bg-slate-800/40 cursor-pointer transition">
          <div class="min-w-0 flex-1">
            <div class="font-semibold text-white text-xs truncate">${title || '-'}</div>
            <div class="text-[10px] text-slate-400 truncate">${sub} &middot; ${extra}</div>
          </div>
          <button type="button" class="px-2.5 py-1 rounded-lg border text-[11px] font-semibold shrink-0 cursor-pointer ${checked ? 'bg-sky-600 border-sky-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-300'}">
            ${checked ? 'Dipilih' : '+ Pilih'}
          </button>
        </div>
      `;
    }

    return `
      <div data-mirror-idx="${idx}" class="py-2 px-2 flex items-center justify-between gap-2 hover:bg-slate-800/40 transition">
        <div class="min-w-0 flex-1">
          <div class="font-semibold text-white text-xs truncate">${title || '-'}</div>
          <div class="text-[10px] text-slate-400 truncate">${sub} &middot; ${extra}</div>
        </div>
        <button type="button" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-sky-600 border border-slate-700 hover:border-sky-500 text-slate-200 hover:text-white text-[11px] font-semibold shrink-0 cursor-pointer">
          +1 Retur
        </button>
      </div>
    `;
  }).join('');

  listEl.innerHTML = html || '<div class="py-6 text-center text-xs text-slate-500">Tidak ada item cocok.</div>';
  listEl.querySelectorAll('[data-mirror-idx]').forEach((el) => {
    el.addEventListener('click', () => {
      const i = parseInt(el.getAttribute('data-mirror-idx'), 10);
      const tr = rows[i];
      if (!tr) return;
      if (mode === 'check') {
        const cb = tr.querySelector('input[type="checkbox"]');
        if (cb) {
          cb.checked = !cb.checked;
          cb.dispatchEvent(new Event('change', { bubbles: true }));
        }
      } else {
        const cb = tr.querySelector('input[type="checkbox"]');
        if (cb && !cb.checked) {
          cb.checked = true;
          cb.dispatchEvent(new Event('change', { bubbles: true }));
        }
        const numInps = Array.from(tr.querySelectorAll('input[type="number"]'));
        const qtyInp = numInps[0];
        if (qtyInp) {
          qtyInp.value = String((parseFloat(qtyInp.value) || 0) + 1);
          qtyInp.dispatchEvent(new Event('input', { bubbles: true }));
          qtyInp.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
      renderCleanMirrorList(tbodyId, listId, searchId, mode);
    });
  });
}

function refreshCleanCatalogs() {
  renderCleanBeliCatalog();
  renderCleanKasirCatalog();
  renderCleanMirrorList('ph-invoice-tbody', 'clean-ph-catalog-list', 'clean-ph-search', 'check');
  renderCleanMirrorList('pp-invoice-tbody', 'clean-pp-catalog-list', 'clean-pp-search', 'check');
  renderCleanMirrorList('retur-beli-tbody', 'clean-rb-catalog-list', 'clean-rb-search', 'retur');
  renderCleanMirrorList('tbody-retur-jual-items', 'clean-rj-catalog-list', 'clean-rj-search', 'retur');
}

export function setUiMode(mode) {
  const isClean = mode === 'clean';
  try { localStorage.setItem(UI_MODE_KEY, isClean ? 'clean' : 'advance'); } catch (_) {}
  document.documentElement.classList.toggle('ui-mode-clean', isClean);

  const label = document.getElementById('btn-ui-mode-label');
  if (label) label.textContent = isClean ? 'Mode Advance' : 'Mode Clean';

  injectNavIcons();
  setupHistoryPopover();
  setupSidebarCleanLayout(isClean);
  applyEmojiMode(isClean);
  syncHistoryPopover();
  refreshCleanCatalogs();
}

export function toggleUiMode() {
  setUiMode(isCleanMode() ? 'advance' : 'clean');
}

function setupSplitResizers() {
  const SPLIT_KEY = 'fpos26_clean_split_pct';
  const applyPct = (pct) => {
    const safe = Math.min(65, Math.max(22, Number(pct) || 38));
    document.querySelectorAll('.clean-split-grid').forEach((grid) => {
      grid.style.setProperty('--clean-split-left', `${safe.toFixed(1)}%`);
    });
    return safe;
  };

  let savedPct = 38;
  try {
    const raw = parseFloat(localStorage.getItem(SPLIT_KEY));
    if (!Number.isNaN(raw)) savedPct = raw;
  } catch (_) {}
  applyPct(savedPct);

  document.querySelectorAll('.clean-split-grid').forEach((grid) => {
    const left = grid.querySelector('.clean-only-catalog');
    const right = grid.querySelector('.clean-split-right');
    if (!left || !right || grid.querySelector(':scope > .clean-split-resizer')) return;

    const resizer = document.createElement('div');
    resizer.className = 'clean-split-resizer';
    resizer.setAttribute('role', 'separator');
    resizer.setAttribute('aria-orientation', 'vertical');
    resizer.title = 'Geser kiri/kanan untuk ubah lebar kolom (klik 2x untuk reset)';
    grid.insertBefore(resizer, right);

    let dragging = false;
    let lastPct = savedPct;

    resizer.addEventListener('pointerdown', (e) => {
      dragging = true;
      resizer.classList.add('is-dragging');
      try { resizer.setPointerCapture(e.pointerId); } catch (_) {}
      e.preventDefault();
    });

    resizer.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const rect = grid.getBoundingClientRect();
      if (rect.width <= 0) return;
      lastPct = applyPct(((e.clientX - rect.left) / rect.width) * 100);
    });

    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      resizer.classList.remove('is-dragging');
      try { resizer.releasePointerCapture(e.pointerId); } catch (_) {}
      try { localStorage.setItem(SPLIT_KEY, String(lastPct)); } catch (_) {}
    };

    resizer.addEventListener('pointerup', endDrag);
    resizer.addEventListener('pointercancel', endDrag);
    resizer.addEventListener('dblclick', () => {
      lastPct = applyPct(38);
      try { localStorage.setItem(SPLIT_KEY, '38'); } catch (_) {}
    });
  });
}

export function initCleanModeService() {
  window.setUiMode = setUiMode;
  window.toggleUiMode = toggleUiMode;
  window.refreshCleanCatalogs = refreshCleanCatalogs;
  window.renderCleanBeliCatalog = renderCleanBeliCatalog;
  window.renderCleanKasirCatalog = renderCleanKasirCatalog;
  window.getProductPhoto = getProductPhoto;
  window.setProductPhoto = setProductPhoto;
  window.loadItemPhotoPreview = loadItemPhotoPreview;
  window.commitPendingItemPhoto = commitPendingItemPhoto;

  setupSplitResizers();

  document.querySelectorAll('#app-ribbon-nav button').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sb = document.getElementById('app-header-bar');
      if (sb && !sb.classList.contains('sidebar-collapsed')) {
        sb.classList.add('sidebar-collapsed');
        try { localStorage.setItem('fpos26_sidebar_collapsed', '1'); } catch (_) {}
      }
    });
  });

  document.getElementById('clean-beli-search')?.addEventListener('input', renderCleanBeliCatalog);
  document.getElementById('clean-beli-search')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const realInp = document.getElementById('beli-f-barcode-input');
      if (realInp) {
        realInp.value = e.target.value;
        if (window.tambahItemKeGridBeliManual) window.tambahItemKeGridBeliManual();
        e.target.value = '';
        renderCleanBeliCatalog();
      }
    }
  });

  document.getElementById('clean-kasir-search')?.addEventListener('input', renderCleanKasirCatalog);
  document.getElementById('clean-kasir-search')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const realInp = document.getElementById('pj-barcode-input');
      if (realInp) {
        realInp.value = e.target.value;
        if (window.tambahItemKeKasirManual) window.tambahItemKeKasirManual();
        e.target.value = '';
        renderCleanKasirCatalog();
      }
    }
  });

  document.getElementById('clean-ph-search')?.addEventListener('input', () => renderCleanMirrorList('ph-invoice-tbody', 'clean-ph-catalog-list', 'clean-ph-search', 'check'));
  document.getElementById('clean-pp-search')?.addEventListener('input', () => renderCleanMirrorList('pp-invoice-tbody', 'clean-pp-catalog-list', 'clean-pp-search', 'check'));
  document.getElementById('clean-rb-search')?.addEventListener('input', () => renderCleanMirrorList('retur-beli-tbody', 'clean-rb-catalog-list', 'clean-rb-search', 'retur'));
  document.getElementById('clean-rj-search')?.addEventListener('input', () => renderCleanMirrorList('tbody-retur-jual-items', 'clean-rj-catalog-list', 'clean-rj-search', 'retur'));

  const fotoInp = document.getElementById('item-f-foto-input');
  fotoInp?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const max = 160;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        const compressed = canvas.toDataURL('image/jpeg', 0.78);
        window._pendingItemPhoto = compressed;
        renderPhotoPreviewBox(compressed);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

  document.getElementById('item-f-foto-clear')?.addEventListener('click', () => {
    window._pendingItemPhoto = '';
    if (fotoInp) fotoInp.value = '';
    renderPhotoPreviewBox('');
  });

  const shell = document.getElementById('app-shell');
  if (shell && !cleanObserver) {
    cleanObserver = new MutationObserver(() => {
      scheduleCleanSync();
    });
    cleanObserver.observe(shell, { childList: true, subtree: true });
  }

  [
    ['ph-invoice-tbody', 'clean-ph-catalog-list', 'clean-ph-search', 'check'],
    ['pp-invoice-tbody', 'clean-pp-catalog-list', 'clean-pp-search', 'check'],
    ['retur-beli-tbody', 'clean-rb-catalog-list', 'clean-rb-search', 'retur'],
    ['tbody-retur-jual-items', 'clean-rj-catalog-list', 'clean-rj-search', 'retur']
  ].forEach(([tbodyId, listId, searchId, mode]) => {
    const tb = document.getElementById(tbodyId);
    if (!tb) return;
    new MutationObserver(() => {
      renderCleanMirrorList(tbodyId, listId, searchId, mode);
    }).observe(tb, { childList: true, subtree: true });
  });

  let saved = 'advance';
  try { saved = localStorage.getItem(UI_MODE_KEY) || 'advance'; } catch (_) {}
  setUiMode(saved === 'clean' ? 'clean' : 'advance');
}
