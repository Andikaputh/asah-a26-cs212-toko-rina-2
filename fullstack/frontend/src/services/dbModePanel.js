/**
 * dbModePanel.js
 * Panel manajemen Mode Database: OFFLINE (SQLite Lokal) <-> ONLINE (PostgreSQL)
 * Mendukung penuh baik Node.js backend (`server.js`) maupun Android APK mandiri (`PosLocalServer.java`).
 */

const MODE_STORAGE_KEY = 'fpos_hybrid_mode';

function getSavedLocalMode() {
  try {
    const val = localStorage.getItem(MODE_STORAGE_KEY);
    if (val === 'OFFLINE' || val === 'ONLINE') return val;
  } catch (_) {}
  return 'ONLINE';
}

function saveLocalMode(mode) {
  const norm = String(mode || '').toUpperCase() === 'OFFLINE' ? 'OFFLINE' : 'ONLINE';
  try { localStorage.setItem(MODE_STORAGE_KEY, norm); } catch (_) {}
  return norm;
}

// Set synchronously saat boot agar setMainRole & Android Internet Guard langsung tahu mode aktif
window.__fposDbMode = getSavedLocalMode();

function resolveApiBase() {
  if (typeof window.getApiBase === 'function') {
    return window.getApiBase();
  }
  const pairedIp = localStorage.getItem('tokorina_server_ip');
  const pairedPort = localStorage.getItem('tokorina_server_port') || '5002';
  const proto = window.location.protocol;
  const port = window.location.port;
  const host = window.location.hostname;
  if (proto.startsWith('http') && (port === '5000' || port === '5002' || port === '5173')) {
    if (!pairedIp || host === pairedIp || host === 'localhost' || host === '127.0.0.1') {
      return '';
    }
  }
  if (pairedIp && pairedIp.trim() !== '') {
    return `http://${pairedIp.trim()}:${pairedPort}`;
  }
  return 'http://localhost:5002';
}

let currentModeState = {
  mode: getSavedLocalMode(),
  engine: getSavedLocalMode() === 'ONLINE' ? 'postgresql' : 'sqlite',
  postgresConfigured: false,
  postgresUrlMasked: '',
  lastError: null,
};

let selectedDraftMode = currentModeState.mode;

async function applyModeSwitchUnified(nextMode, postgresUrl) {
  const targetMode = String(nextMode || '').toUpperCase() === 'OFFLINE' ? 'OFFLINE' : 'ONLINE';
  try {
    const activeStore = localStorage.getItem('tokorina_active_store_id') || 'TOKO-RINA-2';
    const res = await fetch(`${resolveApiBase()}/api/mode/switch`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Store-Id': activeStore,
      },
      body: JSON.stringify({
        mode: targetMode,
        postgresUrl: postgresUrl !== undefined && postgresUrl !== '' ? postgresUrl : undefined,
      }),
    });
    if (res.status === 404) {
      // Android PosLocalServer.java tidak memiliki /api/mode/switch -> switch lokal di APK
      saveLocalMode(targetMode);
      return {
        success: true,
        localOnly: true,
        mode: targetMode,
        engine: targetMode === 'ONLINE' ? 'android_online' : 'sqlite',
      };
    }
    const data = await res.json();
    if (!res.ok || !data || !data.success) {
      return { success: false, message: data?.message || 'Periksa konfigurasi PostgreSQL.' };
    }
    saveLocalMode(data.mode);
    try {
      [
        'pos_cached_master_items',
        'pos_cached_transactions',
        'pos_cached_purchases',
        'pos_cached_suppliers',
        'pos_cached_customers',
        'pos_cached_debt_payments',
        'pos_cached_piutang_payments',
        'pos_cached_returns',
        'pos_cached_cash_transfers',
        'pos_cached_stock_opnames',
        'pos_cached_transfers',
        'pos_cached_conversions',
        'pos_recent_sales_orders',
      ].forEach((k) => localStorage.removeItem(k));
    } catch (_) {}
    return data;
  } catch (err) {
    // Jika berjalan di APK mandiri tanpa Node.js
    saveLocalMode(targetMode);
    return {
      success: true,
      localOnly: true,
      mode: targetMode,
      engine: targetMode === 'ONLINE' ? 'android_online' : 'sqlite',
    };
  }
}

function syncSidebarAndOfflineLock(mode) {
  const norm = saveLocalMode(mode);
  const isOnline = norm === 'ONLINE';
  const dbLabel = document.getElementById('sidebar-db-label');
  if (dbLabel) {
    dbLabel.textContent = isOnline ? 'PostgreSQL (Online)' : 'Database Lokal';
  }
  if (isOnline) {
    const lockOverlay = document.getElementById('offline-internet-lock-overlay');
    if (lockOverlay) lockOverlay.classList.add('hidden');
    const strictOverlay = document.getElementById('strict-offline-lock-overlay');
    if (strictOverlay) strictOverlay.remove();
  }
  window.__fposDbMode = norm;

  const optChk = document.getElementById('cfg-opt-strict-offline');
  if (optChk) {
    optChk.checked = !isOnline;
    if (optChk.dataset.modeBound !== '1') {
      optChk.dataset.modeBound = '1';
      optChk.addEventListener('change', async () => {
        const nextMode = optChk.checked ? 'OFFLINE' : 'ONLINE';
        const data = await applyModeSwitchUnified(nextMode);
        if (data && data.success) {
          currentModeState = { ...currentModeState, ...data };
          selectedDraftMode = data.mode;
          syncSidebarAndOfflineLock(data.mode);
          if (typeof window.syncRadarTabVisibility === 'function') {
            window.syncRadarTabVisibility(data.mode);
          }
          renderDbModePanel();
          if (data.localOnly) {
            if (data.mode === 'ONLINE' && typeof window.switchRibbonTab === 'function') {
              window.switchRibbonTab('radar-pasar');
            }
          } else {
            window.location.reload();
          }
        } else {
          optChk.checked = !optChk.checked;
          alert(`❌ Gagal pindah ke Mode ${nextMode}: ${data?.message || 'Periksa konfigurasi PostgreSQL di Backup & Restore.'}`);
        }
      });
    }
  }
}

function setStatusMsg(text, type = 'info') {
  const el = document.getElementById('db-mode-feedback');
  if (!el) return;
  el.classList.remove(
    'hidden',
    'text-emerald-300',
    'bg-emerald-500/10',
    'border-emerald-500/30',
    'text-rose-300',
    'bg-rose-500/10',
    'border-rose-500/30',
    'text-sky-300',
    'bg-sky-500/10',
    'border-sky-500/30'
  );
  if (type === 'success') {
    el.classList.add('text-emerald-300', 'bg-emerald-500/10', 'border-emerald-500/30');
  } else if (type === 'error') {
    el.classList.add('text-rose-300', 'bg-rose-500/10', 'border-rose-500/30');
  } else {
    el.classList.add('text-sky-300', 'bg-sky-500/10', 'border-sky-500/30');
  }
  el.textContent = text;
}

function renderOnlineSection() {
  const isOnlineActive = currentModeState.mode === 'ONLINE';
  const readyBadge = currentModeState.postgresConfigured
    ? '<span class="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[11px] font-bold">✓ Server Cloud Siap</span>'
    : '<span class="px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30 text-[11px] font-bold">🌐 Mode Online Aktif</span>';

  return `
    <div class="space-y-3 pt-3 border-t border-slate-800">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 text-xs">
        <div class="space-y-1">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="font-bold text-white">Koneksi Cloud Database (PostgreSQL)</span>
            ${readyBadge}
          </div>
          <p class="text-[11px] text-slate-400">
            ${currentModeState.postgresConfigured
              ? 'Konfigurasi server cloud sudah tersedia di sistem. Klik aktifkan untuk langsung terhubung.'
              : 'Mode Online mengaktifkan Tab 1 Radar Pasar & akses internet penuh. Untuk sinkronisasi PostgreSQL, hubungkan ke server Node.js.'}
          </p>
        </div>
        <button type="button" id="db-mode-btn-apply" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer transition whitespace-nowrap shadow shrink-0">
          ${isOnlineActive ? '🔄 Terapkan Ulang Mode Online' : '✅ Aktifkan Mode Online'}
        </button>
      </div>

      <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-900/50 border border-slate-800 rounded-xl p-3.5">
        <div class="text-[11px] text-slate-400">
          <strong class="text-slate-200">Pengelola DB Online:</strong>
          <span>Ekspor, Restore, dan Reset khusus untuk <b>Database Online</b>.</span>
        </div>
        <div class="flex items-center gap-2 flex-wrap shrink-0">
          <button type="button" id="db-mode-btn-export-json" class="px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 font-bold text-xs cursor-pointer transition">
            📦 Ekspor JSON Online
          </button>
          <button type="button" id="db-mode-btn-import-json" class="px-3 py-1.5 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 text-sky-300 border border-sky-500/40 font-bold text-xs cursor-pointer transition">
            📥 Restore JSON Online
          </button>
          <input type="file" id="db-mode-inp-import-json" accept=".json,application/json" class="hidden" />
          <button type="button" id="db-mode-btn-export-sql" class="px-3 py-1.5 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/40 font-bold text-xs cursor-pointer transition">
            🗄️ Ekspor SQL (.sql)
          </button>
          <button type="button" id="db-mode-btn-wipe-online" class="px-3 py-1.5 rounded-xl bg-rose-700 hover:bg-rose-600 text-white border border-rose-500/50 font-bold text-xs cursor-pointer transition" title="Kosongkan khusus DB Online tanpa menyentuh DB Offline">
            🗑️ Hapus / Reset DB Online
          </button>
        </div>
      </div>

      <details class="bg-slate-900/40 border border-slate-800/80 rounded-xl p-3 text-xs">
        <summary class="cursor-pointer font-semibold text-slate-400 hover:text-slate-200 select-none">
          ⚙️ Konfigurasi Server Lanjutan (Khusus IT / Self-Hosted)
        </summary>
        <div class="mt-3 space-y-2">
          <label class="block font-semibold text-slate-300">PostgreSQL Connection URL (Opsional — override <code>DATABASE_URL</code> di <code>.env</code>)</label>
          <div class="flex flex-col md:flex-row gap-2">
            <input
              type="text"
              id="db-mode-pg-url"
              placeholder="postgresql://user:password@host:5432/nama_database?sslmode=require"
              value=""
              class="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white focus:border-sky-500 focus:outline-none"
            />
            <button type="button" id="db-mode-btn-test" class="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 font-bold cursor-pointer transition whitespace-nowrap">
              🔌 Tes Koneksi PostgreSQL
            </button>
          </div>
          ${currentModeState.postgresUrlMasked ? `<p class="text-[11px] text-slate-400 font-mono">Server aktif tersimpan: ${currentModeState.postgresUrlMasked}</p>` : ''}
        </div>
      </details>
    </div>
  `;
}

function renderOfflineActionBar() {
  if (currentModeState.mode === 'OFFLINE') return '';
  return `
    <div class="pt-3 border-t border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
      <span class="text-slate-400">Saat ini aplikasi berjalan di <b>Mode Online</b>. Klik tombol di samping untuk kembali ke <b>Mode Offline (SQLite Lokal)</b>.</span>
      <button type="button" id="db-mode-btn-apply" class="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer transition whitespace-nowrap shadow shrink-0">
        💾 Aktifkan Mode Offline
      </button>
    </div>
  `;
}

function renderSyncBridgeCard() {
  return `
    <div id="db-sync-bridge-card" class="bg-slate-900/70 border border-slate-800 rounded-xl p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
      <div class="space-y-1 text-xs">
        <div class="font-bold text-white flex items-center gap-1.5">
          <span>🔄</span> Sinkronisasi Antar Database (Online ↔ Offline)
        </div>
        <p class="text-[11px] text-slate-400">DB Online dan DB Offline terpisah. Gunakan tombol di samping untuk menyalin data antar keduanya kapan saja.</p>
        <div id="db-mode-split-counts" class="font-mono text-[11px] text-sky-400"></div>
      </div>
      <div class="flex items-center gap-2 flex-wrap shrink-0">
        <button type="button" id="db-mode-btn-sync-on-to-off" class="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs cursor-pointer transition shadow" title="Salin data DB Online ke DB Offline">
          🔄 Sync Online → Offline
        </button>
        <button type="button" id="db-mode-btn-sync-off-to-on" class="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs cursor-pointer transition shadow" title="Salin data DB Offline ke DB Online">
          🔄 Sync Offline → Online
        </button>
      </div>
    </div>
  `;
}

function renderDbModePanel() {
  const container = document.getElementById('db-mode-hybrid-panel');
  if (!container) return;

  const isOnlineActive = currentModeState.mode === 'ONLINE';
  const badgeClass = isOnlineActive
    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
    : 'bg-sky-500/20 text-sky-300 border-sky-500/40';
  const badgeText = isOnlineActive ? '🌐 ONLINE — PostgreSQL' : '💾 OFFLINE — SQLite Lokal';

  container.innerHTML = `
    <div class="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-4">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div>
          <h4 class="text-sm font-bold text-white flex items-center gap-2">
            <span>🔄</span> Mode Database Toko (Offline SQLite ↔ Online PostgreSQL)
          </h4>
          <p class="text-[11px] text-slate-400">Pilih mode operasional toko: lokal tanpa internet atau cloud PostgreSQL.</p>
        </div>
        <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${badgeClass}">
          ${badgeText}
        </span>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <label class="flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition ${selectedDraftMode === 'OFFLINE' ? 'bg-sky-500/10 border-sky-500/50 text-white' : 'bg-slate-900 border-slate-800 text-slate-300'}">
          <input type="radio" name="db-mode-radio" value="OFFLINE" ${selectedDraftMode === 'OFFLINE' ? 'checked' : ''} class="mt-0.5 accent-sky-500" />
          <div>
            <div class="font-bold">💾 Mode Offline (SQLite Lokal)</div>
            <div class="text-[11px] text-slate-400 mt-0.5">100% lokal di perangkat tanpa internet. Mendukung backup file <code>.sqlite</code> &amp; Wi-Fi Direct LAN.</div>
          </div>
        </label>

        <label class="flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition ${selectedDraftMode === 'ONLINE' ? 'bg-emerald-500/10 border-emerald-500/50 text-white' : 'bg-slate-900 border-slate-800 text-slate-300'}">
          <input type="radio" name="db-mode-radio" value="ONLINE" ${selectedDraftMode === 'ONLINE' ? 'checked' : ''} class="mt-0.5 accent-emerald-500" />
          <div>
            <div class="font-bold">🌐 Mode Online (Cloud PostgreSQL)</div>
            <div class="text-[11px] text-slate-400 mt-0.5">Terhubung ke server database online. Mendukung ekspor/restore <code>.json</code> &amp; <code>.sql</code>.</div>
          </div>
        </label>
      </div>

      ${selectedDraftMode === 'ONLINE' ? renderOnlineSection() : renderOfflineActionBar()}

      ${renderSyncBridgeCard()}

      ${currentModeState.lastError ? `<p class="text-[11px] text-amber-300">⚠️ Catatan startup terakhir: ${currentModeState.lastError}</p>` : ''}
      <div id="db-mode-feedback" class="hidden text-xs px-3 py-2 rounded-xl border font-medium"></div>
    </div>
  `;

  container.querySelectorAll('input[name="db-mode-radio"]').forEach((radio) => {
    radio.addEventListener('change', (e) => {
      selectedDraftMode = e.target.value;
      renderDbModePanel();
    });
  });

  document.getElementById('db-mode-btn-test')?.addEventListener('click', handleTestPostgres);
  document.getElementById('db-mode-btn-apply')?.addEventListener('click', handleSwitchMode);
  document.getElementById('db-mode-btn-export-json')?.addEventListener('click', () => downloadTargetFile('/api/mode/export-json?target=ONLINE', 'rinaflow_online_backup.json'));
  document.getElementById('db-mode-btn-export-sql')?.addEventListener('click', () => downloadTargetFile('/api/mode/export-sql?target=ONLINE', 'rinaflow_online_dump.sql'));
  document.getElementById('db-mode-btn-import-json')?.addEventListener('click', () => {
    document.getElementById('db-mode-inp-import-json')?.click();
  });
  document.getElementById('db-mode-inp-import-json')?.addEventListener('change', handleImportJson);
  document.getElementById('db-mode-btn-sync-on-to-off')?.addEventListener('click', () => handleSyncDatabases('ONLINE_TO_OFFLINE'));
  document.getElementById('db-mode-btn-sync-off-to-on')?.addEventListener('click', () => handleSyncDatabases('OFFLINE_TO_ONLINE'));
  document.getElementById('db-mode-btn-wipe-online')?.addEventListener('click', handleWipeOnlineDb);
  const offlineSection = document.getElementById('offline-db-backup-section');
  if (offlineSection) {
    offlineSection.classList.toggle('hidden', selectedDraftMode !== 'OFFLINE');
  }
  refreshSplitDbCounts();
}

async function fetchDbModeStatus() {
  try {
    const activeStore = localStorage.getItem('tokorina_active_store_id') || 'TOKO-RINA-2';
    const res = await fetch(`${resolveApiBase()}/api/mode`, {
      cache: 'no-store',
      headers: { 'X-Store-Id': activeStore },
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.success) {
        currentModeState = data;
        selectedDraftMode = data.mode || 'ONLINE';
        syncSidebarAndOfflineLock(currentModeState.mode);
        if (typeof window.syncRadarTabVisibility === 'function') {
          window.syncRadarTabVisibility(currentModeState.mode);
        }
        renderDbModePanel();
        return;
      }
    }
  } catch (_) {}

  // Fallback untuk Android APK mandiri (PosLocalServer.java)
  const localMode = getSavedLocalMode();
  currentModeState = {
    mode: localMode,
    engine: localMode === 'ONLINE' ? 'android_online' : 'sqlite',
    postgresConfigured: false,
    postgresUrlMasked: '',
    lastError: null,
  };
  selectedDraftMode = localMode;
  syncSidebarAndOfflineLock(localMode);
  if (typeof window.syncRadarTabVisibility === 'function') {
    window.syncRadarTabVisibility(localMode);
  }
  renderDbModePanel();
}

async function handleTestPostgres() {
  const urlInput = document.getElementById('db-mode-pg-url')?.value.trim();
  setStatusMsg('Sedang menguji koneksi ke PostgreSQL...', 'info');
  try {
    const res = await fetch(`${resolveApiBase()}/api/mode/test-postgres`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ postgresUrl: urlInput || undefined }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      setStatusMsg(`❌ ${data.message || 'Koneksi PostgreSQL gagal.'}`, 'error');
      return;
    }
    setStatusMsg(`✅ Terhubung ke PostgreSQL (${data.database || 'db'}) dalam ${data.latencyMs} ms.`, 'success');
  } catch (err) {
    setStatusMsg(`❌ Error jaringan: ${err.message}`, 'error');
  }
}

async function handleSwitchMode() {
  const urlInput = document.getElementById('db-mode-pg-url')?.value.trim();
  setStatusMsg(`Menyimpan & mengaktifkan mode ${selectedDraftMode}...`, 'info');
  const data = await applyModeSwitchUnified(selectedDraftMode, urlInput);
  if (!data || !data.success) {
    setStatusMsg(`❌ Gagal pindah mode: ${data?.message || 'Periksa konfigurasi server PostgreSQL.'}`, 'error');
    return;
  }
  currentModeState = { ...currentModeState, ...data };
  selectedDraftMode = data.mode;
  syncSidebarAndOfflineLock(currentModeState.mode);
  if (typeof window.syncRadarTabVisibility === 'function') {
    window.syncRadarTabVisibility(currentModeState.mode);
  }
  renderDbModePanel();
  setStatusMsg(`✅ Mode berhasil diubah ke ${data.mode} (${data.engine}).`, 'success');
  if (!data.localOnly) {
    setTimeout(() => window.location.reload(), 900);
  }
}

async function handleImportJson(event) {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (!file) return;

  if (!confirm(`Restore / migrasi seluruh data dari "${file.name}" ke database aktif (${currentModeState.engine})?\nData saat ini pada database aktif akan digantikan oleh isi file JSON ini.`)) {
    return;
  }

  setStatusMsg('Mengimpor data JSON Snapshot ke DB Online...', 'info');
  try {
    const activeStore = localStorage.getItem('tokorina_active_store_id') || 'TOKO-RINA-2';
    const text = await file.text();
    const parsed = JSON.parse(text);
    const res = await fetch(`${resolveApiBase()}/api/mode/import-json?target=ONLINE`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Store-Id': activeStore,
      },
      body: JSON.stringify(parsed),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      setStatusMsg(`❌ Gagal impor JSON: ${data.message || data.error || 'Format tidak valid.'}`, 'error');
      return;
    }
    try {
      [
        'pos_cached_master_items', 'pos_cached_transactions', 'pos_cached_purchases',
        'pos_cached_suppliers', 'pos_cached_customers', 'pos_cached_debt_payments',
        'pos_cached_piutang_payments', 'pos_cached_returns', 'pos_cached_cash_transfers',
        'pos_cached_stock_opnames', 'pos_cached_transfers', 'pos_cached_conversions',
        'pos_recent_sales_orders',
      ].forEach((k) => localStorage.removeItem(k));
    } catch (_) {}
    const srcCounts = data.restoredCounts || data.counts || {};
    const totalRows = Object.values(srcCounts).reduce((sum, n) => sum + Number(n || 0), 0);
    setStatusMsg(`✅ Berhasil memulihkan ${totalRows} baris data ke DB Online. Memuat ulang...`, 'success');
    setTimeout(() => window.location.reload(), 900);
  } catch (err) {
    setStatusMsg(`❌ Gagal membaca/impor file JSON: ${err.message}`, 'error');
  }
}

async function downloadTargetFile(endpointPath, fallbackName) {
  try {
    const activeStore = localStorage.getItem('tokorina_active_store_id') || 'TOKO-RINA-2';
    const res = await fetch(`${resolveApiBase()}${endpointPath}`, {
      cache: 'no-store',
      headers: { 'X-Store-Id': activeStore },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const disp = res.headers.get('Content-Disposition') || '';
    const fnMatch = disp.match(/filename="?([^";]+)"?/i);
    const filename = (fnMatch && fnMatch[1]) ? fnMatch[1] : fallbackName;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    setStatusMsg(`✅ Berkas "${filename}" berhasil diunduh.`, 'success');
  } catch (err) {
    setStatusMsg(`❌ Gagal mengunduh berkas: ${err.message}`, 'error');
  }
}

async function refreshSplitDbCounts() {
  const el = document.getElementById('db-mode-split-counts');
  if (!el) return;
  try {
    const activeStore = localStorage.getItem('tokorina_active_store_id') || 'TOKO-RINA-2';
    const res = await fetch(`${resolveApiBase()}/api/database/info`, {
      cache: 'no-store',
      headers: { 'X-Store-Id': activeStore },
    });
    const info = await res.json();
    if (info && info.onlineStats && info.offlineStats) {
      el.textContent = `Status Terpisah → DB Online: ${info.onlineStats.items} item, ${info.onlineStats.transactions} transaksi | DB Offline: ${info.offlineStats.items} item, ${info.offlineStats.transactions} transaksi`;
    }
  } catch (_) {}
}

window.refreshSplitDbCounts = refreshSplitDbCounts;

async function handleSyncDatabases(direction) {
  const label = direction === 'OFFLINE_TO_ONLINE' ? 'DB Offline → DB Online' : 'DB Online → DB Offline';
  if (!confirm(`Sinkronkan seluruh data dari ${label}?\nData tujuan akan diperbarui mengikuti sumber.`)) return;
  setStatusMsg(`Menyinkronkan ${label}...`, 'info');
  try {
    const activeStore = localStorage.getItem('tokorina_active_store_id') || 'TOKO-RINA-2';
    const res = await fetch(`${resolveApiBase()}/api/mode/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Store-Id': activeStore },
      body: JSON.stringify({ direction }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      setStatusMsg(`❌ Gagal sinkronisasi: ${data?.message || data?.error || 'Server error'}`, 'error');
      return;
    }
    setStatusMsg(`✅ ${data.message}`, 'success');
    await refreshSplitDbCounts();
    setTimeout(() => window.location.reload(), 900);
  } catch (err) {
    setStatusMsg(`❌ Error sinkronisasi: ${err.message}`, 'error');
  }
}

async function handleWipeOnlineDb() {
  const txt = prompt('⚠️ HAPUS KHUSUS DB ONLINE:\nData DB Offline tidak akan terpengaruh.\nKetik "HAPUS ONLINE" untuk mengosongkan DB Online:');
  if (txt !== 'HAPUS ONLINE') {
    if (txt !== null) alert('❌ Konfirmasi dibatalkan.');
    return;
  }
  setStatusMsg('Mengosongkan DB Online...', 'info');
  try {
    const activeStore = localStorage.getItem('tokorina_active_store_id') || 'TOKO-RINA-2';
    const res = await fetch(`${resolveApiBase()}/api/database/wipe?target=ONLINE`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Store-Id': activeStore },
      body: JSON.stringify({ target: 'ONLINE' }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      setStatusMsg(`❌ Gagal menghapus DB Online: ${data?.error || data?.message}`, 'error');
      return;
    }
    try {
      [
        'pos_cached_master_items', 'pos_cached_transactions', 'pos_cached_purchases',
        'pos_cached_suppliers', 'pos_cached_customers', 'pos_cached_debt_payments',
        'pos_cached_piutang_payments', 'pos_cached_returns', 'pos_cached_cash_transfers',
        'pos_cached_stock_opnames', 'pos_cached_transfers', 'pos_cached_conversions',
        'pos_recent_sales_orders',
      ].forEach((k) => localStorage.removeItem(k));
    } catch (_) {}
    setStatusMsg(`✅ ${data.message}`, 'success');
    setTimeout(() => window.location.reload(), 900);
  } catch (err) {
    setStatusMsg(`❌ Error hapus DB Online: ${err.message}`, 'error');
  }
}

function initDbModePanel() {
  if (document.getElementById('db-mode-hybrid-panel')) {
    syncSidebarAndOfflineLock(getSavedLocalMode());
    renderDbModePanel();
    fetchDbModeStatus();
    return;
  }
  const timer = setInterval(() => {
    if (document.getElementById('db-mode-hybrid-panel')) {
      clearInterval(timer);
      syncSidebarAndOfflineLock(getSavedLocalMode());
      renderDbModePanel();
      fetchDbModeStatus();
    }
  }, 250);
  setTimeout(() => clearInterval(timer), 10000);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initDbModePanel);
} else {
  initDbModePanel();
}
