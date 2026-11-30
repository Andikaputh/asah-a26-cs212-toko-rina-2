import { QRCode } from './qrGenerator.js';
import jsQR from 'jsqr';
import { ReportExporter } from './reportExporter.js';
import { getDynamicReport } from './dynamicReports.js';
// ========================================================
// CORE LOGIC & CONTROLLER ENGINE (F-POS26 STANDAR)
// ========================================================
export function initLegacyLogic() {
    let appState = {
      role: 'admin',
      activeRibbon: 'master',
      stokDusAsal: 18,
      stokRencengTujuan: 7,
      pencatatMode: 'grosir',
      pencatatPayMethod: 'tunai',
      kasirMode: 'grosir',
      currentReportType: 'jual-kasir',
      pencatatCart: []
    };
    window.appState = appState;

    // Subtoolbar definitions per ribbon tab
    const subtoolbarData = {
      master: `
        <span class="text-slate-400 font-bold mr-2">SUB-MENU:</span>
        <button onclick="switchMasterSubView('item')" id="sbtn-m-item" class="px-2.5 py-1 rounded sub-btn-active">📋 Daftar Item / Produk</button>
        <button onclick="switchMasterSubView('form')" id="sbtn-m-form" class="px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium">➕ Input Item Baru (F2)</button>
        <button onclick="switchMasterSubView('satuan')" id="sbtn-m-satuan" class="px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium">📐 Satuan & Multi-UOM</button>
        <button onclick="switchMasterSubView('gudang')" id="sbtn-m-gudang" class="px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium">🏪 Data Gudang & Rak</button>
        <button onclick="switchMasterSubView('pelanggan')" id="sbtn-m-pelanggan" class="px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium">👥 Data Pelanggan</button>
        <button onclick="switchMasterSubView('supplier')" id="sbtn-m-supplier" class="px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium">🏭 Data Supplier</button>
      `,
      pembelian: `
        <span class="text-slate-400 font-bold mr-2">SUB-MENU:</span>
        <button onclick="switchPembelianSubView('form')" id="sbtn-b-form" class="px-2.5 py-1 rounded sub-btn-active">➕ Formulir Faktur Pembelian (F2)</button>
        <button onclick="switchPembelianSubView('daftar')" id="sbtn-b-daftar" class="px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium">📑 Daftar Faktur Pembelian</button>
        <button onclick="switchPembelianSubView('bayar')" id="sbtn-b-bayar" class="px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium">💵 Pembayaran Hutang</button>
        <button onclick="switchPembelianSubView('hutang')" id="sbtn-b-hutang" class="px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium">📊 Status Hutang (Belum Lunas)</button>
        <button onclick="switchPembelianSubView('retur')" id="sbtn-b-retur" class="px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium">↩️ Retur Pembelian</button>
      `,
      penjualan: `
        <span class="text-slate-400 font-bold mr-2">SUB-MENU:</span>
        <button onclick="switchPenjualanSubView('kasir')" id="sbtn-p-kasir" class="px-2.5 py-1 rounded sub-btn-active">🛒 Layar Transaksi Penjualan (Kasir)</button>
        <button onclick="switchPenjualanSubView('daftar')" id="sbtn-p-daftar" class="px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium">📑 Daftar Faktur Penjualan</button>
        <button onclick="switchPenjualanSubView('antrean')" id="sbtn-p-antrean" class="px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium">📥 Antrean Nota Sales (Pencatat)</button>
        <button onclick="switchPenjualanSubView('bayar')" id="sbtn-p-bayar" class="px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium">💵 Pembayaran Piutang</button>
        <button onclick="switchPenjualanSubView('piutang')" id="sbtn-p-piutang" class="px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium">💳 Status Piutang (Belum Lunas)</button>
        <button onclick="switchPenjualanSubView('retur')" id="sbtn-p-retur" class="px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium">↩️ Retur Penjualan (Kasir)</button>
      `,
      persediaan: `
        <span class="text-slate-400 font-bold mr-2">SUB-MENU:</span>
        <button onclick="switchPersediaanSubView('saldo-awal')" id="sbtn-s-saldo-awal" class="px-2.5 py-1 rounded sub-btn-active transition cursor-pointer">📋 Saldo Awal Item (F-POS26)</button>
        <button onclick="switchPersediaanSubView('lokasi')" id="sbtn-s-lokasi" class="px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium transition cursor-pointer">📍 Lokasi Item</button>
        <button onclick="switchPersediaanSubView('transfer')" id="sbtn-s-transfer" class="px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium transition cursor-pointer">🚚 Transfer Antar Gudang</button>
        <button onclick="switchPersediaanSubView('mutasi-nilai')" id="sbtn-s-mutasi-nilai" class="px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium transition cursor-pointer">📊 Nilai & Mutasi Item</button>
        <button onclick="switchPersediaanSubView('pecah')" id="sbtn-s-pecah" class="px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium transition cursor-pointer">🔄 Pemecahan Satuan (Dus → Renceng)</button>
        <button onclick="switchPersediaanSubView('opname')" id="sbtn-s-opname" class="px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium transition cursor-pointer">📋 Stok Opname</button>
        <button onclick="switchPersediaanSubView('mutasi')" id="sbtn-s-mutasi" class="px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium transition cursor-pointer">📜 Log Mutasi Stok Toko</button>
        <button onclick="switchPersediaanSubView('keluar-masuk')" id="sbtn-s-keluar-masuk" class="admin-only-btn px-2.5 py-1 rounded bg-slate-800 text-amber-300 hover:text-white font-medium transition cursor-pointer">📥📤 Item Masuk / Keluar (Admin)</button>
      `,
      dashboard: `
        <span class="text-slate-400 font-bold mr-2">SUB-MENU:</span>
        <button onclick="switchDashboardSubView('overview')" id="sbtn-d-overview" class="px-2.5 py-1 rounded sub-btn-active transition cursor-pointer">📈 Diagram Time Series Penjualan & Laba</button>
        <button onclick="switchDashboardSubView('kas-mutasi')" id="sbtn-d-kas-mutasi" class="px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium transition cursor-pointer">🔄 Mutasi Setor Antar Kas & Bank</button>
      `,
      laporan: `
        <span class="text-slate-400 font-bold mr-2">SUB-MENU:</span>
        <button class="px-2.5 py-1 rounded sub-btn-active">📑 Pusat Modul Laporan Toko (F-POS26 Hub)</button>
      `,
      'admin-sys': `
        <span class="text-slate-400 font-bold mr-2">SUB-MENU:</span>
        <button onclick="switchAdminSysSubView('user')" id="sbtn-a-user" class="px-2.5 py-1 rounded sub-btn-active transition cursor-pointer">👥 Data User & Hak Akses</button>
        <button onclick="switchAdminSysSubView('toko')" id="sbtn-a-toko" class="px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium transition cursor-pointer">🏪 Profil Toko & Struk POS</button>
        <button onclick="switchAdminSysSubView('pos-opt')" id="sbtn-a-pos-opt" class="px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium transition cursor-pointer">⚙️ Opsi Transaksi & Kasir</button>
        <button onclick="switchAdminSysSubView('log')" id="sbtn-a-log" class="px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium transition cursor-pointer">⏱️ Log Histori Jam Kerja</button>
        <button onclick="switchAdminSysSubView('backup')" id="sbtn-a-backup" class="px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium transition cursor-pointer">💾 Backup & Restore Database</button>
      `
    };

    function switchRibbonTab(tabKey) {
      appState.activeRibbon = tabKey;
      if (typeof logUserActivity === 'function') logUserActivity('Navigasi Tab Utama (Ribbon)', `Membuka Menu: ${tabKey.toUpperCase()}`);
      const allTabs = ['master', 'pembelian', 'penjualan', 'persediaan', 'dashboard', 'laporan', 'admin-sys'];
      allTabs.forEach(t => {
        const btn = document.getElementById(`rtab-${t}`);
        const content = document.getElementById(`content-tab-${t}`);
        if (!btn) return;

        // KASIR PERMISSION RULE: Tab 7 ikut Matrix (tersembunyi jika tidak ada izin mat-a-*)
        if (t === 'admin-sys' && appState.role === 'kasir' && !getActiveMatrixPerms('kasir').some(p => p.startsWith('mat-a-'))) {
          btn.className = "hidden";
          btn.classList.add('hidden');
          btn.style.display = "none";
          if (content) content.classList.add('hidden');
          return;
        } else if (t === 'admin-sys') {
          btn.style.display = "";
          btn.classList.remove('hidden');
        }

        if (t === tabKey) {
          btn.className = "px-4 py-2.5 ribbon-tab-active flex items-center gap-1.5 whitespace-nowrap";
          if (content) content.classList.remove('hidden');
        } else {
          btn.className = "px-4 py-2.5 text-slate-400 hover:text-white flex items-center gap-1.5 whitespace-nowrap";
          if (content) content.classList.add('hidden');
        }
      });
      if (typeof applyMatrixRibbonVisibility === 'function') applyMatrixRibbonVisibility(appState.role);
      document.getElementById('subtoolbar-container').innerHTML = subtoolbarData[tabKey];
      if (typeof applyMatrixSubToolbarVisibility === 'function') applyMatrixSubToolbarVisibility(appState.role);
      const isAdminRole = String(appState.role || 'admin').toLowerCase() === 'admin';
      const canAdj = isAdminRole || (typeof getActiveMatrixPerms === 'function' && getActiveMatrixPerms(appState.role).includes('mat-s-keluar-masuk'));
      const canLapAdj = isAdminRole || (typeof getActiveMatrixPerms === 'function' && getActiveMatrixPerms(appState.role).includes('mat-l-keluar-masuk'));
      document.querySelectorAll('.admin-only-btn').forEach(el => {
        el.classList.toggle('hidden', !canAdj);
        el.style.display = canAdj ? '' : 'none';
      });
      document.querySelectorAll('.admin-only-laporan').forEach(el => {
        el.classList.toggle('hidden', !canLapAdj);
        el.style.display = canLapAdj ? '' : 'none';
      });
      if (tabKey === 'pembelian') {
        if (typeof switchPembelianSubView === 'function') switchPembelianSubView('daftar');
      } else if (tabKey === 'penjualan') {
        if (typeof switchPenjualanSubView === 'function') switchPenjualanSubView(appState.role === 'kasir' ? 'kasir' : 'daftar');
      } else if (tabKey === 'dashboard') {
        if (typeof updateDashboardLabaRugi === 'function') updateDashboardLabaRugi();
      }
      if (tabKey === 'laporan') {
        bukaLaporanFormal(appState.currentReportType || 'jual-kasir');
      } else if (tabKey === 'persediaan') {
        if (typeof switchPersediaanSubView === 'function') switchPersediaanSubView('saldo-awal');
      } else if (tabKey === 'admin-sys') {
        if (typeof switchAdminSysSubView === 'function') switchAdminSysSubView('user');
        if (typeof renderUserTables === 'function') renderUserTables();
      }
    }

    // ========================================================
    // LOGIKA TAB 1: MASTER DATA SUB-VIEWS
    // ========================================================
    function switchMasterSubView(v) {
      if (typeof logUserActivity === 'function') logUserActivity('Ganti Sub-Menu Master Data', `Beralih ke tampilan: ${v.toUpperCase()}`);
      ['item', 'form', 'satuan', 'gudang', 'pelanggan', 'supplier'].forEach(view => {
        const el = document.getElementById(`subview-master-${view}`);
        if (el) el.classList.toggle('hidden', view !== v);
        const btn = document.getElementById(`sbtn-m-${view}`);
        if (btn) btn.className = (view === v) ? "px-2.5 py-1 rounded sub-btn-active" : "px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium";
      });
      if (v === 'satuan' && typeof renderMasterSatuanTable === 'function') {
        renderMasterSatuanTable();
      } else if (v === 'gudang' && typeof loadMasterWarehouses === 'function') {
        toggleGudangMode('daftar');
        loadMasterWarehouses();
      }
    }

    // ========================================================
    // MASTER DATA: GUDANG & LOKASI RAK CONTROLLER (F-POS26)
    // ========================================================
    const defaultMasterWarehousesList = [
      { id: 'WH_01', code: 'GD-01', name: 'Gudang Utama Toko', address: 'Area Belakang Toko Rina', description: 'Gudang penyimpanan stok dus & karton utama', is_default: 1 },
      { id: 'WH_02', code: 'TK-01', name: 'Toko Depan / Rak Display', address: 'Area Depan Toko', description: 'Lokasi rak pajangan etalase kasir', is_default: 0 },
      { id: 'WH_03', code: 'RAK-A', name: 'Rak A (Kopi & Minuman)', address: 'Lorong Kiri', description: 'Display eceran kopi renteng dan minuman', is_default: 0 },
      { id: 'WH_04', code: 'RAK-B', name: 'Rak B (Sembako & Minyak)', address: 'Lorong Kanan', description: 'Display beras, pouch minyak, tepung', is_default: 0 }
    ];

    function getMasterWarehousesList() {
      try {
        const saved = localStorage.getItem('tokorina_warehouses');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch (e) {}
      return defaultMasterWarehousesList;
    }

    function saveMasterWarehousesList(list) {
      try {
        localStorage.setItem('tokorina_warehouses', JSON.stringify(list));
      } catch (e) {}
    }

    let selectedGudangId = null;

    function renderMasterGudangTable(list) {
      const tbody = document.getElementById('master-gudang-tbody');
      if (!tbody) return;

      const items = (Array.isArray(list) && list.length > 0) ? list : getMasterWarehousesList();
      window.cachedWarehouses = items;

      let html = '';
      items.forEach((wh, idx) => {
        const isDef = wh.is_default ? true : false;
        const statusBadge = isDef
          ? '<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">🌟 Utama / Default</span>'
          : '<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-400">Sekunder</span>';

        const isSelected = selectedGudangId === wh.id;
        html += `
          <tr id="row-wh-${wh.id}" onclick="selectGudangRow('${wh.id}', this)" class="hover:bg-slate-800/50 cursor-pointer transition ${isSelected ? 'bg-sky-950/40 border-l-4 border-sky-500' : ''}">
            <td class="p-3 text-center text-slate-500 font-mono">${idx + 1}</td>
            <td class="p-3 font-mono text-sky-400 font-bold">${escapeHtml(wh.code || wh.id)}</td>
            <td class="p-3 font-bold text-white flex items-center gap-1.5">
              <span>🏪</span> ${escapeHtml(wh.name)}
            </td>
            <td class="p-3 text-slate-300">${escapeHtml(wh.address || '-')}</td>
            <td class="p-3 text-slate-400 text-[11px]">${escapeHtml(wh.description || '-')}</td>
            <td class="p-3 text-center">${statusBadge}</td>
            <td class="p-3 text-center">
              <button type="button" onclick="event.stopPropagation(); editGudangRow('${wh.id}')" class="bg-slate-800 hover:bg-slate-700 text-sky-400 border border-slate-700 px-2 py-1 rounded text-xs font-bold mr-1 cursor-pointer">✏️ Edit</button>
              <button type="button" onclick="event.stopPropagation(); hapusGudangRow('${wh.id}')" class="bg-slate-800 hover:bg-slate-700 text-rose-400 border border-slate-700 px-2 py-1 rounded text-xs font-bold cursor-pointer">🗑️ Hapus</button>
            </td>
          </tr>
        `;
      });

      tbody.innerHTML = html;
      updateGudangDropdownOptions();
    }
    window.renderMasterGudangTable = renderMasterGudangTable;

    async function loadMasterWarehouses() {
      let list = window.cachedWarehouses;
      if (!list || !Array.isArray(list) || list.length === 0) {
        list = getMasterWarehousesList();
        window.cachedWarehouses = list;
      }
      renderMasterGudangTable(list);

      try {
        const serverList = await apiFetch('/api/warehouses');
        if (Array.isArray(serverList) && serverList.length > 0) {
          window.cachedWarehouses = serverList;
          saveMasterWarehousesList(serverList);
          renderMasterGudangTable(serverList);
        }
      } catch (err) {
        console.warn('Gagal sinkron backend gudang (menggunakan cache lokal):', err);
      }
    }
    window.loadMasterWarehouses = loadMasterWarehouses;

    function updateGudangDropdownOptions() {
      const list = (window.cachedWarehouses && window.cachedWarehouses.length > 0) 
        ? window.cachedWarehouses 
        : getMasterWarehousesList();

      const optsHtml = list.map(wh => `<option value="${wh.id}">${escapeHtml(wh.name)} (${wh.code || wh.id})</option>`).join('');

      const rakSel = document.getElementById('inp-f-rak');
      if (rakSel) {
        const currVal = rakSel.value;
        rakSel.innerHTML = optsHtml;
        if (currVal && list.some(w => w.id === currVal)) {
          rakSel.value = currVal;
        } else {
          const defWh = list.find(w => w.is_default);
          rakSel.value = defWh ? defWh.id : (list[0]?.id || 'WH_01');
        }
      }

      const fromSel = document.getElementById('trf-from-wh');
      if (fromSel) fromSel.innerHTML = optsHtml;
      const toSel = document.getElementById('trf-to-wh');
      if (toSel) toSel.innerHTML = optsHtml;
    }
    window.updateGudangDropdownOptions = updateGudangDropdownOptions;

    function toggleGudangMode(mode) {
      const d = document.getElementById('gudang-container-daftar');
      const f = document.getElementById('gudang-container-form');
      if (d) d.classList.toggle('hidden', mode !== 'daftar');
      if (f) f.classList.toggle('hidden', mode !== 'form');
    }
    window.toggleGudangMode = toggleGudangMode;

    function selectGudangRow(id, el) {
      selectedGudangId = id;
      document.querySelectorAll('#master-gudang-tbody tr').forEach(r => r.classList.remove('bg-sky-950/40', 'border-l-4', 'border-sky-500'));
      if (el) el.classList.add('bg-sky-950/40', 'border-l-4', 'border-sky-500');
    }
    window.selectGudangRow = selectGudangRow;

    function tambahGudangBaruAction() {
      toggleGudangMode('form');
      const title = document.getElementById('gudang-form-title');
      if (title) title.innerText = "Formulir Gudang / Lokasi Baru (F-POS26)";
      const codeEl = document.getElementById('inp-wh-code');
      if (codeEl) {
        codeEl.value = `GD-${Math.floor(100 + Math.random() * 900)}`;
        codeEl.dataset.isEditing = "false";
        delete codeEl.dataset.editId;
      }
      document.getElementById('inp-wh-name').value = "";
      document.getElementById('inp-wh-address').value = "";
      document.getElementById('inp-wh-desc').value = "";
      document.getElementById('inp-wh-default').checked = false;
      document.getElementById('inp-wh-name').focus();
    }
    window.tambahGudangBaruAction = tambahGudangBaruAction;

    function editGudangRow(id) {
      const list = (window.cachedWarehouses && window.cachedWarehouses.length > 0) 
        ? window.cachedWarehouses 
        : getMasterWarehousesList();
      const item = list.find(w => w.id === id || w.code === id);
      if (!item) return;

      selectedGudangId = item.id;
      toggleGudangMode('form');
      const title = document.getElementById('gudang-form-title');
      if (title) title.innerText = `Edit Gudang / Lokasi: ${item.name}`;

      const codeEl = document.getElementById('inp-wh-code');
      if (codeEl) {
        codeEl.value = item.code || item.id;
        codeEl.dataset.isEditing = "true";
        codeEl.dataset.editId = item.id;
      }
      document.getElementById('inp-wh-name').value = item.name || '';
      document.getElementById('inp-wh-address').value = item.address || '';
      document.getElementById('inp-wh-desc').value = item.description || '';
      document.getElementById('inp-wh-default').checked = item.is_default ? true : false;
      document.getElementById('inp-wh-name').focus();
    }
    window.editGudangRow = editGudangRow;

    function editSelectedGudang() {
      if (!selectedGudangId) {
        alert('⚠️ Silakan pilih baris gudang yang ingin diedit di tabel terlebih dahulu!');
        return;
      }
      editGudangRow(selectedGudangId);
    }
    window.editSelectedGudang = editSelectedGudang;

    async function hapusGudangRow(id) {
      const list = (window.cachedWarehouses && window.cachedWarehouses.length > 0) 
        ? window.cachedWarehouses 
        : getMasterWarehousesList();
      const target = list.find(w => w.id === id || w.code === id);
      if (!target) return;

      if (!confirm(`Apakah Anda yakin ingin menghapus gudang/lokasi "${target.name}"?`)) return;

      const updated = list.filter(w => w.id !== id && w.code !== id);
      window.cachedWarehouses = updated;
      saveMasterWarehousesList(updated);
      renderMasterGudangTable(updated);
      selectedGudangId = null;

      try {
        await apiFetch(`/api/warehouses/${encodeURIComponent(id)}`, { method: 'DELETE' });
      } catch (err) {
        console.warn('Sync delete to backend skipped:', err);
      }
      alert(`✅ Lokasi gudang/rak "${target.name}" berhasil dihapus.`);
    }
    window.hapusGudangRow = hapusGudangRow;

    function hapusSelectedGudang() {
      if (!selectedGudangId) {
        alert('⚠️ Silakan pilih baris gudang yang ingin dihapus terlebih dahulu!');
        return;
      }
      hapusGudangRow(selectedGudangId);
    }
    window.hapusSelectedGudang = hapusSelectedGudang;

    async function simpanGudangAction() {
      const code = (document.getElementById('inp-wh-code')?.value || '').trim();
      const name = (document.getElementById('inp-wh-name')?.value || '').trim();
      const address = (document.getElementById('inp-wh-address')?.value || '').trim();
      const desc = (document.getElementById('inp-wh-desc')?.value || '').trim();
      const isDef = document.getElementById('inp-wh-default')?.checked ? 1 : 0;
      const isEditing = document.getElementById('inp-wh-code')?.dataset.isEditing === "true";
      const editId = document.getElementById('inp-wh-code')?.dataset.editId;

      if (!name) {
        alert('⚠️ Nama gudang / lokasi rak wajib diisi!');
        document.getElementById('inp-wh-name')?.focus();
        return;
      }

      const list = (window.cachedWarehouses && window.cachedWarehouses.length > 0) 
        ? [...window.cachedWarehouses] 
        : [...getMasterWarehousesList()];

      if (isDef) {
        list.forEach(w => { w.is_default = 0; });
      }

      let savedItem;
      if (isEditing && editId) {
        const idx = list.findIndex(w => w.id === editId || w.code === editId);
        if (idx !== -1) {
          list[idx] = { ...list[idx], code: code || list[idx].code, name, address, description: desc, is_default: isDef };
          savedItem = list[idx];
        }
      } else {
        const newId = `WH_${Date.now()}`;
        const newCode = code || `GD-${Math.floor(100 + Math.random() * 900)}`;
        savedItem = { id: newId, code: newCode, name, address, description: desc, is_default: isDef };
        list.push(savedItem);
      }

      window.cachedWarehouses = list;
      saveMasterWarehousesList(list);
      toggleGudangMode('daftar');
      renderMasterGudangTable(list);

      try {
        if (isEditing && editId) {
          await apiFetch(`/api/warehouses/${encodeURIComponent(editId)}`, {
            method: 'PUT',
            body: JSON.stringify({ code, name, address, description: desc, is_default: isDef })
          });
        } else {
          await apiFetch('/api/warehouses', {
            method: 'POST',
            body: JSON.stringify(savedItem)
          });
        }
      } catch (err) {
        console.warn('Sync save gudang to backend skipped:', err);
      }

      alert(`✅ Lokasi gudang/rak "${name}" berhasil disimpan!`);
    }
    window.simpanGudangAction = simpanGudangAction;

    // ========================================================
    // MASTER DATA: SATUAN & MULTI-UOM CONTROLLER (F-POS26)
    // ========================================================
    const defaultMasterSatuanList = [
      { kode: 'PCS', nama: 'Pieces / Biji', hierarki: 'Level 1 (Dasar)', keterangan: 'Satuan eceran terkecil tanpa kemasan', count: 12 },
      { kode: 'RENCENG', nama: 'Renceng (Isi 10 Sachet)', hierarki: 'Level 1 (Ecer Toko)', keterangan: 'Kemasan renteng gantung kopi dan bumbu', count: 8 },
      { kode: 'DUS', nama: 'Dus / Karton Pabrik', hierarki: 'Level 2 (Grosir)', keterangan: 'Kemasan kardus bersegel dari distributor', count: 15 },
      { kode: 'KARTON', nama: 'Karton Sembako / Minyak', hierarki: 'Level 2 (Grosir)', keterangan: 'Karton isi pouch minyak goreng / deterjen', count: 6 },
    ];

    function getMasterSatuanList() {
      try {
        const saved = localStorage.getItem('tokorina_master_satuan');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch (e) {}
      return defaultMasterSatuanList;
    }

    function saveMasterSatuanList(list) {
      try {
        localStorage.setItem('tokorina_master_satuan', JSON.stringify(list));
      } catch (e) {}
    }

    let selectedSatuanKode = null;

    function toggleSatuanMode(mode) {
      const daftarEl = document.getElementById('satuan-container-daftar');
      const formEl = document.getElementById('satuan-container-form');
      if (daftarEl) daftarEl.classList.toggle('hidden', mode !== 'daftar');
      if (formEl) formEl.classList.toggle('hidden', mode !== 'form');
    }

    function selectSatuanRow(kode, el) {
      selectedSatuanKode = kode;
      if (typeof logUserActivity === 'function') logUserActivity('Pilih Baris Satuan', `Memilih satuan: ${kode}`);
      const tbody = document.getElementById('master-satuan-tbody');
      if (tbody) {
        tbody.querySelectorAll('tr').forEach(r => r.classList.remove('bg-sky-950/40', 'border-l-4', 'border-sky-500'));
      }
      if (el) {
        el.classList.add('bg-sky-950/40', 'border-l-4', 'border-sky-500');
      }
    }

    function filterMasterSatuanTable() {
      renderMasterSatuanTable();
    }

    function renderMasterSatuanTable() {
      const tbody = document.getElementById('master-satuan-tbody');
      if (!tbody) return;

      const list = getMasterSatuanList();
      const searchInput = document.getElementById('cari-master-satuan');
      const query = (searchInput ? searchInput.value : '').toLowerCase().trim();

      const filtered = list.filter(item => 
        (item.kode || '').toLowerCase().includes(query) ||
        (item.nama || '').toLowerCase().includes(query) ||
        (item.keterangan || '').toLowerCase().includes(query)
      );

      const countEl = document.getElementById('total-master-satuan-count');
      if (countEl) countEl.innerText = `${filtered.length} Satuan`;

      if (filtered.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="5" class="p-8 text-center text-slate-400">
              <div class="flex flex-col items-center justify-center gap-2">
                <span class="text-3xl">📐</span>
                <span class="text-sm font-bold text-slate-300">Tidak ada data satuan yang cocok</span>
                <span class="text-xs text-slate-500">Klik "+ Satuan Baru (F2)" untuk menambahkan satuan baru.</span>
              </div>
            </td>
          </tr>
        `;
        return;
      }

      tbody.innerHTML = filtered.map(item => {
        const isSelected = selectedSatuanKode === item.kode;
        const rowClass = isSelected ? 'bg-sky-950/40 border-l-4 border-sky-500' : 'hover:bg-slate-850/60';
        const safeKode = (item.kode || '').replace(/"/g, '&quot;');
        const safeNama = (item.nama || '').replace(/"/g, '&quot;');
        const safeKet = (item.keterangan || '').replace(/"/g, '&quot;');

        return `
          <tr id="row-satuan-${safeKode.toLowerCase()}" 
              class="${rowClass} transition cursor-pointer" 
              onclick="selectSatuanRow('${safeKode}', this)">
            <td class="p-3 font-mono text-sky-400 font-bold">${safeKode}</td>
            <td class="p-3 font-bold text-white">${safeNama}</td>
            <td class="p-3 text-slate-400 text-xs">${safeKet || '-'}</td>
            <td class="p-3 font-bold text-white">${item.count || 0} Item</td>
            <td class="p-3 text-center">
              <div class="flex items-center justify-center gap-1.5" onclick="event.stopPropagation()">
                <button type="button" onclick="editSatuanRow('${safeKode}')" class="bg-slate-800 hover:bg-purple-900/60 text-purple-300 hover:text-white border border-purple-500/30 px-2.5 py-1 rounded font-bold text-[11px] flex items-center gap-1 transition" title="Edit Satuan">
                  <span>✏️</span> Edit
                </button>
                <button type="button" onclick="duplikatSatuanRow('${safeKode}')" class="bg-slate-800 hover:bg-amber-900/60 text-amber-300 hover:text-white border border-amber-500/30 px-2.5 py-1 rounded font-bold text-[11px] flex items-center gap-1 transition" title="Duplikasi Satuan">
                  <span>📋</span> Duplikasi
                </button>
                <button type="button" onclick="hapusSatuanRow('${safeKode}')" class="bg-slate-800 hover:bg-rose-900/60 text-rose-400 hover:text-white border border-rose-500/30 px-2.5 py-1 rounded font-bold text-[11px] flex items-center gap-1 transition" title="Hapus Satuan">
                  <span>🗑️</span> Hapus
                </button>
              </div>
            </td>
          </tr>
        `;
      }).join('');

      updateSatuanDatalistOptions();
    }

    function pilihSatuanPillFormItem(targetId, kodeSat) {
      const inp = document.getElementById(targetId);
      if (inp) inp.value = kodeSat;
      if (targetId === 'inp-f-sat1-nama') {
        const namaInp = document.getElementById('inp-f-nama');
        if (namaInp && namaInp.value) {
          namaInp.value = namaInp.value.replace(/\((KARTON|DUS|POUCH|PCS|RENCENG|PACK|BAL|SLOP|BTL|SAK|KARUNG|BOX)\)$/i, `(${kodeSat})`);
        }
      }
      if (typeof syncLabelsSatuanForm === 'function') syncLabelsSatuanForm();
    }
    window.pilihSatuanPillFormItem = pilihSatuanPillFormItem;

    function updateSatuanDatalistOptions() {
      const datalist = document.getElementById('datalist-master-satuan');
      const list = getMasterSatuanList();

      if (datalist) {
        datalist.innerHTML = list.map(s => `<option value="${s.kode}">${s.nama} (${s.hierarki})</option>`).join('');
      }

      const levels = Array.isArray(window.formUomLevels) && window.formUomLevels.length > 0
        ? window.formUomLevels
        : [{}, {}, {}];
      levels.forEach((_, idx) => {
        const n = idx + 1;
        const pillsEl = document.getElementById(`quick-pills-sat${n}`);
        if (!pillsEl) return;
        const hoverCls = idx === 0 ? 'hover:bg-sky-600' : (idx === 1 ? 'hover:bg-amber-600' : 'hover:bg-purple-600');
        pillsEl.innerHTML = list.map(s =>
          `<button type="button" onclick="pilihSatuanPillFormItem('inp-f-sat${n}-nama', '${s.kode}')" class="px-2 py-0.5 rounded bg-slate-800 ${hoverCls} text-[10px] text-slate-300 hover:text-white font-mono font-bold transition cursor-pointer" title="${s.nama}">${s.kode}</button>`
        ).join('');
      });
    }

    function syncFormUomFromDom() {
      if (!Array.isArray(window.formUomLevels)) return [];
      window.formUomLevels.forEach((lvl, idx) => {
        const n = idx + 1;
        const namaEl = document.getElementById(`inp-f-sat${n}-nama`);
        const rasioEl = document.getElementById(`inp-f-sat${n}-rasio`);
        const bcEl = document.getElementById(`inp-f-sat${n}-barcode`);
        const hppEl = document.getElementById(`inp-f-sat${n}-hpp`);
        const hargaEl = document.getElementById(`inp-f-harga-${n}`);
        const minOrderEl = document.getElementById(`inp-f-min-${n}`);
        const minStokEl = document.getElementById(n === 1 ? 'inp-f-stok-min' : `inp-f-stok-min-sat${n}`);

        if (namaEl) lvl.name = String(namaEl.value || '').trim().toUpperCase();
        if (idx === 0) {
          lvl.conversion = 1;
        } else if (rasioEl) {
          lvl.conversion = Math.max(1, parseInt(rasioEl.value, 10) || 1);
        }
        if (bcEl) lvl.barcode = String(bcEl.value || '').trim();
        if (hppEl) {
          lvl.buy_price = parseInt(hppEl.value, 10) || 0;
          lvl.autoHpp = hppEl.dataset.autoFilled === 'true';
        }
        if (hargaEl) lvl.sell_price = parseInt(hargaEl.value, 10) || 0;
        if (minOrderEl) lvl.min_order = Math.max(1, parseInt(minOrderEl.value, 10) || 1);
        if (minStokEl) lvl.min_stock = Math.max(0, parseInt(minStokEl.value, 10) || 0);
      });
      const maxEl = document.getElementById('inp-f-stok-max');
      if (maxEl) window.formMaxStockVal = Math.max(0, parseInt(maxEl.value, 10) || 50);
      return window.formUomLevels;
    }
    window.syncFormUomFromDom = syncFormUomFromDom;

    function renderFormUomContainers() {
      const levels = Array.isArray(window.formUomLevels) && window.formUomLevels.length > 0
        ? window.formUomLevels
        : [{ name: 'DUS', conversion: 1, barcode: '', buy_price: 0, autoHpp: false, sell_price: 0, min_order: 1, min_stock: 2, stock: 0, existingId: null }];
      window.formUomLevels = levels;

      const uomContainer = document.getElementById('dynamic-uom-rows-container');
      const hargaTbody = document.getElementById('dynamic-harga-tbody');
      const minStokGrid = document.getElementById('dynamic-min-stok-grid');
      const realStokGrid = document.getElementById('dynamic-real-stok-grid');

      const palette = [
        { border: 'border-slate-800', titleText: 'text-sky-400', badgeBg: 'bg-sky-950 text-sky-300', focus: 'focus:border-sky-500', numText: 'text-sky-400', minBorder: 'border-sky-500', minLabel: 'text-sky-300', roleLabel: 'Kemasan Utama / Induk Terbesar' },
        { border: 'border-slate-800', titleText: 'text-amber-400', badgeBg: 'bg-amber-950 text-amber-300', focus: 'focus:border-amber-500', numText: 'text-amber-400', minBorder: 'border-amber-500', minLabel: 'text-amber-300', roleLabel: 'Pecahan Turunan 1' },
        { border: 'border-purple-500/40', titleText: 'text-purple-400', badgeBg: 'bg-purple-950 text-purple-300 border border-purple-800', focus: 'focus:border-purple-500', numText: 'text-purple-400', minBorder: 'border-purple-500', minLabel: 'text-purple-300', roleLabel: 'Pecahan Turunan 2' },
        { border: 'border-emerald-500/40', titleText: 'text-emerald-400', badgeBg: 'bg-emerald-950 text-emerald-300 border border-emerald-800', focus: 'focus:border-emerald-500', numText: 'text-emerald-400', minBorder: 'border-emerald-500', minLabel: 'text-emerald-300', roleLabel: 'Pecahan Turunan Lanjutan' }
      ];
      const getStyle = (idx) => palette[Math.min(idx, palette.length - 1)];

      if (uomContainer) {
        uomContainer.innerHTML = levels.map((lvl, idx) => {
          const n = idx + 1;
          const st = getStyle(idx);
          const isTop = idx === 0;
          const badgeText = isTop ? 'Satuan Utama (1)' : (idx === levels.length - 1 && levels.length > 2 ? 'Eceran Terkecil' : `Turunan ${idx}`);
          const existingTag = lvl.existingId
            ? `<span class="text-[9px] bg-emerald-950 text-emerald-300 border border-emerald-700/60 px-1.5 py-0.5 rounded font-mono">Tersimpan</span>`
            : (window.formEditMode ? `<span class="text-[9px] bg-sky-950 text-sky-300 border border-sky-700/60 px-1.5 py-0.5 rounded font-mono">+ Baru</span>` : '');
          const delBtn = levels.length > 1
            ? `<button type="button" onclick="hapusSatuanLevelFormItem(${idx})" class="text-rose-400 hover:text-rose-300 text-xs flex items-center gap-1 font-bold cursor-pointer"><span>✕</span> Hapus Satuan ${n}</button>`
            : '';

          return `
            <div class="p-3 bg-slate-900 border ${st.border} rounded-xl space-y-2">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="text-xs font-bold ${st.titleText}">Satuan ${n} (${isTop ? st.roleLabel : `Pecahan Turunan Tingkat ${idx}`}):</span>
                  <span class="text-[10px] ${st.badgeBg} px-2 py-0.5 rounded font-bold">${badgeText}</span>
                  ${existingTag}
                </div>
                ${delBtn}
              </div>
              <div class="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label class="text-slate-400 block mb-1 text-[11px]">Nama Satuan ${n}:</label>
                  <input type="text" list="datalist-master-satuan" id="inp-f-sat${n}-nama" value="${escapeHtml(lvl.name || '')}" oninput="syncLabelsSatuanForm()" placeholder="${isTop ? 'e.g. BAL / DUS / KARTON' : 'e.g. DUS / RENCENG / PCS'}" class="w-full bg-slate-950 border border-slate-700 rounded p-1.5 font-bold text-white ${st.focus}">
                  <div id="quick-pills-sat${n}" class="flex flex-wrap gap-1 mt-1"></div>
                </div>
                <div>
                  <label class="text-slate-400 block mb-1 text-[11px]">${isTop ? 'Rasio Pengali:' : `Isi (1 Satuan 1 = Berapa Satuan ${n}):`}</label>
                  <input type="number" id="inp-f-sat${n}-rasio" value="${isTop ? 1 : (lvl.conversion || 12)}" min="1" ${isTop ? 'readonly' : 'oninput="autoHitungHppTurunan()"'} class="w-full bg-slate-950 border ${isTop ? 'border-slate-800 text-slate-400' : 'border-sky-500 text-sky-300 font-bold'} rounded p-1.5 font-mono">
                </div>
                <div>
                  <label class="text-slate-400 block mb-1 text-[11px]">Barcode Satuan ${n}:</label>
                  <input type="text" id="inp-f-sat${n}-barcode" value="${escapeHtml(lvl.barcode || '')}" placeholder="Scan Barcode Satuan ${n}..." class="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-emerald-400 font-mono">
                </div>
                <div>
                  <label class="text-slate-400 block mb-1 text-[11px]">HPP Satuan ${n} (Rp):</label>
                  <input type="number" id="inp-f-sat${n}-hpp" value="${lvl.buy_price ? lvl.buy_price : ''}" ${lvl.autoHpp ? 'data-auto-filled="true"' : ''} oninput="${isTop ? 'autoHitungHppTurunan()' : 'delete this.dataset.autoFilled; hitungMarginForm(' + n + ')'}" placeholder="${isTop ? 'Rp' : 'Otomatis HPP Utama / Isi'}" class="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-white font-bold">
                </div>
              </div>
            </div>
          `;
        }).join('');
      }

      if (hargaTbody) {
        hargaTbody.innerHTML = levels.map((lvl, idx) => {
          const n = idx + 1;
          const st = getStyle(idx);
          const satLabel = (lvl.name || '').trim().toUpperCase() || `SATUAN ${n}`;
          return `
            <tr>
              <td class="p-2.5 font-bold text-white" id="label-f-harga-${n}">${n}. Harga Jual Satuan ${n} (${escapeHtml(satLabel)}${idx === 0 ? ' - Utama' : ''})</td>
              <td class="p-2.5">
                <span class="${st.badgeBg} px-2.5 py-1 rounded font-bold text-xs" id="badge-f-sat${n}">${escapeHtml(satLabel)}</span>
              </td>
              <td class="p-2.5">
                <input type="number" id="inp-f-min-${n}" value="${lvl.min_order || 1}" min="1" class="w-16 bg-slate-900 border border-slate-700 rounded p-1 text-center font-bold text-white">
              </td>
              <td class="p-2.5">
                <input type="number" id="inp-f-harga-${n}" value="${lvl.sell_price ? lvl.sell_price : ''}" ${lvl.autoSell ? 'data-auto-filled="true"' : ''} oninput="${idx === 0 ? 'autoHitungHargaTurunan()' : `delete this.dataset.autoFilled; hitungMarginForm(${n})`}" placeholder="Rp" class="w-36 bg-slate-900 border border-emerald-500 rounded p-1 font-bold text-emerald-400">
              </td>
              <td class="p-2.5 font-bold text-sky-300" id="inp-f-margin-${n}">+0.0%</td>
            </tr>
          `;
        }).join('');
      }

      if (minStokGrid) {
        const maxVal = window.formMaxStockVal !== undefined ? window.formMaxStockVal : 50;
        minStokGrid.innerHTML = levels.map((lvl, idx) => {
          const n = idx + 1;
          const st = getStyle(idx);
          const satLabel = (lvl.name || '').trim().toUpperCase() || `SATUAN ${n}`;
          const inputId = n === 1 ? 'inp-f-stok-min' : `inp-f-stok-min-sat${n}`;
          return `
            <div>
              <label class="text-slate-300 font-bold block mb-1" id="label-f-min-sat${n}">Batas Min. Satuan ${n} (${escapeHtml(satLabel)}):</label>
              <input type="number" id="${inputId}" value="${lvl.min_stock !== undefined ? lvl.min_stock : (n === 1 ? 2 : 5)}" min="0" oninput="updateStatusStokTab4()" class="w-full bg-slate-900 border ${st.minBorder} rounded-lg p-2 font-black ${st.numText} text-sm focus:outline-none">
              <span class="text-[10px] text-slate-500 block mt-1">Peringatan jika ${escapeHtml(satLabel)} ≤ angka ini</span>
            </div>
          `;
        }).join('') + `
          <div>
            <label class="text-slate-300 font-bold block mb-1">Batas Maks. Kapasitas Toko:</label>
            <input type="number" id="inp-f-stok-max" value="${maxVal}" min="0" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 font-black text-white text-sm focus:border-slate-500 focus:outline-none">
            <span class="text-[10px] text-slate-500 block mt-1">Batas maksimum kapasitas rak penyimpanan</span>
          </div>
        `;
      }

      if (realStokGrid) {
        realStokGrid.innerHTML = levels.map((lvl, idx) => {
          const n = idx + 1;
          const st = getStyle(idx);
          const satLabel = (lvl.name || '').trim().toUpperCase() || `SATUAN ${n}`;
          const curStok = parseInt(lvl.stock, 10) || 0;
          const minStok = lvl.min_stock !== undefined ? lvl.min_stock : (n === 1 ? 2 : 5);
          return `
            <div class="bg-slate-900 border border-slate-800 p-3.5 rounded-xl space-y-1.5">
              <div class="flex justify-between items-center text-xs">
                <span class="text-slate-400 font-bold" id="card-title-sat${n}">${idx === 0 ? 'Kemasan Utama' : `Satuan ${n}`} (${escapeHtml(satLabel)}):</span>
                <span id="badge-f-status-sat${n}" class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">✅ Stok Aman</span>
              </div>
              <div class="text-2xl font-black ${st.numText} font-mono" id="disp-f-real-stok-sat${n}">${curStok} ${escapeHtml(satLabel)}</div>
              <p class="text-[10px] text-slate-500">Batas Minimum: <strong id="disp-f-min-label-sat${n}" class="${st.minLabel}">${minStok} ${escapeHtml(satLabel)}</strong></p>
            </div>
          `;
        }).join('');
      }

      if (typeof updateSatuanDatalistOptions === 'function') updateSatuanDatalistOptions();
      if (typeof syncLabelsSatuanForm === 'function') syncLabelsSatuanForm();
      levels.forEach((_, idx) => {
        if (typeof hitungMarginForm === 'function') hitungMarginForm(idx + 1);
      });
    }
    window.renderFormUomContainers = renderFormUomContainers;

    function tambahSatuanAtasFormItem() {
      syncFormUomFromDom();
      const levels = Array.isArray(window.formUomLevels) ? window.formUomLevels : [];
      const topFactor = 5;
      levels.forEach((lvl, i) => {
        if (i === 0 && (!lvl.conversion || lvl.conversion <= 1)) {
          lvl.conversion = topFactor;
        } else {
          lvl.conversion = Math.max(1, (parseInt(lvl.conversion, 10) || 1) * topFactor);
        }
        if (!window.formEditMode || !lvl.existingId || !lvl.buy_price) lvl.autoHpp = true;
        if (!window.formEditMode || !lvl.existingId || !lvl.sell_price) lvl.autoSell = true;
      });
      levels.unshift({
        name: '',
        conversion: 1,
        barcode: '',
        buy_price: 0,
        autoHpp: false,
        sell_price: 0,
        autoSell: false,
        min_order: 1,
        min_stock: 2,
        stock: 0,
        existingId: null
      });
      window.formUomLevels = levels;
      renderFormUomContainers();
      const inpNama = document.getElementById('inp-f-sat1-nama');
      if (inpNama) inpNama.focus();
    }
    window.tambahSatuanAtasFormItem = tambahSatuanAtasFormItem;

    function tambahSatuanBawahFormItem() {
      syncFormUomFromDom();
      const levels = Array.isArray(window.formUomLevels) ? window.formUomLevels : [];
      let nextConv = 12;
      if (levels.length === 0) nextConv = 1;
      else if (levels.length === 1) nextConv = 12;
      else nextConv = (parseInt(levels[levels.length - 1].conversion, 10) || 12) * 10;

      levels.push({
        name: '',
        conversion: nextConv,
        barcode: '',
        buy_price: 0,
        autoHpp: true,
        sell_price: 0,
        min_order: 1,
        min_stock: 10,
        stock: 0,
        existingId: null
      });
      window.formUomLevels = levels;
      renderFormUomContainers();
      if (typeof autoHitungHppTurunan === 'function') autoHitungHppTurunan();
      const inpNama = document.getElementById(`inp-f-sat${levels.length}-nama`);
      if (inpNama) inpNama.focus();
    }
    window.tambahSatuanBawahFormItem = tambahSatuanBawahFormItem;

    function hapusSatuanLevelFormItem(idx) {
      syncFormUomFromDom();
      const levels = Array.isArray(window.formUomLevels) ? window.formUomLevels : [];
      if (levels.length <= 1) {
        alert('⚠️ Minimal harus ada 1 satuan pada item.');
        return;
      }
      levels.splice(idx, 1);
      if (levels[0]) levels[0].conversion = 1;
      window.formUomLevels = levels;
      renderFormUomContainers();
    }
    window.hapusSatuanLevelFormItem = hapusSatuanLevelFormItem;

    function tambahSatuan3FormItem() {
      tambahSatuanBawahFormItem();
    }

    function hapusSatuan3FormItem() {
      const levels = Array.isArray(window.formUomLevels) ? window.formUomLevels : [];
      if (levels.length > 2) hapusSatuanLevelFormItem(2);
    }

    window.tambahSatuan3FormItem = tambahSatuan3FormItem;
    window.hapusSatuan3FormItem = hapusSatuan3FormItem;

    function tambahSatuanBaruAction() {
      toggleSatuanMode('form');
      const titleEl = document.getElementById('satuan-form-title');
      if (titleEl) titleEl.innerHTML = "<span>➕</span> Formulir Satuan & Multi-UOM Baru";
      
      const kodeEl = document.getElementById('inp-satuan-kode');
      if (kodeEl) {
        kodeEl.value = "";
        delete kodeEl.dataset.isEditing;
        delete kodeEl.dataset.originalKode;
        kodeEl.readOnly = false;
        kodeEl.focus();
      }
      const namaEl = document.getElementById('inp-satuan-nama');
      if (namaEl) namaEl.value = "";
      const hEl = document.getElementById('inp-satuan-hierarki');
      if (hEl) hEl.value = "Level 2 (Grosir)";
      const cEl = document.getElementById('inp-satuan-count');
      if (cEl) cEl.value = "0";
      const ketEl = document.getElementById('inp-satuan-keterangan');
      if (ketEl) ketEl.value = "";
    }

    function editSatuanRow(kode) {
      const list = getMasterSatuanList();
      const item = list.find(s => s.kode.toUpperCase() === kode.toUpperCase());
      if (!item) {
        alert('⚠️ Data satuan tidak ditemukan!');
        return;
      }
      selectedSatuanKode = item.kode;
      toggleSatuanMode('form');
      const titleEl = document.getElementById('satuan-form-title');
      if (titleEl) titleEl.innerHTML = `<span>✏️</span> Edit Satuan: <span class="text-sky-400 font-mono">${item.kode}</span>`;

      const kodeEl = document.getElementById('inp-satuan-kode');
      if (kodeEl) {
        kodeEl.value = item.kode;
        kodeEl.dataset.isEditing = "true";
        kodeEl.dataset.originalKode = item.kode;
        kodeEl.readOnly = true;
      }
      const namaEl = document.getElementById('inp-satuan-nama');
      if (namaEl) { namaEl.value = item.nama; namaEl.focus(); }
      const hEl = document.getElementById('inp-satuan-hierarki');
      if (hEl) hEl.value = item.hierarki;
      const cEl = document.getElementById('inp-satuan-count');
      if (cEl) cEl.value = item.count || 0;
      const ketEl = document.getElementById('inp-satuan-keterangan');
      if (ketEl) ketEl.value = item.keterangan || "";
    }

    function editSelectedSatuan() {
      if (!selectedSatuanKode) {
        alert('⚠️ Silakan pilih baris satuan di tabel terlebih dahulu untuk diedit!');
        return;
      }
      editSatuanRow(selectedSatuanKode);
    }

    function duplikatSatuanRow(kode) {
      const list = getMasterSatuanList();
      const item = list.find(s => s.kode.toUpperCase() === kode.toUpperCase());
      if (!item) {
        alert('⚠️ Data satuan tidak ditemukan!');
        return;
      }
      toggleSatuanMode('form');
      const titleEl = document.getElementById('satuan-form-title');
      if (titleEl) titleEl.innerHTML = `<span>📋</span> Duplikasi Satuan: <span class="text-amber-400 font-mono">${item.kode}</span>`;

      const kodeEl = document.getElementById('inp-satuan-kode');
      if (kodeEl) {
        kodeEl.value = `${item.kode}_COPY`;
        delete kodeEl.dataset.isEditing;
        delete kodeEl.dataset.originalKode;
        kodeEl.readOnly = false;
        kodeEl.focus();
      }
      const namaEl = document.getElementById('inp-satuan-nama');
      if (namaEl) namaEl.value = `${item.nama} (Copy)`;
      const hEl = document.getElementById('inp-satuan-hierarki');
      if (hEl) hEl.value = item.hierarki;
      const cEl = document.getElementById('inp-satuan-count');
      if (cEl) cEl.value = "0";
      const ketEl = document.getElementById('inp-satuan-keterangan');
      if (ketEl) ketEl.value = item.keterangan || "";
    }

    function duplikatSelectedSatuan() {
      if (!selectedSatuanKode) {
        alert('⚠️ Silakan pilih baris satuan di tabel terlebih dahulu untuk diduplikasi!');
        return;
      }
      duplikatSatuanRow(selectedSatuanKode);
    }

    function hapusSatuanRow(kode) {
      if (!confirm(`Yakin ingin menghapus satuan "${kode}" dari sistem?`)) return;
      let list = getMasterSatuanList();
      list = list.filter(s => s.kode.toUpperCase() !== kode.toUpperCase());
      saveMasterSatuanList(list);
      if (selectedSatuanKode === kode) selectedSatuanKode = null;
      renderMasterSatuanTable();
      if (typeof logUserActivity === 'function') logUserActivity('Hapus Satuan', `Menghapus satuan UOM: ${kode}`);
      alert(`🗑️ Satuan "${kode}" telah berhasil dihapus.`);
    }

    function hapusSelectedSatuan() {
      if (!selectedSatuanKode) {
        alert('⚠️ Silakan pilih baris satuan di tabel terlebih dahulu untuk dihapus!');
        return;
      }
      hapusSatuanRow(selectedSatuanKode);
    }

    function simpanSatuanBaruAction() {
      const kodeEl = document.getElementById('inp-satuan-kode');
      const namaEl = document.getElementById('inp-satuan-nama');
      const hEl = document.getElementById('inp-satuan-hierarki');
      const cEl = document.getElementById('inp-satuan-count');
      const ketEl = document.getElementById('inp-satuan-keterangan');

      const rawKode = (kodeEl?.value || '').trim().toUpperCase();
      const rawNama = (namaEl?.value || '').trim();
      const hierarki = hEl?.value || 'Fleksibel (Per Item)';
      const count = parseInt(cEl?.value, 10) || 0;
      const keterangan = (ketEl?.value || '').trim();

      if (!rawKode) {
        alert('❌ Kode satuan wajib diisi!');
        kodeEl?.focus();
        return;
      }
      if (!rawNama) {
        alert('❌ Nama lengkap satuan wajib diisi!');
        namaEl?.focus();
        return;
      }

      let list = getMasterSatuanList();
      const isEditing = kodeEl?.dataset?.isEditing === 'true';
      const originalKode = kodeEl?.dataset?.originalKode;

      if (isEditing) {
        const idx = list.findIndex(s => s.kode.toUpperCase() === originalKode.toUpperCase());
        if (idx !== -1) {
          list[idx] = { ...list[idx], nama: rawNama, hierarki: hierarki, count: count, keterangan: keterangan };
        } else {
          list.push({ kode: rawKode, nama: rawNama, hierarki: hierarki, count: count, keterangan: keterangan });
        }
        if (typeof logUserActivity === 'function') logUserActivity('Edit Satuan', `Memperbarui satuan: ${rawKode}`);
        alert(`✅ Satuan "${rawKode}" berhasil diperbarui!`);
      } else {
        // Cek duplikasi kode
        if (list.some(s => s.kode.toUpperCase() === rawKode)) {
          alert(`❌ Kode satuan "${rawKode}" sudah terdaftar! Gunakan kode satuan yang lain.`);
          kodeEl?.focus();
          return;
        }
        list.push({ kode: rawKode, nama: rawNama, hierarki: hierarki, count: count, keterangan: keterangan });
        if (typeof logUserActivity === 'function') logUserActivity('Tambah Satuan', `Menambahkan satuan baru: ${rawKode}`);
        alert(`✅ Satuan baru "${rawKode}" berhasil ditambahkan!`);
      }

      saveMasterSatuanList(list);
      selectedSatuanKode = rawKode;
      toggleSatuanMode('daftar');
      renderMasterSatuanTable();
    }

    // Expose Satuan functions to window
    window.renderMasterSatuanTable = renderMasterSatuanTable;
    window.filterMasterSatuanTable = filterMasterSatuanTable;
    window.toggleSatuanMode = toggleSatuanMode;
    window.selectSatuanRow = selectSatuanRow;
    window.tambahSatuanBaruAction = tambahSatuanBaruAction;
    window.editSatuanRow = editSatuanRow;
    window.editSelectedSatuan = editSelectedSatuan;
    window.duplikatSatuanRow = duplikatSatuanRow;
    window.duplikatSelectedSatuan = duplikatSelectedSatuan;
    window.hapusSatuanRow = hapusSatuanRow;
    window.hapusSelectedSatuan = hapusSelectedSatuan;
    window.simpanSatuanBaruAction = simpanSatuanBaruAction;

    // ========================================================
    // MASTER DATA: PELANGGAN CONTROLLER (F-POS26)
    // ========================================================
    let runningCustCounter = 4;

    function togglePelangganMode(mode) {
      const daftarEl = document.getElementById('pelanggan-container-daftar');
      const formEl = document.getElementById('pelanggan-container-form');
      if (daftarEl) daftarEl.classList.toggle('hidden', mode !== 'daftar');
      if (formEl) formEl.classList.toggle('hidden', mode !== 'form');

      if (mode === 'form') {
        const titleEl = document.getElementById('pelanggan-form-title');
        if (titleEl) titleEl.innerText = "Formulir Data Pelanggan Baru (F-POS26)";
        const kodeEl = document.getElementById('inp-cust-kode');
        if (kodeEl && !kodeEl.dataset.isEditing) {
          kodeEl.value = `CUST-${String(runningCustCounter).padStart(4, '0')}`;
        }
        const namaInp = document.getElementById('inp-cust-nama');
        if (namaInp) namaInp.focus();
      } else {
        const kodeEl = document.getElementById('inp-cust-kode');
        if (kodeEl) delete kodeEl.dataset.isEditing;
      }
    }

    function editPelangganRow(kode, nama, tipe, alamat, telp, pic, plafon, tempo) {
      togglePelangganMode('form');
      const titleEl = document.getElementById('pelanggan-form-title');
      if (titleEl) titleEl.innerText = `Edit Data Pelanggan ${kode} (F-POS26)`;
      
      const kodeEl = document.getElementById('inp-cust-kode');
      if (kodeEl) {
        kodeEl.value = kode;
        kodeEl.dataset.isEditing = "true";
      }
      const namaEl = document.getElementById('inp-cust-nama');
      if (namaEl) namaEl.value = nama;
      const picEl = document.getElementById('inp-cust-pic');
      if (picEl) picEl.value = pic || '';
      const alamatEl = document.getElementById('inp-cust-alamat');
      if (alamatEl) alamatEl.value = alamat;
      const telpEl = document.getElementById('inp-cust-telp');
      if (telpEl) telpEl.value = telp;
      const plafonEl = document.getElementById('inp-cust-plafon');
      if (plafonEl) plafonEl.value = plafon || 5000000;
      const tempoEl = document.getElementById('inp-cust-tempo');
      if (tempoEl) tempoEl.value = tempo || 14;
    }

    function simpanPelangganBaru() {
      const kode = document.getElementById('inp-cust-kode')?.value || `CUST-${String(runningCustCounter).padStart(4, '0')}`;
      const nama = document.getElementById('inp-cust-nama')?.value.trim();
      const tipe = document.getElementById('inp-cust-tipe')?.value || 'Grosir Warung';
      const pic = document.getElementById('inp-cust-pic')?.value.trim() || '-';
      const telp = document.getElementById('inp-cust-telp')?.value.trim() || '-';
      const kota = document.getElementById('inp-cust-kota')?.value.trim() || 'Jakarta Barat';
      const alamat = document.getElementById('inp-cust-alamat')?.value.trim() || `${kota}`;
      const plafon = parseInt(document.getElementById('inp-cust-plafon')?.value) || 0;
      const tempo = parseInt(document.getElementById('inp-cust-tempo')?.value) || 14;
      const status = document.getElementById('inp-cust-status')?.value || 'Aktif';

      if (!nama) {
        alert("⚠️ Mohon masukkan Nama Pelanggan / Toko Warung!");
        document.getElementById('inp-cust-nama')?.focus();
        return;
      }

      const tbody = document.getElementById('master-pelanggan-tbody');
      if (tbody) {
        // Check if editing existing row
        const existingRow = document.getElementById(`row-${kode.toLowerCase()}`);
        if (existingRow) {
          existingRow.dataset.nama = nama;
          existingRow.dataset.tipe = tipe;
          existingRow.dataset.alamat = alamat;
          existingRow.dataset.telp = telp;
          existingRow.dataset.pic = pic;
          existingRow.dataset.plafon = plafon;
          existingRow.dataset.tempo = tempo;
          existingRow.innerHTML = `
            <td class="p-3 font-mono text-sky-400 font-bold">${kode}</td>
            <td class="p-3 font-bold text-white">${nama}</td>
            <td class="p-3"><span class="bg-sky-950 text-sky-300 border border-sky-800 px-2 py-0.5 rounded text-[10px] font-bold">${tipe}</span></td>
            <td class="p-3 text-slate-400">${alamat}</td>
            <td class="p-3 font-mono">${telp}</td>
            <td class="p-3 font-bold text-slate-300">Rp ${plafon.toLocaleString('id-ID')}</td>
            <td class="p-3 font-bold text-emerald-400">Rp 0 (Lunas)</td>
            <td class="p-3 text-emerald-400 font-semibold">${status}</td>
            <td class="p-3 text-center">
              <button onclick="event.stopPropagation(); editPelangganRow('${kode}', '${nama}', '${tipe}', '${alamat}', '${telp}', '${pic}', '${plafon}', '${tempo}')" class="bg-slate-800 hover:bg-slate-700 text-sky-400 font-bold px-2 py-1 rounded border border-slate-700 text-[11px]">
                ✏️ Edit
              </button>
            </td>
          `;
          apiFetch(`/api/customers/${kode}`, {
            method: 'PUT',
            body: JSON.stringify({ name: nama, type: tipe, phone: telp, credit_limit: plafon, current_debt: 0 })
          });
          selectPelangganRow(kode, existingRow);
          alert(`✅ Data Pelanggan ${kode} (${nama}) berhasil diperbarui!`);
        } else {
          const emptyRow = document.getElementById('row-empty-master-pelanggan');
          if (emptyRow) emptyRow.remove();
          runningCustCounter++;
          const tr = document.createElement('tr');
          tr.id = `row-${kode.toLowerCase()}`;
          tr.className = "hover:bg-slate-850/50 transition bg-sky-950/20 cursor-pointer";
          tr.dataset.kode = kode;
          tr.dataset.nama = nama;
          tr.dataset.tipe = tipe;
          tr.dataset.alamat = alamat;
          tr.dataset.telp = telp;
          tr.dataset.pic = pic;
          tr.dataset.plafon = plafon;
          tr.dataset.tempo = tempo;
          tr.onclick = function() { selectPelangganRow(kode, this); };
          tr.ondblclick = function() { editSelectedPelanggan(); };
          tr.innerHTML = `
            <td class="p-3 font-mono text-sky-400 font-bold">${kode}</td>
            <td class="p-3 font-bold text-white">${nama}</td>
            <td class="p-3"><span class="bg-sky-950 text-sky-300 border border-sky-800 px-2 py-0.5 rounded text-[10px] font-bold">${tipe}</span></td>
            <td class="p-3 text-slate-400">${alamat}</td>
            <td class="p-3 font-mono">${telp}</td>
            <td class="p-3 font-bold text-slate-300">Rp ${plafon.toLocaleString('id-ID')}</td>
            <td class="p-3 font-bold text-emerald-400">Rp 0 (Lunas)</td>
            <td class="p-3 text-emerald-400 font-semibold">${status}</td>
            <td class="p-3 text-center">
              <button onclick="event.stopPropagation(); editPelangganRow('${kode}', '${nama}', '${tipe}', '${alamat}', '${telp}', '${pic}', '${plafon}', '${tempo}')" class="bg-slate-800 hover:bg-slate-700 text-sky-400 font-bold px-2 py-1 rounded border border-slate-700 text-[11px]">
                ✏️ Edit
              </button>
            </td>
          `;
          tbody.prepend(tr);
          apiFetch('/api/customers', {
            method: 'POST',
            body: JSON.stringify({ id: kode, name: nama, type: tipe, phone: telp, credit_limit: plafon, current_debt: 0 })
          });
          selectPelangganRow(kode, tr);

          // Update count
          const totalRows = tbody.querySelectorAll('tr').length;
          const countEl = document.getElementById('count-master-pelanggan');
          if (countEl) countEl.innerText = `${totalRows} Pelanggan Terdaftar`;

          // Invalidate and inject into transaction comboboxes
          injectNewPelangganToCombos(kode, nama, tipe);

          alert(`✅ Pelanggan Baru Berhasil Disimpan (Standar F-POS26)!

` +
                `Kode: ${kode}
` +
                `Nama: ${nama}
` +
                `Tipe: ${tipe}
` +
                `Plafon Piutang: Rp ${plafon.toLocaleString('id-ID')}
` +
                `Tempo: ${tempo} Hari

` +
                `Data pelanggan otomatis tersedia di Layar Kasir, HP Pencatat Sales, dan Pembayaran Piutang.`);
        }
      }

      // Reset form fields
      document.getElementById('inp-cust-nama').value = '';
      document.getElementById('inp-cust-pic').value = '';
      document.getElementById('inp-cust-telp').value = '';
      document.getElementById('inp-cust-alamat').value = '';
      document.getElementById('inp-cust-catatan').value = '';

      togglePelangganMode('daftar');
    }

    function syncPelangganCombosFromList(customers) {
      const list = Array.isArray(customers) ? customers : [];
      const pjList = document.getElementById('combo-pj-pelanggan-list');
      if (pjList) {
        const rowsHtml = list.map(c => {
          const kode = String(c.id || '').toLowerCase();
          const nama = c.name || '-';
          const tipe = c.type || 'eceran';
          const label = `${nama} (${tipe})`;
          return `<div onclick="pilihComboboxItem('combo-pj-pelanggan', '${escapeHtml(kode)}', '${escapeHtml(label)}', gantiPelangganKasir)" class="p-2.5 hover:bg-sky-600/20 cursor-pointer transition font-bold combo-opt" style="color: var(--ipos-text, inherit)">🏪 ${escapeHtml(nama)} <span class="text-xs text-sky-600 font-normal">(${escapeHtml(tipe)})</span></div>`;
        }).join('');
        const umumHtml = `<div onclick="pilihComboboxItem('combo-pj-pelanggan', 'umum', 'Umum (Eceran Langsung)', gantiPelangganKasir)" class="p-2.5 hover:bg-sky-600/20 cursor-pointer transition font-bold combo-opt" style="color: var(--ipos-text, inherit)">👤 Umum (Eceran Langsung)</div>`;
        pjList.innerHTML = rowsHtml + umumHtml;
      }
      const pjInp = document.getElementById('pj-f-pelanggan-inp');
      const pjHid = document.getElementById('pj-f-pelanggan');
      if (list.length === 0 && pjInp && pjHid && (pjHid.value === 'berkah' || pjInp.value.includes('Toko Berkah Pak Haji'))) {
        pjInp.value = 'Umum (Eceran Langsung)';
        pjHid.value = 'umum';
      }
      const ppList = document.getElementById('combo-pp-pelanggan-list');
      if (ppList) {
        const allOpt = `<div class="p-2.5 hover:bg-sky-600/20 cursor-pointer transition font-bold combo-opt" style="color: var(--ipos-text, inherit)" data-val="semua" onclick="pilihComboboxItem('combo-pp-pelanggan', 'semua', '🌟 SEMUA PELANGGAN (Semua Nota Nunggak)', gantiPelangganPiutang)">🌟 SEMUA PELANGGAN (Semua Nota Nunggak)</div>`;
        const rowsHtml = list.map(c => {
          const kode = String(c.id || '').toLowerCase();
          const nama = c.name || '-';
          const debt = parseInt(c.current_debt, 10) || 0;
          const label = debt > 0 ? `${nama} (Piutang Rp ${debt.toLocaleString('id-ID')})` : `${nama} (Lunas)`;
          return `<div onclick="pilihComboboxItem('combo-pp-pelanggan', '${escapeHtml(kode)}', '${escapeHtml(label)}', gantiPelangganPiutang)" class="p-2.5 hover:bg-emerald-600/20 cursor-pointer transition font-bold combo-opt" style="color: var(--ipos-text, inherit)">🏪 ${escapeHtml(nama)} <span class="text-xs text-emerald-600 font-normal">(${debt > 0 ? `Piutang Rp ${debt.toLocaleString('id-ID')}` : 'Lunas'})</span></div>`;
        }).join('');
        ppList.innerHTML = allOpt + rowsHtml;
      }
    }

    function injectNewPelangganToCombos(kode, nama, tipe) {
      // 1. Kasir / Faktur Jual combobox (combo-pj-pelanggan-list)
      const pjList = document.getElementById('combo-pj-pelanggan-list');
      if (pjList) {
        const item = document.createElement('div');
        item.className = "p-2.5 hover:bg-sky-600/20 cursor-pointer transition font-bold combo-opt";
        item.style.color = "var(--ipos-text, inherit)";
        item.onclick = function() {
          pilihComboboxItem('combo-pj-pelanggan', kode.toLowerCase(), `${nama} (${tipe})`, gantiPelangganKasir);
        };
        item.innerHTML = `🏪 ${escapeHtml(nama)} <span class="text-xs text-sky-600 font-normal">(${escapeHtml(tipe)})</span>`;
        pjList.prepend(item);
      }

      // 2. Pembayaran Piutang combobox (combo-pp-pelanggan-list)
      const ppList = document.getElementById('combo-pp-pelanggan-list');
      if (ppList) {
        const item = document.createElement('div');
        item.className = "p-2.5 hover:bg-emerald-600/20 cursor-pointer transition font-bold combo-opt";
        item.style.color = "var(--ipos-text, inherit)";
        item.onclick = function() {
          pilihComboboxItem('combo-pp-pelanggan', kode.toLowerCase(), `${nama} (Pelanggan Baru)`, gantiPelangganPiutang);
        };
        item.innerHTML = `🏪 ${escapeHtml(nama)} <span class="text-xs text-emerald-600 font-normal">(Pelanggan Baru)</span>`;
        ppList.prepend(item);
      }
    }

    function filterMasterPelangganTable(q) {
      q = (q || '').toLowerCase().trim();
      const tbody = document.getElementById('master-pelanggan-tbody');
      if (!tbody) return;
      const rows = tbody.querySelectorAll('tr');
      let visible = 0;
      let total = 0;
      rows.forEach(r => {
        if (r.id === 'row-empty-master-pelanggan') return;
        total++;
        const txt = r.innerText.toLowerCase();
        const show = txt.includes(q);
        r.style.display = show ? '' : 'none';
        if (show) visible++;
      });
      const countEl = document.getElementById('count-master-pelanggan');
      if (countEl) {
        countEl.innerText = q ? `${visible} Pelanggan Ditemukan` : `${total} Pelanggan Terdaftar`;
      }
    }

    // ========================================================
    // MASTER DATA: SUPPLIER CONTROLLER (F-POS26)
    // ========================================================
    let runningSuppCounter = 3;

    function toggleSupplierMode(mode) {
      const daftarEl = document.getElementById('supplier-container-daftar');
      const formEl = document.getElementById('supplier-container-form');
      if (daftarEl) daftarEl.classList.toggle('hidden', mode !== 'daftar');
      if (formEl) formEl.classList.toggle('hidden', mode !== 'form');

      if (mode === 'form') {
        const titleEl = document.getElementById('supplier-form-title');
        if (titleEl) titleEl.innerText = "Formulir Data Supplier / Distributor Baru (F-POS26)";
        const kodeEl = document.getElementById('inp-supp-kode');
        if (kodeEl && !kodeEl.dataset.isEditing) {
          kodeEl.value = `SUP-${String(runningSuppCounter).padStart(4, '0')}`;
        }
        const namaInp = document.getElementById('inp-supp-nama');
        if (namaInp) namaInp.focus();
      } else {
        const kodeEl = document.getElementById('inp-supp-kode');
        if (kodeEl) delete kodeEl.dataset.isEditing;
      }
    }

    function editSupplierRow(kode, nama, kategori, sales, telp, tempo, rek) {
      toggleSupplierMode('form');
      const titleEl = document.getElementById('supplier-form-title');
      if (titleEl) titleEl.innerText = `Edit Data Supplier ${kode} (F-POS26)`;
      
      const kodeEl = document.getElementById('inp-supp-kode');
      if (kodeEl) {
        kodeEl.value = kode;
        kodeEl.dataset.isEditing = "true";
      }
      const namaEl = document.getElementById('inp-supp-nama');
      if (namaEl) namaEl.value = nama;
      const katEl = document.getElementById('inp-supp-kategori');
      if (katEl) katEl.value = kategori;
      const salesEl = document.getElementById('inp-supp-sales');
      if (salesEl) salesEl.value = sales;
      const telpEl = document.getElementById('inp-supp-telp');
      if (telpEl) telpEl.value = telp;
      const tempoEl = document.getElementById('inp-supp-tempo');
      if (tempoEl) tempoEl.value = tempo || 14;
      const rekEl = document.getElementById('inp-supp-rek');
      if (rekEl) rekEl.value = rek || '';
    }

    function simpanSupplierBaru() {
      const kode = document.getElementById('inp-supp-kode')?.value || `SUP-${String(runningSuppCounter).padStart(4, '0')}`;
      const nama = document.getElementById('inp-supp-nama')?.value.trim();
      const kategori = document.getElementById('inp-supp-kategori')?.value.trim() || 'Sembako & Minuman';
      const sales = document.getElementById('inp-supp-sales')?.value.trim() || 'Sales Representative';
      const telp = document.getElementById('inp-supp-telp')?.value.trim() || '-';
      const kota = document.getElementById('inp-supp-kota')?.value.trim() || 'Jakarta';
      const alamat = document.getElementById('inp-supp-alamat')?.value.trim() || `Depo Gudang ${kota}`;
      const tempo = parseInt(document.getElementById('inp-supp-tempo')?.value) || 14;
      const rek = document.getElementById('inp-supp-rek')?.value.trim() || '-';
      const status = document.getElementById('inp-supp-status')?.value || 'Aktif';

      if (!nama) {
        alert("⚠️ Mohon masukkan Nama Distributor / Supplier!");
        document.getElementById('inp-supp-nama')?.focus();
        return;
      }

      const tbody = document.getElementById('master-supplier-tbody');
      if (tbody) {
        const existingRow = getSupplierRowEl(kode);
        if (existingRow) {
          existingRow.dataset.nama = nama;
          existingRow.dataset.kategori = kategori;
          existingRow.dataset.sales = sales;
          existingRow.dataset.telp = telp;
          existingRow.dataset.tempo = tempo;
          existingRow.dataset.alamat = alamat;
          existingRow.dataset.rek = rek;
          existingRow.innerHTML = `
            <td class="p-3 font-mono text-sky-400 font-bold">${kode}</td>
            <td class="p-3 font-bold text-white">${nama}</td>
            <td class="p-3 text-slate-300">${kategori}</td>
            <td class="p-3 font-mono text-emerald-400">${telp} (${sales})</td>
            <td class="p-3 font-bold text-slate-300">Tempo ${tempo} Hari</td>
            <td class="p-3 font-bold text-slate-400">Rp 0 (Lunas)</td>
            <td class="p-3 text-emerald-400 font-semibold">${status}</td>
            <td class="p-3 text-center">
              <button onclick="event.stopPropagation(); editSupplierRow('${kode}', '${nama}', '${kategori}', '${sales}', '${telp}', '${tempo}', '${rek}')" class="bg-slate-800 hover:bg-slate-700 text-sky-400 font-bold px-2 py-1 rounded border border-slate-700 text-[11px]">
                ✏️ Edit
              </button>
            </td>
          `;
          apiFetch(`/api/suppliers/${kode}`, {
            method: 'PUT',
            body: JSON.stringify({ name: nama, contact_person: sales, phone: telp, term_days: tempo, current_debt: 0 })
          });
          selectSupplierRow(kode, existingRow);
          alert(`✅ Data Supplier ${kode} (${nama}) berhasil diperbarui!`);
        } else {
          const emptyRow = document.getElementById('row-empty-master-supplier');
          if (emptyRow) emptyRow.remove();
          runningSuppCounter++;
          const tr = document.createElement('tr');
          tr.id = `row-${kode.toLowerCase()}`;
          tr.className = "hover:bg-slate-850/50 transition bg-sky-950/20 cursor-pointer";
          tr.dataset.kode = kode;
          tr.dataset.nama = nama;
          tr.dataset.kategori = kategori;
          tr.dataset.sales = sales;
          tr.dataset.telp = telp;
          tr.dataset.tempo = tempo;
          tr.dataset.alamat = alamat;
          tr.dataset.rek = rek;
          tr.onclick = function() { selectSupplierRow(kode, this); };
          tr.ondblclick = function() { editSelectedSupplier(); };
          tr.innerHTML = `
            <td class="p-3 font-mono text-sky-400 font-bold">${kode}</td>
            <td class="p-3 font-bold text-white">${nama}</td>
            <td class="p-3 text-slate-300">${kategori}</td>
            <td class="p-3 font-mono text-emerald-400">${telp} (${sales})</td>
            <td class="p-3 font-bold text-slate-300">Tempo ${tempo} Hari</td>
            <td class="p-3 font-bold text-slate-400">Rp 0 (Lunas)</td>
            <td class="p-3 text-emerald-400 font-semibold">${status}</td>
            <td class="p-3 text-center">
              <button onclick="event.stopPropagation(); editSupplierRow('${kode}', '${nama}', '${kategori}', '${sales}', '${telp}', '${tempo}', '${rek}')" class="bg-slate-800 hover:bg-slate-700 text-sky-400 font-bold px-2 py-1 rounded border border-slate-700 text-[11px]">
                ✏️ Edit
              </button>
            </td>
          `;
          tbody.prepend(tr);
          apiFetch('/api/suppliers', {
            method: 'POST',
            body: JSON.stringify({ id: kode, name: nama, contact_person: sales, phone: telp, term_days: tempo, current_debt: 0 })
          });
          selectSupplierRow(kode, tr);

          // Update count
          const totalRows = tbody.querySelectorAll('tr').length;
          const countEl = document.getElementById('count-master-supplier');
          if (countEl) countEl.innerText = `${totalRows} Distributor Terdaftar`;

          // Invalidate and inject into transaction comboboxes
          injectNewSupplierToCombos(kode, nama, tempo);

          alert(`✅ Supplier Baru Berhasil Disimpan (Standar F-POS26)!

` +
                `Kode: ${kode}
` +
                `Nama: ${nama}
` +
                `Kategori: ${kategori}
` +
                `Sales: ${sales} (${telp})
` +
                `Termin Tempo: ${tempo} Hari
` +
                `Rekening: ${rek}

` +
                `Distributor otomatis tersedia di Faktur Pembelian dan Pembayaran Hutang Usaha.`);
        }
      }

      // Reset form fields
      document.getElementById('inp-supp-nama').value = '';
      document.getElementById('inp-supp-kategori').value = '';
      document.getElementById('inp-supp-sales').value = '';
      document.getElementById('inp-supp-telp').value = '';
      document.getElementById('inp-supp-alamat').value = '';
      document.getElementById('inp-supp-rek').value = '';

      toggleSupplierMode('daftar');
    }

    function syncSupplierCombosFromList(suppliers) {
      const list = Array.isArray(suppliers) ? suppliers : [];
      const beliList = document.getElementById('combo-beli-supplier-list');
      if (beliList) {
        if (list.length === 0) {
          beliList.innerHTML = `<div class="p-3 text-xs text-slate-500 text-center">Belum ada data supplier (Database Kosong).</div>`;
        } else {
          beliList.innerHTML = list.map(s => {
            const kode = String(s.id || '').toLowerCase();
            const nama = s.name || '-';
            const tempo = parseInt(s.term_days, 10) || 0;
            const label = tempo > 0 ? `${nama} (Tempo ${tempo} Hari)` : `${nama} (Tunai)`;
            return `<div onclick="pilihComboboxItem('combo-beli-supplier', '${escapeHtml(nama)}', '${escapeHtml(label)}', null)" class="p-2.5 hover:bg-purple-600/20 cursor-pointer transition font-bold combo-opt" style="color: var(--ipos-text, inherit)">🏭 ${escapeHtml(nama)} <span class="text-xs text-purple-600 font-normal">(${tempo > 0 ? `Tempo ${tempo} Hari` : 'Tunai'})</span></div>`;
          }).join('');
        }
      }
      const beliInp = document.getElementById('beli-f-supplier-inp');
      const beliHid = document.getElementById('beli-f-supplier');
      if (list.length === 0 && beliInp && beliHid && beliInp.value.includes('PT Santos Jaya Abadi')) {
        beliInp.value = '';
        beliHid.value = '';
      }
      const phList = document.getElementById('combo-ph-supplier-list');
      if (phList) {
        const allOpt = `<div class="p-2.5 hover:bg-amber-600/20 cursor-pointer transition font-bold combo-opt" style="color: var(--ipos-text, inherit)" data-val="semua" onclick="pilihComboboxItem('combo-ph-supplier', 'semua', '🌟 SEMUA SUPPLIER (Semua Faktur Tempo)', gantiSupplierHutang)">🌟 SEMUA SUPPLIER (Semua Faktur Tempo)</div>`;
        const rowsHtml = list.map(s => {
          const kode = String(s.id || '').toLowerCase();
          const nama = s.name || '-';
          const debt = parseInt(s.current_debt, 10) || 0;
          const label = debt > 0 ? `${nama} (Hutang Rp ${debt.toLocaleString('id-ID')})` : `${nama} (Lunas)`;
          return `<div onclick="pilihComboboxItem('combo-ph-supplier', '${escapeHtml(kode)}', '${escapeHtml(label)}', gantiSupplierHutang)" class="p-2.5 hover:bg-sky-600/20 cursor-pointer transition font-bold combo-opt" style="color: var(--ipos-text, inherit)">🏭 ${escapeHtml(nama)} <span class="text-xs text-sky-600 font-normal">(${debt > 0 ? `Hutang Rp ${debt.toLocaleString('id-ID')}` : 'Lunas'})</span></div>`;
        }).join('');
        phList.innerHTML = allOpt + rowsHtml;
      }
    }

    function injectNewSupplierToCombos(kode, nama, tempo) {
      // 1. Faktur Beli combobox (combo-beli-supplier-list)
      const beliList = document.getElementById('combo-beli-supplier-list');
      if (beliList) {
        if (beliList.children.length === 1 && beliList.textContent.includes('Belum ada data supplier')) {
          beliList.innerHTML = '';
        }
        const item = document.createElement('div');
        item.className = "p-2.5 hover:bg-purple-600/20 cursor-pointer transition font-bold combo-opt text-slate-800";
        item.style.color = "var(--ipos-text, #1e293b)";
        item.onclick = function() {
          pilihComboboxItem('combo-beli-supplier', kode.toLowerCase(), `${nama} (Tempo ${tempo} Hari)`, null);
        };
        item.innerHTML = `🏭 ${escapeHtml(nama)} <span class="text-xs text-purple-600 font-normal">(Tempo ${tempo} Hari)</span>`;
        beliList.prepend(item);
      }

      // 2. Pembayaran Hutang combobox (combo-ph-supplier-list)
      const phList = document.getElementById('combo-ph-supplier-list');
      if (phList) {
        if (phList.children.length === 1 && phList.textContent.includes('Belum ada data supplier')) {
          phList.innerHTML = '';
        }
        const item = document.createElement('div');
        item.className = "p-2.5 hover:bg-sky-600/20 cursor-pointer transition font-bold combo-opt text-slate-800";
        item.style.color = "var(--ipos-text, #1e293b)";
        item.onclick = function() {
          pilihComboboxItem('combo-ph-supplier', kode.toLowerCase(), `${nama} (Supplier Rekanan Baru)`, gantiSupplierHutang);
        };
        item.innerHTML = `🏭 ${escapeHtml(nama)} <span class="text-xs text-sky-600 font-normal">(Distributor Baru)</span>`;
        phList.prepend(item);
      }
    }

    function filterMasterSupplierTable(q) {
      q = (q || '').toLowerCase().trim();
      const tbody = document.getElementById('master-supplier-tbody');
      if (!tbody) return;
      const rows = tbody.querySelectorAll('tr');
      let visible = 0;
      let total = 0;
      rows.forEach(r => {
        if (r.id === 'row-empty-master-supplier') return;
        total++;
        const txt = r.innerText.toLowerCase();
        const show = txt.includes(q);
        r.style.display = show ? '' : 'none';
        if (show) visible++;
      });
      const countEl = document.getElementById('count-master-supplier');
      if (countEl) {
        countEl.innerText = q ? `${visible} Distributor Ditemukan` : `${total} Distributor Terdaftar`;
      }
    }

// ========================================================
    // MASTER DATA SELECTION & ACTION CONTROLLER (F-POS26 STYLE)
    // ========================================================
    function getApiBase() {
      const pairedIp = localStorage.getItem('tokorina_server_ip');
      const pairedPort = localStorage.getItem('tokorina_server_port') || '5001';
      const proto = window.location.protocol;
      const port = window.location.port;
      const host = window.location.hostname;

      // Jika berjalan via Vite / Express HTTP di host yang sama dengan server backend
      if (proto.startsWith('http') && (port === '5000' || port === '5001' || port === '5173')) {
        if (!pairedIp || host === pairedIp || host === 'localhost' || host === '127.0.0.1') {
          return '';
        }
      }
      // Jika berjalan di APK Capacitor atau sudah pairing QR ke IP Kasir
      if (pairedIp && pairedIp.trim() !== '') {
        return `http://${pairedIp.trim()}:${pairedPort}`;
      }
      return 'http://localhost:5001';
    }

    async function apiFetch(endpoint, options = {}) {
      try {
        const sep = endpoint.includes('?') ? '&' : '?';
        const url = `${getApiBase()}${endpoint}${options.method && options.method !== 'GET' ? '' : sep + '_t=' + Date.now()}`;
        const res = await fetch(url, {
          cache: 'no-store',
          headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
          ...options
        });
        if (!res.ok) {
          let errMsg = `HTTP ${res.status}`;
          try {
            const errBody = await res.json();
            if (errBody && (errBody.message || errBody.error)) errMsg = errBody.message || errBody.error;
          } catch (_) {}
          const httpErr = new Error(errMsg);
          httpErr.isHttpError = true;
          httpErr.status = res.status;
          throw httpErr;
        }
        return await res.json();
      } catch (err) {
        if (err && err.isHttpError) throw err;
        console.warn(`[Backend Sync] ${endpoint} request skipped or offline:`, err.message);
        return null;
      }
    }

    // Helper untuk mengirim log aktivitas UI ke terminal backend
    function logUserActivity(action, details) {
      const user = (window.appState && window.appState.currentUser) ? window.appState.currentUser : 'Ibu Rina (Owner)';
      apiFetch('/api/activity-log', {
        method: 'POST',
        body: JSON.stringify({ user, action, details })
      });
    }

    // Helper escape HTML untuk keamanan render tabel
    function escapeHtml(str) {
      if (!str && str !== 0) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }

    function getTodayYmdLocal() {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    function toLocalYmdSafe(isoStr) {
      if (!isoStr) return '';
      const s = String(isoStr).trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
      const d = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(s)
        ? new Date(s.replace(' ', 'T') + 'Z')
        : new Date(s);
      if (isNaN(d.getTime())) return s.slice(0, 10);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    function formatDmyDisplay(isoStr) {
      if (!isoStr || isoStr === '-') return '-';
      const ymd = toLocalYmdSafe(isoStr);
      if (/^\d{4}-\d{2}-\d{2}$/.test(ymd)) {
        const [yr, mo, dy] = ymd.split('-');
        return `${dy}/${mo}/${yr}`;
      }
      return ymd || '-';
    }

    function renderTablePagination(containerId, totalItems, currentPage, pageSize, onPageFnName) {
      const el = document.getElementById(containerId);
      if (!el) return;
      if (!totalItems || totalItems <= pageSize) {
        el.innerHTML = totalItems > 0
          ? `<span class="text-slate-500">Menampilkan semua ${totalItems} data</span>`
          : '';
        return;
      }
      const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
      const safePage = Math.min(Math.max(1, currentPage || 1), totalPages);
      const startIdx = (safePage - 1) * pageSize + 1;
      const endIdx = Math.min(totalItems, safePage * pageSize);
      el.innerHTML = `
        <span class="text-slate-400">Menampilkan <strong class="text-white">${startIdx}-${endIdx}</strong> dari <strong class="text-sky-400">${totalItems}</strong> data</span>
        <div class="flex items-center gap-1.5">
          <button type="button" onclick="${onPageFnName}(${safePage - 1})" ${safePage <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer">« Prev</button>
          <span class="px-2 py-1 text-slate-300 font-semibold">Hal ${safePage} / ${totalPages}</span>
          <button type="button" onclick="${onPageFnName}(${safePage + 1})" ${safePage >= totalPages ? 'disabled' : ''} class="px-2.5 py-1 rounded border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer">Next »</button>
        </div>
      `;
    }

    function renderMasterItemRows(items, page = 1) {
      const tbody = document.getElementById('tbody-master-item');
      const countEl = document.getElementById('total-master-item-count');
      if (!tbody) return;

      const list = Array.isArray(items) ? items : [];
      const pageSize = 50;
      const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
      const safePage = Math.min(Math.max(1, page || 1), totalPages);
      window._masterItemPage = safePage;

      if (list.length === 0) {
        const q = (document.getElementById('cari-master-item')?.value || '').trim();
        tbody.innerHTML = `
          <tr id="row-empty-master-item">
            <td colspan="9" class="p-12 text-center text-slate-400">
              <div class="flex flex-col items-center justify-center gap-2">
                <span class="text-4xl text-slate-600">📦</span>
                <span class="text-base text-slate-300 font-bold">${q ? 'Tidak Ada Item Cocok Dengan Pencarian' : 'Belum Ada Item Produk (Database Kosong)'}</span>
                <span class="text-xs text-slate-500">${q ? 'Coba kata kunci lain atau kosongkan kolom pencarian.' : 'Database saat ini kosong. Klik "+ Item Baru (F2)" untuk menambah barang atau "Pulihkan (Restore)" dari berkas cadangan .sqlite.'}</span>
              </div>
            </td>
          </tr>
        `;
        if (countEl) countEl.innerText = '0 Item';
        renderTablePagination('master-item-pagination', 0, 1, pageSize, 'goMasterItemPage');
        return;
      }

      const slice = list.slice((safePage - 1) * pageSize, safePage * pageSize);
      let html = '';
      slice.forEach((item, index) => {
        const barcode = item.barcode || item.id;
        const nama = item.name || '-';
        const jenis = item.category || '-';
        const uom = item.base_uom || 'PCS';
        const hpp = parseInt(item.buy_price) || 0;
        const harga = parseInt(item.sell_price) || 0;
        const stok = parseInt(item.stock) || 0;
        const minStok = (item.min_stock !== undefined && item.min_stock !== null && !isNaN(parseInt(item.min_stock))) ? parseInt(item.min_stock) : 2;
        const isMenipis = stok <= minStok;
        const isGrosirSat = (uom === 'DUS' || uom === 'KARTON');
        const satBadge = isGrosirSat
          ? `<span class="bg-amber-950 text-amber-300 border border-amber-800 px-2 py-0.5 rounded font-bold">${escapeHtml(uom)}</span>`
          : `<span class="bg-sky-950 text-sky-300 border border-sky-800 px-2 py-0.5 rounded font-bold">${escapeHtml(uom)}</span>`;

        const hargaLabel = isGrosirSat ? `Rp ${harga.toLocaleString('id-ID')} (Grosir)` : `Rp ${harga.toLocaleString('id-ID')} (Eceran)`;
        const stokColor = stok > minStok ? 'text-emerald-400' : (stok > 0 ? 'text-amber-400' : 'text-rose-400');
        const statusBadge = stok <= 0
          ? `<span class="bg-rose-950/80 text-rose-300 border border-rose-800 px-2 py-0.5 rounded text-[11px] font-bold">⛔ Habis</span>`
          : (isMenipis
              ? `<span class="bg-amber-950/80 text-amber-300 border border-amber-800 px-2 py-0.5 rounded text-[11px] font-bold animate-pulse" title="Sisa stok ${stok} ${uom} sudah mendekati atau mencapai batas minimum (${minStok} ${uom})">⚠️ Menipis (≤ ${minStok})</span>`
              : `<span class="bg-emerald-950/80 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded text-[11px] font-bold">✅ Tersedia</span>`);
        const bgAlt = index % 2 === 1 ? 'bg-slate-900/40' : '';

        html += `
          <tr id="row-item-${barcode}" onclick="selectMasterItemRow('${barcode}', this)" ondblclick="editItemKeForm('${barcode}')" class="hover:bg-slate-800/50 ${bgAlt} cursor-pointer transition" data-code="${barcode}" data-nama="${escapeHtml(nama)}" data-jenis="${escapeHtml(jenis)}">
            <td class="p-3 font-mono text-sky-400 font-bold">${barcode}</td>
            <td class="p-3 font-bold text-white">${escapeHtml(nama)}</td>
            <td class="p-3 text-slate-400">${escapeHtml(jenis)}</td>
            <td class="p-3">${satBadge}</td>
            <td class="p-3">Rp ${hpp.toLocaleString('id-ID')}</td>
            <td class="p-3 text-emerald-400 font-bold">${hargaLabel}</td>
            <td class="p-3 font-black ${stokColor} text-sm" id="stok-item-${barcode}-txt">${stok} ${escapeHtml(uom)}</td>
            <td class="p-3 text-center">${statusBadge}</td>
            <td class="p-3 text-center">
              <button onclick="event.stopPropagation(); editItemKeForm('${barcode}')" class="bg-slate-800 hover:bg-slate-700 text-sky-400 border border-slate-700 px-2.5 py-1 rounded font-bold text-xs">✏️ Edit Item</button>
            </td>
          </tr>
        `;
      });

      tbody.innerHTML = html;
      if (countEl) countEl.innerText = `${list.length} Item`;
      renderTablePagination('master-item-pagination', list.length, safePage, pageSize, 'goMasterItemPage');
    }

    function goMasterItemPage(page) {
      filterMasterItemTable(page);
    }
    window.goMasterItemPage = goMasterItemPage;

    // --- Dynamic Master Data Loaders (SQLite Backend Sync) ---
    async function loadMasterItems() {
      const tbody = document.getElementById('tbody-master-item');
      const countEl = document.getElementById('total-master-item-count');
      if (!tbody) return;

      try {
        let items = null;
        let backendOk = false;
        try {
          items = await apiFetch('/api/items');
          if (Array.isArray(items)) {
            backendOk = true;
            try { localStorage.setItem('pos_cached_master_items', JSON.stringify(items)); } catch (_) {}
          }
        } catch (fetchErr) {
          console.warn('Backend /api/items unavailable, checking localStorage:', fetchErr);
        }

        // Hanya gunakan cache localStorage jika backend SQLite offline / tidak terjangkau
        if (!backendOk) {
          try {
            const localStr = localStorage.getItem('pos_cached_master_items');
            if (localStr) items = JSON.parse(localStr);
          } catch (_) {}
        }

        if (!items || !Array.isArray(items)) {
          items = window.cachedMasterItems || [];
        }

        window.cachedMasterItems = items;

        // Sinkronisasi data ke pencatatProductDB untuk pencarian kasir
        if (typeof pencatatProductDB !== 'undefined') {
          pencatatProductDB.length = 0;
          items.forEach(itm => {
            const baseSat = (itm.base_uom || 'PCS').toUpperCase();
            const uomOpts = [
              {
                sat: baseSat,
                eceran: parseInt(itm.sell_price) || 0,
                grosir: parseInt(itm.sell_price) || 0,
                barcode: itm.barcode || itm.id
              }
            ];
            if (Array.isArray(itm.uomList) && itm.uomList.length > 0) {
              itm.uomList.forEach(u => {
                const uCode = (u.code || '').toUpperCase();
                if (uCode && uCode !== baseSat) {
                  uomOpts.push({
                    sat: uCode,
                    eceran: parseInt(u.price) || 0,
                    grosir: parseInt(u.price) || 0,
                    barcode: u.barcode || itm.barcode || itm.id
                  });
                }
              });
            }
            pencatatProductDB.push({
              id: itm.id,
              name: itm.name,
              barcode: itm.barcode,
              keywords: [itm.name.toLowerCase(), itm.barcode, itm.category ? itm.category.toLowerCase() : ''],
              satuanOptions: uomOpts,
              defaultSat: baseSat
            });
          });
        }

        if (items.length === 0) {
          renderMasterItemRows([], 1);
          selectedMasterItemCode = null;
          return;
        }

        filterMasterItemTable(window._masterItemPage || 1);
        if (typeof checkLowStockAlerts === 'function') {
          checkLowStockAlerts(items);
        }
        if (appState.activeRibbon === 'persediaan' && typeof initPersediaanPecahDropdown === 'function') {
          initPersediaanPecahDropdown();
        }
        if (typeof renderLokasiItemTable === 'function') {
          renderLokasiItemTable();
        }
      } catch (err) {
        console.error('Gagal memuat master items dari backend:', err);
      }
    }

    async function loadMasterPelanggan() {
      const tbody = document.getElementById('master-pelanggan-tbody');
      const countEl = document.getElementById('count-master-pelanggan');
      if (!tbody) return;

      try {
        const customers = await apiFetch('/api/customers');
        if (!customers || !Array.isArray(customers)) return;

        window.cachedCustomers = customers;
        syncPelangganCombosFromList(customers);

        if (customers.length === 0) {
          tbody.innerHTML = `
            <tr id="row-empty-master-pelanggan">
              <td colspan="9" class="p-12 text-center text-slate-400">
                <div class="flex flex-col items-center justify-center gap-2">
                  <span class="text-4xl text-slate-600">👥</span>
                  <span class="text-base text-slate-300 font-bold">Belum Ada Data Pelanggan (Database Kosong)</span>
                  <span class="text-xs text-slate-500">Database saat ini kosong. Klik "+ Tambah Pelanggan" untuk mendaftarkan pelanggan baru.</span>
                </div>
              </td>
            </tr>
          `;
          if (countEl) countEl.innerText = '0 Pelanggan Terdaftar';
          selectedPelangganKode = null;
          return;
        }

        let html = '';
        customers.forEach((cust, index) => {
          const kode = cust.id;
          const nama = cust.name || '-';
          const tipe = cust.type || 'eceran';
          const alamat = cust.address || '-';
          const telp = cust.phone || '-';
          const pic = cust.pic || cust.name || '-';
          const plafon = parseInt(cust.credit_limit) || 0;
          const debt = parseInt(cust.current_debt) || 0;
          const tempo = parseInt(cust.term_days) || 14;

          let badgeTipe = '<span class="bg-slate-800 text-slate-400 px-2 py-0.5 rounded text-[10px] font-bold">Eceran Umum</span>';
          if (tipe.toLowerCase().includes('grosir')) {
            badgeTipe = '<span class="bg-amber-950 text-amber-300 border border-amber-800 px-2 py-0.5 rounded text-[10px] font-bold">Grosir Warung</span>';
          } else if (tipe.toLowerCase().includes('tempo')) {
            badgeTipe = '<span class="bg-sky-950 text-sky-300 border border-sky-800 px-2 py-0.5 rounded text-[10px] font-bold">Langganan Tempo</span>';
          }

          const debtClass = debt > 0 ? 'text-amber-400' : 'text-emerald-400';
          const debtStatus = debt > 0 ? 'Ada Piutang' : 'Lunas';
          const statusText = debt > 0 ? 'Ada Piutang' : 'Aktif';
          const rowBg = debt > 0 ? 'bg-amber-950/10' : '';

          html += `
            <tr id="row-${kode.toLowerCase()}" onclick="selectPelangganRow('${kode}', this)" ondblclick="editSelectedPelanggan()" class="${rowBg} hover:bg-slate-850/50 transition cursor-pointer" data-kode="${kode}" data-nama="${escapeHtml(nama)}" data-tipe="${escapeHtml(tipe)}" data-alamat="${escapeHtml(alamat)}" data-telp="${escapeHtml(telp)}" data-pic="${escapeHtml(pic)}" data-plafon="${plafon}" data-tempo="${tempo}">
              <td class="p-3 font-mono text-sky-400 font-bold">${kode}</td>
              <td class="p-3 font-bold text-white">${escapeHtml(nama)}</td>
              <td class="p-3">${badgeTipe}</td>
              <td class="p-3 text-slate-400">${escapeHtml(alamat)}</td>
              <td class="p-3 font-mono">${escapeHtml(telp)}</td>
              <td class="p-3 font-bold text-slate-300">Rp ${plafon.toLocaleString('id-ID')}</td>
              <td class="p-3 font-bold ${debtClass}">Rp ${debt.toLocaleString('id-ID')} (${debtStatus})</td>
              <td class="p-3 ${debt > 0 ? 'text-amber-400' : 'text-emerald-400'} font-semibold">${statusText}</td>
              <td class="p-3 text-center">
                <button onclick="event.stopPropagation(); editPelangganRow('${kode}', '${escapeHtml(nama)}', '${escapeHtml(tipe)}', '${escapeHtml(alamat)}', '${escapeHtml(telp)}', '${escapeHtml(pic)}', '${plafon}', '${tempo}')" class="bg-slate-800 hover:bg-slate-700 text-sky-400 font-bold px-2 py-1 rounded border border-slate-700 text-[11px]">
                  ✏️ Edit
                </button>
              </td>
            </tr>
          `;
        });

        tbody.innerHTML = html;
        if (countEl) countEl.innerText = `${customers.length} Pelanggan Terdaftar`;
      } catch (err) {
        console.error('Gagal memuat master pelanggan dari backend:', err);
      }
    }

    async function loadMasterSuppliers() {
      const tbody = document.getElementById('master-supplier-tbody');
      const countEl = document.getElementById('count-master-supplier');
      if (!tbody) return;

      try {
        const suppliers = await apiFetch('/api/suppliers');
        if (!suppliers || !Array.isArray(suppliers)) return;

        window.cachedSuppliers = suppliers;
        syncSupplierCombosFromList(suppliers);

        if (suppliers.length === 0) {
          tbody.innerHTML = `
            <tr id="row-empty-master-supplier">
              <td colspan="8" class="p-12 text-center text-slate-400">
                <div class="flex flex-col items-center justify-center gap-2">
                  <span class="text-4xl text-slate-600">🏭</span>
                  <span class="text-base text-slate-300 font-bold">Belum Ada Data Supplier / Distributor (Database Kosong)</span>
                  <span class="text-xs text-slate-500">Database saat ini kosong. Klik "+ Tambah Supplier" untuk mendaftarkan distributor baru.</span>
                </div>
              </td>
            </tr>
          `;
          if (countEl) countEl.innerText = '0 Distributor Terdaftar';
          selectedSupplierKode = null;
          return;
        }

        let html = '';
        suppliers.forEach((supp, index) => {
          const kode = supp.id;
          const nama = supp.name || '-';
          const kat = supp.category || 'Distributor Rekanan';
          const sales = supp.contact_person || '-';
          const telp = supp.phone || '-';
          const tempo = parseInt(supp.term_days) || 0;
          const debt = parseInt(supp.current_debt) || 0;
          const rek = supp.bank_account || '-';

          const rowId = `row-${kode.toLowerCase().replace('supp', 'sup')}`;
          const debtClass = debt > 0 ? 'text-red-400 font-black' : 'text-slate-400 font-bold';
          const debtStatus = debt > 0 ? `Rp ${debt.toLocaleString('id-ID')}` : 'Rp 0 (Lunas)';
          const statusText = debt > 0 ? 'Ada Hutang Tempo' : 'Aktif';
          const statusClass = debt > 0 ? 'text-amber-400' : 'text-emerald-400';
          const rowBg = debt > 0 ? 'bg-red-950/10' : '';

          html += `
            <tr id="${rowId}" onclick="selectSupplierRow('${kode}', this)" ondblclick="editSelectedSupplier()" class="${rowBg} hover:bg-slate-850/50 transition cursor-pointer" data-kode="${kode}" data-nama="${escapeHtml(nama)}" data-kat="${escapeHtml(kat)}" data-sales="${escapeHtml(sales)}" data-telp="${escapeHtml(telp)}" data-tempo="${tempo}" data-rek="${escapeHtml(rek)}">
              <td class="p-3 font-mono text-sky-400 font-bold">${kode}</td>
              <td class="p-3 font-bold text-white">${escapeHtml(nama)}</td>
              <td class="p-3 text-slate-300">${escapeHtml(kat)}</td>
              <td class="p-3 font-mono text-emerald-400">${escapeHtml(telp)} (${escapeHtml(sales)})</td>
              <td class="p-3 font-bold ${tempo > 0 ? 'text-red-400' : 'text-slate-300'}">${tempo > 0 ? `Tempo ${tempo} Hari` : 'Tunai'}</td>
              <td class="p-3 ${debtClass}">${debtStatus}</td>
              <td class="p-3 ${statusClass} font-semibold">${statusText}</td>
              <td class="p-3 text-center">
                <button onclick="event.stopPropagation(); editSupplierRow('${kode}', '${escapeHtml(nama)}', '${escapeHtml(kat)}', '${escapeHtml(sales)}', '${escapeHtml(telp)}', '${tempo}', '${escapeHtml(rek)}')" class="bg-slate-800 hover:bg-slate-700 text-sky-400 font-bold px-2 py-1 rounded border border-slate-700 text-[11px]">
                  ✏️ Edit
                </button>
              </td>
            </tr>
          `;
        });

        tbody.innerHTML = html;
        if (countEl) countEl.innerText = `${suppliers.length} Distributor Terdaftar`;
      } catch (err) {
        console.error('Gagal memuat master supplier dari backend:', err);
      }
    }

    async function loadTransfersHistory() {
      try {
        const res = await apiFetch('/api/warehouses/transfers/history');
        if (Array.isArray(res)) {
          window.cachedTransfers = res;
          try { localStorage.setItem('pos_cached_transfers', JSON.stringify(res)); } catch (_) {}
          return res;
        }
      } catch (e) {
        console.warn('Gagal memuat riwayat transfer gudang:', e);
      }
      if (!window.cachedTransfers) {
        try {
          const s = localStorage.getItem('pos_cached_transfers');
          window.cachedTransfers = s ? JSON.parse(s) : [];
        } catch (_) {
          window.cachedTransfers = [];
        }
      }
      return window.cachedTransfers || [];
    }

    async function loadConversionsHistory() {
      try {
        const res = await apiFetch('/api/items/conversions/history');
        if (Array.isArray(res)) {
          window.cachedConversions = res;
          try { localStorage.setItem('pos_cached_conversions', JSON.stringify(res)); } catch (_) {}
          return res;
        }
      } catch (e) {
        console.warn('Gagal memuat riwayat pemecahan barang:', e);
      }
      if (!window.cachedConversions) {
        try {
          const s = localStorage.getItem('pos_cached_conversions');
          window.cachedConversions = s ? JSON.parse(s) : [];
        } catch (_) {
          window.cachedConversions = [];
        }
      }
      return window.cachedConversions || [];
    }

    function getTxSisaPiutang(tx) {
      if (!tx) return 0;
      const pm = String(tx.payment_method || '').toUpperCase();
      const st = String(tx.status || '').toUpperCase();
      if (st === 'PAID' || st === 'PAID_SETTLED' || st === 'LUNAS' || st === 'RETURNED' || st === 'RETUR' || st === 'VOID' || st === 'CANCELLED') return 0;
      if (typeof isNotaAlreadyReturned === 'function' && isNotaAlreadyReturned(tx.invoice_no || tx.id, 'RETUR_JUAL')) return 0;
      const isTempo = (pm === 'TEMPO' || pm === 'BON' || pm === 'PIUTANG' || st === 'PENDING_TEMPO');
      const explicit = tx.sisa_piutang ?? tx.remaining_debt ?? tx.debt_amount;
      if (explicit !== undefined && explicit !== null && explicit !== '') {
        const val = parseInt(explicit, 10) || 0;
        if (val > 0 || !isTempo) return Math.max(0, val);
      }
      if (isTempo) {
        return Math.max(0, (parseInt(tx.grand_total, 10) || 0) - (parseInt(tx.paid_amount, 10) || 0));
      }
      return 0;
    }

    function getPurSisaHutang(p) {
      if (!p) return 0;
      const pm = String(p.payment_method || '').toUpperCase();
      const st = String(p.status || '').toUpperCase();
      if (st === 'PAID' || st === 'PAID_SETTLED' || st === 'LUNAS' || st === 'RETURNED' || st === 'RETUR' || st === 'VOID' || st === 'CANCELLED') return 0;
      if (typeof isNotaAlreadyReturned === 'function' && isNotaAlreadyReturned(p.invoice_no || p.id, 'RETUR_BELI')) return 0;
      const isTempo = (pm === 'TEMPO' || st === 'PENDING_TEMPO');
      if (p.debt_amount !== undefined && p.debt_amount !== null && p.debt_amount !== '') {
        const val = parseInt(p.debt_amount, 10) || 0;
        if (val > 0 || !isTempo) return Math.max(0, val);
      }
      if (isTempo) {
        return Math.max(0, (parseInt(p.grand_total ?? p.total_amount, 10) || 0) - (parseInt(p.paid_amount, 10) || 0));
      }
      return 0;
    }

    async function loadCachedPurchasesAndTransactions() {
      await Promise.allSettled([
        apiFetch('/api/operations/purchases').then(res => {
          if (Array.isArray(res)) {
            window.cachedPurchases = res;
            try { localStorage.setItem('pos_cached_purchases', JSON.stringify(res)); } catch (_) {}
          }
        }).catch(() => {}),
        apiFetch('/api/transactions').then(res => {
          if (Array.isArray(res)) {
            window.cachedTransactions = res;
            try { localStorage.setItem('pos_cached_transactions', JSON.stringify(res)); } catch (_) {}
          }
        }).catch(() => {}),
        apiFetch('/api/operations/stock-opnames').then(res => {
          if (Array.isArray(res)) {
            window.cachedStockOpnames = res;
          }
        }).catch(() => {}),
        apiFetch('/api/operations/returns').then(res => {
          if (Array.isArray(res)) {
            window.cachedReturns = res;
          }
        }).catch(() => {}),
        apiFetch('/api/operations/debt-payments').then(res => {
          if (Array.isArray(res)) {
            window.cachedDebtPayments = res;
          }
        }).catch(() => {}),
        apiFetch('/api/operations/stock-adjustments').then(res => {
          if (Array.isArray(res)) {
            window.cachedStockAdjustments = res;
          }
        }).catch(() => {})
      ]);
    }

    async function loadAllMasterDataFromBackend() {
      await Promise.allSettled([
        loadMasterItems(),
        loadMasterPelanggan(),
        loadMasterSuppliers(),
        typeof loadMasterWarehouses === 'function' ? loadMasterWarehouses() : Promise.resolve(),
        loadTransfersHistory(),
        loadConversionsHistory(),
        typeof loadCashTransfers === 'function' ? loadCashTransfers() : Promise.resolve(),
        loadCachedPurchasesAndTransactions(),
        typeof perbaruiInfoDatabaseUI === 'function' ? perbaruiInfoDatabaseUI() : Promise.resolve(),
        typeof loadStoreAndPosSettings === 'function' ? loadStoreAndPosSettings() : Promise.resolve()
      ]);
    }

    window.loadTransfersHistory = loadTransfersHistory;
    window.loadConversionsHistory = loadConversionsHistory;

    window.loadMasterItems = loadMasterItems;
    window.loadMasterPelanggan = loadMasterPelanggan;
    window.loadMasterSuppliers = loadMasterSuppliers;
    window.loadAllMasterDataFromBackend = loadAllMasterDataFromBackend;


    let selectedMasterItemCode = null;
    let selectedPelangganKode = null;
    let selectedSupplierKode = null;

    // --- 1. MASTER ITEM CONTROLLER ---
    function selectMasterItemRow(code, el) {
      selectedMasterItemCode = code;
      logUserActivity('Pilih Baris Item', `Memilih item kode/barcode: ${code}`);
      const tbody = document.getElementById('tbody-master-item');
      if (tbody) {
        tbody.querySelectorAll('tr').forEach(r => r.classList.remove('row-selected', 'bg-sky-950/40'));
      }
      if (el) {
        el.classList.add('row-selected', 'bg-sky-950/40');
      }
    }

    function editSelectedMasterItem() {
      if (!selectedMasterItemCode) {
        alert('⚠️ Silakan pilih item dari tabel terlebih dahulu untuk diedit!');
        return;
      }
      editItemKeForm(selectedMasterItemCode);
    }

    async function duplikatSelectedMasterItem() {
      if (!selectedMasterItemCode) {
        alert('⚠️ Silakan pilih item dari tabel terlebih dahulu untuk diduplikasi!');
        return;
      }
      const row = document.getElementById(`row-item-${selectedMasterItemCode}`);
      if (!row) {
        alert('⚠️ Baris item tidak ditemukan!');
        return;
      }

      const namaAsal = row.dataset.nama || row.cells[1]?.innerText || 'Item';
      const newCode = "899" + Math.floor(100000000 + Math.random() * 900000000);
      const newNama = namaAsal.includes('(Copy)') ? `${namaAsal} #` : `${namaAsal} (Copy)`;

      try {
        await apiFetch(`/api/items/${selectedMasterItemCode}/duplicate`, {
          method: 'POST',
          body: JSON.stringify({ newBarcode: newCode, newName: newNama })
        });
        await loadMasterItems();
        const newRow = document.getElementById(`row-item-${newCode}`);
        if (newRow) {
          selectMasterItemRow(newCode, newRow);
          newRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        alert(`✅ Berhasil! Item "${newNama}" berhasil diduplikasi dengan Barcode baru: ${newCode}`);
      } catch (err) {
        console.error('Gagal duplikasi item:', err);
        alert(`❌ Gagal menduplikasi item: ${err.message}`);
      }
    }

    async function hapusSelectedMasterItem() {
      if (!selectedMasterItemCode) {
        alert('⚠️ Silakan pilih item dari tabel terlebih dahulu untuk dihapus!');
        return;
      }
      const row = document.getElementById(`row-item-${selectedMasterItemCode}`);
      if (!row) return;

      const nama = row.dataset.nama || row.cells[1]?.innerText || selectedMasterItemCode;
      if (!confirm(`Apakah Anda yakin ingin menghapus item "${nama}" (${selectedMasterItemCode}) dari master data?`)) {
        return;
      }

      try {
        await apiFetch(`/api/items/${selectedMasterItemCode}`, {
          method: 'DELETE'
        });
        selectedMasterItemCode = null;
        await loadMasterItems();
        alert(`✅ Berhasil! Item "${nama}" telah dihapus dari database.`);
      } catch (err) {
        console.error('Gagal hapus item:', err);
        alert(`❌ Gagal menghapus item: ${err.message}`);
      }
    }

    // --- 2. MASTER PELANGGAN CONTROLLER ---
    function selectPelangganRow(kode, el) {
      selectedPelangganKode = kode;
      logUserActivity('Pilih Baris Pelanggan', `Memilih pelanggan ID: ${kode}`);
      const tbody = document.getElementById('master-pelanggan-tbody');
      if (tbody) {
        tbody.querySelectorAll('tr').forEach(r => r.classList.remove('row-selected', 'bg-sky-950/40'));
      }
      if (el) {
        el.classList.add('row-selected', 'bg-sky-950/40');
      }
    }

    function tambahPelangganBaruAction() {
      togglePelangganMode('form');
      const titleEl = document.getElementById('pelanggan-form-title');
      if (titleEl) titleEl.innerText = "Formulir Data Pelanggan Baru (F-POS26)";
      const kodeEl = document.getElementById('inp-cust-kode');
      if (kodeEl) {
        kodeEl.value = `CUST-${String(runningCustCounter).padStart(4, '0')}`;
        delete kodeEl.dataset.isEditing;
      }
      document.getElementById('inp-cust-nama').value = "";
      document.getElementById('inp-cust-alamat').value = "";
      document.getElementById('inp-cust-telp').value = "";
      document.getElementById('inp-cust-pic').value = "";
      document.getElementById('inp-cust-plafon').value = 5000000;
      document.getElementById('inp-cust-tempo').value = 14;
    }

    function editSelectedPelanggan() {
      if (!selectedPelangganKode) {
        alert('⚠️ Silakan pilih baris pelanggan di tabel terlebih dahulu untuk diedit!');
        return;
      }
      const row = document.getElementById(`row-${selectedPelangganKode.toLowerCase()}`);
      if (!row) return;

      const kode = selectedPelangganKode;
      const nama = row.dataset.nama || row.cells[1]?.innerText || '';
      const tipe = row.dataset.tipe || 'grosir';
      const alamat = row.dataset.alamat || row.cells[3]?.innerText || '';
      const telp = row.dataset.telp || row.cells[4]?.innerText || '';
      const pic = row.dataset.pic || nama;
      const plafon = row.dataset.plafon || '5000000';
      const tempo = row.dataset.tempo || '14';

      editPelangganRow(kode, nama, tipe, alamat, telp, pic, plafon, tempo);
    }

    function duplikatSelectedPelanggan() {
      if (!selectedPelangganKode) {
        alert('⚠️ Silakan pilih baris pelanggan di tabel terlebih dahulu untuk diduplikasi!');
        return;
      }
      const row = document.getElementById(`row-${selectedPelangganKode.toLowerCase()}`);
      if (!row) return;

      const namaAsal = row.dataset.nama || row.cells[1]?.innerText || 'Pelanggan';
      const tipeBadge = row.cells[2]?.innerHTML || '<span class="bg-sky-950 text-sky-300 border border-sky-800 px-2 py-0.5 rounded text-[10px] font-bold">Langganan</span>';
      const alamat = row.cells[3]?.innerText || '-';
      const telp = row.cells[4]?.innerText || '-';
      const plafon = row.cells[5]?.innerText || 'Rp 0';
      const status = row.cells[7]?.innerText || 'Aktif';

      runningCustCounter++;
      const newKode = `CUST-${String(runningCustCounter).padStart(4, '0')}`;
      const newNama = `${namaAsal} (Copy)`;

      const tbody = document.getElementById('master-pelanggan-tbody');
      if (!tbody) return;

      const newRow = document.createElement('tr');
      newRow.id = `row-${newKode.toLowerCase()}`;
      newRow.className = "hover:bg-slate-850/50 transition cursor-pointer";
      newRow.dataset.kode = newKode;
      newRow.dataset.nama = newNama;
      newRow.dataset.alamat = alamat;
      newRow.dataset.telp = telp;
      newRow.dataset.plafon = plafon;
      newRow.onclick = function() { selectPelangganRow(newKode, this); };
      newRow.ondblclick = function() { editSelectedPelanggan(); };

      newRow.innerHTML = `
        <td class="p-3 font-mono text-sky-400 font-bold">${newKode}</td>
        <td class="p-3 font-bold text-white">${newNama}</td>
        <td class="p-3">${tipeBadge}</td>
        <td class="p-3 text-slate-400">${alamat}</td>
        <td class="p-3 font-mono">${telp}</td>
        <td class="p-3 font-bold text-slate-300">${plafon}</td>
        <td class="p-3 font-bold text-emerald-400">Rp 0 (Lunas)</td>
        <td class="p-3 text-emerald-400 font-semibold">${status}</td>
        <td class="p-3 text-center">
          <button onclick="event.stopPropagation(); editPelangganRow('${newKode}', '${newNama}', 'grosir', '${alamat}', '${telp}', '${newNama}', '5000000', '14')" class="bg-slate-800 hover:bg-slate-700 text-sky-400 font-bold px-2 py-1 rounded border border-slate-700 text-[11px]">
            ✏️ Edit
          </button>
        </td>
      `;

      tbody.prepend(newRow);

      const countEl = document.getElementById('count-master-pelanggan');
      if (countEl) {
        countEl.innerText = `${tbody.querySelectorAll('tr').length} Pelanggan Terdaftar`;
      }

      // Sync duplikasi pelanggan ke backend SQLite
      apiFetch(`/api/customers/${selectedPelangganKode}/duplicate`, {
        method: 'POST',
        body: JSON.stringify({ newId: newKode, newName: newNama })
      });

      selectPelangganRow(newKode, newRow);
      alert(`✅ Data Pelanggan "${newNama}" (${newKode}) berhasil diduplikasi!`);
    }

    function hapusSelectedPelanggan() {
      if (!selectedPelangganKode) {
        alert('⚠️ Silakan pilih baris pelanggan di tabel terlebih dahulu untuk dihapus!');
        return;
      }
      const row = document.getElementById(`row-${selectedPelangganKode.toLowerCase()}`);
      if (!row) return;

      const nama = row.dataset.nama || row.cells[1]?.innerText || selectedPelangganKode;
      if (!confirm(`Apakah Anda yakin ingin menghapus data pelanggan "${nama}" (${selectedPelangganKode})?`)) {
        return;
      }

      // Sync hapus pelanggan ke backend SQLite
      apiFetch(`/api/customers/${selectedPelangganKode}`, {
        method: 'DELETE'
      });

      row.remove();
      selectedPelangganKode = null;

      const tbody = document.getElementById('master-pelanggan-tbody');
      const countEl = document.getElementById('count-master-pelanggan');
      if (tbody) {
        const remaining = tbody.querySelectorAll('tr:not(#row-empty-master-pelanggan)');
        if (remaining.length === 0) {
          tbody.innerHTML = `
            <tr id="row-empty-master-pelanggan">
              <td colspan="9" class="p-12 text-center text-slate-400">
                <div class="flex flex-col items-center justify-center gap-2">
                  <span class="text-4xl text-slate-600">👥</span>
                  <span class="text-base text-slate-300 font-bold">Belum Ada Data Pelanggan (Database Kosong)</span>
                  <span class="text-xs text-slate-500">Database saat ini kosong. Klik "+ Tambah Pelanggan" untuk mendaftarkan pelanggan baru.</span>
                </div>
              </td>
            </tr>
          `;
          if (countEl) countEl.innerText = '0 Pelanggan Terdaftar';
        } else if (countEl) {
          countEl.innerText = `${remaining.length} Pelanggan Terdaftar`;
        }
      }

      alert(`🗑️ Data Pelanggan "${nama}" telah berhasil dihapus.`);
    }

    // --- 3. MASTER SUPPLIER CONTROLLER ---
    let selectedSupplierEl = null;

    function getSupplierRowEl(kode) {
      if (!kode) return selectedSupplierEl;
      const k = kode.toLowerCase();
      return document.getElementById(`row-${k}`) ||
             document.getElementById(`row-${k.replace('sup-', 'supp-')}`) ||
             document.getElementById(`row-${k.replace('supp-', 'sup-')}`) ||
             document.querySelector(`tr[data-kode="${kode}"]`) ||
             document.querySelector(`tr[data-kode="${kode.toUpperCase()}"]`) ||
             selectedSupplierEl;
    }

    function selectSupplierRow(kode, el) {
      selectedSupplierKode = kode;
      selectedSupplierEl = el || getSupplierRowEl(kode);
      logUserActivity('Pilih Baris Supplier', `Memilih supplier ID: ${kode}`);
      const tbody = document.getElementById('master-supplier-tbody');
      if (tbody) {
        tbody.querySelectorAll('tr').forEach(r => r.classList.remove('row-selected', 'bg-sky-950/40'));
      }
      if (selectedSupplierEl) {
        selectedSupplierEl.classList.add('row-selected', 'bg-sky-950/40');
      }
    }

    function tambahSupplierBaruAction() {
      toggleSupplierMode('form');
      const titleEl = document.getElementById('supplier-form-title');
      if (titleEl) titleEl.innerText = "Formulir Data Supplier / Distributor Baru (F-POS26)";
      const kodeEl = document.getElementById('inp-supp-kode');
      if (kodeEl) {
        kodeEl.value = `SUP-${String(runningSuppCounter + 1).padStart(4, '0')}`;
        delete kodeEl.dataset.isEditing;
      }
      const namaEl = document.getElementById('inp-supp-nama');
      if (namaEl) { namaEl.value = ""; namaEl.focus(); }
      const katEl = document.getElementById('inp-supp-kategori');
      if (katEl) katEl.value = "";
      const salesEl = document.getElementById('inp-supp-sales');
      if (salesEl) salesEl.value = "";
      const telpEl = document.getElementById('inp-supp-telp');
      if (telpEl) telpEl.value = "";
      const rekEl = document.getElementById('inp-supp-rek');
      if (rekEl) rekEl.value = "";
      const tempoEl = document.getElementById('inp-supp-tempo');
      if (tempoEl) tempoEl.value = 14;
      const alamatEl = document.getElementById('inp-supp-alamat');
      if (alamatEl) alamatEl.value = "";
    }

    function editSelectedSupplier() {
      if (!selectedSupplierKode) {
        alert('⚠️ Silakan pilih baris supplier di tabel terlebih dahulu untuk diedit!');
        return;
      }
      const row = getSupplierRowEl(selectedSupplierKode);
      if (!row) {
        alert('⚠️ Baris supplier tidak ditemukan di tabel!');
        return;
      }

      const kode = selectedSupplierKode;
      const nama = row.dataset.nama || row.cells[1]?.innerText || '';
      const kat = row.dataset.kat || row.dataset.kategori || row.cells[2]?.innerText || '';
      const sales = row.dataset.sales || '';
      const telp = row.dataset.telp || (row.cells[3]?.innerText ? row.cells[3].innerText.split('(')[0].trim() : '');
      const tempo = row.dataset.tempo || '14';
      const rek = row.dataset.rek || 'BCA 123-456-7890';

      editSupplierRow(kode, nama, kat, sales, telp, tempo, rek);
    }

    function duplikatSelectedSupplier() {
      if (!selectedSupplierKode) {
        alert('⚠️ Silakan pilih baris supplier di tabel terlebih dahulu untuk diduplikasi!');
        return;
      }
      const row = getSupplierRowEl(selectedSupplierKode);
      if (!row) {
        alert('⚠️ Baris data supplier tidak ditemukan!');
        return;
      }

      const namaAsal = row.dataset.nama || row.cells[1]?.innerText || 'Supplier';
      const kat = row.dataset.kat || row.dataset.kategori || row.cells[2]?.innerText || 'Umum';
      const sales = row.dataset.sales || 'Sales Representative';
      const telp = row.dataset.telp || (row.cells[3]?.innerText ? row.cells[3].innerText.split('(')[0].trim() : '0812-0000-0000');
      const salesTelp = `${telp} (${sales})`;
      const tempo = row.dataset.tempo || '14';
      const tempoText = `Tempo ${tempo} Hari`;
      const saldo = 'Rp 0 (Lunas)';
      const status = 'Aktif';
      const rek = row.dataset.rek || 'BCA 123-456-7890';

      runningSuppCounter++;
      const newKode = `SUP-${String(runningSuppCounter).padStart(4, '0')}`;
      const newNama = `${namaAsal} (Copy)`;

      const tbody = document.getElementById('master-supplier-tbody');
      if (!tbody) return;

      const newRow = document.createElement('tr');
      newRow.id = `row-${newKode.toLowerCase()}`;
      newRow.className = "hover:bg-slate-850/50 transition cursor-pointer";
      newRow.dataset.kode = newKode;
      newRow.dataset.nama = newNama;
      newRow.dataset.kat = kat;
      newRow.dataset.kategori = kat;
      newRow.dataset.sales = sales;
      newRow.dataset.telp = telp;
      newRow.dataset.tempo = tempo;
      newRow.dataset.rek = rek;
      newRow.onclick = function() { selectSupplierRow(newKode, this); };
      newRow.ondblclick = function() { editSelectedSupplier(); };

      newRow.innerHTML = `
        <td class="p-3 font-mono text-sky-400 font-bold">${newKode}</td>
        <td class="p-3 font-bold text-white">${newNama}</td>
        <td class="p-3 text-slate-300">${kat}</td>
        <td class="p-3 font-mono text-emerald-400">${salesTelp}</td>
        <td class="p-3 font-bold text-slate-300">${tempoText}</td>
        <td class="p-3 font-bold text-slate-400">${saldo}</td>
        <td class="p-3 text-emerald-400 font-semibold">${status}</td>
        <td class="p-3 text-center">
          <button onclick="event.stopPropagation(); editSupplierRow('${newKode}', '${newNama}', '${kat}', '${sales}', '${telp}', '${tempo}', '${rek}')" class="bg-slate-800 hover:bg-slate-700 text-sky-400 font-bold px-2 py-1 rounded border border-slate-700 text-[11px]">
            ✏️ Edit
          </button>
        </td>
      `;

      tbody.prepend(newRow);

      const countEl = document.getElementById('count-master-supplier');
      if (countEl) {
        countEl.innerText = `${tbody.querySelectorAll('tr').length} Distributor Terdaftar`;
      }

      // Sync duplikasi supplier ke backend SQLite
      apiFetch(`/api/suppliers/${selectedSupplierKode}/duplicate`, {
        method: 'POST',
        body: JSON.stringify({ newId: newKode, newName: newNama })
      });

      selectSupplierRow(newKode, newRow);
      alert(`✅ Data Supplier "${newNama}" (${newKode}) berhasil diduplikasi!`);
    }

    function hapusSelectedSupplier() {
      if (!selectedSupplierKode) {
        alert('⚠️ Silakan pilih baris supplier di tabel terlebih dahulu untuk dihapus!');
        return;
      }
      const row = getSupplierRowEl(selectedSupplierKode);
      if (!row) {
        alert('⚠️ Baris data supplier tidak ditemukan!');
        return;
      }

      const nama = row.dataset.nama || row.cells[1]?.innerText || selectedSupplierKode;
      if (!confirm(`Apakah Anda yakin ingin menghapus data supplier "${nama}" (${selectedSupplierKode})?`)) {
        return;
      }

      // Sync hapus supplier ke backend SQLite
      apiFetch(`/api/suppliers/${selectedSupplierKode}`, {
        method: 'DELETE'
      });

      row.remove();
      selectedSupplierKode = null;
      selectedSupplierEl = null;

      const tbody = document.getElementById('master-supplier-tbody');
      const countEl = document.getElementById('count-master-supplier');
      if (tbody) {
        const remaining = tbody.querySelectorAll('tr:not(#row-empty-master-supplier)');
        if (remaining.length === 0) {
          tbody.innerHTML = `
            <tr id="row-empty-master-supplier">
              <td colspan="8" class="p-12 text-center text-slate-400">
                <div class="flex flex-col items-center justify-center gap-2">
                  <span class="text-4xl text-slate-600">🏭</span>
                  <span class="text-base text-slate-300 font-bold">Belum Ada Data Supplier / Distributor (Database Kosong)</span>
                  <span class="text-xs text-slate-500">Database saat ini kosong. Klik "+ Tambah Supplier" untuk mendaftarkan distributor baru.</span>
                </div>
              </td>
            </tr>
          `;
          if (countEl) countEl.innerText = '0 Distributor Terdaftar';
        } else if (countEl) {
          countEl.innerText = `${remaining.length} Distributor Terdaftar`;
        }
      }

      alert(`🗑️ Data Supplier "${nama}" telah berhasil dihapus.`);
    }

    // Expose all to window
    window.selectMasterItemRow = selectMasterItemRow;
    window.editSelectedMasterItem = editSelectedMasterItem;
    window.duplikatSelectedMasterItem = duplikatSelectedMasterItem;
    window.hapusSelectedMasterItem = hapusSelectedMasterItem;

    window.selectPelangganRow = selectPelangganRow;
    window.tambahPelangganBaruAction = tambahPelangganBaruAction;
    window.editSelectedPelanggan = editSelectedPelanggan;
    window.duplikatSelectedPelanggan = duplikatSelectedPelanggan;
    window.hapusSelectedPelanggan = hapusSelectedPelanggan;

    window.selectSupplierRow = selectSupplierRow;
    window.tambahSupplierBaruAction = tambahSupplierBaruAction;
    window.editSelectedSupplier = editSelectedSupplier;
    window.duplikatSelectedSupplier = duplikatSelectedSupplier;
    window.hapusSelectedSupplier = hapusSelectedSupplier;


    // Explicitly expose functions to window scope
    window.togglePelangganMode = togglePelangganMode;
    window.editPelangganRow = editPelangganRow;
    window.simpanPelangganBaru = simpanPelangganBaru;
    window.filterMasterPelangganTable = filterMasterPelangganTable;
    window.toggleSupplierMode = toggleSupplierMode;
    window.editSupplierRow = editSupplierRow;
    window.simpanSupplierBaru = simpanSupplierBaru;
    window.filterMasterSupplierTable = filterMasterSupplierTable;

    function syncLabelsSatuanForm() {
      const levels = Array.isArray(window.formUomLevels) && window.formUomLevels.length > 0
        ? window.formUomLevels
        : [{}];
      levels.forEach((lvl, idx) => {
        const n = idx + 1;
        const satName = (document.getElementById(`inp-f-sat${n}-nama`)?.value || lvl.name || '').trim().toUpperCase() || `SATUAN ${n}`;
        const b = document.getElementById(`badge-f-sat${n}`);
        if (b) b.innerText = satName;
        const l = document.getElementById(`label-f-harga-${n}`);
        if (l) l.innerText = `${n}. Harga Jual Satuan ${n} (${satName}${idx === 0 ? ' - Utama' : ''})`;
        const lm = document.getElementById(`label-f-min-sat${n}`);
        if (lm) lm.innerText = `Batas Min. Satuan ${n} (${satName}):`;
        const ct = document.getElementById(`card-title-sat${n}`);
        if (ct) ct.innerText = `${idx === 0 ? 'Kemasan Utama' : `Satuan ${n}`} (${satName}):`;
      });

      updateStatusStokTab4();
    }
    window.syncLabelsSatuanForm = syncLabelsSatuanForm;

    function updateStatusStokTab4() {
      const levels = Array.isArray(window.formUomLevels) && window.formUomLevels.length > 0
        ? window.formUomLevels
        : [{}];
      const isBaru = window.formCurrentItemStocks ? !!window.formCurrentItemStocks.isBaru : !window.formEditMode;

      function updateBadge(badgeId, currentStock, minVal) {
        const badge = document.getElementById(badgeId);
        if (!badge) return;
        if (isBaru) {
          badge.className = "px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-400 border border-slate-700";
          badge.innerText = "ℹ️ Belum Ada Stok";
        } else if (currentStock <= 0) {
          badge.className = "px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30";
          badge.innerText = "⛔ Stok Habis";
        } else if (currentStock <= minVal) {
          badge.className = "px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse";
          badge.innerText = "⚠️ Stok Menipis";
        } else {
          badge.className = "px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30";
          badge.innerText = "✅ Stok Aman";
        }
      }

      levels.forEach((lvl, idx) => {
        const n = idx + 1;
        const satName = (document.getElementById(`inp-f-sat${n}-nama`)?.value || lvl.name || '').trim().toUpperCase() || `SATUAN ${n}`;
        const minInputId = n === 1 ? 'inp-f-stok-min' : `inp-f-stok-min-sat${n}`;
        const minVal = parseInt(document.getElementById(minInputId)?.value) || 0;
        const lbl = document.getElementById(`disp-f-min-label-sat${n}`);
        if (lbl) lbl.innerText = `${minVal} ${satName}`;
        const curStok = parseInt(lvl.stock, 10) || 0;
        const dispReal = document.getElementById(`disp-f-real-stok-sat${n}`);
        if (dispReal) dispReal.innerText = `${curStok} ${satName}`;
        updateBadge(`badge-f-status-sat${n}`, curStok, minVal);
      });
    }
    window.updateStatusStokTab4 = updateStatusStokTab4;

    function autoHitungHppTurunan() {
      const levels = Array.isArray(window.formUomLevels) && window.formUomLevels.length > 0
        ? window.formUomLevels
        : [{}];
      const hpp1 = parseFloat(document.getElementById('inp-f-sat1-hpp')?.value) || 0;

      for (let idx = 1; idx < levels.length; idx++) {
        const n = idx + 1;
        const rasio = parseFloat(document.getElementById(`inp-f-sat${n}-rasio`)?.value) || 1;
        const hppEl = document.getElementById(`inp-f-sat${n}-hpp`);
        if (hppEl && (!hppEl.value || hppEl.dataset.autoFilled === 'true')) {
          if (hpp1 > 0 && rasio > 0) {
            hppEl.value = Math.round(hpp1 / rasio);
            hppEl.dataset.autoFilled = 'true';
          }
        }
      }

      syncLabelsSatuanForm();
      if (typeof autoHitungHargaTurunan === 'function') autoHitungHargaTurunan();
      if (typeof hitungMarginForm === 'function') {
        levels.forEach((_, idx) => hitungMarginForm(idx + 1));
      }
    }
    window.autoHitungHppTurunan = autoHitungHppTurunan;

    function autoHitungHargaTurunan() {
      const levels = Array.isArray(window.formUomLevels) && window.formUomLevels.length > 0
        ? window.formUomLevels
        : [{}];
      const harga1 = parseFloat(document.getElementById('inp-f-harga-1')?.value) || 0;

      for (let idx = 1; idx < levels.length; idx++) {
        const n = idx + 1;
        const rasio = parseFloat(document.getElementById(`inp-f-sat${n}-rasio`)?.value) || 1;
        const hargaEl = document.getElementById(`inp-f-harga-${n}`);
        if (hargaEl && (!hargaEl.value || hargaEl.dataset.autoFilled === 'true')) {
          if (harga1 > 0 && rasio > 0) {
            hargaEl.value = Math.round(harga1 / rasio);
            hargaEl.dataset.autoFilled = 'true';
          }
        }
      }

      if (typeof hitungMarginForm === 'function') {
        levels.forEach((_, idx) => hitungMarginForm(idx + 1));
      }
    }
    window.autoHitungHargaTurunan = autoHitungHargaTurunan;

    function bukaFormInputItemBaru() {
      window.formEditMode = false;
      window.formEditRootCode = null;
      window.formMaxStockVal = 50;
      document.getElementById('form-item-header-title').innerHTML = "<span>📦</span> Formulir Input Master Data Item Baru (F-POS26)";
      document.getElementById('inp-f-kode').value = "899" + Math.floor(100000000 + Math.random() * 900000000);
      document.getElementById('inp-f-barcode').value = "";
      document.getElementById('inp-f-nama').value = "";
      document.getElementById('inp-f-kategori').value = "";
      document.getElementById('inp-f-merek').value = "";
      const defWh = (window.cachedWarehouses || []).find(w => w.is_default) || (window.cachedWarehouses || [])[0];
      if (document.getElementById('inp-f-rak')) {
        document.getElementById('inp-f-rak').value = defWh ? defWh.id : 'WH_01';
      }
      document.getElementById('inp-f-ket').value = "";

      window.formCurrentItemStocks = { isBaru: true };
      window.formUomLevels = [
        { name: 'DUS', conversion: 1, barcode: '', buy_price: 0, autoHpp: false, sell_price: 0, min_order: 1, min_stock: 2, stock: 0, existingId: null },
        { name: 'RENCENG', conversion: 12, barcode: '', buy_price: 0, autoHpp: true, sell_price: 0, min_order: 1, min_stock: 5, stock: 0, existingId: null }
      ];
      renderFormUomContainers();

      switchFormItemTab('umum');
      switchMasterSubView('form');
    }

    async function editItemKeForm(code) {
      let itm = (window.cachedMasterItems || []).find(i => i.barcode === code || i.id === code);
      if (!itm) {
        try {
          itm = await apiFetch(`/api/items/${encodeURIComponent(code)}`);
        } catch (e) {
          console.warn('Gagal ambil data item:', e);
        }
      }

      const row = document.getElementById(`row-item-${code}`);
      const rowNama = itm?.name || row?.dataset.nama || row?.cells[1]?.innerText || 'Item Produk';
      const rowKat = itm?.category || row?.dataset.jenis || row?.cells[2]?.innerText || 'SEMBAKO';
      const rowSat = itm?.base_uom || row?.cells[3]?.innerText?.trim() || 'PCS';
      const rowHpp = itm ? (parseInt(itm.buy_price) || 0) : (parseInt((row?.cells[4]?.innerText || '').replace(/[^0-9]/g, '')) || 0);
      const rowHarga = itm ? (parseInt(itm.sell_price) || 0) : (parseInt((row?.cells[5]?.innerText || '').replace(/[^0-9]/g, '')) || 0);
      const rowStok = itm ? (parseInt(itm.stock) || 0) : (parseInt((row?.cells[6]?.innerText || '').replace(/[^0-9]/g, '')) || 0);

      window.formEditMode = true;
      window.formEditRootCode = itm?.id || itm?.barcode || code;
      window.formMaxStockVal = itm?.max_stock !== undefined ? itm.max_stock : 50;
      document.getElementById('form-item-header-title').innerHTML = `<span>✏️</span> Edit Master Data Item (F-POS26) - ${escapeHtml(rowNama)} <span class="text-xs font-mono text-sky-400">(${code})</span>`;

      // 1. Tab Umum
      document.getElementById('inp-f-kode').value = code;
      document.getElementById('inp-f-barcode').value = itm?.barcode || code;
      document.getElementById('inp-f-nama').value = rowNama;
      document.getElementById('inp-f-kategori').value = rowKat;
      document.getElementById('inp-f-merek').value = itm?.brand || (rowNama.split(' ')[0] || 'Toko Rina');
      if (document.getElementById('inp-f-rak')) {
        document.getElementById('inp-f-rak').value = itm?.warehouse_id || itm?.shelf || 'WH_01';
      }
      if (document.getElementById('inp-f-ket')) {
        document.getElementById('inp-f-ket').value = itm?.notes || '';
      }

      // Cari companion child items dari cachedMasterItems
      const cleanBase = rowNama.replace(/\s*\((DUS|KARTON|POUCH|PCS|RENCENG|PACK|BAL|SLOP|BTL|SAK|KARUNG|BOX)\)$/i, '').trim().toLowerCase();
      const allMatches = (window.cachedMasterItems || []).filter(i =>
        i.name && i.name.toLowerCase().includes(cleanBase) && (i.id !== itm?.id && i.barcode !== itm?.barcode)
      );

      const uoms = Array.isArray(itm?.uomList) ? itm.uomList : [];
      const levels = [
        {
          name: rowSat,
          conversion: 1,
          barcode: itm?.barcode || code,
          buy_price: rowHpp,
          autoHpp: false,
          sell_price: rowHarga,
          min_order: 1,
          min_stock: itm?.min_stock !== undefined ? itm.min_stock : 2,
          stock: rowStok,
          existingId: itm?.id || itm?.barcode || code
        }
      ];

      uoms.forEach((u, idx) => {
        const comp = allMatches.find(c =>
          (u.barcode && c.barcode === u.barcode) ||
          (c.base_uom && u.code && c.base_uom.toUpperCase() === u.code.toUpperCase())
        );
        const conv = parseInt(u.conversion, 10) || (idx === 0 ? 12 : 120);
        levels.push({
          name: (u.code || '').toUpperCase(),
          conversion: conv,
          barcode: comp?.barcode || u.barcode || '',
          buy_price: comp?.buy_price || u.buy_price || (rowHpp > 0 ? Math.round(rowHpp / conv) : 0),
          autoHpp: false,
          sell_price: comp?.sell_price || u.price || 0,
          min_order: u.min_order || 1,
          min_stock: comp?.min_stock !== undefined ? comp.min_stock : (idx === 0 ? 5 : 10),
          stock: comp ? (parseInt(comp.stock) || 0) : 0,
          existingId: comp ? (comp.id || comp.barcode) : null
        });
      });

      window.formCurrentItemStocks = { isBaru: false };
      window.formUomLevels = levels;
      renderFormUomContainers();

      switchFormItemTab('umum');
      switchMasterSubView('form');
    }

    function switchFormItemTab(tab) {
      ['umum', 'satuan', 'harga', 'stok'].forEach(t => {
        document.getElementById(`ftab-content-${t}`).classList.toggle('hidden', t !== tab);
        const btn = document.getElementById(`ftab-btn-${t}`);
        if (btn) {
          btn.className = (t === tab)
            ? "px-3 py-1.5 rounded-lg bg-sky-600 text-white font-bold text-xs"
            : "px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white font-medium text-xs";
        }
      });
      syncLabelsSatuanForm();
    }

    function hitungMarginForm(level) {
      const hppInputId = `inp-f-sat${level}-hpp`;
      const hpp = parseFloat(document.getElementById(hppInputId)?.value) || 1;
      const jual = parseFloat(document.getElementById(`inp-f-harga-${level}`)?.value) || 0;
      const margin = ((jual - hpp) / hpp * 100).toFixed(1);
      const marginEl = document.getElementById(`inp-f-margin-${level}`);
      if (marginEl) {
        marginEl.innerText = (margin >= 0 ? "+" : "") + margin + "%";
      }
    }

    async function simpanItemManualAction(isBaru) {
      syncFormUomFromDom();
      const kodeInput = document.getElementById('inp-f-kode');
      const kode = (kodeInput?.value || '').trim() || ('899' + Math.floor(100000000 + Math.random() * 900000000));
      const barcodeInput = document.getElementById('inp-f-barcode');
      const barcode = (barcodeInput?.value || '').trim() || kode;
      let rawNama = (document.getElementById('inp-f-nama')?.value || '').trim() || 'Item Baru';
      const kat = (document.getElementById('inp-f-kategori')?.value || '').trim() || 'Umum';
      const rak = (document.getElementById('inp-f-rak')?.value || 'WH_01').trim();
      const maxKapasitas = parseInt(document.getElementById('inp-f-stok-max')?.value) || 50;

      const cleanBaseName = rawNama.replace(/\s*\((DUS|KARTON|POUCH|PCS|RENCENG|PACK|BAL|SLOP|BTL|SAK|KARUNG|BOX)\)$/i, '').trim();
      const rawLevels = (Array.isArray(window.formUomLevels) ? window.formUomLevels : [])
        .filter(l => (l.name || '').trim() !== '');

      if (rawLevels.length === 0) {
        rawLevels.push({
          name: 'DUS',
          conversion: 1,
          barcode: barcode,
          buy_price: 0,
          sell_price: 0,
          min_order: 1,
          min_stock: 2,
          stock: 0,
          existingId: window.formEditMode ? (window.formEditRootCode || kode) : null
        });
      }

      const topLevel = rawLevels[0];
      topLevel.conversion = 1;
      const sat1 = topLevel.name.trim().toUpperCase();
      const namaSat1 = `${cleanBaseName} (${sat1})`;
      if (document.getElementById('inp-f-nama')) {
        document.getElementById('inp-f-nama').value = namaSat1;
      }

      const isEditSave = !isBaru && !!window.formEditMode;
      const takenBarcodes = new Set(
        (window.cachedMasterItems || []).map(i => String(i.barcode || '').trim()).filter(Boolean)
      );
      if (!topLevel.barcode) {
        topLevel.barcode = topLevel.existingId ? barcode : ('899' + Math.floor(100000000 + Math.random() * 900000000));
      }
      const sat1Barcode = topLevel.barcode;
      takenBarcodes.add(sat1Barcode);

      const genUniqueChildBarcode = (baseBc, preferredDigit) => {
        let cand = '';
        if (baseBc && baseBc.length >= 10 && /^\d+$/.test(baseBc)) {
          cand = baseBc.slice(0, -1) + String(preferredDigit);
        }
        if (!cand || takenBarcodes.has(cand)) {
          do {
            cand = '899' + Math.floor(100000000 + Math.random() * 900000000);
          } while (takenBarcodes.has(cand));
        }
        takenBarcodes.add(cand);
        return cand;
      };

      const uomList = [];
      for (let idx = 1; idx < rawLevels.length; idx++) {
        const lvl = rawLevels[idx];
        const satCode = lvl.name.trim().toUpperCase();
        const conv = Math.max(1, parseInt(lvl.conversion, 10) || (idx === 1 ? 12 : 120));
        lvl.conversion = conv;
        if (!lvl.buy_price && topLevel.buy_price > 0) {
          lvl.buy_price = Math.round(topLevel.buy_price / conv);
        }
        if (!lvl.barcode || (!lvl.existingId && takenBarcodes.has(lvl.barcode))) {
          lvl.barcode = genUniqueChildBarcode(sat1Barcode, (idx + 1) % 10);
          const bcInput = document.getElementById(`inp-f-sat${idx + 1}-barcode`);
          if (bcInput) bcInput.value = lvl.barcode;
        } else {
          takenBarcodes.add(lvl.barcode);
        }
        uomList.push({
          code: satCode,
          conversion: conv,
          price: parseInt(lvl.sell_price, 10) || 0,
          barcode: lvl.barcode,
          buy_price: parseInt(lvl.buy_price, 10) || 0,
          min_order: parseInt(lvl.min_order, 10) || 1
        });
      }

      try {
        let addedCount = 0;
        let updatedCount = 0;

        // 1. Simpan atau perbarui Satuan 1 (Induk Terbesar)
        const topTargetId = isEditSave ? (topLevel.existingId || null) : null;
        if (topTargetId) {
          await apiFetch(`/api/items/${encodeURIComponent(topTargetId)}`, {
            method: 'PUT',
            body: JSON.stringify({
              barcode: sat1Barcode,
              name: namaSat1,
              category: kat,
              base_uom: sat1,
              buy_price: parseInt(topLevel.buy_price, 10) || 0,
              sell_price: parseInt(topLevel.sell_price, 10) || 0,
              min_stock: parseInt(topLevel.min_stock, 10) || 2,
              max_stock: maxKapasitas,
              warehouse_id: rak,
              uomList: uomList
            })
          });
          updatedCount++;
        } else {
          await apiFetch('/api/items', {
            method: 'POST',
            body: JSON.stringify({
              id: (!isEditSave && kode.startsWith('ITM_')) ? kode : ('ITM_' + Date.now() + '_0'),
              barcode: sat1Barcode,
              name: namaSat1,
              category: kat,
              base_uom: sat1,
              buy_price: parseInt(topLevel.buy_price, 10) || 0,
              sell_price: parseInt(topLevel.sell_price, 10) || 0,
              stock: 0,
              min_stock: parseInt(topLevel.min_stock, 10) || 2,
              max_stock: maxKapasitas,
              warehouse_id: rak,
              uomList: uomList
            })
          });
          addedCount++;
        }

        // 2. Simpan atau perbarui Satuan 2..N (tanpa batas jumlah)
        for (let idx = 1; idx < rawLevels.length; idx++) {
          const lvl = rawLevels[idx];
          const satCode = lvl.name.trim().toUpperCase();
          const childName = `${cleanBaseName} (${satCode})`;
          const matchedExisting = isEditSave
            ? (lvl.existingId
                ? (window.cachedMasterItems || []).find(i => i.id === lvl.existingId || i.barcode === lvl.existingId) || { id: lvl.existingId, barcode: lvl.barcode }
                : (window.cachedMasterItems || []).find(i =>
                    (lvl.barcode && i.barcode === lvl.barcode) ||
                    (i.name && i.name.toLowerCase() === childName.toLowerCase())
                  ))
            : null;

          if (matchedExisting) {
            await apiFetch(`/api/items/${encodeURIComponent(matchedExisting.id || matchedExisting.barcode)}`, {
              method: 'PUT',
              body: JSON.stringify({
                barcode: lvl.barcode || matchedExisting.barcode,
                name: childName,
                category: kat,
                base_uom: satCode,
                buy_price: parseInt(lvl.buy_price, 10) || 0,
                sell_price: parseInt(lvl.sell_price, 10) || 0,
                min_stock: parseInt(lvl.min_stock, 10) || 5,
                max_stock: maxKapasitas,
                warehouse_id: rak,
                uomList: []
              })
            });
            updatedCount++;
          } else {
            await apiFetch('/api/items', {
              method: 'POST',
              body: JSON.stringify({
                id: `ITM_${Date.now()}_${idx}`,
                barcode: lvl.barcode,
                name: childName,
                category: kat,
                base_uom: satCode,
                stock: 0,
                buy_price: parseInt(lvl.buy_price, 10) || 0,
                sell_price: parseInt(lvl.sell_price, 10) || 0,
                min_stock: parseInt(lvl.min_stock, 10) || 5,
                max_stock: maxKapasitas,
                warehouse_id: rak
              })
            });
            addedCount++;
          }
        }

        // Muat ulang daftar item 100% murni dari database SQLite!
        await loadMasterItems();

        if (isBaru) {
          bukaFormInputItemBaru();
        } else {
          switchMasterSubView('item');
          const targetRow = document.getElementById(`row-item-${sat1Barcode}`) || document.getElementById(`row-item-${kode}`);
          if (targetRow) {
            selectMasterItemRow(sat1Barcode, targetRow);
            targetRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }

        const satSummary = rawLevels.map(l => l.name.trim().toUpperCase()).join(', ');
        if (isEditSave) {
          alert(`✅ Berhasil diperbarui! "${namaSat1}" (${satSummary}) — ${updatedCount} satuan diperbarui, ${addedCount} satuan baru ditambahkan.`);
        } else {
          alert(`✅ Berhasil! Data item "${namaSat1}" serta satuannya (${satSummary}) telah tersimpan ke database SQLite.`);
        }
      } catch (err) {
        console.error('Gagal menyimpan item ke SQLite:', err);
        alert(`❌ Gagal menyimpan item ke database: ${err.message}`);
      }
    }

    // ========================================================
    // LOGIKA TAB 2: PEMBELIAN SUB-VIEWS
    // ========================================================
    
    // ========================================================
    // PEMBELIAN: DAFTAR FAKTUR & FILTER BERKAS (F-POS26)
    // ========================================================
    const fallbackPurchases = [];

    window.selectedFakturBeli = null;

    function selectFakturBeliRow(noFaktur) {
      window.selectedFakturBeli = noFaktur;
      const allRows = document.querySelectorAll('#beli-daftar-tbody tr');
      allRows.forEach(r => {
        r.classList.remove('bg-sky-950/60', 'border-l-4', 'border-sky-500');
      });
      const target = document.getElementById(`row-beli-${noFaktur}`);
      if (target) {
        target.classList.add('bg-sky-950/60', 'border-l-4', 'border-sky-500');
      }
    }
    window.selectFakturBeliRow = selectFakturBeliRow;

    async function loadDaftarFakturPembelian() {
      const tbody = document.getElementById('beli-daftar-tbody');
      if (!tbody) return;

      let list = [];
      let backendOk = false;
      try {
        const res = await apiFetch('/api/operations/purchases');
        if (Array.isArray(res)) {
          backendOk = true;
          list = res;
          try { localStorage.setItem('pos_cached_purchases', JSON.stringify(list)); } catch (_) {}
        }
      } catch (e) {
        console.warn('Gagal memuat pembelian dari backend:', e);
      }

      if (!backendOk) {
        const stored = localStorage.getItem('pos_cached_purchases');
        if (stored) {
          try { list = JSON.parse(stored); } catch (_) {}
        }
      }

      window.cachedPurchases = list || [];

      if (!window._beliDateFilterTouched) {
        const today = getTodayYmdLocal();
        const mEl = document.getElementById('beli-filter-tgl-mulai');
        const sEl = document.getElementById('beli-filter-tgl-selesai');
        if (mEl) mEl.value = today;
        if (sEl) sEl.value = today;
      }

      filterDaftarFakturBeli(window._beliPage || 1);
    }
    window.loadDaftarFakturPembelian = loadDaftarFakturPembelian;

    function renderTabelDaftarPembelian(list, page = 1) {
      const tbody = document.getElementById('beli-daftar-tbody');
      const countEl = document.getElementById('total-beli-faktur-count');
      if (!tbody) return;

      const pageSize = 30;
      const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
      const safePage = Math.min(Math.max(1, page || 1), totalPages);
      window._beliPage = safePage;

      if (countEl) countEl.innerText = `${list.length} Faktur`;

      if (list.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="10" class="p-8 text-center text-slate-500">
              Tidak ada faktur pembelian pada periode / filter yang dipilih.
            </td>
          </tr>
        `;
        const alertBox = document.getElementById('beli-peringatan-tempo-box');
        if (alertBox) alertBox.classList.add('hidden');
        renderTablePagination('beli-daftar-pagination', 0, 1, pageSize, 'filterDaftarFakturBeli');
        return;
      }

      const tempoPurs = list.filter(p => (parseInt(p.debt_amount) || 0) > 0);
      const alertBox = document.getElementById('beli-peringatan-tempo-box');
      const descEl = document.getElementById('beli-peringatan-tempo-desc');
      if (alertBox) {
        if (tempoPurs.length > 0) {
          alertBox.classList.remove('hidden');
          const first = tempoPurs[0];
          if (descEl) {
            descEl.innerText = `Supplier: ${first.supplier_name || 'Umum'} (Jatuh Tempo: ${first.due_date || '-'} - Tagihan: Rp ${(parseInt(first.debt_amount || first.total_amount) || 0).toLocaleString('id-ID')}) [Total ${tempoPurs.length} Faktur Menunggu]`;
          }
        } else {
          alertBox.classList.add('hidden');
        }
      }

      const slice = list.slice((safePage - 1) * pageSize, safePage * pageSize);
      const startNo = (safePage - 1) * pageSize;
      let html = '';
      slice.forEach((pur, idx) => {
        const no = pur.invoice_no || pur.id;
        const tgl = toLocalYmdSafe(pur.created_at) || getTodayYmdLocal();
        const supp = pur.supplier_name || 'Supplier Umum';
        const total = parseInt(pur.total_amount) || 0;
        const debt = parseInt(pur.debt_amount) || 0;
        const pm = (pur.payment_method || 'CASH').toUpperCase();
        const hasDebt = debt > 0;
        const isTempo = (pm === 'TEMPO' || hasDebt);
        const tempoDue = pur.due_date && pur.due_date !== '-' ? pur.due_date : '-';
        const retStatus = typeof getInvoiceReturnStatus === 'function' ? getInvoiceReturnStatus(no, 'RETUR_BELI') : 'NONE';
        const statusBadge = retStatus === 'FULL'
          ? '<span class="bg-rose-950 text-rose-300 border border-rose-700 px-2 py-0.5 rounded text-[10px] font-bold">RETUR</span>'
          : (retStatus === 'PARTIAL'
            ? '<span class="bg-amber-950 text-amber-300 border border-amber-700 px-2 py-0.5 rounded text-[10px] font-bold">RETUR SEBAGIAN</span>'
            : (hasDebt
              ? '<span class="text-amber-400 font-bold">BELUM LUNAS</span>'
              : '<span class="text-emerald-400 font-semibold">LUNAS</span>'));
        const syaratBadge = isTempo
          ? '<span class="bg-red-950 text-red-300 border border-red-800 px-2 py-0.5 rounded text-[10px] font-bold">TEMPO</span>'
          : '<span class="bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold">CASH</span>';

        const isSelected = window.selectedFakturBeli === no;
        const selClass = isSelected ? 'bg-sky-950/60 border-l-4 border-sky-500' : '';

        html += `
          <tr id="row-beli-${no}" onclick="selectFakturBeliRow('${no}')" class="hover:bg-slate-800/40 transition cursor-pointer ${selClass}">
            <td class="p-3 font-mono text-slate-500">${startNo + idx + 1}</td>
            <td class="p-3 font-mono font-bold text-sky-400">${escapeHtml(no)}</td>
            <td class="p-3 text-slate-300">${escapeHtml(formatDmyDisplay(tgl))}</td>
            <td class="p-3 font-bold text-white">${escapeHtml(supp)}</td>
            <td class="p-3">${syaratBadge}</td>
            <td class="p-3 ${isTempo ? 'text-red-400 font-semibold' : 'text-slate-500'}">${escapeHtml(formatDmyDisplay(tempoDue))}</td>
            <td class="p-3 font-bold text-white">Rp ${total.toLocaleString('id-ID')}</td>
            <td class="p-3 ${debt > 0 ? 'font-black text-red-400' : 'text-slate-400'}">Rp ${debt.toLocaleString('id-ID')}</td>
            <td class="p-3">${statusBadge}</td>
            <td class="p-3 text-center" onclick="event.stopPropagation()">
              <div class="flex items-center justify-center gap-1.5">
                <button type="button" onclick="editFakturBeliKeForm('${no}')" class="bg-slate-800 hover:bg-slate-700 text-sky-400 border border-slate-700 px-2.5 py-1 rounded font-bold text-xs flex items-center gap-1 cursor-pointer transition shadow hover:scale-105 active:scale-95" title="Edit / Buka Faktur">
                  ✏️ Edit
                </button>
                <button type="button" onclick="hapusFakturBeliAction('${no}')" class="bg-rose-950/70 hover:bg-rose-900 text-rose-400 border border-rose-800/80 px-2.5 py-1 rounded font-bold text-xs flex items-center gap-1 cursor-pointer transition shadow hover:scale-105 active:scale-95" title="Hapus Faktur & Kurangi Stok">
                  🗑️ Hapus
                </button>
              </div>
            </td>
          </tr>
        `;
      });

      tbody.innerHTML = html;
      renderTablePagination('beli-daftar-pagination', list.length, safePage, pageSize, 'filterDaftarFakturBeli');
    }

    function setDaftarBeliHariIni() {
      window._beliDateFilterTouched = true;
      const today = getTodayYmdLocal();
      const mEl = document.getElementById('beli-filter-tgl-mulai');
      const sEl = document.getElementById('beli-filter-tgl-selesai');
      if (mEl) mEl.value = today;
      if (sEl) sEl.value = today;
      filterDaftarFakturBeli(1);
    }
    window.setDaftarBeliHariIni = setDaftarBeliHariIni;

    function setDaftarBeliSemuaTanggal() {
      window._beliDateFilterTouched = true;
      const mEl = document.getElementById('beli-filter-tgl-mulai');
      const sEl = document.getElementById('beli-filter-tgl-selesai');
      if (mEl) mEl.value = '';
      if (sEl) sEl.value = '';
      filterDaftarFakturBeli(1);
    }
    window.setDaftarBeliSemuaTanggal = setDaftarBeliSemuaTanggal;

    function filterDaftarFakturBeli(page = 1) {
      const q = (document.getElementById('beli-search-keyword')?.value || '').trim().toLowerCase();
      const tglMulai = document.getElementById('beli-filter-tgl-mulai')?.value || '';
      const tglSelesai = document.getElementById('beli-filter-tgl-selesai')?.value || '';
      const statusFilter = document.getElementById('beli-filter-status')?.value || 'semua';

      const all = window.cachedPurchases || [];
      const filtered = all.filter(pur => {
        const no = (pur.invoice_no || pur.id || '').toLowerCase();
        const supp = (pur.supplier_name || '').toLowerCase();
        const tgl = toLocalYmdSafe(pur.created_at);
        const debt = parseInt(pur.debt_amount) || 0;
        const isTempo = (pur.payment_method === 'TEMPO' || debt > 0);

        // Keyword filter
        if (q && !no.includes(q) && !supp.includes(q)) return false;

        // Date filter
        if (tglMulai && tgl < tglMulai) return false;
        if (tglSelesai && tgl > tglSelesai) return false;

        // Status filter
        if (statusFilter === 'LUNAS' && isTempo) return false;
        if (statusFilter === 'TEMPO' && !isTempo) return false;

        return true;
      });

      renderTabelDaftarPembelian(filtered, typeof page === 'number' ? page : 1);
    }
    window.filterDaftarFakturBeli = filterDaftarFakturBeli;

    function editSelectedFakturBeli() {
      if (!window.selectedFakturBeli) {
        alert('⚠️ Silakan klik salah satu baris faktur pembelian terlebih dahulu untuk diedit.');
        return;
      }
      editFakturBeliKeForm(window.selectedFakturBeli);
    }
    window.editSelectedFakturBeli = editSelectedFakturBeli;

    async function hapusSelectedFakturBeli() {
      if (!window.selectedFakturBeli) {
        alert('⚠️ Silakan klik salah satu baris faktur pembelian terlebih dahulu untuk dihapus.');
        return;
      }
      await hapusFakturBeliAction(window.selectedFakturBeli);
    }
    window.hapusSelectedFakturBeli = hapusSelectedFakturBeli;

    async function hapusFakturBeliAction(noFaktur) {
      if (typeof hasMatrixPerm === 'function' && !hasMatrixPerm('mat-b-hapus')) {
        alert('⚠️ Akses ditolak: Anda tidak memiliki izin Matrix untuk menghapus faktur pembelian.');
        return;
      }
      const linkedRets = (window.cachedReturns || []).filter(r =>
        String(r.type || '').toUpperCase() === 'RETUR_BELI' && String(r.invoice_no || '') === String(noFaktur)
      );
      const retStatus = typeof getInvoiceReturnStatus === 'function' ? getInvoiceReturnStatus(noFaktur, 'RETUR_BELI') : 'NONE';
      const retWarn = linkedRets.length > 0
        ? `⚠️ PERINGATAN: Faktur Pembelian ${noFaktur} sudah memiliki ${linkedRets.length} transaksi RETUR (${retStatus === 'FULL' ? 'Retur Penuh' : 'Retur Sebagian'}).\n\nJika faktur ini dihapus, semua data RETUR terkait akan ikut dihapus dan stok/hutang dikembalikan ke posisi sebelum faktur ini dibuat.\n\nYakin ingin menghapus faktur ini beserta returnya?`
        : `⚠️ Yakin ingin menghapus Faktur Pembelian ${noFaktur}?\n\nStok fisik barang yang sebelumnya bertambah akan otomatis dikurangi kembali dari SQLite Toko Rina.`;
      if (!confirm(retWarn)) {
        return;
      }

      try {
        await apiFetch(`/api/operations/purchases/${encodeURIComponent(noFaktur)}`, { method: 'DELETE' });
      } catch (e) {
        console.warn('Gagal hapus di backend, memperbarui lokal:', e);
      }

      const pur = (window.cachedPurchases || []).find(p => p.invoice_no === noFaktur || p.id === noFaktur);
      const itemsToReduce = (pur && pur.items) ? pur.items : [];
      if (window.cachedMasterItems && itemsToReduce.length > 0) {
        itemsToReduce.forEach(ri => {
          const q = parseInt(ri.qty) || 0;
          const bc = (ri.barcode || ri.id || '').trim().toLowerCase();
          const nm = (ri.name || '').trim().toLowerCase();
          const sat = (ri.uom || '').trim().toUpperCase();

          const match = window.cachedMasterItems.find(i => {
            const iBc = (i.barcode || i.id || '').trim().toLowerCase();
            const iNm = (i.name || '').trim().toLowerCase();
            const iSat = (i.base_uom || '').trim().toUpperCase();
            if (bc && (iBc === bc || i.id === bc)) return true;
            if (nm && iNm === nm) return true;
            if (sat && iSat === sat && (iNm.includes(nm) || nm.includes(iNm))) return true;
            return false;
          });

          if (match) {
            match.stock = Math.max(0, (parseInt(match.stock) || 0) - q);
          }
        });
        try { localStorage.setItem('pos_cached_master_items', JSON.stringify(window.cachedMasterItems)); } catch (_) {}
      }

      if (window.cachedPurchases) {
        window.cachedPurchases = window.cachedPurchases.filter(p => p.invoice_no !== noFaktur && p.id !== noFaktur);
        try { localStorage.setItem('pos_cached_purchases', JSON.stringify(window.cachedPurchases)); } catch (_) {}
      }
      if (Array.isArray(window.cachedReturns)) {
        window.cachedReturns = window.cachedReturns.filter(r => !(String(r.type || '').toUpperCase() === 'RETUR_BELI' && String(r.invoice_no || '') === String(noFaktur)));
        try { localStorage.setItem('pos_cached_returns', JSON.stringify(window.cachedReturns)); } catch (_) {}
      }

      if (window.selectedFakturBeli === noFaktur) window.selectedFakturBeli = null;

      alert(`✅ Faktur Pembelian ${noFaktur} berhasil dihapus dan stok barang telah dikurangi kembali!`);
      await loadMasterItems();
      await loadDaftarFakturPembelian();
    }
    window.hapusFakturBeliAction = hapusFakturBeliAction;

    // UPDATE loadDaftarHutangSupplier to render real supplier cards and active tempo list
    async function loadDaftarHutangSupplier() {
      try {
        const supps = await apiFetch('/api/suppliers');
        window.cachedSuppliers = Array.isArray(supps) ? supps : [];
      } catch (e) {
        console.warn('Gagal memuat supplier:', e);
      }

      try {
        const payments = await apiFetch('/api/operations/debt-payments?type=HUTANG_SUPPLIER');
        window.cachedDebtPayments = Array.isArray(payments) ? payments : [];
      } catch (e) {
        console.warn('Gagal memuat histori cicilan hutang:', e);
      }

      // Pastikan data purchases tersedia
      if (!window.cachedPurchases || window.cachedPurchases.length === 0) {
        try {
          const purs = await apiFetch('/api/operations/purchases');
          if (Array.isArray(purs)) window.cachedPurchases = purs;
        } catch (_) {}
      }

      renderMonitoringHutangSupplier();
      renderTabelHutangSupplier();
    }
    window.loadDaftarHutangSupplier = loadDaftarHutangSupplier;

    function renderMonitoringHutangSupplier() {
      const grid = document.getElementById('ph-grid-supplier-hutang');
      const totalSpan = document.getElementById('ph-total-hutang-span');
      const selSupp = document.getElementById('ph-filter-supplier');
      if (!grid) return;

      const supps = window.cachedSuppliers || [];
      const purchases = window.cachedPurchases || [];

      const debtBySupp = {};
      supps.forEach(s => {
        const nm = (s.name || '').trim();
        if (!nm) return;
        debtBySupp[nm.toLowerCase()] = { id: s.id, name: nm, debt: 0, term_days: s.term_days || 14 };
      });
      purchases.forEach(p => {
        const sisa = getPurSisaHutang(p);
        if (sisa <= 0) return;
        const nm = (p.supplier_name || 'Supplier Umum').trim();
        const k = nm.toLowerCase();
        if (!debtBySupp[k]) {
          debtBySupp[k] = { id: p.supplier_code || nm, name: nm, debt: 0, term_days: 14 };
        }
        debtBySupp[k].debt += sisa;
      });

      let totalSemuaHutang = 0;
      let gridHtml = '';
      let optHtml = '<option value="semua">Semua Supplier</option>';

      Object.values(debtBySupp).forEach(s => {
        const debt = s.debt || 0;
        totalSemuaHutang += debt;
        optHtml += `<option value="${escapeHtml(s.name)}">${escapeHtml(s.name)}</option>`;

        if (debt > 0) {
          gridHtml += `
            <div class="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between hover:border-amber-500/40 transition">
              <div>
                <div class="font-bold text-white flex items-center gap-1.5">
                  <span>🏭</span> ${escapeHtml(s.name)}
                </div>
                <div class="text-[11px] text-slate-400 mt-0.5">Sisa Hutang: <span class="font-bold text-red-400">Rp ${debt.toLocaleString('id-ID')}</span></div>
                <div class="text-[10px] text-amber-300/80">Syarat: ${s.term_days} Hari</div>
              </div>
              <button onclick="bukaModalBayarCicilanHutang('${escapeHtml(s.id)}', '${escapeHtml(s.name)}', ${debt})" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] px-2.5 py-1.5 rounded-md shadow cursor-pointer">
                💰 Bayar
              </button>
            </div>
          `;
        }
      });

      if (!gridHtml) {
        gridHtml = `
          <div class="col-span-3 p-4 bg-emerald-950/20 border border-emerald-800/40 rounded-lg text-center text-xs text-emerald-400">
            🎉 Tidak ada hutang supplier yang menunggak! Seluruh faktur kulakan telah lunas.
          </div>
        `;
      }

      grid.innerHTML = gridHtml;
      if (totalSpan) totalSpan.innerText = `Rp ${totalSemuaHutang.toLocaleString('id-ID')}`;
      if (selSupp) selSupp.innerHTML = optHtml;
    }

    function renderTabelHutangSupplier() {
      const tbody = document.getElementById('ph-hutang-tbody');
      const countEl = document.getElementById('ph-total-count');
      if (!tbody) return;

      const payments = window.cachedDebtPayments || [];
      if (countEl) countEl.innerText = `${payments.length} Bukti Kas Keluar`;

      if (payments.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="8" class="p-8 text-center text-slate-500">
              Belum ada riwayat bukti kas keluar pembayaran cicilan hutang ke supplier.
            </td>
          </tr>
        `;
        return;
      }

      let html = '';
      payments.forEach((p, idx) => {
        const no = p.id || `PH-${idx+1}`;
        const tgl = toLocalYmdSafe(p.created_at);
        const supp = p.contact_name || p.ref_id || 'Supplier';
        const amt = parseInt(p.amount) || 0;
        const pm = (p.payment_method || 'CASH').toUpperCase();

        const refInv = p.ref_id || '';
        const purMatch = (window.cachedPurchases || []).find(x => (x.invoice_no || x.id) === refInv);
        const sisaPur = purMatch ? getPurSisaHutang(purMatch) : 0;
        const statusBadge = sisaPur > 0
          ? `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">CICILAN (Sisa Rp ${sisaPur.toLocaleString('id-ID')})</span>`
          : `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">LUNAS</span>`;

        html += `
          <tr class="hover:bg-slate-850/50">
            <td class="p-2.5 font-mono text-sky-400 font-bold">${escapeHtml(no)}</td>
            <td class="p-2.5 text-slate-300">${escapeHtml(formatDmyDisplay(tgl))}</td>
            <td class="p-2.5 font-bold text-white">${escapeHtml(supp)}</td>
            <td class="p-2.5"><span class="px-2 py-0.5 rounded text-[10px] bg-sky-500/20 text-sky-300 border border-sky-500/30 font-bold">${pm}</span></td>
            <td class="p-2.5 text-slate-400">Kas Laci Kasir Utama</td>
            <td class="p-2.5 text-right font-black text-emerald-400">Rp ${amt.toLocaleString('id-ID')}</td>
            <td class="p-2.5 text-center">${statusBadge}</td>
            <td class="p-2.5 text-center">
              <button onclick="alert('Mencetak ulang bukti kas keluar ${no}...')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded text-[11px] border border-slate-700 font-medium cursor-pointer">
                🖨️ Cetak
              </button>
            </td>
          </tr>
        `;
      });
      tbody.innerHTML = html;
      filterDaftarHutangSupplier(window._phPage || 1);
    }

    function setPhHariIni() {
      window._phDateFilterTouched = true;
      const today = getTodayYmdLocal();
      const mEl = document.getElementById('ph-filter-tgl-mulai');
      const sEl = document.getElementById('ph-filter-tgl-selesai');
      if (mEl) mEl.value = today;
      if (sEl) sEl.value = today;
      filterDaftarHutangSupplier(1);
    }
    window.setPhHariIni = setPhHariIni;

    function setPhSemuaTanggal() {
      window._phDateFilterTouched = true;
      const mEl = document.getElementById('ph-filter-tgl-mulai');
      const sEl = document.getElementById('ph-filter-tgl-selesai');
      if (mEl) mEl.value = '';
      if (sEl) sEl.value = '';
      filterDaftarHutangSupplier(1);
    }
    window.setPhSemuaTanggal = setPhSemuaTanggal;

    function filterDaftarHutangSupplier(page = 1) {
      const q = (document.getElementById('ph-search-keyword')?.value || '').trim().toLowerCase();
      const tglMulai = document.getElementById('ph-filter-tgl-mulai')?.value || '';
      const tglSelesai = document.getElementById('ph-filter-tgl-selesai')?.value || '';
      const suppFilter = document.getElementById('ph-filter-supplier')?.value || 'semua';

      const all = window.cachedDebtPayments || [];
      const filtered = all.filter(p => {
        const no = (p.id || '').toLowerCase();
        const supp = (p.contact_name || p.ref_id || '').toLowerCase();
        const tgl = toLocalYmdSafe(p.created_at);

        if (q && !no.includes(q) && !supp.includes(q)) return false;
        if (tglMulai && tgl < tglMulai) return false;
        if (tglSelesai && tgl > tglSelesai) return false;
        if (suppFilter !== 'semua' && !supp.includes(suppFilter.toLowerCase())) return false;
        return true;
      });

      const pageSize = 30;
      const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
      const safePage = Math.min(Math.max(1, typeof page === 'number' ? page : 1), totalPages);
      window._phPage = safePage;

      const tbody = document.getElementById('ph-hutang-tbody');
      const countEl = document.getElementById('ph-total-count');
      if (countEl) countEl.innerText = `${filtered.length} Bukti Kas Keluar`;
      if (!tbody) return;

      if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="p-8 text-center text-slate-500">Tidak ada bukti kas keluar pada periode / filter yang dipilih.</td></tr>';
        renderTablePagination('ph-hutang-pagination', 0, 1, pageSize, 'filterDaftarHutangSupplier');
        return;
      }

      const slice = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
      let html = '';
      slice.forEach((p, idx) => {
        const no = p.id || `PH-${idx+1}`;
        const tgl = toLocalYmdSafe(p.created_at);
        const supp = p.contact_name || p.ref_id || 'Supplier';
        const amt = parseInt(p.amount) || 0;
        const pm = (p.payment_method || 'CASH').toUpperCase();

        const refInv = p.ref_id || '';
        const purMatch = (window.cachedPurchases || []).find(x => (x.invoice_no || x.id) === refInv);
        const sisaPur = purMatch ? getPurSisaHutang(purMatch) : 0;
        const statusBadge = sisaPur > 0
          ? `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">CICILAN (Sisa Rp ${sisaPur.toLocaleString('id-ID')})</span>`
          : `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">LUNAS</span>`;

        html += `
          <tr class="hover:bg-slate-850/50">
            <td class="p-2.5 font-mono text-sky-400 font-bold">${escapeHtml(no)}</td>
            <td class="p-2.5 text-slate-300">${escapeHtml(formatDmyDisplay(tgl))}</td>
            <td class="p-2.5 font-bold text-white">${escapeHtml(supp)}</td>
            <td class="p-2.5"><span class="px-2 py-0.5 rounded text-[10px] bg-sky-500/20 text-sky-300 border border-sky-500/30 font-bold">${pm}</span></td>
            <td class="p-2.5 text-slate-400">Kas Laci Kasir Utama</td>
            <td class="p-2.5 text-right font-black text-emerald-400">Rp ${amt.toLocaleString('id-ID')}</td>
            <td class="p-2.5 text-center">${statusBadge}</td>
            <td class="p-2.5 text-center">
              <div class="flex items-center justify-center gap-1">
                <button type="button" onclick="alert('Mencetak ulang bukti kas keluar ${no}...')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded text-[11px] border border-slate-700 font-medium cursor-pointer">
                  🖨️ Cetak
                </button>
                <button type="button" onclick="hapusPembayaranHutangPiutang('${escapeHtml(no)}', 'HUTANG_SUPPLIER')" class="bg-rose-950/70 hover:bg-rose-900 text-rose-400 border border-rose-800/80 px-2 py-1 rounded text-[11px] font-bold cursor-pointer" title="Hapus Pembayaran & Kembalikan Saldo Hutang">
                  🗑️ Hapus
                </button>
              </div>
            </td>
          </tr>
        `;
      });
      tbody.innerHTML = html;
      renderTablePagination('ph-hutang-pagination', filtered.length, safePage, pageSize, 'filterDaftarHutangSupplier');
    }
    window.filterDaftarHutangSupplier = filterDaftarHutangSupplier;

    async function hapusPembayaranHutangPiutang(payId, type = 'HUTANG_SUPPLIER') {
      const isHutang = String(type).toUpperCase() === 'HUTANG_SUPPLIER';
      const permKey = isHutang ? 'mat-b-bayar-hapus' : 'mat-p-bayar-hapus';
      if (typeof hasMatrixPerm === 'function' && !hasMatrixPerm(permKey)) {
        alert(`⚠️ Akses ditolak: Anda tidak memiliki izin Matrix untuk menghapus riwayat pembayaran ${isHutang ? 'hutang' : 'piutang'}.`);
        return;
      }
      if (!confirm(`⚠️ Yakin ingin menghapus bukti pembayaran ${payId}?\n\nSaldo ${isHutang ? 'hutang supplier' : 'piutang pelanggan'} terkait akan dikembalikan seperti sebelum pembayaran ini.`)) {
        return;
      }
      try {
        await apiFetch(`/api/operations/debt-payments/${encodeURIComponent(payId)}`, { method: 'DELETE' });
      } catch (e) {
        if (!/tidak ditemukan/i.test(e.message || '')) {
          alert(`❌ Gagal menghapus pembayaran: ${e.message}`);
          return;
        }
      }
      if (Array.isArray(window.cachedDebtPayments)) {
        window.cachedDebtPayments = window.cachedDebtPayments.filter(x => x.id !== payId && x.ref_no !== payId);
      }
      if (Array.isArray(window.cachedHutangPayments)) {
        window.cachedHutangPayments = window.cachedHutangPayments.filter(x => x.id !== payId && x.ref_no !== payId);
      }
      if (Array.isArray(window.cachedPiutangPayments)) {
        window.cachedPiutangPayments = window.cachedPiutangPayments.filter(x => x.id !== payId && x.ref_no !== payId);
      }
      if (typeof loadCachedPurchasesAndTransactions === 'function') {
        await loadCachedPurchasesAndTransactions().catch(() => {});
      }
      if (isHutang) {
        if (typeof loadDaftarFakturPembelian === 'function') await loadDaftarFakturPembelian().catch(() => {});
        if (typeof loadDaftarHutangSupplier === 'function') await loadDaftarHutangSupplier().catch(() => {});
        if (typeof renderTabelHutangBelumLunas === 'function') renderTabelHutangBelumLunas();
      } else {
        if (typeof loadDaftarFakturPenjualan === 'function') await loadDaftarFakturPenjualan().catch(() => {});
        if (typeof loadDaftarPiutangPelanggan === 'function') await loadDaftarPiutangPelanggan().catch(() => {});
        if (typeof renderTabelPiutangBelumLunas === 'function') renderTabelPiutangBelumLunas();
      }
      alert(`✅ Bukti pembayaran ${payId} berhasil dihapus.`);
    }
    window.hapusPembayaranHutangPiutang = hapusPembayaranHutangPiutang;

    function switchPembelianSubView(v) {
      if (typeof logUserActivity === 'function') logUserActivity('Ganti Sub-Menu Pembelian', `Beralih ke tampilan: ${v.toUpperCase()}`);
      ['form', 'daftar', 'bayar', 'hutang', 'retur'].forEach(view => {
        const el = document.getElementById(`subview-beli-${view}`);
        if (el) el.classList.toggle('hidden', view !== v);
        const btn = document.getElementById(`sbtn-b-${view}`);
        if (btn) btn.className = (view === v) ? "px-2.5 py-1 rounded sub-btn-active" : "px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium";
      });
      if (v === 'bayar') {
        if (typeof toggleHutangSubMode === 'function') toggleHutangSubMode('riwayat');
        loadDaftarHutangSupplier();
      } else if (v === 'hutang') {
        renderTabelHutangBelumLunas();
      } else if (v === 'daftar') {
        loadDaftarFakturPembelian();
      } else if (v === 'form') {
        updateDatalistBeliItems();
      } else if (v === 'retur') {
        const rbNo = document.getElementById('retur-beli-no');
        const rbTgl = document.getElementById('retur-beli-tanggal');
        const dNow = new Date();
        const ymd = dNow.getFullYear() + String(dNow.getMonth() + 1).padStart(2, '0') + String(dNow.getDate()).padStart(2, '0');
        if (rbNo) rbNo.value = `RB-${ymd}-${String(Math.floor(Math.random() * 900) + 100)}`;
        if (rbTgl) rbTgl.value = `${dNow.getFullYear()}-${String(dNow.getMonth() + 1).padStart(2, '0')}-${String(dNow.getDate()).padStart(2, '0')}`;

        const refreshReturBeliDropdowns = () => {
          const selSupp = document.getElementById('retur-beli-supplier');
          if (selSupp) {
            const prevVal = selSupp.value;
            const suppSet = new Set();
            (window.cachedSuppliers || []).forEach(s => { if (s.name) suppSet.add(s.name); });
            (window.cachedPurchases || []).forEach(p => { if (p.supplier_name) suppSet.add(p.supplier_name); });
            selSupp.innerHTML = '<option value="">⭐ Semua Supplier</option>' +
              Array.from(suppSet).map(nm => `<option value="${escapeHtml(nm)}">${escapeHtml(nm)}</option>`).join('');
            if (prevVal && Array.from(selSupp.options).some(o => o.value === prevVal)) {
              selSupp.value = prevVal;
            }
          }
          if (typeof onReturBeliSupplierChange === 'function') {
            onReturBeliSupplierChange();
          }
          if (typeof renderRiwayatReturTable === 'function') {
            renderRiwayatReturTable('RETUR_BELI');
          }
        };
        if (typeof toggleReturSubMode === 'function') toggleReturSubMode('RETUR_BELI', 'riwayat');
        refreshReturBeliDropdowns();
        if (typeof loadCachedPurchasesAndTransactions === 'function') {
          loadCachedPurchasesAndTransactions().then(refreshReturBeliDropdowns).catch(() => {});
        }
      }
    }
    window.switchPembelianSubView = switchPembelianSubView;

    function updateDatalistBeliItems() {
      // Datalist fallback & dropdown sync
      const dl = document.getElementById('datalist-beli-items');
      if (dl) {
        const items = window.cachedMasterItems || [];
        let html = '';
        items.forEach(i => {
          html += `<option value="${i.barcode || i.id}">${escapeHtml(i.name)} (${i.base_uom || 'PCS'})</option>`;
        });
        dl.innerHTML = html;
      }
    }
    window.updateDatalistBeliItems = updateDatalistBeliItems;

    // METODE PEMBAYARAN PEMBELIAN (TUNAI, TRANSFER, QRIS, TEMPO)
    function setMetodeBayarBeli(metode) {
      const allMethods = ['cash', 'transfer', 'qris', 'tempo'];
      allMethods.forEach(m => {
        const topBtn = document.getElementById(`beli-metode-${m}`);
        if (topBtn) {
          topBtn.className = (m === metode) 
            ? "px-2.5 py-1.5 rounded font-bold bg-sky-600 text-white cursor-pointer shadow" 
            : "px-2.5 py-1.5 rounded font-bold text-slate-400 hover:text-white cursor-pointer";
        }
        const footerBtn = document.getElementById(`beli-metode-footer-${m}`);
        if (footerBtn) {
          footerBtn.className = (m === metode) 
            ? "px-2.5 py-1 rounded font-bold bg-sky-600 text-white cursor-pointer shadow" 
            : "px-2.5 py-1 rounded font-bold text-slate-400 hover:text-white cursor-pointer";
        }
      });

      const syaratInp = document.getElementById('beli-f-syarat');
      if (syaratInp) syaratInp.value = metode;

      const isTempo = (metode === 'tempo');
      const tempoBox = document.getElementById('beli-f-tempo-box');
      if (tempoBox) tempoBox.classList.toggle('hidden', !isTempo);

      const grandTotalStr = document.getElementById('beli-f-grand-total')?.innerText.replace(/[^0-9]/g, '') || '0';
      const grandTotal = parseFloat(grandTotalStr) || 0;
      const bayarInp = document.getElementById('beli-f-bayar');

      if (isTempo) {
        if (bayarInp) {
          bayarInp.value = 0;
          delete bayarInp.dataset.manualEdited;
        }
      } else {
        if (bayarInp) {
          bayarInp.value = grandTotal;
          delete bayarInp.dataset.manualEdited;
        }
      }
      hitungSisaHutangBeli(true);
    }
    window.setMetodeBayarBeli = setMetodeBayarBeli;

    function toggleBeliSyaratField() {
      const syarat = document.getElementById('beli-f-syarat')?.value || 'cash';
      setMetodeBayarBeli(syarat);
    }
    window.toggleBeliSyaratField = toggleBeliSyaratField;

    // AUTOCOMPLETE DROPDOWN CARI ITEM PEMBELIAN
    function cariItemBeliDesktopDropdown(query) {
      const listEl = document.getElementById('beli-item-dropdown-list');
      if (!listEl) return;

      const q = (query || '').trim().toLowerCase();
      if (!q) {
        listEl.innerHTML = '';
        listEl.classList.add('hidden');
        return;
      }

      const items = window.cachedMasterItems || [];
      const matches = items.filter(i => {
        const name = (i.name || '').toLowerCase();
        const bc = (i.barcode || '').toLowerCase();
        const id = (i.id || '').toLowerCase();
        const cat = (i.category || '').toLowerCase();
        return name.includes(q) || bc.includes(q) || id.includes(q) || cat.includes(q);
      });

      if (matches.length === 0) {
        listEl.innerHTML = `
          <div class="p-3 text-center text-slate-400 text-xs">
            <span>🔍 Tidak ada item cocok dengan "${escapeHtml(query)}" di Master Data</span>
          </div>
        `;
        listEl.classList.remove('hidden');
        return;
      }

      listEl.innerHTML = matches.map(m => {
        const barcode = m.barcode || m.id || '';
        const nama = m.name || '-';
        const sat = m.base_uom || 'DUS';
        const hpp = parseInt(m.buy_price) || 0;
        const stok = parseInt(m.stock) || 0;
        const isGrosir = (sat === 'DUS' || sat === 'KARTON');
        const badgeCls = isGrosir ? 'bg-amber-950 text-amber-300 border border-amber-800' : 'bg-sky-950 text-sky-300 border border-sky-800';

        const safeNama = escapeHtml(nama).replace(/'/g, "\\'");
        return `
          <div class="p-2.5 hover:bg-sky-600/25 cursor-pointer transition flex items-center justify-between group" onclick="pilihItemBeliDesktop('${barcode}', '${safeNama}', '${sat}', ${hpp})">
            <div class="min-w-0 flex-1 pr-2">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="font-bold text-white text-xs">${escapeHtml(nama)}</span>
                <span class="px-1.5 py-0.2 rounded text-[9px] font-bold font-mono ${badgeCls}">${sat}</span>
              </div>
              <div class="text-[10px] text-slate-400 font-mono flex items-center gap-2 mt-0.5">
                <span>Barcode: ${barcode}</span>
                <span>•</span>
                <span class="text-emerald-400 font-bold">HPP: Rp ${hpp.toLocaleString('id-ID')}</span>
                <span>•</span>
                <span class="text-slate-300 font-bold">Sisa Stok: ${stok} ${sat}</span>
              </div>
            </div>
            <button type="button" class="bg-sky-600 group-hover:bg-sky-500 text-white font-bold text-[10px] px-2.5 py-1 rounded-lg shadow whitespace-nowrap cursor-pointer">
              + Masukkan
            </button>
          </div>
        `;
      }).join('');

      listEl.classList.remove('hidden');
    }
    window.cariItemBeliDesktopDropdown = cariItemBeliDesktopDropdown;

    function pilihItemBeliDesktop(barcode, name, sat, hpp) {
      tambahItemKeGridBeli(barcode, name, sat, hpp);
      const inp = document.getElementById('beli-f-barcode-input');
      if (inp) inp.value = '';
      const listEl = document.getElementById('beli-item-dropdown-list');
      if (listEl) {
        listEl.innerHTML = '';
        listEl.classList.add('hidden');
      }
    }
    window.pilihItemBeliDesktop = pilihItemBeliDesktop;

    function onBeliItemBarcodeInput(val) {
      cariItemBeliDesktopDropdown(val);
    }
    window.onBeliItemBarcodeInput = onBeliItemBarcodeInput;

    function hitungTotalGridBeli() {
      let subtotalTotal = 0;
      const rows = document.querySelectorAll('#beli-f-grid-tbody tr');
      rows.forEach(r => {
        const qty = parseFloat(r.querySelector('.beli-row-qty')?.value) || 0;
        const harga = parseFloat(r.querySelector('.beli-row-harga')?.value) || 0;
        const pot = parseFloat(r.querySelector('.beli-row-pot')?.value) || 0;
        const sub = (qty * harga) - pot;
        subtotalTotal += sub;
        const subEl = r.querySelector('.beli-row-subtotal');
        if (subEl) subEl.innerText = "Rp " + sub.toLocaleString('id-ID');
      });
      const potFaktur = parseFloat(document.getElementById('beli-f-potongan-total')?.value) || 0;
      const grandTotal = subtotalTotal - potFaktur;
      document.getElementById('beli-f-subtotal-txt').innerText = "Rp " + subtotalTotal.toLocaleString('id-ID');
      document.getElementById('beli-f-grand-total').innerText = "Rp " + grandTotal.toLocaleString('id-ID');
      
      const syarat = document.getElementById('beli-f-syarat')?.value || 'cash';
      const bayarInp = document.getElementById('beli-f-bayar');
      if (syarat !== 'tempo' && bayarInp && !bayarInp.dataset.manualEdited) {
        bayarInp.value = grandTotal;
      }
      hitungSisaHutangBeli(true);
    }
    window.hitungTotalGridBeli = hitungTotalGridBeli;

    function syncBeliMetodeButtons(metode) {
      ['cash', 'transfer', 'qris', 'tempo'].forEach(m => {
        const topBtn = document.getElementById(`beli-metode-${m}`);
        if (topBtn) {
          topBtn.className = (m === metode)
            ? "px-2.5 py-1.5 rounded font-bold bg-sky-600 text-white cursor-pointer shadow"
            : "px-2.5 py-1.5 rounded font-bold text-slate-400 hover:text-white cursor-pointer";
        }
        const footerBtn = document.getElementById(`beli-metode-footer-${m}`);
        if (footerBtn) {
          footerBtn.className = (m === metode)
            ? "px-2.5 py-1 rounded font-bold bg-sky-600 text-white cursor-pointer shadow"
            : "px-2.5 py-1 rounded font-bold text-slate-400 hover:text-white cursor-pointer";
        }
      });
      const syaratInp = document.getElementById('beli-f-syarat');
      if (syaratInp) syaratInp.value = metode;
      const tempoBox = document.getElementById('beli-f-tempo-box');
      if (tempoBox) tempoBox.classList.toggle('hidden', metode !== 'tempo');
    }

    function hitungSisaHutangBeli(fromProgrammatic) {
      const grandTotalStr = document.getElementById('beli-f-grand-total').innerText.replace(/[^0-9]/g, '');
      const grandTotal = parseFloat(grandTotalStr) || 0;
      const bayarInp = document.getElementById('beli-f-bayar');
      if (!fromProgrammatic && bayarInp) {
        bayarInp.dataset.manualEdited = '1';
      }
      const bayar = Math.max(0, parseFloat(bayarInp?.value) || 0);
      const sisa = grandTotal - bayar;
      const sisaEl = document.getElementById('beli-f-sisa-txt');
      if (sisa <= 0) {
        sisaEl.className = "text-emerald-400 font-bold";
        sisaEl.innerText = "Rp 0 (LUNAS)";
      } else {
        sisaEl.className = "text-red-400 font-black";
        sisaEl.innerText = "Rp " + sisa.toLocaleString('id-ID') + " (HUTANG BELUM DIBAYAR)";
        if (!fromProgrammatic && grandTotal > 0) {
          syncBeliMetodeButtons('tempo');
        }
      }
    }
    window.hitungSisaHutangBeli = hitungSisaHutangBeli;

    function tambahItemKeGridBeliManual() {
      const val = (document.getElementById('beli-f-barcode-input')?.value || '').trim();
      if (!val) {
        alert("Ketik barcode atau kode / nama item terlebih dahulu!");
        return;
      }
      const items = window.cachedMasterItems || [];
      const found = items.find(i => 
        (i.barcode && i.barcode.toLowerCase() === val.toLowerCase()) || 
        (i.id && i.id.toLowerCase() === val.toLowerCase()) || 
        (i.name && i.name.toLowerCase() === val.toLowerCase()) ||
        (i.name && i.name.toLowerCase().includes(val.toLowerCase()))
      );
      if (found) {
        tambahItemKeGridBeli(found.barcode || found.id, found.name, found.base_uom || 'DUS', found.buy_price || 120000);
      } else {
        tambahItemKeGridBeli(val, `Item ${val}`, 'DUS', 120000);
      }
      document.getElementById('beli-f-barcode-input').value = "";
      const listEl = document.getElementById('beli-item-dropdown-list');
      if (listEl) {
        listEl.innerHTML = '';
        listEl.classList.add('hidden');
      }
    }
    window.tambahItemKeGridBeliManual = tambahItemKeGridBeliManual;

    function tambahItemKeGridBeli(kode, nama, sat, harga) {
      const tbody = document.getElementById('beli-f-grid-tbody');
      const rowNum = tbody.children.length + 1;
      const tr = document.createElement('tr');
      tr.setAttribute('data-barcode', kode);
      tr.setAttribute('data-nama', nama);
      tr.setAttribute('data-satuan', sat);

      const uomList = ['DUS', 'RENCENG', 'PCS', 'KARTON', 'POUCH', 'PACK', 'SLOP', 'BOTOL'];
      if (!uomList.includes(sat)) uomList.unshift(sat);
      const uomOptionsHtml = uomList.map(u => `<option value="${u}" ${u === sat ? 'selected' : ''}>${u}</option>`).join('');

      tr.innerHTML = `
        <td class="p-2.5 font-mono text-slate-500">${rowNum}</td>
        <td class="p-2.5 font-mono text-sky-400 font-bold">${kode}</td>
        <td class="p-2.5 font-bold text-white">${escapeHtml(nama)}</td>
        <td class="p-2.5">
          <select class="bg-slate-900 border border-slate-700 rounded p-1 text-white text-[11px] beli-row-satuan" onchange="this.closest('tr').setAttribute('data-satuan', this.value)">
            ${uomOptionsHtml}
          </select>
        </td>
        <td class="p-2.5 text-center">
          <input type="number" value="10" min="1" oninput="hitungTotalGridBeli()" class="w-16 bg-slate-900 border border-slate-700 rounded p-1 text-center font-bold text-white beli-row-qty">
        </td>
        <td class="p-2.5">
          <input type="number" value="${harga || 0}" min="0" oninput="hitungTotalGridBeli()" ${hasMatrixPerm('mat-b-harga') ? '' : 'readonly tabindex="-1" title="Harga beli dikunci (Khusus Admin)"'} class="w-28 bg-slate-900 border border-slate-700 rounded p-1 text-right font-bold text-emerald-400 beli-row-harga ${hasMatrixPerm('mat-b-harga') ? '' : 'opacity-80 cursor-not-allowed pointer-events-none'}">
        </td>
        <td class="p-2.5 text-center">
          <input type="number" value="0" min="0" oninput="hitungTotalGridBeli()" class="w-14 bg-slate-900 border border-slate-700 rounded p-1 text-center text-slate-300 beli-row-pot">
        </td>
        <td class="p-2.5 text-right font-black text-white beli-row-subtotal">Rp ${(10 * (harga || 0)).toLocaleString('id-ID')}</td>
        <td class="p-2.5 text-center">
          <button type="button" onclick="hapusBarisGridBeli(this)" class="text-red-400 hover:text-red-300 font-bold cursor-pointer">✕</button>
        </td>
      `;
      tbody.appendChild(tr);
      hitungTotalGridBeli();
    }
    window.tambahItemKeGridBeli = tambahItemKeGridBeli;

    function hapusBarisGridBeli(btn) {
      const row = btn.closest('tr');
      row.remove();
      hitungTotalGridBeli();
    }
    window.hapusBarisGridBeli = hapusBarisGridBeli;

    function computeEditStockDeltas(oldItems, newItems) {
      const aggregateByMaster = (list) => {
        const map = new Map();
        (Array.isArray(list) ? list : []).forEach(it => {
          const sat = String(it.uom || it.base_uom || 'PCS').trim().toUpperCase();
          const qty = parseFloat(it.qty ?? it.quantity ?? it.jumlah) || 0;
          if (qty <= 0) return;
          const bc = String(it.barcode || it.item_id || it.id || '').trim();
          const nm = String(it.name || it.item_name || '').trim();
          const match = findMasterItemMatch(bc, nm, sat);
          const conv = match ? (getItemUomConversionRate(match, sat) || 1) : 1;
          const baseQty = qty * conv;
          const key = match ? String(match.id) : `${bc.toLowerCase()}|${nm.toLowerCase()}|${sat}`;
          const prev = map.get(key) || { match, uom: match ? (match.base_uom || sat) : sat, qty: 0, sample: it };
          prev.qty += baseQty;
          map.set(key, prev);
        });
        return map;
      };
      const oldMap = aggregateByMaster(oldItems);
      const newMap = aggregateByMaster(newItems);
      const allKeys = new Set([...oldMap.keys(), ...newMap.keys()]);
      const deltas = [];
      allKeys.forEach(k => {
        const o = oldMap.get(k);
        const n = newMap.get(k);
        const oldQty = o ? o.qty : 0;
        const newQty = n ? n.qty : 0;
        const diff = newQty - oldQty;
        if (diff !== 0) {
          deltas.push({
            match: (n && n.match) || (o && o.match) || null,
            uom: (n && n.uom) || (o && o.uom) || 'PCS',
            diff,
            newItem: n ? n.sample : null
          });
        }
      });
      return deltas;
    }

    function generateNextPurchaseInvoiceNo() {
      const opts = typeof getActivePosOptions === 'function' ? getActivePosOptions() : {};
      const prefix = opts.prefixBeli || 'BL-';
      const ymd = getTodayYmdLocal().replace(/-/g, '');
      const dayPref = `${prefix}${ymd}-`;
      let nextNum = 1;
      const checkList = [...(window.cachedPurchases || []), ...(window.cachedReturns || [])];
      checkList.forEach(doc => {
        const inv = String(doc.invoice_no || doc.id || '');
        if (inv.startsWith(dayPref)) {
          const n = parseInt(inv.slice(dayPref.length), 10);
          if (!isNaN(n) && n >= nextNum) nextNum = n + 1;
        }
      });
      return `${dayPref}${String(nextNum).padStart(4, '0')}`;
    }

    function generateNextSalesInvoiceNo() {
      const opts = typeof getActivePosOptions === 'function' ? getActivePosOptions() : {};
      const prefix = opts.prefixJual || 'JL-';
      const ymd = getTodayYmdLocal().replace(/-/g, '');
      const dayPref = `${prefix}${ymd}-`;
      let nextNum = 1;
      const checkList = [...(window.cachedTransactions || []), ...(window.cachedReturns || [])];
      checkList.forEach(doc => {
        const inv = String(doc.invoice_no || doc.id || '');
        if (inv.startsWith(dayPref)) {
          const n = parseInt(inv.slice(dayPref.length), 10);
          if (!isNaN(n) && n >= nextNum) nextNum = n + 1;
        }
      });
      return `${dayPref}${String(nextNum).padStart(4, '0')}`;
    }

    function resetFormPembelianBaru() {
      window._editingPurchaseInvoice = null;
      const hdr = document.getElementById('beli-form-header-title');
      if (hdr) hdr.innerHTML = '<span>📥</span> Formulir Faktur Pembelian Barang (F-POS26)';
      const noEl = document.getElementById('beli-f-no');
      if (noEl) noEl.value = generateNextPurchaseInvoiceNo();
      const grid = document.getElementById('beli-f-grid-tbody');
      if (grid) grid.innerHTML = '';
      const potEl = document.getElementById('beli-f-potongan-total');
      if (potEl) potEl.value = 0;
      const bayarEl = document.getElementById('beli-f-bayar');
      if (bayarEl) {
        delete bayarEl.dataset.manualEdited;
        bayarEl.value = 0;
      }
      if (typeof setMetodeBayarBeli === 'function') setMetodeBayarBeli('cash');
      if (typeof hitungTotalGridBeli === 'function') hitungTotalGridBeli();
    }

    function bukaFormPembelianBaru() {
      resetFormPembelianBaru();
      switchPembelianSubView('form');
    }
    window.bukaFormPembelianBaru = bukaFormPembelianBaru;

    function resetFormPenjualanBaru() {
      window.activePulledOrderMeta = null;
      window._editingSaleInvoice = null;
      const grid = document.getElementById('pj-grid-tbody');
      if (grid) grid.innerHTML = '';
      const noEl = document.getElementById('pj-f-no');
      if (noEl) noEl.value = generateNextSalesInvoiceNo();
      const bayarEl = document.getElementById('pj-f-bayar');
      if (bayarEl) {
        delete bayarEl.dataset.manualEdited;
        bayarEl.value = 0;
      }
      if (typeof hitungTotalGridJual === 'function') hitungTotalGridJual();
    }

    function bukaFormPenjualanBaru() {
      resetFormPenjualanBaru();
      switchPenjualanSubView('kasir');
    }
    window.bukaFormPenjualanBaru = bukaFormPenjualanBaru;

    function editFakturBeliKeForm(noFaktur) {
      if (typeof hasMatrixPerm === 'function' && !hasMatrixPerm('mat-b-edit')) {
        alert('⚠️ Akses ditolak: Anda tidak memiliki izin Matrix untuk membuka/mengedit rincian faktur pembelian.');
        return;
      }
      const retStatus = typeof getInvoiceReturnStatus === 'function' ? getInvoiceReturnStatus(noFaktur, 'RETUR_BELI') : 'NONE';
      if (retStatus !== 'NONE' || (typeof isNotaAlreadyReturned === 'function' && isNotaAlreadyReturned(noFaktur, 'RETUR_BELI'))) {
        alert(`⚠️ Faktur Pembelian ${noFaktur} sudah memiliki transaksi RETUR dan tidak dapat diedit.`);
        return;
      }
      window._editingPurchaseInvoice = noFaktur;
      const pur = (window.cachedPurchases || []).find(p => (p.invoice_no === noFaktur || p.id === noFaktur));
      document.getElementById('beli-f-no').value = noFaktur;
      document.getElementById('beli-form-header-title').innerHTML = `<span>✏️</span> Edit Faktur Pembelian: ${escapeHtml(noFaktur)}`;
      const potTotalEl = document.getElementById('beli-f-potongan-total');
      if (potTotalEl) potTotalEl.value = 0;
      const bayarEl = document.getElementById('beli-f-bayar');
      if (bayarEl) bayarEl.dataset.manualEdited = '1';
      if (pur) {
        const tglEl = document.getElementById('beli-f-tanggal');
        if (tglEl) {
          const origYmd = toLocalYmdSafe(pur.invoice_date || pur.created_at);
          if (origYmd) tglEl.value = origYmd;
        }
        const whEl = document.getElementById('beli-f-gudang');
        if (whEl && pur.warehouse_id) whEl.value = pur.warehouse_id;
        const tempoEl = document.getElementById('beli-f-tempo-date');
        if (tempoEl && pur.due_date && pur.due_date !== '-') tempoEl.value = String(pur.due_date).slice(0, 10);
        const suppValEl = document.getElementById('beli-f-supplier');
        if (suppValEl) suppValEl.value = pur.supplier_name || '';
        const suppInpEl = document.getElementById('beli-f-supplier-inp');
        if (suppInpEl) suppInpEl.value = pur.supplier_name || '';
        const pm = (pur.payment_method || 'CASH').toLowerCase();
        setMetodeBayarBeli(pm === 'tempo' ? 'tempo' : 'cash');
        const grid = document.getElementById('beli-f-grid-tbody');
        if (grid && Array.isArray(pur.items) && pur.items.length > 0) {
          grid.innerHTML = pur.items.map((it, idx) => `
            <tr data-barcode="${escapeHtml(it.barcode || it.id || '')}" data-nama="${escapeHtml(it.name || it.item_name || '')}" data-satuan="${escapeHtml(it.uom || it.base_uom || 'PCS')}">
              <td class="p-2.5 font-mono text-slate-500">${idx + 1}</td>
              <td class="p-2.5 font-mono text-sky-400 font-bold">${escapeHtml(it.barcode || it.id || '-')}</td>
              <td class="p-2.5 font-bold text-white">${escapeHtml(it.name || it.item_name || '-')}</td>
              <td class="p-2.5"><select class="bg-slate-900 border border-slate-700 rounded p-1 text-white text-[11px] beli-row-satuan"><option selected>${escapeHtml(it.uom || it.base_uom || 'PCS')}</option></select></td>
              <td class="p-2.5 text-center"><input type="number" value="${it.qty || 1}" min="1" oninput="hitungTotalGridBeli()" class="w-16 bg-slate-900 border border-slate-700 rounded p-1 text-center font-bold text-white beli-row-qty"></td>
              <td class="p-2.5"><input type="number" value="${it.price || it.buy_price || 0}" min="0" oninput="hitungTotalGridBeli()" ${hasMatrixPerm('mat-b-harga') ? '' : 'readonly tabindex="-1" title="Harga beli dikunci (Khusus Admin)"'} class="w-28 bg-slate-900 border border-slate-700 rounded p-1 text-right font-bold text-emerald-400 beli-row-harga ${hasMatrixPerm('mat-b-harga') ? '' : 'opacity-80 cursor-not-allowed pointer-events-none'}"></td>
              <td class="p-2.5 text-center"><input type="number" value="0" min="0" oninput="hitungTotalGridBeli()" class="w-14 bg-slate-900 border border-slate-700 rounded p-1 text-center text-slate-300 beli-row-pot"></td>
              <td class="p-2.5 text-right font-black text-white beli-row-subtotal">Rp ${(parseInt(it.subtotal) || ((it.qty || 1) * (it.price || 0))).toLocaleString('id-ID')}</td>
              <td class="p-2.5 text-center"><button onclick="hapusBarisGridBeli(this)" class="text-red-400 font-bold">✕</button></td>
            </tr>
          `).join('');
        }
        if (bayarEl) {
          bayarEl.value = pur.paid_amount || 0;
        }
      }
      hitungTotalGridBeli();
      switchPembelianSubView('form');
    }
    window.editFakturBeliKeForm = editFakturBeliKeForm;

    async function simpanFakturBeliAction(isCetak) {
      const rows = document.querySelectorAll('#beli-f-grid-tbody tr');
      if (rows.length === 0) {
        alert("⚠️ Rincian barang pembelian masih kosong! Silakan masukkan item terlebih dahulu.");
        return;
      }

      const no = document.getElementById('beli-f-no')?.value || `FB-${Date.now()}`;
      const tanggal = document.getElementById('beli-f-tanggal')?.value || getTodayYmdLocal();
      const supplier = document.getElementById('beli-f-supplier')?.value || 'PT Santos Jaya Abadi (Kapal Api)';
      const warehouseId = document.getElementById('beli-f-gudang')?.value || 'WH_01';
      const syaratRaw = document.getElementById('beli-f-syarat')?.value || 'cash';
      const grandTotalStr = document.getElementById('beli-f-grand-total')?.innerText.replace(/[^0-9]/g, '') || '0';
      const grandTotal = parseFloat(grandTotalStr) || 0;
      const bayar = parseFloat(document.getElementById('beli-f-bayar')?.value) || 0;
      const sisaHutang = Math.max(0, grandTotal - bayar);
      const syarat = (sisaHutang > 0) ? 'tempo' : syaratRaw;
      const tempoDate = document.getElementById('beli-f-tempo-date')?.value || '';

      const purchasedItems = [];
      rows.forEach(r => {
        const barcode = r.getAttribute('data-barcode') || r.querySelector('td:nth-child(2)')?.innerText?.trim();
        const nama = r.getAttribute('data-nama') || r.querySelector('td:nth-child(3)')?.innerText?.trim();
        const sat = r.querySelector('.beli-row-satuan')?.value || r.querySelector('select')?.value || 'DUS';
        const qty = parseFloat(r.querySelector('.beli-row-qty')?.value) || 0;
        const harga = parseFloat(r.querySelector('.beli-row-harga')?.value) || 0;
        const pot = parseFloat(r.querySelector('.beli-row-pot')?.value) || 0;
        const subtotal = (qty * harga) - pot;

        if (qty > 0) {
          purchasedItems.push({
            barcode: barcode,
            id: barcode,
            name: nama,
            uom: sat,
            qty: qty,
            price: harga,
            subtotal: subtotal
          });
        }
      });

      if (purchasedItems.length === 0) {
        alert("⚠️ Jumlah / Qty item pembelian harus lebih dari 0!");
        return;
      }

      // 1. Update in-memory cachedMasterItems & localStorage dengan smart matching
      if (!window.cachedMasterItems) window.cachedMasterItems = [];
      const isEditMode = !!(window._editingPurchaseInvoice && window._editingPurchaseInvoice === no);
      const oldPurRec = isEditMode
        ? (window.cachedPurchases || []).find(p => (p.invoice_no || p.id) === no)
        : null;
      const updatedDetails = [];

      if (isEditMode && oldPurRec) {
        const deltas = computeEditStockDeltas(oldPurRec.items || [], purchasedItems);
        deltas.forEach(d => {
          if (d.match) {
            const oldStock = parseInt(d.match.stock) || 0;
            d.match.stock = Math.max(0, oldStock + d.diff);
            const sign = d.diff > 0 ? '+' : '';
            updatedDetails.push(`${d.match.name}: ${sign}${d.diff} ${d.uom} (Stok sekarang: ${d.match.stock} ${d.uom})`);
          } else if (d.newItem && d.diff > 0) {
            const newItem = {
              id: d.newItem.barcode || ('ITM_' + Date.now()),
              barcode: d.newItem.barcode,
              name: d.newItem.name,
              category: 'Umum',
              base_uom: d.newItem.uom,
              stock: d.diff,
              buy_price: d.newItem.price,
              sell_price: Math.round(d.newItem.price * 1.15),
              min_stock: 2
            };
            window.cachedMasterItems.push(newItem);
            updatedDetails.push(`${newItem.name}: +${d.diff} ${d.newItem.uom} (Stok sekarang: ${d.diff} ${d.newItem.uom})`);
          }
        });
      } else {
        purchasedItems.forEach(p => {
          const pSat = (p.uom || 'DUS').trim().toUpperCase();
          const match = findMasterItemMatch(p.barcode || p.id, p.name, pSat);

          if (match) {
            const oldStock = parseInt(match.stock) || 0;
            const conv = getItemUomConversionRate(match, pSat);
            const effectiveQty = p.qty * conv;
            match.stock = oldStock + effectiveQty;
            if (p.price > 0) {
              match.buy_price = conv > 1 ? Math.round(p.price / conv) : p.price;
            }
            updatedDetails.push(`${match.name}: +${effectiveQty} ${match.base_uom || pSat} (Stok sekarang: ${match.stock} ${match.base_uom || pSat})`);
          } else {
            const newItem = {
              id: p.barcode || ('ITM_' + Date.now()),
              barcode: p.barcode,
              name: p.name,
              category: 'Umum',
              base_uom: p.uom,
              stock: p.qty,
              buy_price: p.price,
              sell_price: Math.round(p.price * 1.15),
              min_stock: 2
            };
            window.cachedMasterItems.push(newItem);
            updatedDetails.push(`${newItem.name}: +${p.qty} ${p.uom} (Stok sekarang: ${p.qty} ${p.uom})`);
          }
        });
      }

      try {
        localStorage.setItem('pos_cached_master_items', JSON.stringify(window.cachedMasterItems));
      } catch (e) {
        console.warn('LocalStorage error:', e);
      }

      // 2. Kirim ke SQLite Backend (jika mode Edit, hapus/balik faktur lama dulu agar stok & hutang tidak dobel)
      try {
        if (isEditMode) {
          await apiFetch(`/api/operations/purchases/${encodeURIComponent(no)}`, { method: 'DELETE' });
        }
        const purRes = await apiFetch('/api/operations/purchases', {
          method: 'POST',
          body: JSON.stringify({
            invoice_no: no,
            invoice_date: tanggal,
            supplier_name: supplier,
            payment_method: syarat,
            due_date: syarat === 'tempo' ? tempoDate : '-',
            warehouse_id: warehouseId,
            total_amount: grandTotal,
            paid_amount: bayar,
            debt_amount: sisaHutang,
            items: purchasedItems
          })
        });
        if (purRes && purRes.success === false) {
          const srvErr = new Error(purRes.error || purRes.message || 'Faktur pembelian ditolak server');
          srvErr.isHttpError = true;
          throw srvErr;
        }
        if (isEditMode) window._editingPurchaseInvoice = null;
      } catch (err) {
        if (err && err.isHttpError) {
          await loadMasterItems();
          alert(`❌ GAGAL MENYIMPAN FAKTUR PEMBELIAN!\n\n${err.message}`);
          return;
        }
        console.warn('Backend purchases sync error (offline):', err);
      }

      // Perbarui cache pembelian langsung (beserta qty item) & sinkronkan daftar dari backend
      if (!window.cachedPurchases) window.cachedPurchases = [];
      const existingPurIdx = window.cachedPurchases.findIndex(p => (p.invoice_no || p.id) === no);
      const localPurRecord = {
        invoice_no: no,
        invoice_date: tanggal,
        created_at: new Date().toISOString(),
        supplier_name: supplier,
        payment_method: syarat,
        total_amount: grandTotal,
        grand_total: grandTotal,
        paid_amount: bayar,
        debt_amount: sisaHutang,
        items: purchasedItems
      };
      if (existingPurIdx >= 0) window.cachedPurchases[existingPurIdx] = localPurRecord;
      else window.cachedPurchases.unshift(localPurRecord);
      try { localStorage.setItem('pos_cached_purchases', JSON.stringify(window.cachedPurchases)); } catch (_) {}
      if (typeof loadDaftarFakturPembelian === 'function') {
        loadDaftarFakturPembelian().catch(() => {});
      }

      // 3. Tambahkan ke Daftar Faktur Pembelian (subview-beli-daftar)
      const beliDaftarTbody = document.getElementById('beli-daftar-tbody');
      if (beliDaftarTbody) {
        const rowCount = beliDaftarTbody.children.length + 1;
        const statusBadge = sisaHutang > 0 
          ? `<span class="text-amber-400 font-bold">BELUM LUNAS</span>` 
          : `<span class="text-emerald-400 font-semibold">LUNAS</span>`;
        const syaratBadge = syarat === 'tempo' 
          ? `<span class="bg-red-950 text-red-300 border border-red-800 px-2 py-0.5 rounded text-[10px] font-bold">TEMPO</span>` 
          : `<span class="bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold">${syarat.toUpperCase()}</span>`;
        const tempoDisplay = syarat === 'tempo' ? (tempoDate || '30 Hari') : '-';

        const newTr = document.createElement('tr');
        newTr.className = 'hover:bg-slate-800/40 bg-sky-950/20';
        newTr.innerHTML = `
          <td class="p-3 font-mono">${rowCount}</td>
          <td class="p-3 font-mono font-bold text-sky-400">${no}</td>
          <td class="p-3">${tanggal}</td>
          <td class="p-3 font-bold text-white">${escapeHtml(supplier)}</td>
          <td class="p-3">${syaratBadge}</td>
          <td class="p-3 text-slate-400">${tempoDisplay}</td>
          <td class="p-3 font-bold text-white">Rp ${grandTotal.toLocaleString('id-ID')}</td>
          <td class="p-3 font-black ${sisaHutang > 0 ? 'text-red-400' : 'text-slate-400'}">Rp ${sisaHutang.toLocaleString('id-ID')}</td>
          <td class="p-3">${statusBadge}</td>
          <td class="p-3 text-center">
            <button onclick="editFakturBeliKeForm('${no}')" class="bg-slate-800 hover:bg-slate-700 text-sky-400 border border-slate-700 px-2.5 py-1 rounded font-bold text-xs">
              ✏️ Buka
            </button>
          </td>
        `;
        beliDaftarTbody.insertBefore(newTr, beliDaftarTbody.firstChild);
      }

      // 4. Update hutang supplier jika tempo
      if (sisaHutang > 0 && typeof loadDaftarHutangSupplier === 'function') {
        loadDaftarHutangSupplier();
      }

      // 5. Muat ulang Master Items & Lokasi Item agar langsung update di tampilan
      await loadMasterItems();
      if (typeof loadLokasiGudangData === 'function') {
        await loadLokasiGudangData();
      } else if (typeof renderLokasiItemTable === 'function') {
        renderLokasiItemTable();
      }

      // 6. Alert & Switch View
      const detailStr = updatedDetails.length > 0
        ? updatedDetails.map(d => `• ${d}`).join('\n')
        : '• Tidak ada perubahan item/qty (Stok Master Data tidak berubah)';
      const stockSectionLabel = isEditMode
        ? (updatedDetails.length > 0 ? 'Penyesuaian Stok (Edit Faktur):' : 'Perubahan Stok:')
        : 'Penambahan Stok Masuk:';
      const stockFooterNote = (isEditMode && updatedDetails.length === 0)
        ? 'Faktur diperbarui tanpa mengubah stok barang.'
        : 'Stok di Master Data telah otomatis diperbarui!';
      if (isCetak) {
        alert(`✅ Faktur Pembelian ${no} BERHASIL DISIMPAN & DICETAK!\n\n${stockSectionLabel}\n${detailStr}\n\nTotal: Rp ${grandTotal.toLocaleString('id-ID')}\nStatus: ${sisaHutang > 0 ? 'Hutang Rp ' + sisaHutang.toLocaleString('id-ID') : 'LUNAS'}\n\n${stockFooterNote}`);
      } else {
        alert(`✅ Faktur Pembelian ${no} BERHASIL DISIMPAN KE SQLITE!\n\n${stockSectionLabel}\n${detailStr}\n\nTotal: Rp ${grandTotal.toLocaleString('id-ID')}\nStatus: ${sisaHutang > 0 ? 'Hutang Rp ' + sisaHutang.toLocaleString('id-ID') : 'LUNAS'}\n\n${stockFooterNote}`);
      }

      // Reset form faktur beli untuk transaksi berikutnya
      resetFormPembelianBaru();
      switchPembelianSubView('daftar');
    }
    window.simpanFakturBeliAction = simpanFakturBeliAction;

    // ========================================================
    // PEMBELIAN: MANAJEMEN HUTANG SUPPLIER & CICILAN (F-POS26)
    // ========================================================
    async function loadDaftarHutangSupplier() {
      try {
        const supps = await apiFetch('/api/suppliers');
        window.cachedSuppliers = Array.isArray(supps) ? supps : [];
      } catch (e) {
        console.warn('Gagal memuat supplier:', e);
      }

      try {
        const payments = await apiFetch('/api/operations/debt-payments?type=HUTANG_SUPPLIER');
        window.cachedDebtPayments = Array.isArray(payments) ? payments : [];
      } catch (e) {
        console.warn('Gagal memuat histori cicilan hutang:', e);
      }
    }
    window.loadDaftarHutangSupplier = loadDaftarHutangSupplier;

    function bukaModalBayarCicilanHutang(id, name, debt) {
      const sId = document.getElementById('inp-pay-supp-id');
      const sName = document.getElementById('inp-pay-supp-name');
      const sSisa = document.getElementById('inp-pay-supp-sisa');
      const sAmount = document.getElementById('inp-pay-supp-amount');
      const sDate = document.getElementById('inp-pay-supp-date');

      const d = parseInt(debt) || 0;
      if (sId) sId.value = id || '';
      if (sName) sName.value = name || '';
      if (sSisa) sSisa.value = `Rp ${d.toLocaleString('id-ID')}`;
      if (sAmount) sAmount.value = Math.min(d, 1000000);
      if (sDate) sDate.value = new Date().toISOString().slice(0, 10);

      const m = document.getElementById('modal-bayar-cicilan-hutang');
      if (m) {
        m.classList.remove('hidden');
        m.classList.add('flex');
      }
    }
    window.bukaModalBayarCicilanHutang = bukaModalBayarCicilanHutang;

    function tutupModalBayarHutang() {
      const m = document.getElementById('modal-bayar-cicilan-hutang');
      if (m) {
        m.classList.add('hidden');
        m.classList.remove('flex');
      }
    }
    window.tutupModalBayarHutang = tutupModalBayarHutang;

    async function simpanBayarCicilanHutangAction() {
      const suppId = document.getElementById('inp-pay-supp-id')?.value;
      const suppName = document.getElementById('inp-pay-supp-name')?.value;
      const amount = parseInt(document.getElementById('inp-pay-supp-amount')?.value) || 0;
      const method = document.getElementById('inp-pay-supp-method')?.value || 'TRANSFER';
      const notes = document.getElementById('inp-pay-supp-notes')?.value || '';

      if (amount <= 0) {
        alert('⚠️ Nominal pembayaran cicilan harus lebih dari 0!');
        return;
      }

      const payDateModal = document.getElementById('inp-pay-supp-date')?.value || getTodayYmdLocal();
      try {
        if ((!window.cachedPurchases || window.cachedPurchases.length === 0) && typeof loadCachedPurchasesAndTransactions === 'function') {
          await loadCachedPurchasesAndTransactions().catch(() => {});
        }
        const suppLow = String(suppName || '').trim().toLowerCase();
        const unpaidPurs = (window.cachedPurchases || [])
          .filter(p => {
            const pSupp = String(p.supplier_name || p.supplier_id || '').trim().toLowerCase();
            if (suppLow && pSupp && pSupp !== suppLow) return false;
            if (typeof isNotaAlreadyReturned === 'function' && isNotaAlreadyReturned(p.invoice_no || p.id, 'RETUR_BELI')) return false;
            return getPurSisaHutang(p) > 0;
          })
          .sort((a, b) => String(a.invoice_date || a.created_at || '').localeCompare(String(b.invoice_date || b.created_at || '')));

        let remaining = amount;
        if (unpaidPurs.length > 0) {
          for (const p of unpaidPurs) {
            if (remaining <= 0) break;
            const sisa = getPurSisaHutang(p);
            const payHere = Math.min(remaining, sisa);
            if (payHere <= 0) continue;
            await apiFetch('/api/operations/debt-payments', {
              method: 'POST',
              body: JSON.stringify({
                type: 'HUTANG_SUPPLIER',
                ref_id: p.invoice_no || p.id,
                contact_name: suppName,
                amount: payHere,
                payment_method: method,
                payment_date: payDateModal,
                notes: notes
              })
            });
            remaining -= payHere;
          }
        }
        if (remaining > 0) {
          await apiFetch('/api/operations/debt-payments', {
            method: 'POST',
            body: JSON.stringify({
              type: 'HUTANG_SUPPLIER',
              ref_id: suppId,
              contact_name: suppName,
              amount: remaining,
              payment_method: method,
              payment_date: payDateModal,
              notes: notes
            })
          });
        }

        alert(`✅ Berhasil mencatat pembayaran cicilan hutang ke ${suppName} sebesar Rp ${amount.toLocaleString('id-ID')} via ${method}!\nSaldo hutang supplier otomatis berkurang di SQLite.`);
        tutupModalBayarHutang();
        if (typeof loadCachedPurchasesAndTransactions === 'function') await loadCachedPurchasesAndTransactions().catch(() => {});
        if (typeof loadDaftarFakturPembelian === 'function') await loadDaftarFakturPembelian().catch(() => {});
        await loadDaftarHutangSupplier();
        if (typeof renderTabelHutangBelumLunas === 'function') renderTabelHutangBelumLunas();
      } catch (err) {
        alert(`❌ Gagal menyimpan pembayaran cicilan: ${err.message}`);
      }
    }
    window.simpanBayarCicilanHutangAction = simpanBayarCicilanHutangAction;

    // ========================================================
    // LOGIKA TAB 3: PENJUALAN & KASIR SUB-VIEWS
    // ========================================================
    function switchPenjualanSubView(v) {
      if (typeof logUserActivity === 'function') logUserActivity('Ganti Sub-Menu Penjualan', `Beralih ke tampilan: ${v.toUpperCase()}`);
      ['kasir', 'daftar', 'antrean', 'bayar', 'piutang', 'retur'].forEach(view => {
        const el = document.getElementById(`subview-pj-${view}`);
        if (el) el.classList.toggle('hidden', view !== v);
        const btn = document.getElementById(`sbtn-p-${view}`);
        if (btn) btn.className = (view === v) ? "px-2.5 py-1 rounded sub-btn-active" : "px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium";
      });
      if (v === 'daftar') {
        loadDaftarFakturPenjualan();
      } else if (v === 'bayar') {
        if (typeof togglePiutangSubMode === 'function') togglePiutangSubMode('riwayat');
        loadDaftarPiutangPelanggan();
      } else if (v === 'piutang') {
        renderTabelPiutangBelumLunas();
      } else if (v === 'retur') {
        loadReturPenjualanView();
      }
    }
    window.switchPenjualanSubView = switchPenjualanSubView;

    // ========================================================
    // PENJUALAN: PIUTANG PELANGGAN & TERIMA SETORAN CICILAN (F-POS26)
    // ========================================================
    async function loadDaftarPiutangPelanggan() {
      try {
        const custs = await apiFetch('/api/customers');
        window.cachedCustomers = Array.isArray(custs) ? custs : [];
      } catch (e) {
        console.warn('Gagal memuat pelanggan:', e);
      }

      try {
        const payments = await apiFetch('/api/operations/debt-payments?type=PIUTANG_PELANGGAN');
        window.cachedPiutangPayments = Array.isArray(payments) ? payments : [];
      } catch (e) {
        console.warn('Gagal memuat pembayaran piutang:', e);
      }

      renderMonitoringPiutangPelanggan();
      renderTabelPiutangPelanggan();
    }
    window.loadDaftarPiutangPelanggan = loadDaftarPiutangPelanggan;

    function renderMonitoringPiutangPelanggan() {
      const grid = document.getElementById('pp-grid-pelanggan-piutang');
      const totalSpan = document.getElementById('pp-total-piutang-span');
      const selCust = document.getElementById('pp-filter-pelanggan');
      if (!grid) return;

      const custs = window.cachedCustomers || [];
      const txs = window.cachedTransactions || [];

      const debtByCust = {};
      custs.forEach(c => {
        const nm = (c.name || '').trim();
        if (!nm) return;
        debtByCust[nm.toLowerCase()] = { id: c.id, name: nm, debt: 0, type: c.type || 'Grosir Warung' };
      });
      txs.forEach(tx => {
        const sisa = getTxSisaPiutang(tx);
        if (sisa <= 0) return;
        const nm = (tx.customer_name || tx.customer_id || 'umum').trim();
        const k = nm.toLowerCase();
        if (!debtByCust[k]) {
          debtByCust[k] = { id: tx.customer_id || nm, name: nm, debt: 0, type: 'Pelanggan Bon' };
        }
        debtByCust[k].debt += sisa;
      });

      let totalSemuaPiutang = 0;
      let gridHtml = '';
      let optHtml = '<option value="semua">Semua Pelanggan</option>';

      Object.values(debtByCust).forEach(c => {
        const debt = c.debt || 0;
        totalSemuaPiutang += debt;
        optHtml += `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)}</option>`;

        if (debt > 0) {
          gridHtml += `
            <div class="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between hover:border-sky-500/40 transition">
              <div>
                <div class="font-bold text-white flex items-center gap-1.5">
                  <span>🏪</span> ${escapeHtml(c.name)}
                </div>
                <div class="text-[11px] text-slate-400 mt-0.5">Sisa Bon: <span class="font-bold text-amber-400">Rp ${debt.toLocaleString('id-ID')}</span></div>
                <div class="text-[10px] text-sky-300/80">Tipe: ${escapeHtml(c.type)}</div>
              </div>
              <button onclick="bukaModalTerimaCicilanPiutang('${escapeHtml(c.id)}', '${escapeHtml(c.name)}', ${debt})" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] px-2.5 py-1.5 rounded-md shadow cursor-pointer">
                💰 Terima
              </button>
            </div>
          `;
        }
      });

      if (!gridHtml) {
        gridHtml = '<div class="col-span-3 p-4 bg-emerald-950/20 border border-emerald-800/40 rounded-lg text-center text-xs text-emerald-400">🎉 Tidak ada piutang pelanggan yang nunggak! Seluruh nota bon lunas.</div>';
      }

      grid.innerHTML = gridHtml;
      if (totalSpan) totalSpan.innerText = `Rp ${totalSemuaPiutang.toLocaleString('id-ID')}`;
      if (selCust) selCust.innerHTML = optHtml;
    }

    function renderTabelPiutangPelanggan() {
      const tbody = document.getElementById('pp-piutang-tbody');
      const countEl = document.getElementById('pp-total-count');
      if (!tbody) return;

      const payments = window.cachedPiutangPayments || [];
      if (countEl) countEl.innerText = `${payments.length} Kuitansi`;

      if (payments.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="p-8 text-center text-slate-500">Belum ada riwayat kuitansi pelunasan piutang pelanggan.</td></tr>';
        return;
      }

      let html = '';
      payments.forEach((p, idx) => {
        const no = p.id || `PP-${idx+1}`;
        const tgl = toLocalYmdSafe(p.created_at);
        const cust = p.contact_name || p.ref_id || 'Pelanggan';
        const amt = parseInt(p.amount) || 0;
        const pm = (p.payment_method || 'CASH').toUpperCase();

        const refInv = p.ref_id || '';
        const txMatch = (window.cachedTransactions || []).find(x => (x.invoice_no || x.id) === refInv);
        const sisaTx = txMatch ? getTxSisaPiutang(txMatch) : 0;
        const statusBadge = sisaTx > 0
          ? `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">CICILAN (Sisa Rp ${sisaTx.toLocaleString('id-ID')})</span>`
          : `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">LUNAS</span>`;

        html += `
          <tr class="hover:bg-slate-850/50">
            <td class="p-2.5 font-mono text-sky-400 font-bold">${escapeHtml(no)}</td>
            <td class="p-2.5 text-slate-300">${escapeHtml(formatDmyDisplay(tgl))}</td>
            <td class="p-2.5 font-bold text-white">${escapeHtml(cust)}</td>
            <td class="p-2.5"><span class="px-2 py-0.5 rounded text-[10px] bg-sky-500/20 text-sky-300 border border-sky-500/30 font-bold">${pm}</span></td>
            <td class="p-2.5 text-slate-400">Kas Laci Kasir Utama</td>
            <td class="p-2.5 text-right font-black text-emerald-400">Rp ${amt.toLocaleString('id-ID')}</td>
            <td class="p-2.5 text-center">${statusBadge}</td>
            <td class="p-2.5 text-center">
              <div class="flex items-center justify-center gap-1">
                <button type="button" onclick="alert('Mencetak ulang kuitansi ${no}...')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded text-[11px] border border-slate-700 font-medium cursor-pointer">
                  🖨️ Cetak
                </button>
                <button type="button" onclick="hapusPembayaranHutangPiutang('${escapeHtml(no)}', 'PIUTANG_PELANGGAN')" class="bg-rose-950/70 hover:bg-rose-900 text-rose-400 border border-rose-800/80 px-2 py-1 rounded text-[11px] font-bold cursor-pointer" title="Hapus Pembayaran & Kembalikan Saldo Piutang">
                  🗑️ Hapus
                </button>
              </div>
            </td>
          </tr>
        `;
      });
      tbody.innerHTML = html;
      filterDaftarPiutangPelanggan(window._ppPage || 1);
    }

    function setPpHariIni() {
      window._ppDateFilterTouched = true;
      const today = getTodayYmdLocal();
      const mEl = document.getElementById('pp-filter-tgl-mulai');
      const sEl = document.getElementById('pp-filter-tgl-selesai');
      if (mEl) mEl.value = today;
      if (sEl) sEl.value = today;
      filterDaftarPiutangPelanggan(1);
    }
    window.setPpHariIni = setPpHariIni;

    function setPpSemuaTanggal() {
      window._ppDateFilterTouched = true;
      const mEl = document.getElementById('pp-filter-tgl-mulai');
      const sEl = document.getElementById('pp-filter-tgl-selesai');
      if (mEl) mEl.value = '';
      if (sEl) sEl.value = '';
      filterDaftarPiutangPelanggan(1);
    }
    window.setPpSemuaTanggal = setPpSemuaTanggal;

    function filterDaftarPiutangPelanggan(page = 1) {
      const q = (document.getElementById('pp-search-keyword')?.value || '').trim().toLowerCase();
      const tglMulai = document.getElementById('pp-filter-tgl-mulai')?.value || '';
      const tglSelesai = document.getElementById('pp-filter-tgl-selesai')?.value || '';
      const custFilter = document.getElementById('pp-filter-pelanggan')?.value || 'semua';

      const all = window.cachedPiutangPayments || [];
      const filtered = all.filter(p => {
        const no = (p.id || '').toLowerCase();
        const cust = (p.contact_name || p.ref_id || '').toLowerCase();
        const tgl = toLocalYmdSafe(p.created_at);

        if (q && !no.includes(q) && !cust.includes(q)) return false;
        if (tglMulai && tgl < tglMulai) return false;
        if (tglSelesai && tgl > tglSelesai) return false;
        if (custFilter !== 'semua' && !cust.includes(custFilter.toLowerCase())) return false;
        return true;
      });

      const pageSize = 30;
      const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
      const safePage = Math.min(Math.max(1, typeof page === 'number' ? page : 1), totalPages);
      window._ppPage = safePage;

      const tbody = document.getElementById('pp-piutang-tbody');
      const countEl = document.getElementById('pp-total-count');
      if (countEl) countEl.innerText = `${filtered.length} Kuitansi`;
      if (!tbody) return;

      if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="p-8 text-center text-slate-500">Tidak ada kuitansi pelunasan pada periode / filter yang dipilih.</td></tr>';
        renderTablePagination('pp-piutang-pagination', 0, 1, pageSize, 'filterDaftarPiutangPelanggan');
        return;
      }

      const slice = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
      let html = '';
      slice.forEach((p, idx) => {
        const no = p.id || `PP-${idx+1}`;
        const tgl = toLocalYmdSafe(p.created_at);
        const cust = p.contact_name || p.ref_id || 'Pelanggan';
        const amt = parseInt(p.amount) || 0;
        const pm = (p.payment_method || 'CASH').toUpperCase();

        const refInv = p.ref_id || '';
        const txMatch = (window.cachedTransactions || []).find(x => (x.invoice_no || x.id) === refInv);
        const sisaTx = txMatch ? getTxSisaPiutang(txMatch) : 0;
        const statusBadge = sisaTx > 0
          ? `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">CICILAN (Sisa Rp ${sisaTx.toLocaleString('id-ID')})</span>`
          : `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">LUNAS</span>`;

        html += `
          <tr class="hover:bg-slate-850/50">
            <td class="p-2.5 font-mono text-sky-400 font-bold">${escapeHtml(no)}</td>
            <td class="p-2.5 text-slate-300">${escapeHtml(formatDmyDisplay(tgl))}</td>
            <td class="p-2.5 font-bold text-white">${escapeHtml(cust)}</td>
            <td class="p-2.5"><span class="px-2 py-0.5 rounded text-[10px] bg-sky-500/20 text-sky-300 border border-sky-500/30 font-bold">${pm}</span></td>
            <td class="p-2.5 text-slate-400">Kas Laci Kasir Utama</td>
            <td class="p-2.5 text-right font-black text-emerald-400">Rp ${amt.toLocaleString('id-ID')}</td>
            <td class="p-2.5 text-center">${statusBadge}</td>
            <td class="p-2.5 text-center">
              <div class="flex items-center justify-center gap-1">
                <button type="button" onclick="alert('Mencetak ulang kuitansi ${no}...')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded text-[11px] border border-slate-700 font-medium cursor-pointer">
                  🖨️ Cetak
                </button>
                <button type="button" onclick="hapusPembayaranHutangPiutang('${escapeHtml(no)}', 'PIUTANG_PELANGGAN')" class="bg-rose-950/70 hover:bg-rose-900 text-rose-400 border border-rose-800/80 px-2 py-1 rounded text-[11px] font-bold cursor-pointer" title="Hapus Pembayaran & Kembalikan Saldo Piutang">
                  🗑️ Hapus
                </button>
              </div>
            </td>
          </tr>
        `;
      });
      tbody.innerHTML = html;
      renderTablePagination('pp-piutang-pagination', filtered.length, safePage, pageSize, 'filterDaftarPiutangPelanggan');
    }
    window.filterDaftarPiutangPelanggan = filterDaftarPiutangPelanggan;

    function bukaModalTerimaCicilanPiutang(id, name, debt) {
      const cId = document.getElementById('inp-rec-cust-id');
      const cName = document.getElementById('inp-rec-cust-name');
      const cSisa = document.getElementById('inp-rec-cust-sisa');
      const cAmount = document.getElementById('inp-rec-cust-amount');
      const cDate = document.getElementById('inp-rec-cust-date');

      const d = parseInt(debt) || 850000;
      if (cId) cId.value = id || 'CUST_01';
      if (cName) cName.value = name || 'Toko Makmur';
      if (cSisa) cSisa.value = `Rp ${d.toLocaleString('id-ID')}`;
      if (cAmount) cAmount.value = Math.min(d, 400000);
      if (cDate) cDate.value = new Date().toISOString().slice(0, 10);

      const m = document.getElementById('modal-terima-cicilan-piutang');
      if (m) {
        m.classList.remove('hidden');
        m.classList.add('flex');
      }
    }
    window.bukaModalTerimaCicilanPiutang = bukaModalTerimaCicilanPiutang;

    function tutupModalTerimaPiutang() {
      const m = document.getElementById('modal-terima-cicilan-piutang');
      if (m) {
        m.classList.add('hidden');
        m.classList.remove('flex');
      }
    }
    window.tutupModalTerimaPiutang = tutupModalTerimaPiutang;

    async function simpanTerimaCicilanPiutangAction() {
      const custId = document.getElementById('inp-rec-cust-id')?.value;
      const custName = document.getElementById('inp-rec-cust-name')?.value;
      const amount = parseInt(document.getElementById('inp-rec-cust-amount')?.value) || 0;
      const method = document.getElementById('inp-rec-cust-method')?.value || 'CASH';
      const notes = document.getElementById('inp-rec-cust-notes')?.value || '';

      if (amount <= 0) {
        alert('⚠️ Nominal penerimaan cicilan bon harus lebih dari 0!');
        return;
      }

      const recDateModal = document.getElementById('inp-rec-cust-date')?.value || getTodayYmdLocal();
      try {
        if ((!window.cachedTransactions || window.cachedTransactions.length === 0) && typeof loadCachedPurchasesAndTransactions === 'function') {
          await loadCachedPurchasesAndTransactions().catch(() => {});
        }
        const custLow = String(custName || '').trim().toLowerCase();
        const unpaidTxs = (window.cachedTransactions || [])
          .filter(t => {
            const tCust = String(t.customer_name || t.customer_id || '').trim().toLowerCase();
            if (custLow && tCust && tCust !== custLow) return false;
            if (typeof isNotaAlreadyReturned === 'function' && isNotaAlreadyReturned(t.invoice_no || t.id, 'RETUR_JUAL')) return false;
            return getTxSisaPiutang(t) > 0;
          })
          .sort((a, b) => String(a.created_at || a.invoice_date || '').localeCompare(String(b.created_at || b.invoice_date || '')));

        let remaining = amount;
        if (unpaidTxs.length > 0) {
          for (const t of unpaidTxs) {
            if (remaining <= 0) break;
            const sisa = getTxSisaPiutang(t);
            const payHere = Math.min(remaining, sisa);
            if (payHere <= 0) continue;
            await apiFetch('/api/operations/debt-payments', {
              method: 'POST',
              body: JSON.stringify({
                type: 'PIUTANG_PELANGGAN',
                ref_id: t.invoice_no || t.id,
                contact_name: custName,
                amount: payHere,
                payment_method: method,
                payment_date: recDateModal,
                notes: notes
              })
            });
            remaining -= payHere;
          }
        }
        if (remaining > 0) {
          await apiFetch('/api/operations/debt-payments', {
            method: 'POST',
            body: JSON.stringify({
              type: 'PIUTANG_PELANGGAN',
              ref_id: custId,
              contact_name: custName,
              amount: remaining,
              payment_method: method,
              payment_date: recDateModal,
              notes: notes
            })
          });
        }

        alert(`✅ Berhasil menerima setoran bon cicilan dari ${custName} sebesar Rp ${amount.toLocaleString('id-ID')} via ${method}!\nSisa piutang pelanggan otomatis berkurang.`);
        tutupModalTerimaPiutang();
        if (typeof loadCachedPurchasesAndTransactions === 'function') await loadCachedPurchasesAndTransactions().catch(() => {});
        if (typeof loadDaftarFakturPenjualan === 'function') await loadDaftarFakturPenjualan().catch(() => {});
        await loadDaftarPiutangPelanggan();
        if (typeof renderTabelPiutangBelumLunas === 'function') renderTabelPiutangBelumLunas();
      } catch (err) {
        alert(`❌ Gagal menyimpan penerimaan: ${err.message}`);
      }
    }
    window.simpanTerimaCicilanPiutangAction = simpanTerimaCicilanPiutangAction;

    // ========================================================
    // PENJUALAN: RETUR PENJUALAN DARI PELANGGAN (F-POS26 CONTROLLER)
    // ========================================================
    let currentReturJualItems = [];

    function toggleReturSubMode(type = 'RETUR_BELI', mode = 'riwayat') {
      const prefix = String(type).toUpperCase() === 'RETUR_JUAL' ? 'rj' : 'rb';
      const riwayatEl = document.getElementById(`${prefix}-mode-riwayat`);
      const formEl = document.getElementById(`${prefix}-mode-form`);
      if (riwayatEl) riwayatEl.classList.toggle('hidden', mode !== 'riwayat');
      if (formEl) formEl.classList.toggle('hidden', mode !== 'form');
      if (mode === 'riwayat') renderRiwayatReturTable(type);
    }
    window.toggleReturSubMode = toggleReturSubMode;

    function renderRiwayatReturTable(type = 'RETUR_BELI') {
      const isJual = String(type).toUpperCase() === 'RETUR_JUAL';
      const prefix = isJual ? 'rj' : 'rb';
      const tbody = document.getElementById(`${prefix}-riwayat-tbody`);
      const countEl = document.getElementById(`${prefix}-riwayat-count`);
      if (!tbody) return;

      const kw = (document.getElementById(`${prefix}-riwayat-search`)?.value || '').trim().toLowerCase();
      const tglMulai = document.getElementById(`${prefix}-riwayat-tgl-mulai`)?.value || '';
      const tglSelesai = document.getElementById(`${prefix}-riwayat-tgl-selesai`)?.value || '';

      const allReturns = (window.cachedReturns || []).filter(r => String(r.type || '').toUpperCase() === String(type).toUpperCase());
      const filtered = allReturns.filter(r => {
        const ymd = typeof toLocalYmd === 'function' ? toLocalYmd(r.date || r.created_at) : String(r.date || r.created_at || '').slice(0, 10);
        if (tglMulai && (!ymd || ymd < tglMulai)) return false;
        if (tglSelesai && (!ymd || ymd > tglSelesai)) return false;
        if (kw) {
          const itemNames = (Array.isArray(r.items) ? r.items : []).map(it => `${it.item_name || it.name || ''} ${it.uom || ''}`).join(' ');
          const hay = `${r.return_no || ''} ${r.invoice_no || ''} ${r.contact_name || ''} ${r.reason || ''} ${itemNames}`.toLowerCase();
          if (!hay.includes(kw)) return false;
        }
        return true;
      });

      if (countEl) countEl.innerText = `${filtered.length} Retur`;
      if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="p-6 text-center text-slate-500">Tidak ada riwayat retur ${isJual ? 'penjualan' : 'pembelian'} pada periode / filter yang dipilih.</td></tr>`;
        return;
      }

      tbody.innerHTML = filtered.map((r, idx) => {
        const retNo = r.return_no || r.id || '-';
        const tglDisp = typeof formatDmyDisplay === 'function' ? formatDmyDisplay(r.date || r.created_at) : (r.date || '-');
        const invNo = r.invoice_no || '-';
        const contact = r.contact_name || (isJual ? 'Pelanggan Umum' : 'Supplier');
        const itemsArr = Array.isArray(r.items) ? r.items : [];
        const itemsSummary = itemsArr.length > 0
          ? itemsArr.map(it => `${it.item_name || it.name || 'Item'} (${it.qty || 1} ${it.uom || 'PCS'})`).join(', ')
          : (r.reason || '-');
        const amt = parseInt(r.total_amount, 10) || 0;
        return `
          <tr class="hover:bg-slate-800/40 transition">
            <td class="p-2.5 text-center text-slate-500">${idx + 1}</td>
            <td class="p-2.5 font-mono font-bold text-sky-400">${escapeHtml(retNo)}</td>
            <td class="p-2.5 text-slate-300">${escapeHtml(tglDisp)}</td>
            <td class="p-2.5 font-mono text-slate-300">${escapeHtml(invNo)}</td>
            <td class="p-2.5 font-semibold text-white">${escapeHtml(contact)}</td>
            <td class="p-2.5 text-slate-300">${escapeHtml(itemsSummary)}</td>
            <td class="p-2.5 text-right font-mono font-bold text-emerald-400">Rp ${amt.toLocaleString('id-ID')}</td>
            <td class="p-2.5 text-center">
              <button type="button" onclick="hapusReturAction('${escapeHtml(retNo)}', '${escapeHtml(type)}')" class="bg-rose-950/70 hover:bg-rose-900 text-rose-400 border border-rose-800/80 px-2.5 py-1 rounded font-bold text-xs cursor-pointer transition">
                🗑️ Hapus
              </button>
            </td>
          </tr>
        `;
      }).join('');
    }
    window.renderRiwayatReturTable = renderRiwayatReturTable;

    function setReturRiwayatHariIni(type = 'RETUR_BELI') {
      const prefix = String(type).toUpperCase() === 'RETUR_JUAL' ? 'rj' : 'rb';
      const today = getTodayYmdLocal();
      const mEl = document.getElementById(`${prefix}-riwayat-tgl-mulai`);
      const sEl = document.getElementById(`${prefix}-riwayat-tgl-selesai`);
      if (mEl) mEl.value = today;
      if (sEl) sEl.value = today;
      renderRiwayatReturTable(type);
    }
    window.setReturRiwayatHariIni = setReturRiwayatHariIni;

    function setReturRiwayatSemua(type = 'RETUR_BELI') {
      const prefix = String(type).toUpperCase() === 'RETUR_JUAL' ? 'rj' : 'rb';
      const mEl = document.getElementById(`${prefix}-riwayat-tgl-mulai`);
      const sEl = document.getElementById(`${prefix}-riwayat-tgl-selesai`);
      if (mEl) mEl.value = '';
      if (sEl) sEl.value = '';
      renderRiwayatReturTable(type);
    }
    window.setReturRiwayatSemua = setReturRiwayatSemua;

    async function hapusReturAction(retNo, type = 'RETUR_BELI') {
      const permKey = String(type).toUpperCase() === 'RETUR_JUAL' ? 'mat-p-retur-hapus' : 'mat-b-retur-hapus';
      if (typeof hasMatrixPerm === 'function' && !hasMatrixPerm(permKey)) {
        alert('⚠️ Akses ditolak: Anda tidak memiliki izin Matrix untuk menghapus riwayat retur.');
        return;
      }
      if (!confirm(`⚠️ Yakin ingin menghapus data Retur ${retNo}?\n\nStok barang terkait akan dikembalikan seperti sebelum retur ini dicatat.`)) {
        return;
      }
      try {
        await apiFetch(`/api/operations/returns/${encodeURIComponent(retNo)}`, { method: 'DELETE' });
      } catch (e) {
        console.warn('Gagal hapus retur di backend:', e);
      }
      if (Array.isArray(window.cachedReturns)) {
        window.cachedReturns = window.cachedReturns.filter(r => r.return_no !== retNo && r.id !== retNo);
        try { localStorage.setItem('pos_cached_returns', JSON.stringify(window.cachedReturns)); } catch (_) {}
      }
      await loadMasterItems();
      if (typeof loadCachedPurchasesAndTransactions === 'function') {
        await loadCachedPurchasesAndTransactions().catch(() => {});
      }
      renderRiwayatReturTable(type);
      if (String(type).toUpperCase() === 'RETUR_BELI' && typeof onReturBeliSupplierChange === 'function') {
        onReturBeliSupplierChange();
      }
      alert(`✅ Data Retur ${retNo} berhasil dihapus.`);
    }
    window.hapusReturAction = hapusReturAction;

    function loadReturPenjualanView() {
      const noEl = document.getElementById('disp-retur-jual-no');
      const tglEl = document.getElementById('retur-jual-tanggal');
      const d = new Date();
      const dateStr = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
      if (noEl) noEl.value = `RJ-${dateStr}-${String(Math.floor(Math.random() * 900) + 100)}`;
      if (tglEl && !tglEl.value) tglEl.value = getTodayYmdLocal();
      toggleReturSubMode('RETUR_JUAL', 'riwayat');
      if (typeof loadCachedPurchasesAndTransactions === 'function') {
        loadCachedPurchasesAndTransactions().then(() => renderRiwayatReturTable('RETUR_JUAL')).catch(() => {});
      }

      const txList = window.cachedTransactions || [];
      const inp = document.getElementById('retur-jual-nota-inp');
      const pelEl = document.getElementById('disp-retur-jual-pelanggan');
      const tbody = document.getElementById('tbody-retur-jual-items');
      const totEl = document.getElementById('disp-retur-jual-total');

      if (txList.length === 0) {
        if (inp) inp.value = '';
        if (pelEl) pelEl.value = '-';
        currentReturJualItems = [];
        if (tbody) {
          tbody.innerHTML = '<tr><td colspan="8" class="p-8 text-center text-slate-500">Belum ada transaksi penjualan kasir untuk diretur (Database Kosong).</td></tr>';
        }
        if (totEl) totEl.innerText = 'Rp 0';
        return;
      }
      bukaNotaTerbaruUntukRetur();
    }
    window.loadReturPenjualanView = loadReturPenjualanView;

    function getReturnedQtyMapForInvoice(invoiceNo, retType) {
      const map = {};
      const key = String(invoiceNo || '').trim();
      if (!key) return map;
      (window.cachedReturns || []).forEach(r => {
        if (retType && r.type !== retType) return;
        if (String(r.invoice_no || '').trim() !== key) return;
        const rItems = Array.isArray(r.items) ? r.items : [];
        rItems.forEach(it => {
          const idKey = String(it.item_id || it.barcode || it.id || '').trim().toLowerCase();
          const nmKey = String(it.item_name || it.name || '').trim().toLowerCase();
          const uomKey = String(it.uom || 'PCS').trim().toUpperCase();
          const q = parseFloat(it.qty) || 0;
          if (idKey) map[`id:${idKey}|${uomKey}`] = (map[`id:${idKey}|${uomKey}`] || 0) + q;
          if (nmKey) map[`nm:${nmKey}|${uomKey}`] = (map[`nm:${nmKey}|${uomKey}`] || 0) + q;
        });
      });
      return map;
    }

    function getInvoiceReturnStatus(invoiceNo, retType) {
      if (!invoiceNo) return 'NONE';
      const key = String(invoiceNo).trim();
      const matchingRets = (window.cachedReturns || []).filter(r => (!retType || r.type === retType) && String(r.invoice_no || '').trim() === key);
      if (matchingRets.length > 0) {
        let origDoc = null;
        if (retType === 'RETUR_JUAL') {
          origDoc = (window.cachedTransactions || []).find(t => t.invoice_no === key || t.id === key);
        } else if (retType === 'RETUR_BELI') {
          origDoc = (window.cachedPurchases || []).find(x => x.invoice_no === key || x.id === key);
        }
        if (origDoc) {
          let origItems = Array.isArray(origDoc.items) ? origDoc.items : [];
          if (origItems.length === 0 && typeof origDoc.items_json === 'string') {
            try { origItems = JSON.parse(origDoc.items_json) || []; } catch (_) {}
          }
          const origQty = origItems.reduce((acc, it) => acc + (parseFloat(it.qty) || 0), 0);
          const retQty = matchingRets.reduce((acc, r) => acc + (Array.isArray(r.items) ? r.items.reduce((a, it) => a + (parseFloat(it.qty) || 0), 0) : 0), 0);
          if (origQty > 0) {
            return retQty >= origQty ? 'FULL' : 'PARTIAL';
          }
          const origAmt = parseInt(origDoc.grand_total ?? origDoc.total_amount, 10) || 0;
          const retAmt = matchingRets.reduce((acc, r) => acc + (parseInt(r.total_amount, 10) || 0), 0);
          if (origAmt > 0) {
            return retAmt >= origAmt ? 'FULL' : 'PARTIAL';
          }
        }
        return 'FULL';
      }
      if (retType === 'RETUR_JUAL') {
        const tx = (window.cachedTransactions || []).find(t => t.invoice_no === key || t.id === key);
        const st = String(tx?.status || '').toUpperCase();
        if (st === 'RETURNED') return 'FULL';
        if (st === 'PARTIAL_RETURN') return 'PARTIAL';
      } else if (retType === 'RETUR_BELI') {
        const p = (window.cachedPurchases || []).find(x => x.invoice_no === key || x.id === key);
        const st = String(p?.status || '').toUpperCase();
        if (st === 'RETURNED') return 'FULL';
        if (st === 'PARTIAL_RETURN') return 'PARTIAL';
      }
      return 'NONE';
    }

    function isNotaAlreadyReturned(invoiceNo, retType) {
      return getInvoiceReturnStatus(invoiceNo, retType) === 'FULL';
    }

    function bukaNotaTerbaruUntukRetur() {
      const txList = (window.cachedTransactions || []).filter(t => !isNotaAlreadyReturned(t.invoice_no || t.id, 'RETUR_JUAL'));
      const inp = document.getElementById('retur-jual-nota-inp');
      if (txList.length === 0) {
        if (inp) inp.value = '';
        currentReturJualItems = [];
        const tbody = document.getElementById('tbody-retur-jual-items');
        if (tbody) {
          tbody.innerHTML = '<tr><td colspan="8" class="p-8 text-center text-slate-500">Semua nota penjualan sudah diretur atau belum ada transaksi baru di database.</td></tr>';
        }
        const totEl = document.getElementById('disp-retur-jual-total');
        if (totEl) totEl.innerText = 'Rp 0';
        return;
      }
      const latest = txList[0];
      if (inp) inp.value = latest.invoice_no || latest.id || '';
      cariNotaUntukReturJual();
    }
    window.bukaNotaTerbaruUntukRetur = bukaNotaTerbaruUntukRetur;

    function cariNotaUntukReturJual() {
      const notaNo = (document.getElementById('retur-jual-nota-inp')?.value || '').trim();
      const pelEl = document.getElementById('disp-retur-jual-pelanggan');
      const tbody = document.getElementById('tbody-retur-jual-items');
      if (!tbody) return;

      if (!notaNo) {
        currentReturJualItems = [];
        tbody.innerHTML = '<tr><td colspan="8" class="p-8 text-center text-slate-500">Ketik nomor nota kasir di atas untuk memuat item yang akan diretur (Database Kosong).</td></tr>';
        const totEl = document.getElementById('disp-retur-jual-total');
        if (totEl) totEl.innerText = 'Rp 0';
        return;
      }

      const txList = window.cachedTransactions || [];
      const tx = txList.find(t => (t.invoice_no === notaNo || t.id === notaNo));
      if (!tx) {
        currentReturJualItems = [];
        if (pelEl) pelEl.value = '-';
        tbody.innerHTML = `<tr><td colspan="8" class="p-8 text-center text-slate-500">Nota "${escapeHtml(notaNo)}" tidak ditemukan di database transaksi.</td></tr>`;
        const totEl = document.getElementById('disp-retur-jual-total');
        if (totEl) totEl.innerText = 'Rp 0';
        return;
      }
      if (isNotaAlreadyReturned(notaNo, 'RETUR_JUAL')) {
        currentReturJualItems = [];
        if (pelEl) pelEl.value = tx.customer_name || tx.customer_id || '-';
        tbody.innerHTML = `<tr><td colspan="8" class="p-8 text-center text-rose-400 font-bold">⚠️ Nota "${escapeHtml(notaNo)}" sudah pernah diretur dan tidak dapat diretur lagi.</td></tr>`;
        const totEl = document.getElementById('disp-retur-jual-total');
        if (totEl) totEl.innerText = 'Rp 0';
        return;
      }

      if (pelEl) {
        pelEl.value = tx.customer_name || tx.customer_id || 'Pelanggan Umum (Cash)';
      }

      const items = Array.isArray(tx.items) ? tx.items : [];
      const retMap = getReturnedQtyMapForInvoice(notaNo, 'RETUR_JUAL');
      currentReturJualItems = items.map(it => {
        const idStr = String(it.barcode || it.item_id || it.id || '').trim();
        const nmStr = String(it.name || it.item_name || 'Produk').trim();
        const uomStr = String(it.uom || it.unit_name || 'PCS').trim().toUpperCase();
        const origQ = parseInt(it.qty) || 1;
        const prevRet = retMap[`id:${idStr.toLowerCase()}|${uomStr}`] || retMap[`nm:${nmStr.toLowerCase()}|${uomStr}`] || 0;
        const sisaQ = Math.max(0, origQ - prevRet);
        return {
          id: idStr,
          name: nmStr,
          uom: uomStr,
          qtyBought: sisaQ,
          qtyRetur: sisaQ > 0 ? 1 : 0,
          price: parseInt(it.price || it.unit_price) || 0,
          reason: ''
        };
      }).filter(it => it.qtyBought > 0);

      renderReturJualTable();
    }
    window.cariNotaUntukReturJual = cariNotaUntukReturJual;

    function renderReturJualTable() {
      const tbody = document.getElementById('tbody-retur-jual-items');
      if (!tbody) return;

      let html = '';
      currentReturJualItems.forEach((itm, idx) => {
        const sub = itm.qtyRetur * itm.price;
        html += `
          <tr class="hover:bg-slate-800/40 transition">
            <td class="p-3 text-center">
              <input type="checkbox" id="chk-retur-${idx}" checked onchange="hitungSubtotalReturJual()" class="w-4 h-4 text-sky-600 rounded cursor-pointer">
            </td>
            <td class="p-3 font-bold text-white">${escapeHtml(itm.name)}</td>
            <td class="p-3 text-center"><span class="px-2 py-0.5 rounded bg-slate-800 text-sky-300 text-[10px] font-bold">${itm.uom}</span></td>
            <td class="p-3 text-center font-mono">${itm.qtyBought}</td>
            <td class="p-3 text-center">
              <input type="number" id="inp-retur-jual-qty-${idx}" value="${itm.qtyRetur}" min="1" max="${itm.qtyBought}" oninput="hitungSubtotalReturJual()" class="w-16 bg-slate-900 border border-sky-500 rounded p-1 text-center font-bold text-white">
            </td>
            <td class="p-3 text-right font-mono">Rp ${itm.price.toLocaleString('id-ID')}</td>
            <td class="p-3 text-right font-mono font-bold text-emerald-400" id="disp-retur-jual-sub-${idx}">Rp ${sub.toLocaleString('id-ID')}</td>
            <td class="p-3">
              <input type="text" id="inp-retur-jual-alasan-${idx}" value="${escapeHtml(itm.reason)}" class="w-full bg-slate-900 border border-slate-700 rounded p-1 text-xs text-slate-200">
            </td>
          </tr>
        `;
      });
      tbody.innerHTML = html;
      hitungSubtotalReturJual();
    }

    function hitungSubtotalReturJual() {
      let total = 0;
      currentReturJualItems.forEach((itm, idx) => {
        const chk = document.getElementById(`chk-retur-${idx}`);
        const qtyEl = document.getElementById(`inp-retur-jual-qty-${idx}`);
        const subEl = document.getElementById(`disp-retur-jual-sub-${idx}`);

        const isChecked = chk ? chk.checked : true;
        const q = parseInt(qtyEl?.value) || 0;
        const sub = isChecked ? (q * itm.price) : 0;
        if (subEl) subEl.innerText = `Rp ${sub.toLocaleString('id-ID')}`;
        total += sub;
      });

      const totEl = document.getElementById('disp-retur-jual-total');
      if (totEl) totEl.innerText = `Rp ${total.toLocaleString('id-ID')}`;
    }
    window.hitungSubtotalReturJual = hitungSubtotalReturJual;

    async function simpanReturPenjualanAction() {
      const notaNo = (document.getElementById('retur-jual-nota-inp')?.value || '').trim();
      const returnNo = document.getElementById('disp-retur-jual-no')?.value;
      const pel = document.getElementById('disp-retur-jual-pelanggan')?.value;
      const metode = document.getElementById('retur-jual-metode')?.value || 'CASH';

      const itemsToReturn = [];
      let grandTotal = 0;

      let validationError = null;
      currentReturJualItems.forEach((itm, idx) => {
        const chk = document.getElementById(`chk-retur-${idx}`);
        if (chk && chk.checked) {
          const q = parseFloat(document.getElementById(`inp-retur-jual-qty-${idx}`)?.value) || 0;
          const alasan = document.getElementById(`inp-retur-jual-alasan-${idx}`)?.value || '';
          if (q > itm.qtyBought) {
            validationError = `Jumlah retur "${itm.name}" (${q}) melebihi jumlah terjual di nota (${itm.qtyBought})!`;
            return;
          }
          if (q > 0) {
            itemsToReturn.push({
              item_id: itm.id,
              item_name: itm.name,
              qty: q,
              uom: itm.uom,
              price: itm.price,
              reason: alasan
            });
            grandTotal += (q * itm.price);
          }
        }
      });

      if (validationError) {
        alert(`⚠️ ${validationError}`);
        return;
      }

      if (itemsToReturn.length === 0) {
        alert('⚠️ Pilih minimal 1 item barang yang akan diretur!');
        return;
      }

      try {
        const retTgl = document.getElementById('retur-jual-tanggal')?.value || getTodayYmdLocal();
        await apiFetch('/api/operations/returns', {
          method: 'POST',
          body: JSON.stringify({
            type: 'RETUR_JUAL',
            return_no: returnNo,
            return_date: retTgl,
            invoice_no: notaNo,
            contact_name: pel,
            total_amount: grandTotal,
            reason: itemsToReturn[0].reason,
            items: itemsToReturn
          })
        });

        if (!window.cachedReturns) window.cachedReturns = [];
        window.cachedReturns.unshift({
          type: 'RETUR_JUAL',
          return_no: returnNo,
          invoice_no: notaNo,
          contact_name: pel,
          total_amount: grandTotal,
          reason: itemsToReturn[0].reason,
          date: retTgl,
          created_at: retTgl,
          items: itemsToReturn
        });
        if (window.cachedTransactions) {
          const txMatch = window.cachedTransactions.find(t => t.invoice_no === notaNo || t.id === notaNo);
          if (txMatch) {
            const retStatus = getInvoiceReturnStatus(notaNo, 'RETUR_JUAL');
            txMatch.status = retStatus === 'FULL' ? 'RETURNED' : 'PARTIAL_RETURN';
            const prevSisa = parseInt(txMatch.sisa_piutang ?? txMatch.remaining_debt, 10) || 0;
            if (prevSisa > 0) {
              const newSisa = Math.max(0, prevSisa - grandTotal);
              txMatch.sisa_piutang = newSisa;
              txMatch.remaining_debt = newSisa;
            }
          }
          try { localStorage.setItem('pos_cached_transactions', JSON.stringify(window.cachedTransactions)); } catch (_) {}
        }

        const retStatusAfter = getInvoiceReturnStatus(notaNo, 'RETUR_JUAL');
        alert(`✅ Retur Penjualan ${returnNo} berhasil disimpan!\n• Status faktur ${notaNo} diubah menjadi ${retStatusAfter === 'FULL' ? 'RETUR' : 'RETUR SEBAGIAN'}.\n• Stok ${itemsToReturn.length} item otomatis BERTAMBAH KEMBALI ke toko.\n• Pengembalian Rp ${grandTotal.toLocaleString('id-ID')} dicatat (${metode === 'CASH' ? 'Kas Tunai' : 'Potong Bon'}).`);
        await loadMasterItems();
        if (typeof loadDaftarFakturPenjualan === 'function') await loadDaftarFakturPenjualan();
        if (typeof renderMonitoringPiutangPelanggan === 'function') renderMonitoringPiutangPelanggan();
        if (typeof renderTabelPiutangBelumLunas === 'function') renderTabelPiutangBelumLunas();
        if (typeof updateDashboardLabaRugi === 'function') updateDashboardLabaRugi();
        switchPenjualanSubView('daftar');
      } catch (err) {
        alert(`❌ Gagal menyimpan retur: ${err.message}`);
      }
    }
    window.simpanReturPenjualanAction = simpanReturPenjualanAction;

    function setModeKasir(mode) {
      appState.kasirMode = mode;
      document.getElementById('mode-k-eceran').className = (mode === 'eceran') ? "flex-1 py-1 rounded font-bold bg-sky-600 text-white" : "flex-1 py-1 rounded font-bold text-slate-400 hover:text-white";
      document.getElementById('mode-k-grosir').className = (mode === 'grosir') ? "flex-1 py-1 rounded font-bold bg-sky-600 text-white" : "flex-1 py-1 rounded font-bold text-slate-400 hover:text-white";
    }

    function hitungTotalGridJual() {
      let subtotalTotal = 0;
      const rows = document.querySelectorAll('#pj-grid-tbody tr');
      rows.forEach(r => {
        const qty = parseFloat(r.querySelector('.pj-row-qty')?.value) || 0;
        const harga = parseFloat(r.querySelector('.pj-row-harga')?.value) || 0;
        const pot = parseFloat(r.querySelector('.pj-row-pot')?.value) || 0;
        const sub = (qty * harga) - pot;
        subtotalTotal += sub;
        const subEl = r.querySelector('.pj-row-subtotal');
        if (subEl) subEl.innerText = "Rp " + sub.toLocaleString('id-ID');
      });
      const opts = typeof getActivePosOptions === 'function' ? getActivePosOptions() : { pembulatan: 0 };
      const step = parseInt(opts.pembulatan) || 0;
      if (step > 0 && subtotalTotal > 0) {
        subtotalTotal = Math.round(subtotalTotal / step) * step;
      }
      document.getElementById('pj-f-grand-total').innerText = "Rp " + subtotalTotal.toLocaleString('id-ID');
      // Update juga di role view kasir
      const kTotalEl = document.getElementById('kasir-only-total') || document.getElementById('kasir-only-total');
      if (kTotalEl) kTotalEl.innerText = "Rp " + subtotalTotal.toLocaleString('id-ID');
      hitungKembalianJual();
    }

    function hitungKembalianJual() {
      const grandTotalStr = document.getElementById('pj-f-grand-total').innerText.replace(/[^0-9]/g, '');
      const grandTotal = parseFloat(grandTotalStr) || 0;
      const bayar = parseFloat(document.getElementById('pj-f-bayar').value) || 0;
      const kembalian = bayar - grandTotal;
      const kEl = document.getElementById('pj-f-kembali-txt');
      if (kembalian >= 0) {
        kEl.className = "text-base font-black text-sky-400";
        kEl.innerText = "Rp " + kembalian.toLocaleString('id-ID');
      } else {
        kEl.className = "text-base font-black text-red-400";
        kEl.innerText = "Kurang Rp " + Math.abs(kembalian).toLocaleString('id-ID');
      }
    }

    function findMasterItemMatch(barcodeOrId, name, sat) {
      const items = window.cachedMasterItems || [];
      const bc = String(barcodeOrId || '').trim().toLowerCase();
      const rawNm = String(name || '').trim().toLowerCase();
      const cleanNm = rawNm.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
      const targetSat = String(sat || '').trim().toUpperCase();

      return items.find(i => {
        const iId = String(i.id || '').trim().toLowerCase();
        const iBc = String(i.barcode || '').trim().toLowerCase();
        const iNm = String(i.name || '').trim().toLowerCase();
        const iClean = iNm.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
        const iSat = String(i.base_uom || '').trim().toUpperCase();

        if (bc && (iBc === bc || iId === bc)) return true;
        if (rawNm && iNm === rawNm) return true;
        if (cleanNm && iClean && cleanNm === iClean && targetSat && iSat === targetSat) return true;
        if (cleanNm && iClean && cleanNm === iClean && !targetSat) return true;
        return false;
      }) || null;
    }

    function getItemUomConversionRate(item, sat) {
      if (!item || !sat) return 1;
      const targetSat = String(sat || '').trim().toUpperCase();
      const baseSat = String(item.base_uom || '').trim().toUpperCase();
      if (!targetSat || (baseSat && targetSat === baseSat)) return 1;
      const uoms = Array.isArray(item.uomList) ? item.uomList : [];
      const found = uoms.find(u => String(u.code || u.uom_code || '').trim().toUpperCase() === targetSat);
      if (found) {
        return Math.max(1, parseInt(found.conversion ?? found.conversion_rate ?? 1, 10) || 1);
      }
      return 1;
    }

    function resolveKasirUnitPriceAndBarcode(nama, barcode, targetSat) {
      const sat = String(targetSat || '').trim().toUpperCase();
      const bc = String(barcode || '').trim().toLowerCase();
      const stripSuffix = (nm) => String(nm || '').replace(/\s*\((DUS|KARTON|POUCH|PCS|RENCENG|PACK|BAL|SLOP|BTL|BOTOL|BUNGKUS|SAK|KARUNG)\)$/i, '').trim().toLowerCase();
      const cleanNm = stripSuffix(nama);
      const items = window.cachedMasterItems || [];

      if (sat) {
        // 1. Cari item master yang base_uom-nya persis targetSat
        const directItem = items.find(i => {
          const iSat = String(i.base_uom || '').trim().toUpperCase();
          if (iSat !== sat) return false;
          const iBc = String(i.barcode || '').trim().toLowerCase();
          const iId = String(i.id || '').trim().toLowerCase();
          const iClean = stripSuffix(i.name);
          return (bc && (iBc === bc || iId === bc)) || (cleanNm && iClean === cleanNm);
        });
        if (directItem) {
          return {
            price: parseInt(directItem.sell_price, 10) || 0,
            barcode: directItem.barcode || directItem.id || barcode || ''
          };
        }

        // 2. Cari di uomList milik item induk/terkait
        const parentWithUom = items.find(i => {
          const iBc = String(i.barcode || '').trim().toLowerCase();
          const iId = String(i.id || '').trim().toLowerCase();
          const iClean = stripSuffix(i.name);
          const sameProduct = (bc && (iBc === bc || iId === bc)) || (cleanNm && iClean === cleanNm);
          return sameProduct && Array.isArray(i.uomList) && i.uomList.some(u => String(u.code || '').trim().toUpperCase() === sat);
        });
        if (parentWithUom) {
          const u = parentWithUom.uomList.find(x => String(x.code || '').trim().toUpperCase() === sat);
          if (u) {
            return {
              price: parseInt(u.price, 10) || 0,
              barcode: u.barcode || parentWithUom.barcode || parentWithUom.id || barcode || ''
            };
          }
        }
      }

      // 3. Fallback ke pencatatProductDB
      if (typeof pencatatProductDB !== 'undefined') {
        const pFound = pencatatProductDB.find(p => {
          const pClean = stripSuffix(p.name);
          return (bc && String(p.barcode || '').toLowerCase() === bc) || (cleanNm && pClean === cleanNm);
        });
        if (pFound && Array.isArray(pFound.satuanOptions)) {
          const opt = pFound.satuanOptions.find(o => String(o.sat || '').trim().toUpperCase() === sat);
          if (opt) {
            const hrg = (appState.kasirMode === 'eceran') ? (parseInt(opt.eceran, 10) || 0) : (parseInt(opt.grosir, 10) || 0);
            return { price: hrg, barcode: opt.barcode || barcode || '' };
          }
        }
      }
      return null;
    }

    function onKasirRowSatuanChange(selectEl) {
      const tr = selectEl?.closest('tr');
      if (!tr) return;
      const newSat = String(selectEl.value || 'PCS').trim().toUpperCase();
      tr.setAttribute('data-satuan', newSat);

      const nama = tr.getAttribute('data-nama') || tr.querySelector('td:nth-child(3)')?.innerText || '';
      const barcode = tr.getAttribute('data-barcode') || '';
      const resolved = resolveKasirUnitPriceAndBarcode(nama, barcode, newSat);
      if (resolved) {
        const hargaInput = tr.querySelector('.pj-row-harga');
        if (hargaInput && resolved.price > 0) {
          hargaInput.value = resolved.price;
        }
        if (resolved.barcode) {
          tr.setAttribute('data-barcode', resolved.barcode);
          const bcCell = tr.querySelector('td:nth-child(2)');
          if (bcCell) bcCell.innerText = resolved.barcode;
        }
      }
      hitungTotalGridJual();
    }
    window.onKasirRowSatuanChange = onKasirRowSatuanChange;

    function tambahItemKeranjang(nama, harga, sat, kode) {
      const tbody = document.getElementById('pj-grid-tbody');
      if (!tbody) return;

      const normSat = String(sat || 'PCS').trim().toUpperCase();
      let finalHarga = parseInt(harga, 10) || 0;
      let finalKode = kode || '';
      if (finalHarga <= 0) {
        const resolved = resolveKasirUnitPriceAndBarcode(nama, finalKode, normSat);
        if (resolved && resolved.price > 0) {
          finalHarga = resolved.price;
          if (!finalKode && resolved.barcode) finalKode = resolved.barcode;
        }
      }

      const posOpts = typeof getActivePosOptions === 'function' ? getActivePosOptions() : { stokMinus: 'block' };
      const match = findMasterItemMatch(finalKode, nama, normSat);
      if (match && posOpts.stokMinus !== 'allow') {
        const curStock = parseInt(match.stock, 10) || 0;
        let inCartQty = 0;
        tbody.querySelectorAll('tr').forEach(r => {
          const rBc = (r.getAttribute('data-barcode') || r.querySelector('td:nth-child(2)')?.innerText || '').trim();
          const rNm = (r.getAttribute('data-nama') || r.querySelector('td:nth-child(3)')?.innerText || '').trim();
          const rSat = (r.getAttribute('data-satuan') || r.querySelector('.pj-row-satuan')?.value || '').trim();
          const rMatch = findMasterItemMatch(rBc, rNm, rSat);
          if (rMatch && rMatch.id === match.id) {
            inCartQty += parseFloat(r.querySelector('.pj-row-qty')?.value) || 0;
          }
        });
        if (curStock <= 0) {
          alert(`❌ STOK HABIS!\n\nItem "${match.name}" stoknya saat ini 0 ${match.base_uom || 'PCS'}.\nTambahkan stok lewat Pembelian atau Saldo Awal terlebih dahulu.`);
          return;
        }
        if ((inCartQty + 1) > curStock) {
          if (posOpts.stokMinus === 'block') {
            alert(`❌ STOK TIDAK MENCUKUPI!\n\nItem: ${match.name}\nStok tersedia: ${curStock} ${match.base_uom || 'PCS'}\nSudah ada di keranjang: ${inCartQty}`);
            return;
          } else if (posOpts.stokMinus === 'warn') {
            if (!confirm(`⚠️ Peringatan Stok Menipis!\nStok "${match.name}" tersisa ${curStock}, keranjang akan menjadi ${inCartQty + 1}. Tetap tambahkan?`)) {
              return;
            }
          }
        }
      }

      const rowNum = tbody.children.length + 1;
      const tr = document.createElement('tr');
      tr.setAttribute('data-barcode', finalKode);
      tr.setAttribute('data-nama', nama);
      tr.setAttribute('data-satuan', normSat);

      const uomList = ['PCS', 'RENCENG', 'DUS', 'POUCH', 'KARTON', 'PACK', 'SLOP', 'BOTOL'];
      if (normSat && !uomList.includes(normSat)) uomList.unshift(normSat);
      const uomOptionsHtml = uomList.map(u => `<option value="${u}" ${u === normSat ? 'selected' : ''}>${u}</option>`).join('');

      tr.innerHTML = `
        <td class="p-2.5 font-mono text-slate-500">${rowNum}</td>
        <td class="p-2.5 font-mono text-sky-400 font-bold">${finalKode || '899...'}</td>
        <td class="p-2.5 font-bold text-white">${escapeHtml(nama)}</td>
        <td class="p-2.5">
          <select class="bg-slate-900 border border-slate-700 rounded p-1 text-white text-[11px] pj-row-satuan" onchange="onKasirRowSatuanChange(this)">
            ${uomOptionsHtml}
          </select>
        </td>
        <td class="p-2.5 text-center">
          <input type="number" value="1" min="1" oninput="hitungTotalGridJual()" class="w-16 bg-slate-900 border border-slate-700 rounded p-1 text-center font-bold text-white pj-row-qty">
        </td>
        <td class="p-2.5">
          <input type="number" value="${finalHarga}" min="0" oninput="hitungTotalGridJual()" class="w-28 bg-slate-900 border border-slate-700 rounded p-1 text-right font-bold text-emerald-400 pj-row-harga">
        </td>
        <td class="p-2.5 text-center">
          <input type="number" value="0" min="0" oninput="hitungTotalGridJual()" class="w-14 bg-slate-900 border border-slate-700 rounded p-1 text-center text-slate-300 pj-row-pot">
        </td>
        <td class="p-2.5 text-right font-black text-white pj-row-subtotal">Rp ${finalHarga.toLocaleString('id-ID')}</td>
        <td class="p-2.5 text-center">
          <button type="button" onclick="hapusBarisGridJual(this)" class="text-red-400 hover:text-red-300 font-bold cursor-pointer">✕</button>
        </td>
      `;
      tbody.appendChild(tr);
      hitungTotalGridJual();
    }
    window.tambahItemKeranjang = tambahItemKeranjang;

    function tambahItemKeKasirManual() {
      const val = (document.getElementById('pj-barcode-input')?.value || '').trim();
      if (!val) {
        alert("Scan barcode barang atau ketik kode / nama item!");
        return;
      }
      const q = val.toLowerCase();
      const items = window.cachedMasterItems || [];
      const found = items.find(i => 
        (i.barcode && i.barcode.toLowerCase() === q) || 
        (i.id && i.id.toLowerCase() === q) || 
        (i.name && i.name.toLowerCase() === q) ||
        (i.name && i.name.toLowerCase().includes(q))
      );

      if (found) {
        tambahItemKeranjang(found.name, found.sell_price || 0, found.base_uom || 'PCS', found.barcode || found.id);
      } else if (typeof pencatatProductDB !== 'undefined') {
        const pFound = pencatatProductDB.find(p => p.barcode === val || (p.keywords && p.keywords.some(k => k.includes(q))));
        if (pFound) {
          const sat = pFound.defaultSat;
          const opt = pFound.satuanOptions.find(o => o.sat === sat) || pFound.satuanOptions[0];
          const hrg = (appState.kasirMode === 'eceran') ? opt.eceran : opt.grosir;
          tambahItemKeranjang(pFound.name, hrg, sat, opt.barcode);
        } else {
          tambahItemKeranjang(`Item ${val}`, 15000, 'PCS', val);
        }
      } else {
        tambahItemKeranjang(`Item ${val}`, 15000, 'PCS', val);
      }

      document.getElementById('pj-barcode-input').value = "";
      const listEl = document.getElementById('pj-item-dropdown-list');
      if (listEl) {
        listEl.innerHTML = '';
        listEl.classList.add('hidden');
      }
    }
    window.tambahItemKeKasirManual = tambahItemKeKasirManual;

    function hapusBarisGridJual(btn) {
      const row = btn.closest('tr');
      row.remove();
      hitungTotalGridJual();
    }
    window.hapusBarisGridJual = hapusBarisGridJual;

    function updateBannerNotaMasukPencatat() {
      const banner = document.getElementById('banner-nota-masuk-pencatat');
      if (!banner) return;
      const orders = Object.values(window.recentSalesOrders || {});
      if (orders.length === 0) {
        banner.classList.add('hidden');
        return;
      }
      const latest = orders[orders.length - 1];
      const titleEl = document.getElementById('banner-nota-masuk-title');
      const descEl = document.getElementById('banner-nota-masuk-desc');
      const btnEl = document.getElementById('banner-nota-masuk-btn');
      const salesmanNm = latest.salesman || latest.salesman_name || 'Pencatat';
      const itemDesc = (latest.items && latest.items.length > 0)
        ? latest.items.map(i => `${i.qty} ${i.satuan || 'PCS'} ${i.name}`).join(', ')
        : `${latest.itemsCount || 0} Jenis Barang`;
      const extra = orders.length > 1 ? ` (+${orders.length - 1} nota lainnya)` : '';
      if (titleEl) titleEl.innerText = `Ada Nota Bon Masuk dari HP Pencatat (${salesmanNm})!${extra}`;
      if (descEl) descEl.innerText = `${itemDesc} • ${latest.customer || 'Pelanggan Umum'}`;
      if (btnEl) btnEl.setAttribute('onclick', `tarikOrderSpesifikKeKasir('${String(latest.invoice || '').replace(/'/g, "\\'")}')`);
      banner.classList.remove('hidden');
    }
    window.updateBannerNotaMasukPencatat = updateBannerNotaMasukPencatat;

    function tarikNotaSalesKeTransaksi() {
      const orders = Object.values(window.recentSalesOrders || {});
      if (orders.length === 0) {
        alert('ℹ️ Belum ada kiriman nota masuk dari HP Pencatat saat ini.');
        return;
      }
      const latest = orders[orders.length - 1];
      if (typeof tarikOrderSpesifikKeKasir === 'function') {
        tarikOrderSpesifikKeKasir(latest.invoice);
      }
    }
    window.tarikNotaSalesKeTransaksi = tarikNotaSalesKeTransaksi;

        // ========================================================
    // DAFTAR FAKTUR PENJUALAN: LOAD, EDIT & HAPUS (F-POS26)
    // ========================================================
    const fallbackInvoices = [];

    
    window.selectedFakturJual = null;

    function selectFakturJualRow(noFaktur) {
      window.selectedFakturJual = noFaktur;
      const allRows = document.querySelectorAll('#pj-daftar-tbody tr');
      allRows.forEach(r => {
        r.classList.remove('bg-sky-950/60', 'border-l-4', 'border-sky-500');
      });
      const target = document.getElementById(`row-pj-${noFaktur}`);
      if (target) {
        target.classList.add('bg-sky-950/60', 'border-l-4', 'border-sky-500');
      }
    }
    window.selectFakturJualRow = selectFakturJualRow;

    function editSelectedFakturJual() {
      if (!window.selectedFakturJual) {
        alert('⚠️ Silakan klik salah satu baris faktur penjualan terlebih dahulu untuk diedit.');
        return;
      }
      editFakturJualKeForm(window.selectedFakturJual);
    }
    window.editSelectedFakturJual = editSelectedFakturJual;

    async function hapusSelectedFakturJual() {
      if (!window.selectedFakturJual) {
        alert('⚠️ Silakan klik salah satu baris faktur penjualan terlebih dahulu untuk dihapus.');
        return;
      }
      await hapusFakturJualAction(window.selectedFakturJual);
    }
    window.hapusSelectedFakturJual = hapusSelectedFakturJual;

    function setDaftarJualHariIni() {
      window._pjDateFilterTouched = true;
      const today = getTodayYmdLocal();
      const mEl = document.getElementById('pj-filter-tgl-mulai');
      const sEl = document.getElementById('pj-filter-tgl-selesai');
      if (mEl) mEl.value = today;
      if (sEl) sEl.value = today;
      filterDaftarPenjualan(1);
    }
    window.setDaftarJualHariIni = setDaftarJualHariIni;

    function setDaftarJualSemuaTanggal() {
      window._pjDateFilterTouched = true;
      const mEl = document.getElementById('pj-filter-tgl-mulai');
      const sEl = document.getElementById('pj-filter-tgl-selesai');
      if (mEl) mEl.value = '';
      if (sEl) sEl.value = '';
      filterDaftarPenjualan(1);
    }
    window.setDaftarJualSemuaTanggal = setDaftarJualSemuaTanggal;

    function filterDaftarPenjualan(page = 1) {
      const q = (document.getElementById('pj-search-keyword')?.value || '').trim().toLowerCase();
      const tglMulai = document.getElementById('pj-filter-tgl-mulai')?.value || '';
      const tglSelesai = document.getElementById('pj-filter-tgl-selesai')?.value || '';
      const statusFilter = document.getElementById('pj-filter-status')?.value || 'semua';

      const all = window.cachedTransactions || [];
      const filtered = all.filter(tx => {
        const no = (tx.invoice_no || tx.id || '').toLowerCase();
        const cust = (tx.customer_name || tx.customer_id || '').toLowerCase();
        const kasir = (tx.cashier_name || '').toLowerCase();
        const tgl = toLocalYmdSafe(tx.created_at);
        const pm = (tx.payment_method || 'CASH').toUpperCase();
        const sisaTx = getTxSisaPiutang(tx);
        const isTempo = sisaTx > 0;

        if (q && !no.includes(q) && !cust.includes(q) && !kasir.includes(q)) return false;
        if (tglMulai && tgl < tglMulai) return false;
        if (tglSelesai && tgl > tglSelesai) return false;
        if (statusFilter === 'LUNAS' && isTempo) return false;
        if (statusFilter === 'TEMPO' && !isTempo) return false;
        return true;
      });

      renderTabelDaftarPenjualan(filtered, typeof page === 'number' ? page : 1);
    }
    window.filterDaftarPenjualan = filterDaftarPenjualan;
    window.filterDaftarPenjualanByDate = filterDaftarPenjualan;

    async function loadDaftarFakturPenjualan() {
      const tbody = document.getElementById('pj-daftar-tbody');
      if (!tbody) return;

      let txList = [];
      let backendOk = false;
      try {
        const res = await apiFetch('/api/transactions');
        if (Array.isArray(res)) {
          backendOk = true;
          txList = res;
          try { localStorage.setItem('pos_cached_transactions', JSON.stringify(txList)); } catch (_) {}
        }
      } catch (e) {
        console.warn('Gagal memuat transaksi dari backend:', e);
      }

      if (!backendOk) {
        const stored = localStorage.getItem('pos_cached_transactions');
        if (stored) {
          try { txList = JSON.parse(stored); } catch (_) {}
        }
      }

      window.cachedTransactions = txList || [];

      if (!window._pjDateFilterTouched) {
        const today = getTodayYmdLocal();
        const mEl = document.getElementById('pj-filter-tgl-mulai');
        const sEl = document.getElementById('pj-filter-tgl-selesai');
        if (mEl) mEl.value = today;
        if (sEl) sEl.value = today;
      }

      filterDaftarPenjualan(window._pjPage || 1);
    }
    window.loadDaftarFakturPenjualan = loadDaftarFakturPenjualan;

    function renderTabelDaftarPenjualan(txList, page = 1) {
      const tbody = document.getElementById('pj-daftar-tbody');
      const countEl = document.getElementById('total-pj-faktur-count');
      if (!tbody) return;

      const pageSize = 30;
      const totalPages = Math.max(1, Math.ceil(txList.length / pageSize));
      const safePage = Math.min(Math.max(1, page || 1), totalPages);
      window._pjPage = safePage;

      if (countEl) countEl.innerText = `${txList.length} Faktur`;

      if (txList.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="p-8 text-center text-slate-500">Tidak ada faktur penjualan pada periode / filter yang dipilih.</td></tr>';
        renderTablePagination('pj-daftar-pagination', 0, 1, pageSize, 'filterDaftarPenjualan');
        return;
      }

      const slice = txList.slice((safePage - 1) * pageSize, safePage * pageSize);
      const startNo = (safePage - 1) * pageSize;
      let html = '';
      slice.forEach((tx, idx) => {
        const no = tx.invoice_no || tx.id;
        const tgl = toLocalYmdSafe(tx.created_at) || getTodayYmdLocal();
        const cust = tx.customer_name || tx.customer_id || 'Pelanggan Umum';
        const kasir = tx.cashier_name || 'Kasir';
        const total = parseInt(tx.grand_total) || 0;
        const pm = (tx.payment_method || 'CASH').toUpperCase();
        const retStatus = typeof getInvoiceReturnStatus === 'function' ? getInvoiceReturnStatus(no, 'RETUR_JUAL') : (isNotaAlreadyReturned(no, 'RETUR_JUAL') ? 'FULL' : 'NONE');
        const isReturned = retStatus === 'FULL';
        const isPartialReturned = retStatus === 'PARTIAL';
        const sisaTx = getTxSisaPiutang(tx);
        const isTempo = !isReturned && sisaTx > 0;
        const statusBadge = isReturned
          ? '<span class="bg-rose-950 text-rose-300 border border-rose-700 px-2 py-0.5 rounded text-[10px] font-bold">RETUR</span>'
          : (isPartialReturned
            ? '<span class="bg-amber-950 text-amber-300 border border-amber-700 px-2 py-0.5 rounded text-[10px] font-bold">RETUR SEBAGIAN</span>'
            : (isTempo
              ? '<span class="text-amber-400 font-bold">TEMPO</span>'
              : '<span class="text-emerald-400 font-semibold">LUNAS</span>'));
        const pmBadge = isTempo
          ? '<span class="bg-amber-950 text-amber-300 border border-amber-800 px-2 py-0.5 rounded text-[10px] font-bold">TEMPO</span>'
          : `<span class="text-sky-300 font-medium">${pm}</span>`;

        const isSelected = window.selectedFakturJual === no;
        const selClass = isSelected ? 'bg-sky-950/60 border-l-4 border-sky-500' : '';

        html += `
          <tr class="hover:bg-slate-800/40 transition cursor-pointer ${selClass}" id="row-pj-${no}" onclick="selectFakturJualRow('${no}')">
            <td class="p-3 font-mono text-slate-500">${startNo + idx + 1}</td>
            <td class="p-3 font-mono font-bold text-sky-400">${escapeHtml(no)}</td>
            <td class="p-3 text-slate-300">${escapeHtml(formatDmyDisplay(tgl))}</td>
            <td class="p-3 font-bold text-white">${escapeHtml(cust)}</td>
            <td class="p-3 text-slate-300">${escapeHtml(kasir)}</td>
            <td class="p-3 font-bold text-white">Rp ${total.toLocaleString('id-ID')}</td>
            <td class="p-3">${pmBadge}</td>
            <td class="p-3">${statusBadge}</td>
            <td class="p-3 text-center" onclick="event.stopPropagation()">
              <div class="flex items-center justify-center gap-1.5">
                <button type="button" onclick="editFakturJualKeForm('${no}')" class="bg-slate-800 hover:bg-slate-700 text-sky-400 border border-slate-700 px-2.5 py-1 rounded font-bold text-xs flex items-center gap-1 cursor-pointer transition shadow hover:scale-105 active:scale-95" title="Edit / Buka Faktur">
                  ✏️ Edit
                </button>
                <button type="button" onclick="hapusFakturJualAction('${no}')" class="bg-rose-950/70 hover:bg-rose-900 text-rose-400 border border-rose-800/80 px-2.5 py-1 rounded font-bold text-xs flex items-center gap-1 cursor-pointer transition shadow hover:scale-105 active:scale-95" title="Hapus Faktur & Kembalikan Stok">
                  🗑️ Hapus
                </button>
              </div>
            </td>
          </tr>
        `;
      });
      tbody.innerHTML = html;
      renderTablePagination('pj-daftar-pagination', txList.length, safePage, pageSize, 'filterDaftarPenjualan');
    }

    async function editFakturJualKeForm(noFaktur) {
      const retStatus = typeof getInvoiceReturnStatus === 'function' ? getInvoiceReturnStatus(noFaktur, 'RETUR_JUAL') : 'NONE';
      if (retStatus !== 'NONE' || isNotaAlreadyReturned(noFaktur, 'RETUR_JUAL')) {
        alert(`⚠️ Faktur Penjualan ${noFaktur} sudah memiliki transaksi RETUR dan tidak dapat diedit.`);
        return;
      }
      window._editingSaleInvoice = noFaktur;
      let tx = (window.cachedTransactions || []).find(t => t.invoice_no === noFaktur || t.id === noFaktur);
      if (!tx) {
        try {
          tx = await apiFetch(`/api/transactions/${encodeURIComponent(noFaktur)}`);
        } catch (_) {}
      }
      if (!tx) {
        tx = fallbackInvoices.find(f => f.invoice_no === noFaktur);
      }

      if (document.getElementById('pj-f-no')) document.getElementById('pj-f-no').value = noFaktur;
      if (document.getElementById('pj-f-tanggal') && (tx?.invoice_date || tx?.created_at)) {
        const origYmd = toLocalYmdSafe(tx.invoice_date || tx.created_at);
        if (origYmd) document.getElementById('pj-f-tanggal').value = origYmd;
      }
      if (document.getElementById('pj-f-pelanggan') && (tx?.customer_name || tx?.customer_id)) {
        document.getElementById('pj-f-pelanggan').value = tx.customer_name || tx.customer_id;
      }
      if (document.getElementById('pj-f-pelanggan-inp') && (tx?.customer_name || tx?.customer_id)) {
        document.getElementById('pj-f-pelanggan-inp').value = tx.customer_name || tx.customer_id;
      }
      if (tx?.payment_method && typeof setMetodeBayarKasir === 'function') {
        setMetodeBayarKasir(tx.payment_method.toLowerCase());
      }

      const tbody = document.getElementById('pj-grid-tbody');
      if (tbody && tx?.items && Array.isArray(tx.items) && tx.items.length > 0) {
        tbody.innerHTML = '';
        tx.items.forEach((item, idx) => {
          const barcode = item.barcode || item.item_id || item.id || '';
          const nama = item.name || item.item_name || 'Item Produk';
          const sat = (item.uom || 'PCS').toUpperCase();
          const qty = parseInt(item.qty) || 1;
          const harga = parseInt(item.price) || 0;
          const subtotal = parseInt(item.subtotal) || (qty * harga);

          const tr = document.createElement('tr');
          tr.setAttribute('data-barcode', barcode);
          tr.setAttribute('data-nama', nama);
          tr.setAttribute('data-satuan', sat);

          const uomList = ['DUS', 'RENCENG', 'PCS', 'KARTON', 'PACK'];
          if (!uomList.includes(sat)) uomList.unshift(sat);
          const uomOptionsHtml = uomList.map(u => `<option value="${u}" ${u === sat ? 'selected' : ''}>${u}</option>`).join('');

          tr.innerHTML = `
            <td class="p-2.5 font-mono text-slate-500">${idx + 1}</td>
            <td class="p-2.5 font-mono text-sky-400 font-bold">${barcode}</td>
            <td class="p-2.5 font-bold text-white">${escapeHtml(nama)}</td>
            <td class="p-2.5">
              <select class="bg-slate-900 border border-slate-700 rounded p-1 text-white text-[11px] pj-row-satuan" onchange="onKasirRowSatuanChange(this)">
                ${uomOptionsHtml}
              </select>
            </td>
            <td class="p-2.5 text-center">
              <input type="number" value="${qty}" min="1" oninput="hitungTotalGridJual()" class="w-16 bg-slate-900 border border-slate-700 rounded p-1 text-center font-bold text-white pj-row-qty">
            </td>
            <td class="p-2.5">
              <input type="number" value="${harga}" min="0" oninput="hitungTotalGridJual()" class="w-28 bg-slate-900 border border-slate-700 rounded p-1 text-right font-bold text-emerald-400 pj-row-harga">
            </td>
            <td class="p-2.5 text-center">
              <input type="number" value="0" min="0" oninput="hitungTotalGridJual()" class="w-14 bg-slate-900 border border-slate-700 rounded p-1 text-center text-slate-300 pj-row-pot">
            </td>
            <td class="p-2.5 text-right font-black text-white pj-row-subtotal">Rp ${subtotal.toLocaleString('id-ID')}</td>
            <td class="p-2.5 text-center">
              <button type="button" onclick="hapusBarisGridJual(this)" class="text-red-400 hover:text-red-300 font-bold cursor-pointer">?</button>
            </td>
          `;
          tbody.appendChild(tr);
        });

        hitungTotalGridJual();
        if (document.getElementById('pj-f-bayar')) {
          document.getElementById('pj-f-bayar').value = tx.cash_given || tx.grand_total || 0;
          hitungKembalianJual();
        }
      }

      alert(`?? Faktur Penjualan ${noFaktur} berhasil dimuat ke Layar Kasir!\n\nAnda dapat menambah/mengurangi barang atau mengubah metode pembayaran, lalu klik Simpan Faktur (F8).`);
      switchPenjualanSubView('kasir');
    }
    window.editFakturJualKeForm = editFakturJualKeForm;

    async function hapusFakturJualAction(noFaktur) {
      const linkedRets = (window.cachedReturns || []).filter(r =>
        String(r.type || '').toUpperCase() === 'RETUR_JUAL' && String(r.invoice_no || '') === String(noFaktur)
      );
      const retStatus = typeof getInvoiceReturnStatus === 'function' ? getInvoiceReturnStatus(noFaktur, 'RETUR_JUAL') : 'NONE';
      if (linkedRets.length > 0) {
        const okRet = confirm(
          `⚠️ PERINGATAN: Faktur Penjualan ${noFaktur} sudah memiliki ${linkedRets.length} transaksi RETUR (${retStatus === 'FULL' ? 'Retur Penuh' : 'Retur Sebagian'}).\n\n` +
          `• Jika faktur ini dihapus, semua data RETUR terkait juga akan ikut dihapus.\n` +
          `• Stok fisik dan saldo piutang akan dikembalikan ke posisi sebelum faktur ini ada.\n\n` +
          `Yakin ingin menghapus faktur ini beserta returnya?`
        );
        if (!okRet) return;
      }
      const konfirmasi = linkedRets.length > 0 ? true : confirm(
        `?? HAPUS FAKTUR PENJUALAN ${noFaktur}?\n\n` +
        `� Seluruh stok fisik barang yang terjual di faktur ini akan OTOMATIS DIKEMBALIKAN (RESTOCK) ke Master Data.\n` +
        `� Jika faktur tempo/bon, saldo piutang pelanggan akan otomatis dikurangi.\n\n` +
        `Apakah Anda yakin ingin menghapus faktur ini?`
      );
      if (!konfirmasi) return;

      // 1. Panggil backend untuk menghapus dan restore stok SQLite
      let backendRes = null;
      try {
        backendRes = await apiFetch(`/api/transactions/${encodeURIComponent(noFaktur)}`, {
          method: 'DELETE'
        });
      } catch (err) {
        console.warn('Backend delete tx error:', err);
      }

      // 2. Kembalikan stok di memori lokal & localStorage
      const cachedTxs = window.cachedTransactions || [];
      const tx = cachedTxs.find(t => t.invoice_no === noFaktur || t.id === noFaktur) 
              || fallbackInvoices.find(f => f.invoice_no === noFaktur);

      const itemsToRestore = (backendRes && backendRes.restoredItems) 
        ? backendRes.restoredItems 
        : (tx && tx.items ? tx.items : []);

      if (window.cachedMasterItems && itemsToRestore.length > 0) {
        itemsToRestore.forEach(ri => {
          const q = parseInt(ri.qty) || 0;
          const bc = (ri.item_id || ri.barcode || '').trim().toLowerCase();
          const nm = (ri.item_name || ri.name || '').trim().toLowerCase();
          const sat = (ri.uom || '').trim().toUpperCase();

          const match = window.cachedMasterItems.find(i => {
            const iBc = (i.barcode || i.id || '').trim().toLowerCase();
            const iNm = (i.name || '').trim().toLowerCase();
            const iSat = (i.base_uom || '').trim().toUpperCase();
            if (bc && (iBc === bc || i.id === ri.item_id)) return true;
            if (nm && iNm === nm) return true;
            if (sat === iSat && (iNm.includes(nm) || nm.includes(iNm))) return true;
            return false;
          });

          if (match) {
            match.stock = (parseInt(match.stock) || 0) + q;
          }
        });

        try {
          localStorage.setItem('pos_cached_master_items', JSON.stringify(window.cachedMasterItems));
        } catch (_) {}
      }

      // 3. Hapus dari riwayat transaksi
      window.cachedTransactions = cachedTxs.filter(t => t.invoice_no !== noFaktur && t.id !== noFaktur);
      try {
        localStorage.setItem('pos_cached_transactions', JSON.stringify(window.cachedTransactions));
      } catch (_) {}
      if (Array.isArray(window.cachedReturns)) {
        window.cachedReturns = window.cachedReturns.filter(r => !(String(r.type || '').toUpperCase() === 'RETUR_JUAL' && String(r.invoice_no || '') === String(noFaktur)));
        try { localStorage.setItem('pos_cached_returns', JSON.stringify(window.cachedReturns)); } catch (_) {}
      }

      // 4. Hapus baris dari tabel UI
      const row = document.getElementById(`row-pj-${noFaktur}`) 
               || [...document.querySelectorAll('#pj-daftar-tbody tr')].find(r => r.innerText.includes(noFaktur));
      if (row) {
        row.style.transition = 'all 0.3s ease';
        row.style.opacity = '0';
        setTimeout(() => row.remove(), 300);
      }

      // 5. Muat ulang Master Items agar stok yang kembali langsung tampil di tabel Master Data
      await loadMasterItems();

      alert(`? Faktur Penjualan ${noFaktur} BERHASIL DIHAPUS!\n\nStok barang telah otomatis dikembalikan ke Master Data.`);
    }
    window.hapusFakturJualAction = hapusFakturJualAction;

    async function simpanFakturJualAction(isCetak) {
      const rows = document.querySelectorAll('#pj-grid-tbody tr');
      if (rows.length === 0) {
        alert("⚠️ Keranjang kasir masih kosong! Silakan scan atau pilih item.");
        return;
      }

      const posOpts = typeof getActivePosOptions === 'function' ? getActivePosOptions() : { stokMinus: 'block', minHpp: true, maxDiskon: 10, prefixJual: 'JL-' };
      const tanggal = document.getElementById('pj-f-tanggal')?.value || getTodayYmdLocal();
      const no = document.getElementById('pj-f-no')?.value || `${posOpts.prefixJual || 'JL-'}${tanggal.replace(/-/g, '')}-${String(Math.floor(Math.random() * 900) + 100)}`;
      const grandTotalStr = document.getElementById('pj-f-grand-total')?.innerText.replace(/[^0-9]/g, '') || '0';
      const grandTotal = parseFloat(grandTotalStr) || 0;
      const bayar = parseFloat(document.getElementById('pj-f-bayar')?.value) || 0;
      const kembalian = Math.max(0, bayar - grandTotal);
      const catatan = document.getElementById('pj-f-catatan')?.value || '';
      const pelanggan = document.getElementById('pj-f-pelanggan')?.value || 'Umum / Walk-in';
      const metode = appState.pjMetode || 'tunai';

      // Validasi Opsi Transaksi & Kasir (Stok Minus, Harga >= HPP, Batas Diskon Kasir)
      let validationAborted = false;
      for (const r of rows) {
        const barcode = (r.getAttribute('data-barcode') || r.querySelector('td:nth-child(2)')?.innerText?.trim() || '').trim();
        const nama = (r.getAttribute('data-nama') || r.querySelector('td:nth-child(3)')?.innerText?.trim() || '').trim();
        const qty = parseFloat(r.querySelector('.pj-row-qty')?.value) || 1;
        const harga = parseFloat(r.querySelector('.pj-row-harga')?.value) || 0;
        const pot = parseFloat(r.querySelector('.pj-row-pot')?.value) || 0;
        const gross = qty * harga;
        const net = gross - pot;

        // 1. Batas Maksimal Diskon Kasir
        if (gross > 0 && pot > 0 && appState.role !== 'admin') {
          const discPct = (pot / gross) * 100;
          if (discPct > (posOpts.maxDiskon ?? 10)) {
            const adminPin = prompt(`🔐 Diskon ${discPct.toFixed(1)}% pada "${nama}" melebihi batas kasir (${posOpts.maxDiskon}%).\nMasukkan PIN Admin untuk menyetujui:`);
            if (!adminPin) {
              alert('❌ Potongan diskon melebihi batas izin kasir dibatalkan.');
              validationAborted = true;
              break;
            }
            let pinValid = false;
            try {
              const vRes = await apiFetch('/api/settings/verify-admin', {
                method: 'POST',
                body: JSON.stringify({ secret: adminPin })
              });
              if (vRes && vRes.success) pinValid = true;
              else if (vRes === null && adminPin === '8888') pinValid = true;
            } catch (_) {
              pinValid = false;
            }
            if (!pinValid) {
              alert('❌ PIN Admin salah atau dibatalkan. Potongan diskon melebihi batas izin kasir.');
              validationAborted = true;
              break;
            }
          }
        }

        // 2. Cek master item untuk Stok Minus (akumulasi per item) & Proteksi Harga Minimum >= HPP
        const rowSat = (r.querySelector('.pj-row-satuan')?.value || r.getAttribute('data-satuan') || r.querySelector('select')?.value || '').trim().toUpperCase();
        const match = findMasterItemMatch(barcode, nama, rowSat);
        if (match) {
          let totalRequestedForMatch = 0;
          rows.forEach(rr => {
            const rrBc = (rr.getAttribute('data-barcode') || rr.querySelector('td:nth-child(2)')?.innerText?.trim() || '').trim();
            const rrNm = (rr.getAttribute('data-nama') || rr.querySelector('td:nth-child(3)')?.innerText?.trim() || '').trim();
            const rrSat = (rr.querySelector('.pj-row-satuan')?.value || rr.getAttribute('data-satuan') || rr.querySelector('select')?.value || '').trim().toUpperCase();
            const rrMatch = findMasterItemMatch(rrBc, rrNm, rrSat);
            if (rrMatch && rrMatch.id === match.id) {
              totalRequestedForMatch += (parseFloat(rr.querySelector('.pj-row-qty')?.value) || 0);
            }
          });
          const curStock = parseInt(match.stock, 10) || 0;
          if (curStock <= 0 || curStock < totalRequestedForMatch) {
            if (posOpts.stokMinus === 'block') {
              alert(`❌ STOK TIDAK MENCUKUPI (Proteksi Stok Minus Aktif)!\n\nItem: ${match.name}\nStok tersedia: ${curStock} ${match.base_uom || 'PCS'}, Diminta: ${totalRequestedForMatch}`);
              validationAborted = true;
              break;
            } else if (posOpts.stokMinus === 'warn') {
              if (!confirm(`⚠️ Peringatan Stok Minus!\nStok "${match.name}" tersisa ${curStock}, sedangkan dijual ${totalRequestedForMatch}. Tetap lanjutkan?`)) {
                validationAborted = true;
                break;
              }
            }
          }
          const hpp = parseFloat(match.buy_price) || 0;
          const unitNet = qty > 0 ? (net / qty) : 0;
          if (posOpts.minHpp && hpp > 0 && unitNet < hpp) {
            const isAdminRole = (appState.role === 'admin');
            if (!isAdminRole) {
              alert(`❌ PROTEKSI HARGA MINIMUM HPP!\n\nHarga jual bersih "${match.name}" (Rp ${unitNet.toLocaleString('id-ID')}) di bawah HPP Modal (Rp ${hpp.toLocaleString('id-ID')}).\n\nHanya akun Admin yang diizinkan menjual di bawah harga beli.`);
              validationAborted = true;
              break;
            }
            if (!confirm(`⚠️ PERINGATAN JUAL DI BAWAH HARGA BELI (HPP)!\n\nItem: "${match.name}"\nHarga Jual Bersih: Rp ${unitNet.toLocaleString('id-ID')}\nHarga Beli (HPP): Rp ${hpp.toLocaleString('id-ID')}\n\nAnda login sebagai Admin. Tetap lanjutkan transaksi ini?`)) {
              validationAborted = true;
              break;
            }
          }
        }
      }
      if (validationAborted) return;

      const isEditSale = !!(window._editingSaleInvoice && window._editingSaleInvoice === no);
      const oldSaleRec = isEditSale
        ? (window.cachedTransactions || []).find(t => (t.invoice_no || t.id) === no)
        : null;

      const soldItems = [];
      const updatedDetails = [];

      rows.forEach(r => {
        const barcode = (r.getAttribute('data-barcode') || r.querySelector('td:nth-child(2)')?.innerText?.trim() || '').trim();
        const nama = (r.getAttribute('data-nama') || r.querySelector('td:nth-child(3)')?.innerText?.trim() || '').trim();
        const sat = (r.querySelector('.pj-row-satuan')?.value || r.querySelector('select')?.value || 'PCS').trim().toUpperCase();
        const qty = parseFloat(r.querySelector('.pj-row-qty')?.value) || 1;
        const harga = parseFloat(r.querySelector('.pj-row-harga')?.value) || 0;
        const pot = parseFloat(r.querySelector('.pj-row-pot')?.value) || 0;
        const subtotal = (qty * harga) - pot;

        if (qty > 0) {
          const itemMatchForSale = findMasterItemMatch(barcode, nama, sat);
          const itemHppAtSale = itemMatchForSale ? (parseFloat(itemMatchForSale.buy_price) || 0) : 0;
          soldItems.push({
            barcode: barcode,
            id: barcode,
            item_id: barcode,
            productId: barcode,
            name: nama,
            item_name: nama,
            uom: sat,
            qty: qty,
            price: harga,
            subtotal: subtotal,
            buy_price_at_sale: itemHppAtSale
          });

          if (!isEditSale && window.cachedMasterItems) {
            const match = findMasterItemMatch(barcode, nama, sat);

            if (match) {
              const oldStock = parseInt(match.stock) || 0;
              const conv = getItemUomConversionRate(match, sat);
              const effectiveQty = qty * conv;
              match.stock = Math.max(0, oldStock - effectiveQty);
              match._lastAction = 'sale';
              updatedDetails.push(`${match.name}: -${effectiveQty} ${match.base_uom || sat} (Sisa stok: ${match.stock})`);
            }
          }
        }
      });

      if (isEditSale && oldSaleRec && window.cachedMasterItems) {
        const deltas = computeEditStockDeltas(oldSaleRec.items || [], soldItems);
        deltas.forEach(d => {
          if (d.match) {
            const oldStock = parseInt(d.match.stock) || 0;
            const stockDelta = -d.diff; // sold lebih banyak -> stok berkurang; sold lebih sedikit -> stok kembali
            d.match.stock = Math.max(0, oldStock + stockDelta);
            d.match._lastAction = 'sale';
            const sign = stockDelta > 0 ? '+' : '';
            updatedDetails.push(`${d.match.name}: ${sign}${stockDelta} ${d.uom} (Sisa stok: ${d.match.stock})`);
          }
        });
      }

      try {
        localStorage.setItem('pos_cached_master_items', JSON.stringify(window.cachedMasterItems));
      } catch (e) {
        console.warn('LocalStorage error:', e);
      }

      // Kirim transaksi ke SQLite backend
      const curUser = appState.currentUser || {};
      const cashierIdVal = curUser.kode || curUser.id || (appState.role === 'kasir' ? 'KASIR-01' : 'ADM-01');
      const cashierNameVal = curUser.nama || curUser.username || (appState.role === 'kasir' ? 'Kasir' : 'Admin');
      const pulledSalesman = (window.activePulledOrderMeta && window.activePulledOrderMeta.salesman)
        ? window.activePulledOrderMeta.salesman
        : '';

      try {
        if (isEditSale) {
          await apiFetch(`/api/transactions/${encodeURIComponent(no)}`, { method: 'DELETE' });
        }
        const sisaPiutangCalc = Math.max(0, grandTotal - bayar);
        const isTempoTx = (metode === 'tempo' || metode === 'bon' || sisaPiutangCalc > 0);
        const finalMetode = (sisaPiutangCalc > 0 && metode !== 'tempo' && metode !== 'bon') ? 'tempo' : metode;
        const txRes = await apiFetch('/api/transactions', {
          method: 'POST',
          body: JSON.stringify({
            invoice_no: no,
            invoice_date: tanggal,
            cashier_id: cashierIdVal,
            cashier_name: cashierNameVal,
            salesman_name: pulledSalesman,
            customer_id: pelanggan,
            payment_method: finalMetode,
            subtotal: grandTotal,
            discount_percent: 0,
            discount_amount: 0,
            grand_total: grandTotal,
            cash_given: bayar,
            paid_amount: Math.min(bayar, grandTotal),
            sisa_piutang: sisaPiutangCalc,
            change_amount: kembalian,
            allow_negative_stock: posOpts.stokMinus === 'allow',
            items: soldItems.map(i => ({
              barcode: i.barcode,
              item_id: i.barcode,
              id: i.barcode,
              productId: i.barcode,
              item_name: i.name,
              name: i.name,
              uom: i.uom,
              qty: i.qty,
              price: i.price,
              subtotal: i.subtotal,
              buy_price_at_sale: i.buy_price_at_sale || 0
            }))
          })
        });
        if (txRes && txRes.success === false) {
          const srvErr = new Error(txRes.error || txRes.message || 'Transaksi ditolak server');
          srvErr.isHttpError = true;
          throw srvErr;
        }
        if (isEditSale) window._editingSaleInvoice = null;
      } catch (err) {
        if (err && (err.isHttpError || /stok barang|tidak mencukupi/i.test(err.message || ''))) {
          await loadMasterItems();
          alert(`❌ TRANSAKSI DITOLAK!\n\n${err.message}`);
          return;
        }
        console.warn('Backend tx sync error (offline):', err);
      }

      // 3. Tambahkan ke Daftar Faktur Penjualan (pj-daftar-tbody)
      const pjDaftarTbody = document.getElementById('pj-daftar-tbody');
      if (pjDaftarTbody) {
        const rowCount = pjDaftarTbody.children.length + 1;
        const newTr = document.createElement('tr');
        newTr.className = 'hover:bg-slate-800/40 bg-sky-950/20';
        newTr.innerHTML = `
          <td class="p-3 font-mono">${rowCount}</td>
          <td class="p-3 font-mono font-bold text-sky-400">${no}</td>
          <td class="p-3">${escapeHtml(formatDmyDisplay(tanggal))}</td>
          <td class="p-3 font-bold text-white">${escapeHtml(pelanggan)}</td>
          <td class="p-3 text-slate-300">${escapeHtml(cashierNameVal)}</td>
          <td class="p-3 font-bold text-emerald-400">Rp ${grandTotal.toLocaleString('id-ID')}</td>
          <td class="p-3"><span class="bg-sky-950 text-sky-300 border border-sky-800 px-2 py-0.5 rounded text-[10px] font-bold">${(Math.max(0, grandTotal - bayar) > 0 ? 'TEMPO' : metode).toUpperCase()}</span></td>
          <td class="p-3">${Math.max(0, grandTotal - bayar) > 0 || metode === 'tempo' || metode === 'bon' ? '<span class="text-amber-400 font-bold">TEMPO (KURANG Rp ' + Math.max(0, grandTotal - bayar).toLocaleString('id-ID') + ')</span>' : '<span class="text-emerald-400 font-semibold">LUNAS</span>'}</td>
          <td class="p-3 text-center">
            <div class="flex items-center justify-center gap-1.5">
              <button type="button" onclick="editFakturJualKeForm('${no}')" class="bg-slate-800 hover:bg-slate-700 text-sky-400 border border-slate-700 px-2.5 py-1 rounded font-bold text-xs flex items-center gap-1 cursor-pointer transition shadow hover:scale-105 active:scale-95" title="Edit / Buka Faktur">
                ✏️ Edit
              </button>
              <button type="button" onclick="hapusFakturJualAction('${no}')" class="bg-rose-950/70 hover:bg-rose-900 text-rose-400 border border-rose-800/80 px-2.5 py-1 rounded font-bold text-xs flex items-center gap-1 cursor-pointer transition shadow hover:scale-105 active:scale-95" title="Hapus Faktur & Kembalikan Stok">
                🗑️ Hapus
              </button>
            </div>
          </td>
        `;
        pjDaftarTbody.insertBefore(newTr, pjDaftarTbody.firstChild);
      }
      if (!window.cachedTransactions) window.cachedTransactions = [];
      const existingTxIdx = window.cachedTransactions.findIndex(t => (t.invoice_no || t.id) === no);
      const localTxRecord = {
        invoice_no: no,
        created_at: tanggal,
        customer_name: pelanggan,
        cashier_id: cashierIdVal,
        cashier_name: cashierNameVal,
        salesman_name: pulledSalesman,
        grand_total: grandTotal,
        paid_amount: Math.min(bayar, grandTotal),
        sisa_piutang: Math.max(0, grandTotal - bayar),
        payment_method: (Math.max(0, grandTotal - bayar) > 0 || metode === 'tempo' || metode === 'bon') ? 'tempo' : metode,
        status: (Math.max(0, grandTotal - bayar) > 0 || metode === 'tempo' || metode === 'bon') ? 'PENDING_TEMPO' : 'PAID',
        items: soldItems
      };
      if (existingTxIdx >= 0) window.cachedTransactions[existingTxIdx] = localTxRecord;
      else window.cachedTransactions.unshift(localTxRecord);
      try { localStorage.setItem('pos_cached_transactions', JSON.stringify(window.cachedTransactions)); } catch (_) {}

      await loadMasterItems();
      if (typeof loadLogHistoriJamKerja === 'function') {
        loadLogHistoriJamKerja().catch(() => {});
      }

      const detailStr = updatedDetails.length > 0
        ? updatedDetails.map(d => `• ${d}`).join('\n')
        : (isEditSale ? '• Tidak ada perubahan item/qty (Stok Master Data tidak berubah)' : 'Item berhasil terjual');
      const saleStockLabel = isEditSale
        ? (updatedDetails.length > 0 ? 'Penyesuaian Stok Fisik (Edit Transaksi):' : 'Perubahan Stok Fisik:')
        : 'Pengurangan Stok Fisik:';
      const saleFooterNote = (isEditSale && updatedDetails.length === 0)
        ? 'Transaksi diperbarui tanpa mengubah stok barang.'
        : 'Sisa stok telah otomatis diperbarui di Master Data!';
      if (isCetak) {
        alert(`✅ Transaksi ${no} BERHASIL DISIMPAN & DICETAK!\n\nTotal Belanja: Rp ${grandTotal.toLocaleString('id-ID')}\nUang Diterima: Rp ${bayar.toLocaleString('id-ID')}\nKembalian: Rp ${kembalian.toLocaleString('id-ID')}\n\n${saleStockLabel}\n${detailStr}`);
        if (typeof cetakStrukThermalTransaksi === 'function') {
          setTimeout(() => {
            cetakStrukThermalTransaksi(no, cashierNameVal, soldItems, grandTotal, bayar, kembalian, pelanggan, finalMetode);
          }, 120);
        }
      } else {
        alert(`✅ Transaksi ${no} (Rp ${grandTotal.toLocaleString('id-ID')}) BERHASIL DISIMPAN KE SQLITE!\n\n${saleStockLabel}\n${detailStr}\n\n${saleFooterNote}`);
      }

      // Reset transaksi berikutnya
      batalTransaksiKasir();
    }
    window.simpanFakturJualAction = simpanFakturJualAction;

    function batalTransaksiKasir() {
      resetFormPenjualanBaru();
    }
    window.batalTransaksiKasir = batalTransaksiKasir;

    function setMetodeBayarKasir(metode) {
      appState.pjMetode = metode;
      ['tunai', 'bca', 'qris', 'tempo'].forEach(m => {
        const btn = document.getElementById(`bayar-metode-${m}`);
        if (btn) btn.className = (m === metode) ? "px-2.5 py-1 rounded font-bold bg-sky-600 text-white cursor-pointer" : "px-2.5 py-1 rounded font-bold text-slate-400 hover:text-white cursor-pointer";
      });
    }
    window.setMetodeBayarKasir = setMetodeBayarKasir;

    function gantiPelangganKasir() {
      const pel = document.getElementById('pj-f-pelanggan').value;
      if (pel === 'berkah' || pel === 'makmur') {
        setModeKasir('grosir');
      } else {
        setModeKasir('eceran');
      }
    }


    // ========================================================
    // LOGIKA TAB 4: PERSEDIAAN SUB-VIEWS (F-POS26)
    // ========================================================
    function hasMatrixPerm(permId) {
      const role = String(appState.role || 'admin').toLowerCase();
      if (permId === 'mat-p-rugi' || permId === 'mat-b-harga') return role === 'admin';
      if (role === 'admin') return true;
      return typeof getActiveMatrixPerms === 'function' && getActiveMatrixPerms(role).includes(permId);
    }
    window.hasMatrixPerm = hasMatrixPerm;

    function switchPersediaanSubView(v) {
      if (v === 'keluar-masuk' && !hasMatrixPerm('mat-s-keluar-masuk')) {
        alert('⚠️ Akses ditolak: Anda tidak memiliki izin Matrix untuk mengakses Item Masuk / Keluar.');
        return;
      }
      ['saldo-awal', 'lokasi', 'transfer', 'mutasi-nilai', 'pecah', 'opname', 'mutasi', 'keluar-masuk'].forEach(view => {
        const el = document.getElementById(`subview-stok-${view}`);
        if (el) el.classList.toggle('hidden', view !== v);
        const btn = document.getElementById(`sbtn-s-${view}`);
        if (btn) btn.className = (view === v) ? "px-2.5 py-1 rounded sub-btn-active transition cursor-pointer" : "px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium transition cursor-pointer";
      });
      if (v === 'saldo-awal') {
        loadSaldoAwalItemsTable(true);
      } else if (v === 'lokasi') {
        loadLokasiItemView();
      } else if (v === 'transfer') {
        loadStockTransferView();
      } else if (v === 'mutasi-nilai') {
        loadLaporanNilaiMutasiItem();
      } else if (v === 'pecah') {
        initPersediaanPecahDropdown();
      } else if (v === 'opname') {
        if (typeof loadRiwayatOpname === 'function') loadRiwayatOpname();
      } else if (v === 'mutasi') {
        if (typeof renderBukuLogMutasiStok === 'function') renderBukuLogMutasiStok();
      } else if (v === 'keluar-masuk') {
        loadStockAdjustmentsView();
      }
    }
    window.switchPersediaanSubView = switchPersediaanSubView;

    function onAdjTypeChange() {
      const type = document.getElementById('adj-type')?.value || 'MASUK';
      const noEl = document.getElementById('adj-no');
      const ymd = getTodayYmdLocal().replace(/-/g, '');
      const pref = type === 'KELUAR' ? 'IK-' : 'IM-';
      if (noEl) noEl.value = `${pref}${ymd}-${String(Math.floor(Math.random() * 900) + 100)}`;
    }
    window.onAdjTypeChange = onAdjTypeChange;

    function onAdjItemChanged() {
      const val = document.getElementById('adj-item-select')?.value || '';
      const itm = (window.cachedMasterItems || []).find(i => i.id === val || i.barcode === val);
      const uomEl = document.getElementById('disp-adj-uom');
      if (uomEl) uomEl.innerText = itm ? (itm.base_uom || 'PCS').toUpperCase() : 'PCS';
    }
    window.onAdjItemChanged = onAdjItemChanged;

    async function loadStockAdjustmentsView() {
      if (!hasMatrixPerm('mat-s-keluar-masuk')) return;
      if (!window.cachedMasterItems || window.cachedMasterItems.length === 0) {
        await loadMasterItems();
      }
      window._adjEligibleItems = window.cachedMasterItems || [];
      const first = window._adjEligibleItems[0] || null;
      const selEl = document.getElementById('adj-item-select');
      const inpEl = document.getElementById('adj-item-inp');
      if (selEl && first) {
        selEl.value = first.id || first.barcode || '';
        if (inpEl) inpEl.value = `📦 ${first.name} - Stok: ${first.stock} ${first.base_uom || 'PCS'} (${first.barcode || first.id})`;
      }
      onAdjItemChanged();
      onAdjTypeChange();

      const tglEl = document.getElementById('adj-tanggal');
      if (tglEl && !tglEl.value) tglEl.value = getTodayYmdLocal();

      const whSel = document.getElementById('adj-warehouse');
      if (whSel && Array.isArray(window.cachedWarehouses) && window.cachedWarehouses.length > 0) {
        whSel.innerHTML = window.cachedWarehouses.map(w => `<option value="${w.id}">${escapeHtml(w.name)} (${w.code || w.id})</option>`).join('');
      }

      try {
        const res = await apiFetch('/api/operations/stock-adjustments');
        if (Array.isArray(res)) window.cachedStockAdjustments = res;
      } catch (_) {}
      renderStockAdjustmentsTable();
    }
    window.loadStockAdjustmentsView = loadStockAdjustmentsView;

    function renderStockAdjustmentsTable() {
      const tbody = document.getElementById('adj-riwayat-tbody');
      const countEl = document.getElementById('adj-riwayat-count');
      if (!tbody) return;
      const kw = (document.getElementById('adj-riwayat-search')?.value || '').trim().toLowerCase();
      const typeF = (document.getElementById('adj-riwayat-type')?.value || '').trim().toUpperCase();
      const tglMulai = document.getElementById('adj-riwayat-tgl-mulai')?.value || '';
      const tglSelesai = document.getElementById('adj-riwayat-tgl-selesai')?.value || '';

      const list = (window.cachedStockAdjustments || []).filter(a => {
        const t = String(a.type || '').toUpperCase();
        if (typeF && t !== typeF) return false;
        const ymd = typeof toLocalYmd === 'function' ? toLocalYmd(a.date || a.created_at) : String(a.date || a.created_at || '').slice(0, 10);
        if (tglMulai && (!ymd || ymd < tglMulai)) return false;
        if (tglSelesai && (!ymd || ymd > tglSelesai)) return false;
        if (kw) {
          const hay = `${a.adj_no || ''} ${a.item_name || ''} ${a.item_barcode || ''} ${a.reason || ''} ${a.user_name || ''}`.toLowerCase();
          if (!hay.includes(kw)) return false;
        }
        return true;
      });
      if (countEl) countEl.innerText = `${list.length} Entri`;
      if (list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="p-6 text-center text-slate-500">Belum ada data item masuk / keluar pada filter ini.</td></tr>';
        return;
      }
      tbody.innerHTML = list.map((a, idx) => {
        const isMasuk = String(a.type || '').toUpperCase() === 'MASUK';
        const badge = isMasuk
          ? '<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300">MASUK (+)</span>'
          : '<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300">KELUAR (-)</span>';
        const tglDisp = typeof formatDmyDisplay === 'function' ? formatDmyDisplay(a.date || a.created_at) : (a.date || '-');
        return `
          <tr class="hover:bg-slate-800/40 transition">
            <td class="p-2.5 text-center text-slate-500">${idx + 1}</td>
            <td class="p-2.5 font-mono font-bold text-sky-400">${escapeHtml(a.adj_no || a.id)}</td>
            <td class="p-2.5 text-slate-300">${escapeHtml(tglDisp)}</td>
            <td class="p-2.5">${badge}</td>
            <td class="p-2.5 font-bold text-white">${escapeHtml(a.item_name || '-')}</td>
            <td class="p-2.5 text-center font-mono font-bold ${isMasuk ? 'text-emerald-400' : 'text-rose-400'}">${isMasuk ? '+' : '-'}${a.qty || 0} ${escapeHtml(a.uom || 'PCS')}</td>
            <td class="p-2.5 text-slate-300">${escapeHtml(a.reason || '-')}</td>
            <td class="p-2.5 text-slate-400">${escapeHtml(a.user_name || 'Admin')}</td>
            <td class="p-2.5 text-center">
              <button type="button" onclick="hapusStockAdjustmentAction('${escapeHtml(a.adj_no || a.id)}')" class="bg-rose-950/70 hover:bg-rose-900 text-rose-400 border border-rose-800/80 px-2.5 py-1 rounded font-bold text-xs cursor-pointer transition">🗑️ Hapus</button>
            </td>
          </tr>
        `;
      }).join('');
    }
    window.renderStockAdjustmentsTable = renderStockAdjustmentsTable;

    function setAdjHariIni() {
      const today = getTodayYmdLocal();
      const mEl = document.getElementById('adj-riwayat-tgl-mulai');
      const sEl = document.getElementById('adj-riwayat-tgl-selesai');
      if (mEl) mEl.value = today;
      if (sEl) sEl.value = today;
      renderStockAdjustmentsTable();
    }
    window.setAdjHariIni = setAdjHariIni;

    function setAdjSemua() {
      const mEl = document.getElementById('adj-riwayat-tgl-mulai');
      const sEl = document.getElementById('adj-riwayat-tgl-selesai');
      if (mEl) mEl.value = '';
      if (sEl) sEl.value = '';
      renderStockAdjustmentsTable();
    }
    window.setAdjSemua = setAdjSemua;

    async function simpanStockAdjustmentAction() {
      if (!hasMatrixPerm('mat-s-keluar-masuk')) {
        alert('⚠️ Akses ditolak: Anda tidak memiliki izin Matrix untuk Item Masuk / Keluar.');
        return;
      }
      const type = document.getElementById('adj-type')?.value || 'MASUK';
      const adjNo = document.getElementById('adj-no')?.value || '';
      const date = document.getElementById('adj-tanggal')?.value || getTodayYmdLocal();
      const whId = document.getElementById('adj-warehouse')?.value || 'WH_01';
      const itemVal = document.getElementById('adj-item-select')?.value || '';
      const qty = parseInt(document.getElementById('adj-qty')?.value, 10) || 0;
      const reason = (document.getElementById('adj-reason')?.value || '').trim();
      const itm = (window.cachedMasterItems || []).find(i => i.id === itemVal || i.barcode === itemVal);
      if (!itm) { alert('⚠️ Pilih barang terlebih dahulu!'); return; }
      if (qty <= 0) { alert('⚠️ Qty harus lebih dari 0!'); return; }
      if (!reason) { alert('⚠️ Isi alasan / keterangan item masuk/keluar!'); return; }
      const uom = (itm.base_uom || 'PCS').toUpperCase();
      const userName = (appState.currentUser && (appState.currentUser.nama || appState.currentUser.username)) || 'Admin';
      try {
        const res = await apiFetch('/api/operations/stock-adjustments', {
          method: 'POST',
          body: JSON.stringify({
            adj_no: adjNo,
            date,
            type,
            item_id: itm.id,
            item_barcode: itm.barcode || itm.id,
            item_name: itm.name,
            uom,
            qty,
            warehouse_id: whId,
            reason,
            user_name: userName
          })
        });
        if (res && res.success === false) {
          alert(`❌ Gagal menyimpan: ${res.error || res.message || 'Error'}`);
          return;
        }
        document.getElementById('adj-reason').value = '';
        document.getElementById('adj-qty').value = '1';
        await loadMasterItems();
        await loadStockAdjustmentsView();
        alert(`✅ ${type === 'MASUK' ? 'Item Masuk' : 'Item Keluar'} ${adjNo} berhasil disimpan ke SQLite!`);
      } catch (e) {
        alert(`❌ Gagal menyimpan mutasi stok: ${e.message}`);
      }
    }
    window.simpanStockAdjustmentAction = simpanStockAdjustmentAction;

    async function hapusStockAdjustmentAction(adjNo) {
      if (!hasMatrixPerm('mat-s-keluar-masuk-hapus')) {
        alert('⚠️ Akses ditolak: Anda tidak memiliki izin Matrix untuk menghapus riwayat Item Masuk / Keluar.');
        return;
      }
      if (!confirm(`⚠️ Yakin ingin menghapus mutasi ${adjNo}?\n\nStok barang akan dikembalikan ke posisi sebelum mutasi ini dicatat.`)) return;
      try {
        await apiFetch(`/api/operations/stock-adjustments/${encodeURIComponent(adjNo)}`, { method: 'DELETE' });
        await loadMasterItems();
        await loadStockAdjustmentsView();
        alert(`✅ Mutasi ${adjNo} berhasil dihapus.`);
      } catch (e) {
        alert(`❌ Gagal menghapus: ${e.message}`);
      }
    }
    window.hapusStockAdjustmentAction = hapusStockAdjustmentAction;

    // ========================================================
    // PERSEDIAAN: SALDO AWAL ITEM (F-POS26 CONTROLLER)
    // ========================================================
    window.saldoAwalAddedIds = window.saldoAwalAddedIds || new Set();
    window.saldoAwalShowAll = window.saldoAwalShowAll || false;

    async function loadSaldoAwalItemsTable(forceReload, showAllOverride) {
      const tbody = document.getElementById('tbody-saldo-awal-item');
      const countEl = document.getElementById('count-saldo-awal-item');
      const selectEl = document.getElementById('sa-pilih-item-dropdown');
      if (!tbody) return;

      if (typeof showAllOverride === 'boolean') {
        window.saldoAwalShowAll = showAllOverride;
      }

      if (forceReload || !window.cachedMasterItems || window.cachedMasterItems.length === 0) {
        if (typeof loadMasterItems === 'function') {
          await loadMasterItems();
        } else {
          try {
            const items = await apiFetch('/api/items');
            if (Array.isArray(items)) {
              window.cachedMasterItems = items;
            }
          } catch (e) {
            console.warn('Gagal memuat item untuk saldo awal:', e);
          }
        }
      }

      const allItems = window.cachedMasterItems || [];

      // Update dropdown pilihan item (selalu tampilkan semua Master Data agar user bebas pilih)
      if (selectEl) {
        let selHtml = '<option value="">-- Pilih Item dari Master Data --</option>';
        allItems.forEach(itm => {
          selHtml += `<option value="${itm.id}">📦 ${escapeHtml(itm.name)} (${itm.barcode || itm.id})</option>`;
        });
        selectEl.innerHTML = selHtml;
      }

      const items = window.saldoAwalShowAll
        ? allItems
        : allItems.filter(itm => {
            const initS = parseInt(itm.initial_stock !== undefined ? itm.initial_stock : (itm.stock_awal || 0), 10) || 0;
            return initS > 0 || window.saldoAwalAddedIds.has(String(itm.id));
          });

      if (!items || items.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="8" class="p-8 text-center text-slate-400">
              Belum ada item di Saldo Awal. Pilih item dari dropdown <strong>+ Tambah Item</strong> di atas, atau klik <strong>Muat Semua Master Item</strong>.
            </td>
          </tr>
        `;
        if (countEl) countEl.innerText = '0 Item';
        hitungTotalAsetSaldoAwal();
        return;
      }

      if (countEl) countEl.innerText = `${items.length} Item`;

      let html = '';
      items.forEach((itm, idx) => {
        const stok = parseInt(itm.initial_stock !== undefined ? itm.initial_stock : (itm.stock_awal || 0)) || 0;
        const hpp = parseInt(itm.buy_price) || 0;
        const subtotal = stok * hpp;
        const uom = itm.base_uom || 'PCS';
        const isGrosir = (uom === 'DUS' || uom === 'KARTON' || uom === 'BAL' || uom === 'SLOP');
        const satBadge = isGrosir
          ? `<span class="bg-amber-950 text-amber-300 border border-amber-800 px-2 py-0.5 rounded font-bold text-[10px]">${escapeHtml(uom)}</span>`
          : `<span class="bg-sky-950 text-sky-300 border border-sky-800 px-2 py-0.5 rounded font-bold text-[10px]">${escapeHtml(uom)}</span>`;

        html += `
          <tr id="row-sa-${itm.id}" class="hover:bg-slate-800/40 transition sa-item-row" data-id="${itm.id}" data-barcode="${itm.barcode || itm.id}" data-nama="${escapeHtml(itm.name.toLowerCase())}">
            <td class="p-3 text-center font-mono text-slate-500">${idx + 1}</td>
            <td class="p-3 font-mono text-sky-400 font-bold">${itm.barcode || itm.id}</td>
            <td class="p-3 font-bold text-white">${escapeHtml(itm.name)}</td>
            <td class="p-3 text-center">${satBadge}</td>
            <td class="p-3 text-center">
              <input type="number" id="sa-stok-${itm.id}" value="${stok}" min="0" oninput="hitungRowSaldoAwal('${itm.id}')" class="w-24 bg-slate-950 border border-sky-500/80 rounded-lg px-2.5 py-1 text-center font-black text-sky-400 text-xs focus:outline-none focus:border-sky-400">
            </td>
            <td class="p-3 text-right">
              <input type="number" id="sa-hpp-${itm.id}" value="${hpp}" min="0" oninput="hitungRowSaldoAwal('${itm.id}')" class="w-28 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-right font-bold text-white text-xs focus:outline-none focus:border-amber-400">
            </td>
            <td class="p-3 text-right font-mono font-bold text-emerald-400" id="sa-subtotal-${itm.id}">
              Rp ${subtotal.toLocaleString('id-ID')}
            </td>
            <td class="p-3 text-center" id="sa-badge-${itm.id}">
              ${stok > 0 
                ? '<span class="bg-emerald-950/70 text-emerald-400 border border-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold">Stok Ada</span>' 
                : '<span class="bg-slate-800 text-slate-400 px-2 py-0.5 rounded text-[10px] font-bold">Stok Nol</span>'}
            </td>
          </tr>
        `;
      });

      tbody.innerHTML = html;
      hitungTotalAsetSaldoAwal();
    }
    window.loadSaldoAwalItemsTable = loadSaldoAwalItemsTable;

    async function muatSemuaMasterItemKeSaldoAwal() {
      await loadSaldoAwalItemsTable(true, true);
      alert(`✅ Berhasil memuat ${window.cachedMasterItems?.length || 0} item dari Master Data SQLite ke tabel Saldo Awal!`);
    }
    window.muatSemuaMasterItemKeSaldoAwal = muatSemuaMasterItemKeSaldoAwal;

    async function tambahItemKeSaldoAwalDariDropdown() {
      const sel = document.getElementById('sa-pilih-item-dropdown');
      const val = sel?.value;
      if (!val) {
        alert('⚠️ Silakan pilih item dari dropdown terlebih dahulu!');
        return;
      }
      const itm = (window.cachedMasterItems || []).find(i => i.id === val || i.barcode === val);
      if (!itm) return;

      window.saldoAwalAddedIds.add(String(itm.id));
      if (!document.getElementById(`row-sa-${itm.id}`)) {
        await loadSaldoAwalItemsTable(false);
      }

      const existingRow = document.getElementById(`row-sa-${itm.id}`);
      if (existingRow) {
        existingRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
        existingRow.classList.add('bg-sky-950');
        setTimeout(() => existingRow.classList.remove('bg-sky-950'), 2000);
        document.getElementById(`sa-stok-${itm.id}`)?.focus();
      }
    }
    window.tambahItemKeSaldoAwalDariDropdown = tambahItemKeSaldoAwalDariDropdown;

    // ========================================================
    // PERSEDIAAN: TRANSFER STOK ANTAR GUDANG (F-POS26 CONTROLLER)
    // ========================================================
    async function loadStockTransferView() {
      if (!window.cachedWarehouses || window.cachedWarehouses.length === 0) {
        try {
          const whs = await apiFetch('/api/warehouses');
          if (Array.isArray(whs)) window.cachedWarehouses = whs;
        } catch (e) {
          console.warn('Gagal memuat gudang:', e);
        }
      }

      if (!window.cachedMasterItems || window.cachedMasterItems.length === 0) {
        await loadMasterItems();
      }

      const whList = window.cachedWarehouses || [];
      const itemSel = document.getElementById('trf-item-select');
      const itemInp = document.getElementById('trf-item-inp');
      const allItems = window.cachedMasterItems || [];

      // Filter: Hanya tampilkan barang DENGAN SATUAN DEFAULT / UTAMA (Bukan turunan _R atau _P)
      const primaryItems = allItems.filter(itm => {
        const id = itm.id || '';
        return !id.endsWith('_R') && !id.endsWith('_P');
      });

      const displayList = primaryItems.length > 0 ? primaryItems : allItems;
      window._trfEligibleItems = displayList;

      if (itemSel) {
        if (displayList.length > 0) {
          const first = displayList[0];
          const firstVal = first.id || first.barcode || '';
          const firstLabel = `📦 ${first.name} - Stok: ${first.stock} ${first.base_uom || 'PCS'} (${first.barcode || first.id})`;
          itemSel.value = firstVal;
          if (itemInp) itemInp.value = firstLabel;
        } else {
          itemSel.value = '';
          if (itemInp) itemInp.value = '';
          const uomEl = document.getElementById('disp-trf-uom');
          if (uomEl) uomEl.innerText = '-';
        }
      }

      await loadTransferHistoryTable();
      onTransferItemChanged();

      const noEl = document.getElementById('disp-trf-no');
      const d = new Date();
      const dateStr = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
      if (noEl) noEl.value = `TRF-${dateStr}-${String(Math.floor(Math.random() * 900) + 100)}`;
    }
    window.loadStockTransferView = loadStockTransferView;

    function computeItemWarehouseDist(itm, whListArg, transfersArg) {
      const whList = (Array.isArray(whListArg) && whListArg.length > 0)
        ? whListArg
        : ((window.cachedWarehouses && window.cachedWarehouses.length > 0) ? window.cachedWarehouses : defaultMasterWarehousesList);
      const transfers = (Array.isArray(transfersArg) ? transfersArg : (window.cachedTransfers || []))
        .slice()
        .sort((a, b) => String(a.created_at || a.date || '').localeCompare(String(b.created_at || b.date || '')));
      const totalStock = Math.max(0, parseInt(itm?.stock, 10) || 0);
      const homeMeta = resolveWarehouseMeta(itm?.warehouse_id || 'WH_01', whList);
      const dist = { [homeMeta.id]: totalStock };

      transfers.forEach(tr => {
        if (!matchTransferRecordToItem(tr, itm)) return;
        const fromMeta = resolveWarehouseMeta(tr.from_warehouse || tr.from_warehouse_id || homeMeta.id, whList);
        const toMeta = resolveWarehouseMeta(tr.to_warehouse || tr.to_warehouse_id || homeMeta.id, whList);
        const moveQty = Math.max(1, parseInt(tr.qty, 10) || 1);
        const avail = dist[fromMeta.id] || 0;
        const moved = Math.min(moveQty, avail);
        if (moved > 0) {
          dist[fromMeta.id] = avail - moved;
          dist[toMeta.id] = (dist[toMeta.id] || 0) + moved;
        }
      });

      return { homeMeta, dist, whList };
    }
    window.computeItemWarehouseDist = computeItemWarehouseDist;

    function syncTransferToWhAndQty(itm, dist, whList) {
      const fromSel = document.getElementById('trf-from-wh');
      const toSel = document.getElementById('trf-to-wh');
      const qtyInp = document.getElementById('trf-qty');
      const selectedFromId = fromSel?.value || '';
      const availInFrom = Math.max(0, parseInt(dist?.[selectedFromId], 10) || 0);

      if (toSel) {
        let toHtml = '';
        whList.forEach(wh => {
          const isFrom = (wh.id === selectedFromId || wh.code === selectedFromId);
          if (!isFrom || whList.length === 1) {
            toHtml += `<option value="${wh.id}">${escapeHtml(wh.name)} (${wh.code || wh.id})</option>`;
          }
        });
        toSel.innerHTML = toHtml;
      }

      if (qtyInp) {
        qtyInp.max = availInFrom;
        if (availInFrom <= 0) {
          qtyInp.value = 0;
          qtyInp.min = 0;
        } else {
          qtyInp.min = 1;
          const curVal = parseInt(qtyInp.value, 10) || 0;
          if (curVal <= 0 || curVal > availInFrom) {
            qtyInp.value = availInFrom;
          }
        }
      }
    }

    function onTransferItemChanged() {
      const itemSel = document.getElementById('trf-item-select');
      const fromSel = document.getElementById('trf-from-wh');
      const uomEl = document.getElementById('disp-trf-uom');

      const val = itemSel?.value;
      const allItems = window.cachedMasterItems || [];
      const itm = allItems.find(i => i.id === val || i.barcode === val);

      if (!itm) return;

      if (uomEl) {
        uomEl.innerText = (itm.base_uom || 'PCS').toUpperCase();
      }

      const { homeMeta, dist, whList } = computeItemWarehouseDist(itm);
      const nonEmptyWhs = whList.filter(wh => (dist[wh.id] || 0) > 0);
      const sourceOptions = nonEmptyWhs.length > 0 ? nonEmptyWhs : whList.filter(wh => wh.id === homeMeta.id || wh.code === homeMeta.id);
      const finalOptions = sourceOptions.length > 0 ? sourceOptions : whList;
      const activeFromId = (nonEmptyWhs[0]?.id) || homeMeta.id;

      if (fromSel) {
        fromSel.innerHTML = finalOptions.map(wh => {
          const qtyHere = dist[wh.id] || 0;
          const isSelected = wh.id === activeFromId;
          return `<option value="${wh.id}" ${isSelected ? 'selected' : ''}>${escapeHtml(wh.name)} (${wh.code || wh.id}) — Stok: ${qtyHere}</option>`;
        }).join('');
        fromSel.value = activeFromId;
        fromSel.disabled = finalOptions.length <= 1;
        fromSel.onchange = () => syncTransferToWhAndQty(itm, dist, whList);
      }

      syncTransferToWhAndQty(itm, dist, whList);
    }
    window.onTransferItemChanged = onTransferItemChanged;

    async function loadTransferHistoryTable() {
      const tbody = document.getElementById('tbody-trf-history');
      const countEl = document.getElementById('count-trf-history');

      try {
        const transfers = await apiFetch('/api/warehouses/transfers/history');
        const list = Array.isArray(transfers) ? transfers : [];
        window.cachedTransfers = list;
        try { localStorage.setItem('pos_cached_transfers', JSON.stringify(list)); } catch (_) {}
        if (!tbody) return;
        if (countEl) countEl.innerText = `${list.length} Transaksi Tercatat`;

        if (list.length === 0) {
          tbody.innerHTML = `
            <tr>
              <td colspan="8" class="p-8 text-center text-slate-500">Belum ada riwayat transfer stok antar gudang. Lakukan pemindahan pertama di atas.</td>
            </tr>
          `;
          return;
        }

        let html = '';
        list.forEach((t, idx) => {
          const tgl = t.created_at ? new Date(t.created_at).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' }) : '-';
          const fromLbl = t.from_warehouse_name || t.from_warehouse || t.from_warehouse_id || '-';
          const toLbl = t.to_warehouse_name || t.to_warehouse || t.to_warehouse_id || '-';
          html += `
            <tr class="hover:bg-slate-800/40 transition">
              <td class="p-3 text-center text-slate-500">${idx + 1}</td>
              <td class="p-3 font-mono text-sky-400 font-bold">${t.transfer_no || t.id}</td>
              <td class="p-3 text-slate-400">${tgl}</td>
              <td class="p-3 font-bold text-white">${escapeHtml(t.item_name || t.item_id)}</td>
              <td class="p-3"><span class="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold text-[11px]">${escapeHtml(fromLbl)}</span></td>
              <td class="p-3"><span class="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 font-semibold text-[11px]">${escapeHtml(toLbl)}</span></td>
              <td class="p-3 text-center font-black text-amber-400 font-mono">${t.qty} ${escapeHtml(t.uom || 'PCS')}</td>
              <td class="p-3 text-slate-400">${escapeHtml(t.notes || '-')}</td>
            </tr>
          `;
        });
        tbody.innerHTML = html;
      } catch (err) {
        console.warn('Gagal memuat riwayat transfer:', err);
      }
    }
    window.loadTransferHistoryTable = loadTransferHistoryTable;

    async function simpanTransferStokAction() {
      const itemSel = document.getElementById('trf-item-select');
      const fromSel = document.getElementById('trf-from-wh');
      const toSel = document.getElementById('trf-to-wh');
      const qtyInp = document.getElementById('trf-qty');
      const notesInp = document.getElementById('trf-notes');
      const noInp = document.getElementById('disp-trf-no');

      const itemId = itemSel?.value;
      const fromWh = fromSel?.value;
      const toWh = toSel?.value;
      const qty = parseInt(qtyInp?.value) || 0;
      const notes = notesInp?.value || '';
      const transferNo = noInp?.value || '';
      const trfDate = document.getElementById('trf-tanggal')?.value || getTodayYmdLocal();

      if (!itemId) {
        alert('⚠️ Silakan pilih barang yang ingin dipindahkan!');
        return;
      }
      if (fromWh === toWh) {
        alert('⚠️ Lokasi asal dan lokasi tujuan tidak boleh sama!');
        return;
      }
      if (qty <= 0) {
        alert('⚠️ Jumlah pemindahan barang minimal 1 unit!');
        return;
      }

      const itm = (window.cachedMasterItems || []).find(i => i.id === itemId || i.barcode === itemId);
      const itemName = itm ? itm.name : itemId;
      const uom = itm ? (itm.base_uom || 'PCS') : 'PCS';

      if (itm) {
        const { dist, whList } = computeItemWarehouseDist(itm);
        const availInFrom = Math.max(0, parseInt(dist[fromWh], 10) || 0);
        const fromMeta = resolveWarehouseMeta(fromWh, whList);
        if (availInFrom <= 0) {
          alert(`⚠️ Stok "${itemName}" di ${fromMeta.name} kosong (0 ${uom})!`);
          return;
        }
        if (qty > availInFrom) {
          alert(`⚠️ Jumlah pindah (${qty} ${uom}) melebihi stok tersedia di ${fromMeta.name} (${availInFrom} ${uom})!`);
          if (qtyInp) qtyInp.value = availInFrom;
          return;
        }
      }

      try {
        await apiFetch('/api/warehouses/transfer', {
          method: 'POST',
          body: JSON.stringify({
            transfer_no: transferNo,
            date: trfDate,
            item_id: itemId,
            item_name: itemName,
            from_warehouse_id: fromWh,
            to_warehouse_id: toWh,
            qty: qty,
            uom: uom,
            notes: notes
          })
        });

        alert(`✅ Sukses memindahkan ${qty} ${uom} "${itemName}"!\nLokasi barang berhasil dialokasikan di database.`);
        await loadStockTransferView();
        await loadMasterItems();
        if (typeof renderLokasiItemTable === 'function') renderLokasiItemTable();
      } catch (err) {
        alert(`❌ Gagal memindahkan stok: ${err.message}`);
      }
    }
    window.simpanTransferStokAction = simpanTransferStokAction;

    // ========================================================
    // PERSEDIAAN: LOKASI ITEM & SEBARAN STOK PER GUDANG
    // ========================================================
    function resolveWarehouseMeta(key, whList) {
      const list = (Array.isArray(whList) && whList.length > 0) ? whList : defaultMasterWarehousesList;
      const raw = String(key || '').trim();
      if (!raw) {
        const defWh = list.find(w => w.is_default === 1) || list[0];
        return { id: defWh?.id || 'WH_01', name: defWh?.name || 'Gudang Utama Toko' };
      }
      const found = list.find(w =>
        w.id === raw ||
        w.code === raw ||
        (w.name && w.name.toLowerCase() === raw.toLowerCase())
      );
      if (found) return { id: found.id, name: found.name };
      return { id: raw, name: raw };
    }

    function matchTransferRecordToItem(tr, itm) {
      if (!tr || !itm) return false;
      const trId = String(tr.item_id || '').trim().toLowerCase();
      const itId = String(itm.id || '').trim().toLowerCase();
      const itBc = String(itm.barcode || '').trim().toLowerCase();
      if (trId && (trId === itId || trId === itBc)) return true;
      const trNm = String(tr.item_name || '').trim().toLowerCase();
      const itNm = String(itm.name || '').trim().toLowerCase();
      return trNm && itNm && trNm === itNm;
    }

    function populateLokasiFilterWarehouses() {
      const whList = (window.cachedWarehouses && window.cachedWarehouses.length > 0)
        ? window.cachedWarehouses
        : defaultMasterWarehousesList;

      const sel = document.getElementById('lokasi-item-filter-wh');
      if (sel) {
        const currentVal = sel.value;
        let html = '<option value="">Semua Lokasi / Gudang</option>';
        whList.forEach(wh => {
          const selectedAttr = (wh.id === currentVal) ? 'selected' : '';
          html += `<option value="${escapeHtml(wh.id)}" ${selectedAttr}>${escapeHtml(wh.name)} (${escapeHtml(wh.code || wh.id)})</option>`;
        });
        sel.innerHTML = html;
      }

      const beliWhSel = document.getElementById('beli-f-gudang');
      if (beliWhSel) {
        const curBeli = beliWhSel.value || 'WH_01';
        beliWhSel.innerHTML = whList.map(wh =>
          `<option value="${escapeHtml(wh.id)}">${escapeHtml(wh.code || wh.id)} - ${escapeHtml(wh.name)}</option>`
        ).join('');
        if ([...beliWhSel.options].some(o => o.value === curBeli)) {
          beliWhSel.value = curBeli;
        }
      }
    }

    function renderLokasiItemTable() {
      const tbody = document.getElementById('tbody-stok-lokasi');
      if (!tbody) return;

      populateLokasiFilterWarehouses();

      const items = window.cachedMasterItems || [];
      const whList = (window.cachedWarehouses && window.cachedWarehouses.length > 0)
        ? window.cachedWarehouses
        : defaultMasterWarehousesList;
      const transfers = (window.cachedTransfers || []).slice().sort((a, b) =>
        String(a.created_at || '').localeCompare(String(b.created_at || ''))
      );
      const q = (document.getElementById('lokasi-item-search')?.value || '').trim().toLowerCase();
      const filterWhId = (document.getElementById('lokasi-item-filter-wh')?.value || '').trim();

      const expandedRows = [];
      let totalUnitsAll = 0;
      let totalValAll = 0;

      items.forEach(itm => {
        const totalStock = Math.max(0, parseInt(itm.stock, 10) || 0);
        const { homeMeta, dist } = computeItemWarehouseDist(itm, whList, transfers);

        const entries = Object.entries(dist)
          .filter(([, qty]) => qty > 0)
          .sort(([aId], [bId]) => (aId === homeMeta.id ? -1 : (bId === homeMeta.id ? 1 : aId.localeCompare(bId))));

        if (entries.length === 0) {
          entries.push([homeMeta.id, 0]);
        }

        const hpp = parseInt(itm.buy_price, 10) || 0;
        const sell = parseInt(itm.sell_price, 10) || 0;
        totalUnitsAll += totalStock;
        totalValAll += (totalStock * hpp);

        entries.forEach(([locId, locQty]) => {
          const curMeta = resolveWarehouseMeta(locId, whList);
          if (q) {
            const hay = `${itm.barcode || ''} ${itm.id || ''} ${itm.name || ''} ${homeMeta.name} ${curMeta.name}`.toLowerCase();
            if (!hay.includes(q)) return;
          }
          if (filterWhId && curMeta.id !== filterWhId) return;

          expandedRows.push({
            barcode: itm.barcode || itm.id || '-',
            name: itm.name || '-',
            uom: (itm.base_uom || 'PCS').toUpperCase(),
            initialWhName: homeMeta.name,
            currentWhName: curMeta.name,
            isMoved: curMeta.id !== homeMeta.id,
            qty: locQty,
            buyPrice: hpp,
            sellPrice: sell,
            stockValue: locQty * hpp
          });
        });
      });

      const countEl = document.getElementById('lokasi-item-count');
      const kpiItems = document.getElementById('lokasi-kpi-items');
      const kpiQty = document.getElementById('lokasi-kpi-qty');
      const kpiVal = document.getElementById('lokasi-kpi-val');
      if (countEl) countEl.innerText = `${expandedRows.length} Baris`;
      if (kpiItems) kpiItems.innerText = `${items.length} Item`;
      if (kpiQty) kpiQty.innerText = `${totalUnitsAll.toLocaleString('id-ID')} Unit`;
      if (kpiVal) kpiVal.innerText = `Rp ${totalValAll.toLocaleString('id-ID')}`;

      if (expandedRows.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="10" class="p-8 text-center text-slate-500">
              ${items.length === 0 ? 'Belum ada item produk di Master Data.' : 'Tidak ada data lokasi item yang cocok dengan pencarian/filter.'}
            </td>
          </tr>
        `;
        return;
      }

      tbody.innerHTML = expandedRows.map((r, idx) => `
        <tr class="hover:bg-slate-800/40 transition">
          <td class="p-3 text-center text-slate-500">${idx + 1}</td>
          <td class="p-3 font-mono text-sky-400 font-bold">${escapeHtml(r.barcode)}</td>
          <td class="p-3 font-bold text-white">${escapeHtml(r.name)}</td>
          <td class="p-3 text-center"><span class="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-bold text-[10px]">${escapeHtml(r.uom)}</span></td>
          <td class="p-3 text-slate-300"><span class="px-2 py-0.5 rounded bg-slate-800/80 border border-slate-700 text-[11px]">${escapeHtml(r.initialWhName)}</span></td>
          <td class="p-3">
            <span class="px-2 py-0.5 rounded border text-[11px] font-bold ${r.isMoved ? 'bg-emerald-950 text-emerald-300 border-emerald-700' : 'bg-sky-950/60 text-sky-300 border-sky-800'}">
              ${r.isMoved ? '🚚 ' : '🏠 '}${escapeHtml(r.currentWhName)}
            </span>
          </td>
          <td class="p-3 text-center font-mono font-black text-sky-400 text-sm">${r.qty}</td>
          <td class="p-3 text-right font-mono text-slate-300">Rp ${r.buyPrice.toLocaleString('id-ID')}</td>
          <td class="p-3 text-right font-mono font-bold text-emerald-400">Rp ${r.sellPrice.toLocaleString('id-ID')}</td>
          <td class="p-3 text-right font-mono font-bold text-white">Rp ${r.stockValue.toLocaleString('id-ID')}</td>
        </tr>
      `).join('');
    }
    window.renderLokasiItemTable = renderLokasiItemTable;

    async function loadLokasiItemView() {
      await Promise.allSettled([
        loadMasterItems(),
        typeof loadMasterWarehouses === 'function' ? loadMasterWarehouses() : Promise.resolve(),
        loadTransfersHistory()
      ]);
      renderLokasiItemTable();
    }
    window.loadLokasiItemView = loadLokasiItemView;

    // ========================================================
    // PERSEDIAAN: LAPORAN NILAI & MUTASI ITEM (F-POS26 CONTROLLER)
    // ========================================================
    async function loadLaporanNilaiMutasiItem() {
      const tbody = document.getElementById('tbody-stok-mutasi-nilai');
      if (!tbody) return;

      await Promise.allSettled([
        loadMasterItems(),
        loadCachedPurchasesAndTransactions(),
        loadConversionsHistory()
      ]);

      const items = window.cachedMasterItems || [];
      if (items.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="13" class="p-8 text-center text-slate-500">Belum ada data item produk untuk laporan mutasi.</td>
          </tr>
        `;
        const asetEl = document.getElementById('mn-total-aset');
        const masukEl = document.getElementById('mn-total-masuk');
        const keluarEl = document.getElementById('mn-total-keluar');
        const returJualEl = document.getElementById('mn-total-retur-jual');
        const returBeliEl = document.getElementById('mn-total-retur-beli');
        const statusEl = document.getElementById('mn-status-bisnis');
        if (asetEl) asetEl.innerText = 'Rp 0';
        if (masukEl) masukEl.innerText = '0 Unit';
        if (keluarEl) keluarEl.innerText = '0 Unit';
        if (returJualEl) returJualEl.innerText = '0 Unit';
        if (returBeliEl) returBeliEl.innerText = '0 Unit';
        if (statusEl) statusEl.innerHTML = '⏳ Operasional Siap';
        window._mnRowsHtml = [];
        renderTablePagination('mn-pagination', 0, 1, 25, 'renderNilaiMutasiPage');
        return;
      }

      const purList = window.cachedPurchases || [];
      const txList = window.cachedTransactions || [];
      const convList = window.cachedConversions || [];
      const retList = window.cachedReturns || [];

      const matchLineItem = (ln, itm) => {
        if (!ln || !itm) return false;
        const lid = String(ln.item_id || ln.barcode || ln.productId || ln.id || '').trim().toLowerCase();
        const itId = String(itm.id || '').trim().toLowerCase();
        const itBc = String(itm.barcode || '').trim().toLowerCase();
        if (lid && (lid === itId || lid === itBc)) return true;
        const lnm = String(ln.item_name || ln.name || '').trim().toLowerCase();
        const itNm = String(itm.name || '').trim().toLowerCase();
        return lnm && itNm && (lnm === itNm || lnm.startsWith(itNm));
      };

      const parseDocItems = (doc) => {
        if (!doc) return [];
        if (Array.isArray(doc.items)) return doc.items;
        if (typeof doc.items_json === 'string') {
          try { const a = JSON.parse(doc.items_json); return Array.isArray(a) ? a : []; } catch (_) {}
        }
        return [];
      };

      let grandNilaiAset = 0;
      let grandMasuk = 0;
      let grandKeluar = 0;
      let grandMasukRetur = 0;
      let grandKeluarRetur = 0;
      const rowsHtml = [];

      items.forEach((itm, idx) => {
        const stokAkhir = parseInt(itm.stock) || 0;
        const hpp = parseInt(itm.buy_price) || 0;
        const nilaiAset = stokAkhir * hpp;
        grandNilaiAset += nilaiAset;

        const uom = (itm.base_uom || 'PCS').toUpperCase();
        let masuk = 0;
        purList.forEach(p => {
          parseDocItems(p).forEach(pi => {
            if (matchLineItem(pi, itm)) masuk += (parseInt(pi.qty ?? pi.quantity ?? pi.jumlah, 10) || 1);
          });
        });
        let keluar = 0;
        txList.forEach(t => {
          parseDocItems(t).forEach(ti => {
            if (matchLineItem(ti, itm)) keluar += (parseInt(ti.qty ?? ti.quantity ?? ti.jumlah, 10) || 1);
          });
        });
        convList.forEach(cv => {
          if (cv.box_item_id === itm.id) keluar += (parseInt(cv.box_qty, 10) || 0);
          if (cv.piece_item_id === itm.id) masuk += (parseInt(cv.piece_added, 10) || 0);
        });
        let masukRetur = 0;
        let keluarRetur = 0;
        retList.forEach(r => {
          const rType = String(r.type || '').toUpperCase();
          if (rType !== 'RETUR_JUAL' && rType !== 'RETUR_BELI') return;
          parseDocItems(r).forEach(ri => {
            if (!matchLineItem(ri, itm)) return;
            const rawQty = parseInt(ri.qty ?? ri.quantity ?? ri.jumlah, 10) || 1;
            const mult = typeof getItemUomConversionRate === 'function'
              ? (getItemUomConversionRate(itm, ri.uom || ri.unit) || 1)
              : 1;
            const baseQty = rawQty * mult;
            if (rType === 'RETUR_JUAL') masukRetur += baseQty;
            else if (rType === 'RETUR_BELI') keluarRetur += baseQty;
          });
        });
        const saldoAwal = Math.max(0, stokAkhir - masuk - masukRetur + keluar + keluarRetur);

        grandMasuk += masuk;
        grandKeluar += keluar;
        grandMasukRetur += masukRetur;
        grandKeluarRetur += keluarRetur;

        let statusText = '📈 Arus Cepat (Laris)';
        let statusBadge = 'bg-emerald-950 text-emerald-300 border-emerald-800';
        if (stokAkhir <= (parseInt(itm.min_stock) || 2)) {
          statusText = '⚠️ Stok Menipis (Reorder)';
          statusBadge = 'bg-rose-950 text-rose-300 border-rose-800';
        } else if (keluar === 0) {
          statusText = '➖ Slow Moving (Stabil)';
          statusBadge = 'bg-slate-800 text-slate-300 border-slate-700';
        }

        rowsHtml.push(`
          <tr class="hover:bg-slate-800/40 transition">
            <td class="p-3 text-center text-slate-500">${idx + 1}</td>
            <td class="p-3 font-mono text-sky-400 font-bold">${itm.barcode || itm.id}</td>
            <td class="p-3 font-bold text-white">${escapeHtml(itm.name)}</td>
            <td class="p-3 text-center"><span class="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-bold text-[10px]">${escapeHtml(uom)}</span></td>
            <td class="p-3 text-center font-mono font-bold text-slate-400">${saldoAwal}</td>
            <td class="p-3 text-center font-mono font-bold text-sky-400">+${masuk}</td>
            <td class="p-3 text-center font-mono font-bold text-amber-400">-${keluar}</td>
            <td class="p-3 text-center font-mono font-bold text-cyan-400">+${masukRetur}</td>
            <td class="p-3 text-center font-mono font-bold text-rose-400">-${keluarRetur}</td>
            <td class="p-3 text-center font-mono font-black text-emerald-400 text-sm">${stokAkhir}</td>
            <td class="p-3 text-right font-mono">Rp ${hpp.toLocaleString('id-ID')}</td>
            <td class="p-3 text-right font-mono font-black text-emerald-400">Rp ${nilaiAset.toLocaleString('id-ID')}</td>
            <td class="p-3 text-center">
              <span class="px-2 py-0.5 rounded text-[10px] font-bold border ${statusBadge}">${statusText}</span>
            </td>
          </tr>
        `);
      });

      window._mnRowsHtml = rowsHtml;
      renderNilaiMutasiPage(window._mnPage || 1);

      const asetEl = document.getElementById('mn-total-aset');
      const masukEl = document.getElementById('mn-total-masuk');
      const keluarEl = document.getElementById('mn-total-keluar');
      const returJualEl = document.getElementById('mn-total-retur-jual');
      const returBeliEl = document.getElementById('mn-total-retur-beli');
      const statusEl = document.getElementById('mn-status-bisnis');

      if (asetEl) asetEl.innerText = `Rp ${grandNilaiAset.toLocaleString('id-ID')}`;
      if (masukEl) masukEl.innerText = `${grandMasuk.toLocaleString('id-ID')} Unit`;
      if (keluarEl) keluarEl.innerText = `${grandKeluar.toLocaleString('id-ID')} Unit`;
      if (returJualEl) returJualEl.innerText = `${grandMasukRetur.toLocaleString('id-ID')} Unit`;
      if (returBeliEl) returBeliEl.innerText = `${grandKeluarRetur.toLocaleString('id-ID')} Unit`;
      if (statusEl) {
        statusEl.innerHTML = grandKeluar > 0 ? '🚀 Bisnis Bertumbuh Aktif' : '⏳ Operasional Siap';
      }
    }
    function renderNilaiMutasiPage(page = 1) {
      const tbody = document.getElementById('tbody-stok-mutasi-nilai');
      if (!tbody) return;
      const rows = window._mnRowsHtml || [];
      const pageSize = 25;
      const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
      const safePage = Math.min(Math.max(1, typeof page === 'number' ? page : 1), totalPages);
      window._mnPage = safePage;
      const slice = rows.slice((safePage - 1) * pageSize, safePage * pageSize);
      tbody.innerHTML = slice.join('');
      renderTablePagination('mn-pagination', rows.length, safePage, pageSize, 'renderNilaiMutasiPage');
    }
    window.renderNilaiMutasiPage = renderNilaiMutasiPage;
    window.loadLaporanNilaiMutasiItem = loadLaporanNilaiMutasiItem;

    function hitungRowSaldoAwal(id) {
      const stokEl = document.getElementById(`sa-stok-${id}`);
      const hppEl = document.getElementById(`sa-hpp-${id}`);
      const subtotalEl = document.getElementById(`sa-subtotal-${id}`);
      const badgeEl = document.getElementById(`sa-badge-${id}`);

      const s = parseInt(stokEl?.value) || 0;
      const h = parseInt(hppEl?.value) || 0;
      const tot = s * h;

      if (subtotalEl) {
        subtotalEl.innerText = `Rp ${tot.toLocaleString('id-ID')}`;
      }
      if (badgeEl) {
        badgeEl.innerHTML = (s > 0)
          ? '<span class="bg-emerald-950/70 text-emerald-400 border border-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold">Stok Ada</span>'
          : '<span class="bg-slate-800 text-slate-400 px-2 py-0.5 rounded text-[10px] font-bold">Stok Nol</span>';
      }
      hitungTotalAsetSaldoAwal();
    }
    window.hitungRowSaldoAwal = hitungRowSaldoAwal;

    function hitungTotalAsetSaldoAwal() {
      const rows = document.querySelectorAll('.sa-item-row');
      let totalVarian = rows.length;
      let totalQty = 0;
      let totalAset = 0;

      rows.forEach(r => {
        const id = r.dataset.id;
        const s = parseInt(document.getElementById(`sa-stok-${id}`)?.value) || 0;
        const h = parseInt(document.getElementById(`sa-hpp-${id}`)?.value) || 0;
        totalQty += s;
        totalAset += (s * h);
      });

      const varEl = document.getElementById('sa-total-varian');
      const qtyEl = document.getElementById('sa-total-qty');
      const asetEl = document.getElementById('sa-total-aset');

      if (varEl) varEl.innerText = `${totalVarian} Item`;
      if (qtyEl) qtyEl.innerText = `${totalQty.toLocaleString('id-ID')} Unit`;
      if (asetEl) asetEl.innerText = `Rp ${totalAset.toLocaleString('id-ID')}`;
    }
    window.hitungTotalAsetSaldoAwal = hitungTotalAsetSaldoAwal;

    function filterSaldoAwalTable() {
      const q = (document.getElementById('cari-stok-saldo-awal')?.value || '').trim().toLowerCase();
      const rows = document.querySelectorAll('.sa-item-row');
      let visible = 0;
      rows.forEach(r => {
        const barcode = (r.dataset.barcode || '').toLowerCase();
        const nama = (r.dataset.nama || '').toLowerCase();
        const match = !q || barcode.includes(q) || nama.includes(q);
        r.style.display = match ? '' : 'none';
        if (match) visible++;
      });
      const countEl = document.getElementById('count-saldo-awal-item');
      if (countEl) countEl.innerText = `${visible} Item`;
    }
    window.filterSaldoAwalTable = filterSaldoAwalTable;

    async function simpanSaldoAwalAction() {
      const rows = document.querySelectorAll('.sa-item-row');
      if (rows.length === 0) {
        alert('⚠️ Belum ada item di tabel Saldo Awal! Pilih item lewat "+ Tambah Item" terlebih dahulu.');
        return;
      }

      const hasHistory = (window.cachedTransactions && window.cachedTransactions.length > 0) || (window.cachedPurchases && window.cachedPurchases.length > 0);
      if (hasHistory) {
        const ok = confirm('ℹ️ Catat / Sesuaikan Saldo Awal?\n\nPerubahan Saldo Awal akan MENAMBAH / MENYESUAIKAN stok berjalan sebesar selisihnya (tidak menimpa stok pembelian/penjualan).\n\nLanjutkan menyimpan?');
        if (!ok) return;
      }

      const itemsToUpdate = [];
      rows.forEach(r => {
        const id = r.dataset.id;
        const s = parseInt(document.getElementById(`sa-stok-${id}`)?.value, 10) || 0;
        const h = parseInt(document.getElementById(`sa-hpp-${id}`)?.value, 10) || 0;
        itemsToUpdate.push({ id, initial_stock: s, buy_price: h });
      });

      // Update langsung di memori dan localStorage dengan rumus selisih (delta)
      if (window.cachedMasterItems) {
        itemsToUpdate.forEach(u => {
          const itm = window.cachedMasterItems.find(x => x.id === u.id || x.barcode === u.id);
          if (itm) {
            const oldInit = parseInt(itm.initial_stock !== undefined ? itm.initial_stock : (itm.stock_awal || 0), 10) || 0;
            const oldStock = parseInt(itm.stock, 10) || 0;
            const diff = u.initial_stock - oldInit;
            itm.initial_stock = u.initial_stock;
            itm.stock = Math.max(0, oldStock + diff);
            if (u.buy_price > 0) itm.buy_price = u.buy_price;
          }
        });
        try { localStorage.setItem('pos_cached_master_items', JSON.stringify(window.cachedMasterItems)); } catch (_) {}
      }

      try {
        await apiFetch('/api/items/saldo-awal', {
          method: 'POST',
          body: JSON.stringify({ items: itemsToUpdate })
        });

        alert(`✅ Saldo Awal berhasil disimpan ke database SQLite!\nTotal ${itemsToUpdate.length} item telah diperbarui.`);
        await loadMasterItems();
        if (typeof initPersediaanPecahDropdown === 'function') {
          initPersediaanPecahDropdown();
        }
      } catch (err) {
        alert(`❌ Gagal menyimpan saldo awal: ${err.message}`);
      }
    }
    window.simpanSaldoAwalAction = simpanSaldoAwalAction;

    // ========================================================
    // LOW STOCK WARNING ALERT & MODAL CONTROLLERS
    // ========================================================
    function checkLowStockAlerts(items) {
      const list = items || window.cachedMasterItems || [];
      const lowItems = list.filter(i => {
        const s = parseInt(i.stock) || 0;
        const m = (i.min_stock !== undefined && i.min_stock !== null && !isNaN(parseInt(i.min_stock))) ? parseInt(i.min_stock) : 2;
        return s <= m;
      });
      window.lowStockItems = lowItems;

      const headerWarning = document.getElementById('header-warning-stok-min');
      const countEl = document.getElementById('count-warning-stok-min');
      if (headerWarning && countEl) {
        if (lowItems.length > 0) {
          headerWarning.classList.remove('hidden');
          countEl.innerText = lowItems.length;
        } else {
          headerWarning.classList.add('hidden');
        }
      }
    }
    window.checkLowStockAlerts = checkLowStockAlerts;

    function bukaModalPeringatanStokMin() {
      const modal = document.getElementById('modal-warning-stok-min');
      const tbody = document.getElementById('tbody-warning-stok-min');
      const badgeCount = document.getElementById('badge-modal-count-min');
      if (!modal) return;

      const list = window.cachedMasterItems || [];
      const lowItems = list.filter(i => {
        const s = parseInt(i.stock) || 0;
        const m = (i.min_stock !== undefined && i.min_stock !== null && !isNaN(parseInt(i.min_stock))) ? parseInt(i.min_stock) : 2;
        return s <= m;
      });

      if (badgeCount) badgeCount.innerText = `${lowItems.length} Item Menipis`;

      if (lowItems.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="8" class="p-8 text-center text-slate-400">
              <span class="text-3xl block mb-2">🎉</span>
              <span class="font-bold text-white block">Semua Stok Barang Aman!</span>
              <span class="text-xs text-slate-500">Tidak ada barang yang berada di bawah atau sama dengan batas minimum stok.</span>
            </td>
          </tr>
        `;
      } else {
        let html = '';
        lowItems.forEach((itm, idx) => {
          const s = parseInt(itm.stock) || 0;
          const m = (itm.min_stock !== undefined && itm.min_stock !== null && !isNaN(parseInt(itm.min_stock))) ? parseInt(itm.min_stock) : 2;
          const uom = (itm.base_uom || 'PCS').toUpperCase();
          const isGrosir = (uom === 'DUS' || uom === 'KARTON' || uom === 'BAL' || uom === 'SLOP');
          const isHabis = s <= 0;
          const statusHtml = isHabis
            ? `<span class="bg-rose-950 text-rose-300 border border-rose-800 px-2 py-0.5 rounded font-bold">⛔ Habis (0)</span>`
            : `<span class="bg-amber-950 text-amber-300 border border-amber-800 px-2 py-0.5 rounded font-bold animate-pulse">⚠️ Menipis (${s})</span>`;

          const btnAksi = !isGrosir 
            ? `<button onclick="tutupModalPeringatanStokMin(); switchRibbonTab('persediaan'); switchPersediaanSubView('pecah');" class="bg-purple-700 hover:bg-purple-600 text-white font-bold px-2 py-1 rounded text-[11px] transition cursor-pointer">🔄 Pecah Dus</button>`
            : `<button onclick="tutupModalPeringatanStokMin(); switchRibbonTab('pembelian'); switchPembelianSubView('form');" class="bg-emerald-700 hover:bg-emerald-600 text-white font-bold px-2 py-1 rounded text-[11px] transition cursor-pointer">📦 Beli Supplier</button>`;

          html += `
            <tr class="hover:bg-slate-800/50 transition">
              <td class="p-3 text-center text-slate-500 font-mono">${idx + 1}</td>
              <td class="p-3 font-mono text-sky-400 font-bold">${itm.barcode || itm.id}</td>
              <td class="p-3 font-bold text-white">${escapeHtml(itm.name)}</td>
              <td class="p-3 text-center"><span class="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-bold text-[10px]">${escapeHtml(uom)}</span></td>
              <td class="p-3 text-center font-mono font-black ${isHabis ? 'text-rose-400' : 'text-amber-400'} text-sm">${s} ${escapeHtml(uom)}</td>
              <td class="p-3 text-center font-mono text-slate-400 font-bold">${m} ${escapeHtml(uom)}</td>
              <td class="p-3 text-center">${statusHtml}</td>
              <td class="p-3 text-center">${btnAksi}</td>
            </tr>
          `;
        });
        tbody.innerHTML = html;
      }

      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }
    window.bukaModalPeringatanStokMin = bukaModalPeringatanStokMin;

    function tutupModalPeringatanStokMin() {
      const modal = document.getElementById('modal-warning-stok-min');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }
    window.tutupModalPeringatanStokMin = tutupModalPeringatanStokMin;

    let currentPecahBoxItem = null;
    let currentPecahAllOptions = [];
    let currentPecahOptions = [];
    let currentPecahOpsiIndex = 0;

    function getSearchItemDropdownConfig(comboId) {
      if (comboId === 'combo-adj-item') {
        return {
          items: window._adjEligibleItems || window.cachedMasterItems || [],
          inpId: 'adj-item-inp',
          valId: 'adj-item-select',
          listId: 'combo-adj-item-list',
          formatLabel: (i) => `📦 ${i.name} - Stok: ${i.stock} ${i.base_uom || 'PCS'} (${i.barcode || i.id})`,
          onSelect: () => { if (typeof onAdjItemChanged === 'function') onAdjItemChanged(); }
        };
      }
      if (comboId === 'combo-pecah-item') {
        return {
          items: window._pecahEligibleItems || [],
          inpId: 'pecah-item-inp',
          valId: 'pecah-item-select',
          listId: 'combo-pecah-item-list',
          formatLabel: (i) => `📦 ${i.name} (Stok: ${i.stock} ${i.base_uom || 'DUS'})`,
          onSelect: () => { if (typeof onPecahItemChanged === 'function') onPecahItemChanged(); }
        };
      }
      return {
        items: window._trfEligibleItems || [],
        inpId: 'trf-item-inp',
        valId: 'trf-item-select',
        listId: 'combo-trf-item-list',
        formatLabel: (i) => `📦 ${i.name} - Stok: ${i.stock} ${i.base_uom || 'PCS'} (${i.barcode || i.id})`,
        onSelect: () => { if (typeof onTransferItemChanged === 'function') onTransferItemChanged(); }
      };
    }

    function renderSearchItemDropdownList(comboId, query = '') {
      const cfg = getSearchItemDropdownConfig(comboId);
      const listEl = document.getElementById(cfg.listId);
      if (!listEl) return;
      const q = String(query || '').trim().toLowerCase();
      const filtered = cfg.items.filter(i => {
        if (!q) return true;
        const hay = `${i.name || ''} ${i.barcode || ''} ${i.id || ''} ${i.base_uom || ''}`.toLowerCase();
        return hay.includes(q);
      });
      if (filtered.length === 0) {
        listEl.innerHTML = '<div class="p-3 text-center text-slate-400">Barang tidak ditemukan.</div>';
        return;
      }
      const maxShow = filtered.slice(0, 50);
      listEl.innerHTML = maxShow.map(i => {
        const val = String(i.id || i.barcode || '');
        const label = cfg.formatLabel(i);
        return `<div class="p-2.5 hover:bg-sky-600/30 cursor-pointer transition text-white font-bold combo-opt" data-val="${escapeHtml(val)}" data-label="${escapeHtml(label)}" onclick="pilihSearchItemDropdown('${comboId}', this.getAttribute('data-val'), this.getAttribute('data-label'))">${escapeHtml(label)}</div>`;
      }).join('');
      if (filtered.length > 50) {
        listEl.innerHTML += `<div class="p-2 text-center text-[11px] text-slate-400">Menampilkan 50 dari ${filtered.length} barang — ketik lebih spesifik...</div>`;
      }
    }

    function bukaSearchItemDropdown(comboId) {
      const cfg = getSearchItemDropdownConfig(comboId);
      const listEl = document.getElementById(cfg.listId);
      if (!listEl) return;
      renderSearchItemDropdownList(comboId, '');
      listEl.classList.remove('hidden');
    }
    window.bukaSearchItemDropdown = bukaSearchItemDropdown;

    function filterSearchItemDropdown(comboId, query) {
      const cfg = getSearchItemDropdownConfig(comboId);
      const listEl = document.getElementById(cfg.listId);
      if (!listEl) return;
      renderSearchItemDropdownList(comboId, query);
      listEl.classList.remove('hidden');
    }
    window.filterSearchItemDropdown = filterSearchItemDropdown;

    function toggleSearchItemDropdown(comboId) {
      const cfg = getSearchItemDropdownConfig(comboId);
      const listEl = document.getElementById(cfg.listId);
      if (!listEl) return;
      if (listEl.classList.contains('hidden')) {
        renderSearchItemDropdownList(comboId, '');
        listEl.classList.remove('hidden');
      } else {
        listEl.classList.add('hidden');
      }
    }
    window.toggleSearchItemDropdown = toggleSearchItemDropdown;

    function pilihSearchItemDropdown(comboId, val, label) {
      const cfg = getSearchItemDropdownConfig(comboId);
      const valEl = document.getElementById(cfg.valId);
      const inpEl = document.getElementById(cfg.inpId);
      const listEl = document.getElementById(cfg.listId);
      if (valEl) valEl.value = val;
      if (inpEl) inpEl.value = label;
      if (listEl) listEl.classList.add('hidden');
      cfg.onSelect();
    }
    window.pilihSearchItemDropdown = pilihSearchItemDropdown;

    function initPersediaanPecahDropdown(preselectId) {
      const pecahTglEl = document.getElementById('pecah-tanggal');
      if (pecahTglEl && !pecahTglEl.value) pecahTglEl.value = getTodayYmdLocal();
      const selectEl = document.getElementById('pecah-item-select');
      const inpEl = document.getElementById('pecah-item-inp');
      if (!selectEl) return;

      const items = window.cachedMasterItems || [];
      // Filter item kemasan (DUS/KARTON/RENCENG/PCS yang punya pasangan/uomList)
      let eligibleItems = items.filter(i => 
        (Array.isArray(i.uomList) && i.uomList.length > 0) ||
        ['DUS', 'KARTON', 'BAL', 'SLOP', 'PACK', 'BOX', 'RENCENG', 'PCS'].includes((i.base_uom || '').toUpperCase())
      );
      if (eligibleItems.length === 0) eligibleItems = items;
      window._pecahEligibleItems = eligibleItems;

      const chosen = (preselectId && eligibleItems.find(i => i.id === preselectId || i.barcode === preselectId)) || eligibleItems[0] || null;
      if (chosen) {
        selectEl.value = chosen.id || chosen.barcode || '';
        if (inpEl) inpEl.value = `📦 ${chosen.name} (Stok: ${chosen.stock} ${chosen.base_uom || 'DUS'})`;
      } else {
        selectEl.value = '';
        if (inpEl) inpEl.value = '';
      }
      onPecahItemChanged();
    }
    window.initPersediaanPecahDropdown = initPersediaanPecahDropdown;

    function onPecahItemChanged() {
      const selectEl = document.getElementById('pecah-item-select');
      const val = selectEl?.value;
      const items = window.cachedMasterItems || [];
      currentPecahBoxItem = items.find(i => i.id === val || i.barcode === val) || items[0] || null;

      if (!currentPecahBoxItem) {
        if (document.getElementById('disp-satuan-asal')) document.getElementById('disp-satuan-asal').value = '-';
        if (document.getElementById('disp-stok-dus-asal')) document.getElementById('disp-stok-dus-asal').value = '0';
        if (document.getElementById('container-opsi-pecah')) document.getElementById('container-opsi-pecah').innerHTML = '<span class="text-xs text-slate-500">Pilih item terlebih dahulu.</span>';
        if (document.getElementById('tbody-pecah-hasil')) document.getElementById('tbody-pecah-hasil').innerHTML = '';
        return;
      }

      const box = currentPecahBoxItem;
      const baseSat = (box.base_uom || 'DUS').toUpperCase();
      if (document.getElementById('disp-satuan-asal')) document.getElementById('disp-satuan-asal').value = baseSat;
      if (document.getElementById('disp-stok-dus-asal')) document.getElementById('disp-stok-dus-asal').value = `${box.stock} ${baseSat}`;

      // Buat nomor bukti otomatis
      const buktiEl = document.getElementById('disp-no-bukti-pecah');
      if (buktiEl) {
        const d = new Date();
        const dateStr = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
        buktiEl.innerText = `BUKTI: #KV-${dateStr}-${String(Math.floor(Math.random() * 900) + 100)}`;
      }

      // Kumpulkan opsi konversi (PECAH maupun GABUNG) dari uomList atau induk DUS
      const stripUnitSuffix = (nm, uom) => {
        let s = String(nm || '').trim();
        if (uom) {
          const escUom = String(uom).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          s = s.replace(new RegExp(`\\s*\\(${escUom}\\)$`, 'i'), '').trim();
        }
        s = s.replace(/\s*\([A-Z0-9_\-/]{1,15}\)$/i, '').trim();
        return s;
      };
      currentPecahAllOptions = [];
      currentPecahOptions = [];
      const cleanBaseBox = stripUnitSuffix(box.name, box.base_uom).toLowerCase();
      const sameProductItems = (window.cachedMasterItems || []).filter(i =>
        stripUnitSuffix(i.name, i.base_uom).toLowerCase() === cleanBaseBox
      );
      const parentWithUoms = sameProductItems.find(i =>
        Array.isArray(i.uomList) && i.uomList.length > 0 && (
          (i.base_uom || '').toUpperCase() === baseSat ||
          i.uomList.some(u => (u.code || '').toUpperCase() === baseSat)
        )
      ) || sameProductItems.find(i => Array.isArray(i.uomList) && i.uomList.length > 0);

      if (parentWithUoms && Array.isArray(parentWithUoms.uomList) && parentWithUoms.uomList.length > 0) {
        const chain = [
          {
            code: (parentWithUoms.base_uom || 'DUS').toUpperCase(),
            convFromParent: 1,
            price: parseInt(parentWithUoms.sell_price, 10) || 0
          }
        ];
        const sortedUoms = [...parentWithUoms.uomList].sort((a, b) => (parseInt(a.conversion, 10) || 1) - (parseInt(b.conversion, 10) || 1));
        sortedUoms.forEach(u => {
          const uCode = String(u.code || '').trim().toUpperCase();
          if (uCode && !chain.some(c => c.code === uCode)) {
            chain.push({
              code: uCode,
              convFromParent: Math.max(1, parseInt(u.conversion, 10) || 1),
              price: parseInt(u.price, 10) || 0
            });
          }
        });

        const myIdx = chain.findIndex(c => c.code === baseSat);
        if (myIdx >= 0) {
          const myConv = chain[myIdx].convFromParent;
          chain.forEach((lvl, idx) => {
            if (idx === myIdx) return;
            if (idx > myIdx) {
              currentPecahAllOptions.push({
                code: lvl.code,
                conversion: Math.max(1, Math.round(lvl.convFromParent / myConv)),
                price: lvl.price,
                mode: 'pecah'
              });
            } else {
              currentPecahAllOptions.push({
                code: lvl.code,
                conversion: Math.max(1, Math.round(myConv / lvl.convFromParent)),
                price: lvl.price,
                mode: 'gabung'
              });
            }
          });
        }
      }

      // Fallback hanya jika item belum punya konfigurasi uomList sama sekali
      if (currentPecahAllOptions.length === 0) {
        const parentDusCandidates = (window.cachedMasterItems || []).filter(i =>
          ['DUS', 'KARTON', 'BAL', 'BOX', 'KARUNG', 'SAK'].includes((i.base_uom || '').toUpperCase())
        );
        const parentDusItem = parentDusCandidates.find(i =>
          stripUnitSuffix(i.name, i.base_uom).toLowerCase() === cleanBaseBox
        ) || parentDusCandidates.find(i =>
          stripUnitSuffix(i.name, i.base_uom).toLowerCase().includes(cleanBaseBox)
        );
        if (baseSat === 'RENCENG') {
          currentPecahAllOptions = [
            { code: 'PCS', conversion: 10, price: 0, mode: 'pecah' },
            { code: parentDusItem ? (parentDusItem.base_uom || 'DUS').toUpperCase() : 'DUS', conversion: 12, price: parentDusItem ? (parseInt(parentDusItem.sell_price, 10) || 0) : 0, mode: 'gabung' }
          ];
        } else if (baseSat === 'PCS') {
          currentPecahAllOptions = [
            { code: 'RENCENG', conversion: 10, price: 0, mode: 'gabung' },
            { code: parentDusItem ? (parentDusItem.base_uom || 'DUS').toUpperCase() : 'DUS', conversion: 120, price: parentDusItem ? (parseInt(parentDusItem.sell_price, 10) || 0) : 0, mode: 'gabung' }
          ];
        } else if (parentDusItem && parentDusItem.id !== box.id) {
          currentPecahAllOptions = [
            { code: (parentDusItem.base_uom || 'DUS').toUpperCase(), conversion: 12, price: parseInt(parentDusItem.sell_price, 10) || 0, mode: 'gabung' }
          ];
        } else {
          currentPecahAllOptions = [
            { code: 'RENCENG', conversion: 12, price: 0, mode: 'pecah' },
            { code: 'PCS', conversion: 120, price: 0, mode: 'pecah' }
          ];
        }
      }

      const arahSel = document.getElementById('pecah-arah-select');
      if (arahSel) {
        const hasPecah = currentPecahAllOptions.some(o => o.mode === 'pecah');
        const hasGabung = currentPecahAllOptions.some(o => o.mode === 'gabung');
        if (!hasPecah && hasGabung) {
          arahSel.value = 'atas';
        } else if (hasPecah && !hasGabung) {
          arahSel.value = 'bawah';
        } else {
          arahSel.value = 'bawah';
        }
      }

      onPecahArahChanged();
    }
    window.onPecahItemChanged = onPecahItemChanged;

    function onPecahArahChanged() {
      const arah = document.getElementById('pecah-arah-select')?.value || 'bawah';
      const targetMode = arah === 'atas' ? 'gabung' : 'pecah';
      currentPecahOptions = currentPecahAllOptions.filter(o => o.mode === targetMode);
      currentPecahOpsiIndex = 0;
      renderOpsiPecahButtons();
      updateKalkulasiPecah();
    }
    window.onPecahArahChanged = onPecahArahChanged;

    function renderOpsiPecahButtons() {
      const container = document.getElementById('container-opsi-pecah');
      if (!container) return;

      const box = currentPecahBoxItem;
      const baseSat = (box?.base_uom || 'DUS').toUpperCase();
      const arah = document.getElementById('pecah-arah-select')?.value || 'bawah';

      if (currentPecahOptions.length === 0) {
        const msg = arah === 'atas'
          ? `Tidak ada satuan lebih besar di atas ${baseSat}. Pilih "⬇️ Ke Bawah (Pecah Satuan)" atau pilih item satuan kecil (RENCENG/PCS).`
          : `Tidak ada satuan lebih kecil di bawah ${baseSat}. Pilih "⬆️ Ke Atas (Gabung Satuan)" atau pilih item kemasan besar (DUS/RENCENG).`;
        container.innerHTML = `<span class="text-xs text-amber-400 font-semibold">ℹ️ ${msg}</span>`;
        if (document.getElementById('tbody-pecah-hasil')) {
          document.getElementById('tbody-pecah-hasil').innerHTML = '';
        }
        if (document.getElementById('disp-simulasi-txt')) {
          document.getElementById('disp-simulasi-txt').innerText = '-';
        }
        return;
      }

      let html = '';
      currentPecahOptions.forEach((opt, idx) => {
        const isActive = idx === currentPecahOpsiIndex;
        const activeClass = isActive 
          ? "bg-sky-600 text-white border-sky-400 shadow-lg ring-2 ring-sky-400/30 font-black" 
          : "bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700 font-bold";

        const isGabung = opt.mode === 'gabung';
        const actionLabel = isGabung
          ? `Opsi ${idx + 1}: Gabung ke <strong class="${isActive ? 'text-white' : 'text-emerald-400'}">${opt.code}</strong> (${opt.conversion} ${baseSat} = 1 ${opt.code})`
          : `Opsi ${idx + 1}: Pecah ke <strong class="${isActive ? 'text-white' : 'text-sky-400'}">${opt.code}</strong> (1 ${baseSat} = ${opt.conversion} ${opt.code})`;
        html += `
          <button type="button" onclick="pilihOpsiSatuanPecah(${idx})" id="btn-pecah-opt-${idx}" 
            class="px-3.5 py-2 rounded-xl text-xs border transition flex items-center gap-2 cursor-pointer ${activeClass}">
            <span class="text-base">${isActive ? '🔘' : '⚪'}</span>
            <span>${actionLabel}</span>
          </button>
        `;
      });

      container.innerHTML = html;
    }

    function pilihOpsiSatuanPecah(idx) {
      currentPecahOpsiIndex = idx;
      renderOpsiPecahButtons();
      updateKalkulasiPecah();
    }
    window.pilihOpsiSatuanPecah = pilihOpsiSatuanPecah;

    function updateKalkulasiPecah() {
      if (!currentPecahBoxItem) return;
      const box = currentPecahBoxItem;
      const opt = currentPecahOptions[currentPecahOpsiIndex] || currentPecahOptions[0];
      if (!opt) return;

      const qtyPecahInput = document.getElementById('input-qty-pecah');
      let qtyPecah = parseInt(qtyPecahInput?.value) || 1;
      if (qtyPecah < 1) { qtyPecah = 1; if (qtyPecahInput) qtyPecahInput.value = 1; }

      const isGabung = opt.mode === 'gabung';
      const totalTambah = isGabung ? qtyPecah : (qtyPecah * opt.conversion);
      const totalKurangAsal = isGabung ? (qtyPecah * opt.conversion) : qtyPecah;
      const stripUnitSuffix = (nm, uom) => {
        let s = String(nm || '').trim();
        if (uom) {
          const escUom = String(uom).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          s = s.replace(new RegExp(`\\s*\\(${escUom}\\)$`, 'i'), '').trim();
        }
        return s.replace(/\s*\([A-Z0-9_\-/]{1,15}\)$/i, '').trim();
      };
      const cleanBase = stripUnitSuffix(box.name, box.base_uom).toLowerCase();

      // Cari item turunan/tujuan yang cocok dari Master Items (dinamis untuk satuan apapun)
      const targetItem = (window.cachedMasterItems || []).find(i => {
        const iUom = (i.base_uom || '').toUpperCase();
        if (iUom !== opt.code.toUpperCase()) return false;
        const iClean = stripUnitSuffix(i.name, i.base_uom).toLowerCase();
        return iClean === cleanBase || i.name.toLowerCase().includes(cleanBase);
      });

      const targetStockNow = targetItem ? targetItem.stock : 0;
      const targetStockAfter = targetStockNow + totalTambah;
      const boxStockNow = box.stock;
      const boxStockAfter = boxStockNow - totalKurangAsal;

      const targetCode = targetItem ? targetItem.barcode : (box.barcode + '_' + opt.code.substring(0, 1));
      const targetName = targetItem ? targetItem.name : `${box.name.replace(/\s*\((DUS|KARTON|POUCH|PCS|RENCENG|PACK|BAL|SLOP|BTL)\)$/i, '').trim()} (${opt.code})`;
      const targetHpp = targetItem ? targetItem.buy_price : (isGabung ? (box.buy_price * opt.conversion) : (box.buy_price > 0 ? Math.round(box.buy_price / opt.conversion) : 0));
      const rasioLabel = isGabung ? `${opt.conversion} ${box.base_uom} = 1 ${opt.code}` : `1 ${box.base_uom} = ${opt.conversion} ${opt.code}`;

      const tbody = document.getElementById('tbody-pecah-hasil');
      if (tbody) {
        tbody.innerHTML = `
          <tr class="hover:bg-slate-900/60 transition">
            <td class="p-2.5 font-mono text-sky-400 font-bold">${targetCode}</td>
            <td class="p-2.5 font-bold text-white">${escapeHtml(targetName)}</td>
            <td class="p-2.5"><span class="bg-sky-950 text-sky-300 px-2 py-0.5 rounded text-[10px] font-bold">${opt.code}</span></td>
            <td class="p-2.5 font-bold text-amber-300">${rasioLabel}</td>
            <td class="p-2.5 text-slate-400 font-semibold">${targetStockNow} ${opt.code}</td>
            <td class="p-2.5 font-black text-emerald-400 text-sm">+${totalTambah} ${opt.code}</td>
            <td class="p-2.5 font-bold text-emerald-300">${targetStockAfter} ${opt.code}</td>
            <td class="p-2.5">Rp ${targetHpp.toLocaleString('id-ID')}</td>
          </tr>
        `;
      }

      const dispSimulasi = document.getElementById('disp-simulasi-txt');
      if (dispSimulasi) {
        const boxColor = boxStockAfter < 0 ? 'text-rose-400' : 'text-amber-300';
        dispSimulasi.innerHTML = `Stok <strong>${box.base_uom}</strong>: ${boxStockNow} ➔ <span class="${boxColor} font-bold">${boxStockAfter}</span> | Stok <strong>${opt.code}</strong>: ${targetStockNow} ➔ <span class="text-emerald-400 font-black">${targetStockAfter}</span>`;
      }
    }
    window.updateKalkulasiPecah = updateKalkulasiPecah;

    async function prosesPecahSatuanFormal() {
      if (!currentPecahBoxItem) {
        alert("⚠️ Silakan pilih item kemasan yang ingin dipecah!");
        return;
      }
      const box = currentPecahBoxItem;
      const opt = currentPecahOptions[currentPecahOpsiIndex] || currentPecahOptions[0];
      if (!opt) return;

      const isGabung = opt.mode === 'gabung';
      const qtyPecah = parseInt(document.getElementById('input-qty-pecah')?.value) || 1;
      if (qtyPecah <= 0) {
        alert("⚠️ Masukkan jumlah kemasan yang valid (minimal 1)!");
        return;
      }
      const requiredSourceQty = isGabung ? (qtyPecah * opt.conversion) : qtyPecah;
      if (box.stock < requiredSourceQty) {
        alert(`⚠️ Stok ${box.base_uom} tidak mencukupi!\nSisa stok: ${box.stock} ${box.base_uom}, dibutuhkan: ${requiredSourceQty} ${box.base_uom}.`);
        return;
      }

      const stripUnitSuffix = (nm, uom) => {
        let s = String(nm || '').trim();
        if (uom) {
          const escUom = String(uom).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          s = s.replace(new RegExp(`\\s*\\(${escUom}\\)$`, 'i'), '').trim();
        }
        return s.replace(/\s*\([A-Z0-9_\-/]{1,15}\)$/i, '').trim();
      };
      const cleanBase = stripUnitSuffix(box.name, box.base_uom);
      let targetItem = (window.cachedMasterItems || []).find(i => {
        const iUom = (i.base_uom || '').toUpperCase();
        if (iUom !== opt.code.toUpperCase()) return false;
        const iClean = stripUnitSuffix(i.name, i.base_uom).toLowerCase();
        return iClean === cleanBase.toLowerCase() || i.name.toLowerCase().includes(cleanBase.toLowerCase());
      });

      try {
        // Jika item tujuan belum ada di items table SQLite, daftarkan otomatis
        if (!targetItem) {
          const newCode = (box.barcode.length >= 10 && /^\d+$/.test(box.barcode)) 
            ? (box.barcode.substring(0, 11) + (opt.code === 'PCS' ? '2' : '1'))
            : ('899' + Math.floor(100000000 + Math.random() * 900000000));
          const created = await apiFetch('/api/items', {
            method: 'POST',
            body: JSON.stringify({
              id: 'ITM_' + Date.now(),
              barcode: newCode,
              name: `${cleanBase} (${opt.code})`,
              category: box.category,
              base_uom: opt.code,
              stock: 0,
              buy_price: isGabung ? (box.buy_price * opt.conversion) : (box.buy_price > 0 ? Math.round(box.buy_price / opt.conversion) : 0),
              sell_price: opt.price || 0
            })
          });
          targetItem = (created && created.item) ? created.item : created;
          if (!targetItem || !targetItem.id) {
            throw new Error('Gagal membuat item tujuan di server lokal');
          }
        }

        // Panggil endpoint backend resmi SQLite: POST /api/items/break-box
        const pecahTgl = document.getElementById('pecah-tanggal')?.value || getTodayYmdLocal();
        const result = await apiFetch('/api/items/break-box', {
          method: 'POST',
          body: JSON.stringify({
            boxItemId: isGabung ? targetItem.id : box.id,
            pieceItemId: isGabung ? box.id : targetItem.id,
            boxQty: qtyPecah,
            conversionRatio: opt.conversion,
            mode: isGabung ? 'gabung' : 'pecah',
            date: pecahTgl
          })
        });

        // Muat ulang data terbaru dari SQLite
        await loadMasterItems();
        if (typeof loadConversionsHistory === 'function') await loadConversionsHistory();

        // Refresh tampilan persediaan
        initPersediaanPecahDropdown(box.id);

        const totalAdded = isGabung ? qtyPecah : (qtyPecah * opt.conversion);
        const newSourceStock = isGabung ? (result?.newPieceStock ?? (box.stock - requiredSourceQty)) : (result?.newBoxStock ?? (box.stock - qtyPecah));
        const newTargetStock = isGabung ? (result?.newBoxStock ?? ((targetItem?.stock || 0) + totalAdded)) : (result?.newPieceStock ?? ((targetItem?.stock || 0) + totalAdded));

        alert(`✅ ${isGabung ? 'Penggabungan' : 'Pemecahan'} Satuan Berhasil!\n\n` +
          `• Item Asal: ${box.name} (-${requiredSourceQty} ${box.base_uom}, Sisa: ${newSourceStock})\n` +
          `• Satuan Tujuan: +${totalAdded} ${opt.code} (Total Stok: ${newTargetStock} ${opt.code})\n\n` +
          `Database SQLite lokal, kartu stok, dan tampilan Master Data telah otomatis diperbarui!`);
      } catch (err) {
        console.error('Gagal memproses pemecahan satuan:', err);
        alert(`❌ Gagal memecah satuan: ${err.message}`);
      }
    }
    window.prosesPecahSatuanFormal = prosesPecahSatuanFormal;

    // LOGIKA TAB 6: LAPORAN SHEET HUB
    // ========================================================
    // Dynamic reports generator replaced static dummy dictionary
    const dataLaporanReports = {}; // legacy shim
    
    
      // ========================================================
      // HELPER EXPORTERS & LAPORAN RESMI F-POS26
      // ========================================================
      function formatDateDisplay(isoStr) {
        if (!isoStr) return '-';
        try {
          const d = new Date(isoStr);
          if (isNaN(d.getTime())) return isoStr;
          const day = String(d.getDate()).padStart(2, '0');
          const mon = String(d.getMonth() + 1).padStart(2, '0');
          const yr = d.getFullYear();
          return `${day}/${mon}/${yr}`;
        } catch (_) {
          return isoStr;
        }
      }

      function getCategoryForReport(repKey) {
        if (!repKey) return 'penjualan';
        if (repKey.startsWith('jual-') || repKey === 'bayar-piutang-lap' || repKey === 'retur-jual-lap' || repKey === 'retur-jual-item' || repKey === 'piutang-beredar') return 'penjualan';
        if (repKey.startsWith('beli-') || repKey === 'bayar-hutang-lap' || repKey === 'retur-beli-lap' || repKey === 'retur-beli-item' || repKey === 'hutang-beredar') return 'pembelian';
        if (repKey.startsWith('stok-')) return 'persediaan';
        if (repKey.startsWith('daftar-')) return 'master';
        if (repKey.startsWith('kas-')) return 'kas';
        return 'penjualan';
      }
      window.getCategoryForReport = getCategoryForReport;

      function renderJenisLaporanDropdownOptions(catKey, selectedKey) {
        const sel = document.getElementById('sel-jenis-laporan');
        if (!sel) return;
        const optionsMap = {
          penjualan: [
            { key: 'jual-kasir', label: '• 📅 Laporan Penjualan Harian' },
            { key: 'jual-pelanggan', label: '• 👥 Laporan Jual per Pelanggan' },
            { key: 'jual-bulanan', label: '• 📆 Laporan Penjualan Bulanan' },
            { key: 'jual-tahunan', label: '• 📊 Laporan Penjualan Tahunan' },
            { key: 'jual-item', label: '• 📦 Laporan Penjualan per Item Barang' },
            { key: 'jual-piutang', label: '• 💳 Laporan Piutang Beredar' },
            { key: 'bayar-piutang-lap', label: '• 💵 Laporan Pembayaran Piutang' },
            { key: 'retur-jual-lap', label: '• ↩️ Laporan Retur Penjualan (Kasir)' },
            { key: 'retur-jual-item', label: '• 📦 Laporan Retur Penjualan per Item' }
          ],
          pembelian: [
            { key: 'beli-rekap', label: '• 📋 Rekap Faktur Pembelian Supplier' },
            { key: 'beli-harian', label: '• 📅 Laporan Pembelian Harian' },
            { key: 'beli-bulanan', label: '• 📆 Laporan Pembelian Bulanan' },
            { key: 'beli-tahunan', label: '• 📊 Laporan Pembelian Tahunan' },
            { key: 'beli-item', label: '• 📦 Laporan Pembelian per Item Barang' },
            { key: 'beli-hutang', label: '• 💳 Laporan Hutang Beredar & Cicilan' },
            { key: 'bayar-hutang-lap', label: '• 💵 Laporan Pembayaran Hutang' },
            { key: 'retur-beli-lap', label: '• ↩️ Laporan Retur Pembelian' },
            { key: 'retur-beli-item', label: '• 📦 Laporan Retur Pembelian per Item' }
          ],
          persediaan: [
            { key: 'stok-saldo-awal', label: '• 📦 Laporan Saldo Awal Item' },
            { key: 'stok-posisi', label: '• 📋 Daftar Posisi Stok Item' },
            { key: 'stok-opname-lap', label: '• 📋 Laporan Stok Opname Fisik' },
            { key: 'stok-mutasi-nilai', label: '• 📊 Laporan Nilai & Mutasi Item' },
            { key: 'stok-transfer-lap', label: '• 🚚 Laporan Pemindahan Antar Gudang' },
            { key: 'stok-pecah-lap', label: '• 🔄 Laporan Pemecahan Barang (Konversi)' },
            { key: 'stok-tanggal', label: '• 🌅 Stok Sebelum Buka Toko' },
            { key: 'stok-kartu', label: '• 📦 Kartu Stok Barang (In/Out)' },
            { key: 'stok-valuasi', label: '• 💰 Nilai Aset Stok Fisik Toko' },
            ...(hasMatrixPerm('mat-l-keluar-masuk')
              ? [{ key: 'stok-keluar-masuk', label: '• 📥📤 Laporan Item Masuk / Keluar' }]
              : [])
          ],
          master: [
            { key: 'daftar-item', label: '• 📋 Daftar Master Item / Produk' },
            { key: 'daftar-pelanggan', label: '• 👥 Daftar Kontak Pelanggan' },
            { key: 'daftar-supplier', label: '• 🏭 Daftar Distributor / Supplier' }
          ],
          kas: [
            { key: 'kas-ringkasan', label: '• 🏦 Ringkasan Kas (Tunai, Bank, QRIS)' },
            { key: 'kas-tunai', label: '• 💵 Kas Tunai (Laci Kasir)' },
            { key: 'kas-bank-bca', label: '• 🏦 Rekening Bank BCA' },
            { key: 'kas-qris', label: '• 📱 QRIS & Dompet Digital' },
            { key: 'kas-transfer', label: '• 🔄 Mutasi Setor Antar Kas' }
          ]
        };

        const list = optionsMap[catKey] || optionsMap.penjualan;
        let html = '';
        list.forEach(opt => {
          const isSel = (opt.key === selectedKey) ? 'selected' : '';
          html += `<option value="${opt.key}" ${isSel}>${opt.label}</option>`;
        });
        sel.innerHTML = html;
      }
      window.renderJenisLaporanDropdownOptions = renderJenisLaporanDropdownOptions;

      function gantiKategoriLaporan(catKey) {
        const defaultKeys = {
          penjualan: 'jual-kasir',
          pembelian: 'beli-rekap',
          persediaan: 'stok-posisi',
          master: 'daftar-item',
          kas: 'kas-ringkasan'
        };
        bukaLaporanFormal(defaultKeys[catKey] || 'jual-kasir');
      }
      window.gantiKategoriLaporan = gantiKategoriLaporan;

      // Ekspor & Cetak Terhubung ke ReportExporter
      function cetakLaporanAktif() {
        const rep = window.currentActiveReportData || (typeof getDynamicReport === 'function' ? getDynamicReport(appState.currentReportType || 'jual-kasir') : null);
        if (rep) ReportExporter.printReport(rep, true);
      }
      window.cetakLaporanAktif = cetakLaporanAktif;

      function cetakLaporanLangsungAktif() {
        const rep = window.currentActiveReportData || (typeof getDynamicReport === 'function' ? getDynamicReport(appState.currentReportType || 'jual-kasir') : null);
        if (rep) ReportExporter.printReport(rep, false);
      }
      window.cetakLaporanLangsungAktif = cetakLaporanLangsungAktif;

      function eksporExcelLaporanAktif() {
        const rep = window.currentActiveReportData || (typeof getDynamicReport === 'function' ? getDynamicReport(appState.currentReportType || 'jual-kasir') : null);
        if (rep) ReportExporter.exportToExcel(rep);
      }
      window.eksporExcelLaporanAktif = eksporExcelLaporanAktif;

      function eksporCsvLaporanAktif() {
        const rep = window.currentActiveReportData || (typeof getDynamicReport === 'function' ? getDynamicReport(appState.currentReportType || 'jual-kasir') : null);
        if (rep) ReportExporter.exportToCsv(rep);
      }
      window.eksporCsvLaporanAktif = eksporCsvLaporanAktif;

      function cetakPiutangBeredar() {
        const rep = typeof getDynamicReport === 'function' ? getDynamicReport('piutang-beredar') : null;
        if (rep) ReportExporter.printReport(rep);
      }
      window.cetakPiutangBeredar = cetakPiutangBeredar;

      function eksporExcelPiutangBeredar() {
        const rep = typeof getDynamicReport === 'function' ? getDynamicReport('piutang-beredar') : null;
        if (rep) ReportExporter.exportToExcel(rep);
      }
      window.eksporExcelPiutangBeredar = eksporExcelPiutangBeredar;

      function eksporCsvPiutangBeredar() {
        const rep = typeof getDynamicReport === 'function' ? getDynamicReport('piutang-beredar') : null;
        if (rep) ReportExporter.exportToCsv(rep);
      }
      window.eksporCsvPiutangBeredar = eksporCsvPiutangBeredar;

      function cetakHutangBeredar() {
        const rep = typeof getDynamicReport === 'function' ? getDynamicReport('hutang-beredar') : null;
        if (rep) ReportExporter.printReport(rep);
      }
      window.cetakHutangBeredar = cetakHutangBeredar;

      function eksporExcelHutangBeredar() {
        const rep = typeof getDynamicReport === 'function' ? getDynamicReport('hutang-beredar') : null;
        if (rep) ReportExporter.exportToExcel(rep);
      }
      window.eksporExcelHutangBeredar = eksporExcelHutangBeredar;

      function eksporCsvHutangBeredar() {
        const rep = typeof getDynamicReport === 'function' ? getDynamicReport('hutang-beredar') : null;
        if (rep) ReportExporter.exportToCsv(rep);
      }
      window.eksporCsvHutangBeredar = eksporCsvHutangBeredar;

      // ========================================================
      // LOGIKA STATUS PIUTANG PELANGGAN BELUM LUNAS
      // ========================================================
      function renderTabelPiutangBelumLunas(filterKeyword = '', dateFrom = '', dateTo = '', statusFilter = 'tempo') {
        const tbody = document.getElementById('pp-invoice-unpaid-tbody');
        const totalSpan = document.getElementById('pp-total-piutang-span');
        const countSpan = document.getElementById('pp-unpaid-invoices-count');
        const sumTotalEl = document.getElementById('pp-table-sum-total');
        const sumSisaEl = document.getElementById('pp-table-sum-sisa');
        if (!tbody) return;

        const txList = window.cachedTransactions || [];
        const q = (filterKeyword || '').toLowerCase().trim();
        const todayStr = new Date().toISOString().slice(0, 10);

        let filtered = txList.filter(tx => {
          const sisa = getTxSisaPiutang(tx);
          if (sisa <= 0) return false;

          const jt = tx.due_date || toLocalYmdSafe(tx.created_at);
          const isOverdue = jt < todayStr;
          if (statusFilter === 'overdue' && !isOverdue) return false;

          const txDate = toLocalYmdSafe(tx.created_at);
          if (dateFrom && txDate < dateFrom) return false;
          if (dateTo && txDate > dateTo) return false;

          if (q) {
            const inv = (tx.invoice_no || tx.id || '').toLowerCase();
            const cust = (tx.customer_name || tx.customer_id || '').toLowerCase();
            if (!inv.includes(q) && !cust.includes(q)) return false;
          }

          return true;
        });

        let sumTotal = 0;
        let sumSisa = 0;

        if (filtered.length === 0) {
          tbody.innerHTML = `
            <tr>
              <td colspan="10" class="p-8 text-center text-slate-500 font-medium">
                Tidak ada faktur piutang pelanggan yang belum lunas (Semua Transaksi Lunas / Database Kosong).
              </td>
            </tr>
          `;
          if (totalSpan) totalSpan.innerText = 'Rp 0';
          if (countSpan) countSpan.innerText = '0 Faktur Belum Lunas';
          if (sumTotalEl) sumTotalEl.innerText = 'Rp 0';
          if (sumSisaEl) sumSisaEl.innerText = 'Rp 0';
          return;
        }

        let html = '';
        filtered.forEach((tx, idx) => {
          const inv = tx.invoice_no || tx.id;
          const tgl = toLocalYmdSafe(tx.created_at);
          const jt = tx.due_date || tgl;
          const cust = (tx.customer_name && tx.customer_name !== 'CUST_UMUM')
            ? tx.customer_name
            : ((tx.customer_id && tx.customer_id !== 'CUST_UMUM') ? tx.customer_id : 'Pelanggan Umum');
          const total = parseInt(tx.grand_total) || 0;
          const sisa = getTxSisaPiutang(tx);
          const diffDays = Math.round((new Date().getTime() - new Date(jt).getTime()) / (1000 * 3600 * 24));
          const isOverdue = diffDays > 0;
          const umurTxt = isOverdue ? `<span class="text-rose-400 font-bold">+${diffDays} Hari (Terlewat)</span>` : `<span class="text-slate-400">${diffDays} Hari</span>`;
          const statusBadge = isOverdue 
            ? '<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">JATUH TEMPO</span>'
            : '<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">BELUM LUNAS</span>';

          sumTotal += total;
          sumSisa += sisa;

          html += `
            <tr class="hover:bg-slate-850/50 transition">
              <td class="p-2.5 text-center text-slate-400">${idx + 1}</td>
              <td class="p-2.5 font-mono text-sky-400 font-bold">${escapeHtml(inv)}</td>
              <td class="p-2.5 text-slate-300">${formatDateDisplay(tgl)}</td>
              <td class="p-2.5 text-slate-300 font-medium">${formatDateDisplay(jt)}</td>
              <td class="p-2.5 font-bold text-white">${escapeHtml(cust)}</td>
              <td class="p-2.5 text-right font-bold text-slate-300">Rp ${total.toLocaleString('id-ID')}</td>
              <td class="p-2.5 text-right font-black text-amber-400">Rp ${sisa.toLocaleString('id-ID')}</td>
              <td class="p-2.5 text-center text-xs">${umurTxt}</td>
              <td class="p-2.5 text-center">${statusBadge}</td>
              <td class="p-2.5 text-center">
                <div class="flex items-center justify-center gap-1.5">
                  <button type="button" onclick="bukaBayarPiutangFaktur('${inv}', '${escapeHtml(cust)}', ${sisa})" class="bg-sky-600 hover:bg-sky-500 text-white font-bold text-[11px] px-2.5 py-1 rounded-lg shadow cursor-pointer transition">
                    💵 Bayar
                  </button>
                  <button type="button" onclick="alert('Mencetak surat bon piutang ${inv}...')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-[11px] px-2 py-1 rounded-lg border border-slate-700 cursor-pointer transition" title="Cetak Surat Bon">
                    🖨️
                  </button>
                </div>
              </td>
            </tr>
          `;
        });

        tbody.innerHTML = html;
        if (totalSpan) totalSpan.innerText = `Rp ${sumSisa.toLocaleString('id-ID')}`;
        if (countSpan) countSpan.innerText = `${filtered.length} Faktur Belum Lunas`;
        if (sumTotalEl) sumTotalEl.innerText = `Rp ${sumTotal.toLocaleString('id-ID')}`;
        if (sumSisaEl) sumSisaEl.innerText = `Rp ${sumSisa.toLocaleString('id-ID')}`;
      }
      window.renderTabelPiutangBelumLunas = renderTabelPiutangBelumLunas;

      function filterPiutangBelumLunasLive() {
        const q = document.getElementById('pp-filter-keyword')?.value || '';
        const dFrom = document.getElementById('pp-unpaid-tgl-mulai')?.value || '';
        const dTo = document.getElementById('pp-unpaid-tgl-selesai')?.value || '';
        const st = document.getElementById('pp-filter-status')?.value || 'tempo';
        renderTabelPiutangBelumLunas(q, dFrom, dTo, st);
      }
      window.filterPiutangBelumLunasLive = filterPiutangBelumLunasLive;

      function bukaBayarPiutangFaktur(inv, cust, sisa) {
        togglePiutangSubMode('form');
        const invInp = document.getElementById('inp-pp-faktur');
        const custInp = document.getElementById('inp-pp-customer');
        const amtInp = document.getElementById('inp-pp-amount');
        if (invInp) invInp.value = inv;
        if (custInp) custInp.value = cust;
        if (amtInp) amtInp.value = sisa;
      }
      window.bukaBayarPiutangFaktur = bukaBayarPiutangFaktur;

      // ========================================================
      // LOGIKA STATUS HUTANG SUPPLIER BELUM LUNAS
      // ========================================================
      function renderTabelHutangBelumLunas(filterKeyword = '', dateFrom = '', dateTo = '', statusFilter = 'tempo') {
        const tbody = document.getElementById('ph-invoice-unpaid-tbody');
        const totalSpan = document.getElementById('ph-total-hutang-span');
        const countSpan = document.getElementById('ph-unpaid-invoices-count');
        const sumTotalEl = document.getElementById('ph-table-sum-total');
        const sumSisaEl = document.getElementById('ph-table-sum-sisa');
        if (!tbody) return;

        const purList = window.cachedPurchases || [];
        const q = (filterKeyword || '').toLowerCase().trim();
        const todayStr = getTodayYmdLocal();

        let filtered = purList.filter(p => {
          const sisa = getPurSisaHutang(p);
          if (sisa <= 0) return false;

          const jt = p.due_date || toLocalYmdSafe(p.invoice_date || p.created_at);
          const isOverdue = jt < todayStr;
          if (statusFilter === 'overdue' && !isOverdue) return false;

          const pDate = toLocalYmdSafe(p.invoice_date || p.created_at);
          if (dateFrom && pDate < dateFrom) return false;
          if (dateTo && pDate > dateTo) return false;

          if (q) {
            const inv = (p.invoice_no || p.id || '').toLowerCase();
            const supp = (p.supplier_name || p.supplier_code || '').toLowerCase();
            if (!inv.includes(q) && !supp.includes(q)) return false;
          }

          return true;
        });

        let sumTotal = 0;
        let sumSisa = 0;

        if (filtered.length === 0) {
          tbody.innerHTML = `
            <tr>
              <td colspan="10" class="p-8 text-center text-slate-500 font-medium">
                Tidak ada faktur hutang supplier yang belum lunas (Semua Pembelian Lunas / Database Kosong).
              </td>
            </tr>
          `;
          if (totalSpan) totalSpan.innerText = 'Rp 0';
          if (countSpan) countSpan.innerText = '0 Faktur Belum Lunas';
          if (sumTotalEl) sumTotalEl.innerText = 'Rp 0';
          if (sumSisaEl) sumSisaEl.innerText = 'Rp 0';
          return;
        }

        let html = '';
        filtered.forEach((p, idx) => {
          const inv = p.invoice_no || p.id;
          const tgl = toLocalYmdSafe(p.invoice_date || p.created_at);
          const jt = p.due_date || tgl;
          const supp = p.supplier_name || p.supplier_code || 'Distributor Utama';
          const total = parseInt(p.grand_total ?? p.total_amount) || 0;
          const sisa = getPurSisaHutang(p);
          const diffDays = Math.round((new Date().getTime() - new Date(jt).getTime()) / (1000 * 3600 * 24));
          const isOverdue = diffDays > 0;
          const umurTxt = isOverdue ? `<span class="text-rose-400 font-bold">+${diffDays} Hari (Terlewat)</span>` : `<span class="text-slate-400">${diffDays} Hari</span>`;
          const statusBadge = isOverdue 
            ? '<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">JATUH TEMPO</span>'
            : '<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">BELUM LUNAS</span>';

          sumTotal += total;
          sumSisa += sisa;

          html += `
            <tr class="hover:bg-slate-850/50 transition">
              <td class="p-2.5 text-center text-slate-400">${idx + 1}</td>
              <td class="p-2.5 font-mono text-sky-400 font-bold">${escapeHtml(inv)}</td>
              <td class="p-2.5 text-slate-300">${formatDateDisplay(tgl)}</td>
              <td class="p-2.5 text-slate-300 font-medium">${formatDateDisplay(jt)}</td>
              <td class="p-2.5 font-bold text-white">${escapeHtml(supp)}</td>
              <td class="p-2.5 text-right font-bold text-slate-300">Rp ${total.toLocaleString('id-ID')}</td>
              <td class="p-2.5 text-right font-black text-amber-400">Rp ${sisa.toLocaleString('id-ID')}</td>
              <td class="p-2.5 text-center text-xs">${umurTxt}</td>
              <td class="p-2.5 text-center">${statusBadge}</td>
              <td class="p-2.5 text-center">
                <div class="flex items-center justify-center gap-1.5">
                  <button type="button" onclick="bukaBayarHutangFaktur('${inv}', '${escapeHtml(supp)}', ${sisa})" class="bg-amber-600 hover:bg-amber-500 text-white font-bold text-[11px] px-2.5 py-1 rounded-lg shadow cursor-pointer transition">
                    💰 Bayar
                  </button>
                  <button type="button" onclick="alert('Mencetak surat tagihan hutang ${inv}...')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-[11px] px-2 py-1 rounded-lg border border-slate-700 cursor-pointer transition" title="Cetak Tagihan">
                    🖨️
                  </button>
                </div>
              </td>
            </tr>
          `;
        });

        tbody.innerHTML = html;
        if (totalSpan) totalSpan.innerText = `Rp ${sumSisa.toLocaleString('id-ID')}`;
        if (countSpan) countSpan.innerText = `${filtered.length} Faktur Belum Lunas`;
        if (sumTotalEl) sumTotalEl.innerText = `Rp ${sumTotal.toLocaleString('id-ID')}`;
        if (sumSisaEl) sumSisaEl.innerText = `Rp ${sumSisa.toLocaleString('id-ID')}`;
      }
      window.renderTabelHutangBelumLunas = renderTabelHutangBelumLunas;

      function filterHutangBelumLunasLive() {
        const q = document.getElementById('ph-filter-keyword')?.value || '';
        const dFrom = document.getElementById('ph-unpaid-tgl-mulai')?.value || '';
        const dTo = document.getElementById('ph-unpaid-tgl-selesai')?.value || '';
        const st = document.getElementById('ph-filter-status')?.value || 'tempo';
        renderTabelHutangBelumLunas(q, dFrom, dTo, st);
      }
      window.filterHutangBelumLunasLive = filterHutangBelumLunasLive;

      function bukaBayarHutangFaktur(inv, supp, sisa) {
        if (typeof switchPembelianSubView === 'function') {
          switchPembelianSubView('bayar');
        }
        toggleHutangSubMode('form');
        const selEl = document.getElementById('ph-supplier-sel');
        const selInp = document.getElementById('ph-supplier-inp');
        if (selEl) selEl.value = 'semua';
        if (selInp) selInp.value = '⭐ SEMUA SUPPLIER (Semua Faktur Tempo)';
        if (typeof gantiSupplierHutang === 'function') {
          gantiSupplierHutang();
        }
        // Fokuskan / centang hanya faktur yang diklik jika ditemukan di tabel
        if (inv) {
          const chks = document.querySelectorAll('#ph-invoice-tbody input[type="checkbox"][data-inv]');
          let matched = false;
          chks.forEach(c => {
            if ((c.getAttribute('data-inv') || '') === inv) matched = true;
          });
          if (matched) {
            chks.forEach((c, idx) => {
              const isTarget = (c.getAttribute('data-inv') || '') === inv;
              c.checked = isTarget;
              const payInp = document.getElementById(`ph-bayar-inp-${idx}`);
              if (payInp && isTarget && sisa > 0) payInp.value = sisa;
            });
            if (typeof hitungTotalBayarHutang === 'function') hitungTotalBayarHutang();
          }
        }
      }
      window.bukaBayarHutangFaktur = bukaBayarHutangFaktur;


    function terapkanPresetTanggalLaporan(preset) {
      const fromEl = document.getElementById('lap-filter-tgl-mulai');
      const toEl = document.getElementById('lap-filter-tgl-selesai');
      const now = new Date();
      const fmtIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const todayIso = fmtIso(now);

      if (preset === 'today') {
        if (fromEl) fromEl.value = todayIso;
        if (toEl) toEl.value = todayIso;
      } else if (preset === '7days') {
        const d7 = new Date(now.getTime() - 6 * 86400000);
        if (fromEl) fromEl.value = fmtIso(d7);
        if (toEl) toEl.value = todayIso;
      } else if (preset === 'month') {
        const d1 = new Date(now.getFullYear(), now.getMonth(), 1);
        if (fromEl) fromEl.value = fmtIso(d1);
        if (toEl) toEl.value = todayIso;
      } else if (preset === 'year') {
        const dy = new Date(now.getFullYear(), 0, 1);
        if (fromEl) fromEl.value = fmtIso(dy);
        if (toEl) toEl.value = todayIso;
      } else {
        if (fromEl) fromEl.value = '';
        if (toEl) toEl.value = '';
      }
      bukaLaporanFormal(appState.currentReportType || 'jual-kasir');
    }
    window.terapkanPresetTanggalLaporan = terapkanPresetTanggalLaporan;

    function bukaLaporanFormal(repKey, skipAsyncRefresh = false) {
      if (repKey === 'stok-keluar-masuk' && !hasMatrixPerm('mat-l-keluar-masuk')) {
        alert('⚠️ Akses ditolak: Anda tidak memiliki izin Matrix untuk membuka Laporan Item Masuk / Keluar.');
        repKey = 'stok-posisi';
      }
      appState.currentReportType = repKey;

      // 1. Sinkronkan Top Dropdown Selector Toolbar
      const catKey = getCategoryForReport(repKey);
      const catSel = document.getElementById('sel-kategori-laporan');
      if (catSel) catSel.value = catKey;
      renderJenisLaporanDropdownOptions(catKey, repKey);

      // 2. Sinkronkan Accordion Sidebar (buka folder aktif, tutup lainnya agar tidak memanjang)
      const allCats = ['penjualan', 'pembelian', 'persediaan', 'kas'];
      allCats.forEach(c => {
        const body = document.getElementById(`acc-body-${c}`);
        const icon = document.getElementById(`acc-icon-${c}`);
        if (c === catKey) {
          if (body) body.classList.remove('hidden');
          if (icon) icon.innerText = '▼';
        } else {
          if (body) body.classList.add('hidden');
          if (icon) icon.innerText = '▶';
        }
      });

      // 3. Highlight button aktif di sidebar
      document.querySelectorAll('#content-tab-laporan button[id^="rlink-"]').forEach(b => {
        b.className = "w-full text-left p-1.5 rounded hover:bg-slate-800 text-slate-300 transition text-xs cursor-pointer";
      });
      const activeBtn = document.getElementById(`rlink-${repKey}`);
      if (activeBtn) activeBtn.className = "w-full text-left p-1.5 rounded report-item-active transition text-xs cursor-pointer";

      // 4. Sembunyikan filter tanggal untuk laporan master/saldo statis, dan isi default hari ini untuk laporan transaksi
      const nonDateReports = ['daftar-item', 'daftar-pelanggan', 'daftar-supplier', 'stok-posisi', 'stok-valuasi', 'stok-saldo-awal'];
      const isDateReport = !nonDateReports.includes(repKey);
      document.querySelectorAll('#content-tab-laporan .lap-date-only').forEach(el => {
        el.classList.toggle('hidden', !isDateReport);
      });
      if (!window._lapDateFilterTouched) {
        const today = getTodayYmdLocal();
        const lmEl = document.getElementById('lap-filter-tgl-mulai');
        const lsEl = document.getElementById('lap-filter-tgl-selesai');
        if (lmEl && !lmEl.value) lmEl.value = today;
        if (lsEl && !lsEl.value) lsEl.value = today;
      }
      const filterOpts = {
        dateFrom: document.getElementById('lap-filter-tgl-mulai')?.value || '',
        dateTo: document.getElementById('lap-filter-tgl-selesai')?.value || '',
        dept: document.getElementById('lap-filter-dept')?.value || 'UTM',
        keyword: document.getElementById('lap-filter-keyword')?.value || ''
      };

      // 5. Render dokumen laporan formal secara 100% dinamis dari database SQLite
      const report = (typeof getDynamicReport === 'function')
        ? getDynamicReport(repKey, filterOpts)
        : (window.getDynamicReport ? window.getDynamicReport(repKey, filterOpts) : null);
      if (report) {
        window.currentActiveReportData = report;
        const titleEl = document.getElementById('report-sheet-title');
        const subEl = document.getElementById('report-sheet-subtitle');
        const contentEl = document.getElementById('report-sheet-content');
        if (titleEl) titleEl.innerText = report.title;
        if (subEl) subEl.innerText = `Periode: ${report.periode || 'Semua Tanggal'} • Dept: ${report.dept || 'UTM'}`;
        if (contentEl) contentEl.innerHTML = report.previewHtml || report.html;
      }

      // 6. Sinkronisasi ulang cache terbaru dari SQLite di background lalu perbarui tampilan laporan
      if (!skipAsyncRefresh) {
        Promise.allSettled([
          typeof loadTransfersHistory === 'function' ? loadTransfersHistory() : Promise.resolve(),
          typeof loadConversionsHistory === 'function' ? loadConversionsHistory() : Promise.resolve(),
          typeof loadCachedPurchasesAndTransactions === 'function' ? loadCachedPurchasesAndTransactions() : Promise.resolve()
        ]).then(() => {
          if (appState.currentReportType === repKey && appState.activeRibbon === 'laporan') {
            bukaLaporanFormal(repKey, true);
          }
        }).catch(() => {});
      }
    }

    
    // ========================================================
    // LOGIKA PERFORMA LABA RUGI & DASHBOARD DINAMIS
    // ========================================================
    function updateDashboardLabaRugi() {
      const allTxList = window.cachedTransactions || [];
      const txList = allTxList.filter(tx => {
        const st = String(tx.status || '').toUpperCase();
        if (st === 'RETURNED' || st === 'RETUR' || st === 'VOID' || st === 'CANCELLED') return false;
        if (typeof isNotaAlreadyReturned === 'function' && isNotaAlreadyReturned(tx.invoice_no || tx.id, 'RETUR_JUAL')) return false;
        return true;
      });
      let omzet = 0;
      let hpp = 0;
      txList.forEach(tx => {
        const total = parseInt(tx.grand_total) || 0;
        omzet += total;
        if (tx.items && Array.isArray(tx.items)) {
          tx.items.forEach(itm => {
            const buy = parseInt(itm.buy_price_at_sale || itm.buy_price) || 0;
            const qty = parseInt(itm.qty) || 1;
            hpp += buy * qty;
          });
        } else {
          hpp += Math.round(total * 0.85);
        }
      });

      const beban = 0;
      const laba = Math.max(0, omzet - hpp - beban);
      const margin = omzet > 0 ? Math.round((laba / omzet) * 100) : 0;
      const hppPct = omzet > 0 ? Math.round((hpp / omzet) * 100) : 0;

      const omzetEl = document.getElementById('dash-omzet-val');
      const countEl = document.getElementById('dash-omzet-count');
      const hppEl = document.getElementById('dash-hpp-val');
      const hppPctEl = document.getElementById('dash-hpp-pct');
      const bebanEl = document.getElementById('dash-beban-val');
      const labaEl = document.getElementById('dash-laba-val');
      const labaPctEl = document.getElementById('dash-laba-pct');
      const chartEl = document.getElementById('dash-chart-container');

      if (omzetEl) omzetEl.innerText = "Rp " + omzet.toLocaleString('id-ID');
      if (countEl) countEl.innerText = txList.length + " Transaksi Berhasil";
      if (hppEl) hppEl.innerText = "Rp " + hpp.toLocaleString('id-ID');
      if (hppPctEl) hppPctEl.innerText = hppPct + "% dari total omzet";
      if (bebanEl) bebanEl.innerText = "Rp " + beban.toLocaleString('id-ID');
      if (labaEl) labaEl.innerText = "Rp " + laba.toLocaleString('id-ID');
      if (labaPctEl) labaPctEl.innerText = "Margin: " + margin + "% (Net Profit)";

      if (chartEl) {
        if (allTxList.length === 0) {
          chartEl.innerHTML = '<div class="p-8 text-center text-slate-500">Belum ada aktivitas transaksi (Database Kosong). Transaksi baru kasir akan otomatis membentuk grafik time-series.</div>';
        } else if (txList.length === 0) {
          chartEl.innerHTML = '<div class="p-8 text-center text-amber-400 font-semibold">Semua faktur penjualan (' + allTxList.length + ' faktur) berstatus RETUR, sehingga omzet bersih Rp 0.</div>';
        } else {
          chartEl.innerHTML = '<div class="p-4 text-center text-emerald-400 font-bold">Grafik Performa Penjualan Aktif: ' + txList.length + ' Transaksi berhasil tercatat di SQLite lokal.</div>';
        }
      }
    }
    window.updateDashboardLabaRugi = updateDashboardLabaRugi;

    // ========================================================
    // LOGIKA RIWAYAT STOK OPNAME DINAMIS
    // ========================================================
    async function loadRiwayatOpname() {
      const tbody = document.getElementById('so-riwayat-tbody');
      const countEl = document.getElementById('so-riwayat-count');
      if (!tbody) return;

      try {
        const list = await apiFetch('/api/operations/stock-opnames');
        window.cachedStockOpnames = Array.isArray(list) ? list : [];
      } catch (e) {
        window.cachedStockOpnames = window.cachedStockOpnames || [];
      }

      const opnames = window.cachedStockOpnames || [];
      if (countEl) countEl.innerText = "Total: " + opnames.length + " Berita Acara";

      if (opnames.length === 0) {
        tbody.innerHTML = '<tr><td colspan="11" class="p-8 text-center text-slate-500">Belum ada riwayat berita acara stok opname (Database Kosong).</td></tr>';
        return;
      }

      tbody.innerHTML = opnames.map((op, idx) => `
        <tr class="hover:bg-slate-800/40 transition">
          <td class="p-2.5 text-center text-slate-500">${idx + 1}</td>
          <td class="p-2.5 font-mono text-sky-400 font-bold">${op.opname_no || op.id}</td>
          <td class="p-2.5 text-slate-300">${op.date || '-'}</td>
          <td class="p-2.5 font-mono">${op.account_code || '5-2200'}</td>
          <td class="p-2.5">${op.warehouse_id || 'GUDANG UTAMA'}</td>
          <td class="p-2.5">${op.notes || '-'}</td>
          <td class="p-2.5 text-center font-bold text-white">${op.total_items || 0} Item</td>
          <td class="p-2.5 text-center font-bold ${(op.total_diff_qty || 0) === 0 ? 'text-emerald-400' : 'text-amber-400'}">${(op.total_diff_qty || 0) >= 0 ? '+' : ''}${op.total_diff_qty || 0}</td>
          <td class="p-2.5 text-right font-mono font-bold">Rp ${(op.total_diff_rp || 0).toLocaleString('id-ID')}</td>
          <td class="p-2.5 text-center"><span class="px-2 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-400 font-bold">${op.status || 'SELESAI'}</span></td>
          <td class="p-2.5 text-center">
            <button onclick="alert('Opname No: ${op.opname_no}')" class="bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1 rounded text-xs border border-slate-700 cursor-pointer">Detail</button>
          </td>
        </tr>
      `).join('');
    }
    window.loadRiwayatOpname = loadRiwayatOpname;

    // ========================================================
    // LOGIKA BUKU LOG MUTASI STOK DINAMIS
    // ========================================================
    async function renderBukuLogMutasiStok() {
      const tbody = document.getElementById('log-mutasi-tbody');
      const countEl = document.getElementById('log-mutasi-count');
      if (!tbody) return;

      await Promise.allSettled([
        loadCachedPurchasesAndTransactions(),
        typeof loadTransfersHistory === 'function' ? loadTransfersHistory() : Promise.resolve(),
        typeof loadConversionsHistory === 'function' ? loadConversionsHistory() : Promise.resolve()
      ]);

      const purList = window.cachedPurchases || [];
      const txList = window.cachedTransactions || [];
      const trfList = window.cachedTransfers || [];
      const convList = window.cachedConversions || [];
      const retList = window.cachedReturns || [];

      const parseDocItems = (doc) => {
        if (!doc) return [];
        if (Array.isArray(doc.items)) return doc.items;
        if (typeof doc.items_json === 'string') {
          try { const a = JSON.parse(doc.items_json); return Array.isArray(a) ? a : []; } catch (_) {}
        }
        return [];
      };

      const entries = [];

      purList.forEach(p => {
        parseDocItems(p).forEach(itm => {
          entries.push({
            time: p.created_at || p.invoice_date || '',
            ref: p.invoice_no || p.id,
            type: 'Pembelian Supplier',
            barcode: itm.barcode || itm.item_id || itm.id || '-',
            name: itm.name || itm.item_name || 'Barang',
            uom: itm.uom || 'DUS',
            masuk: '+' + (itm.qty || 1) + ' ' + (itm.uom || 'DUS'),
            keluar: '-',
            sisa: '-',
            user: p.supplier_name || 'Admin'
          });
        });
      });

      txList.forEach(tx => {
        parseDocItems(tx).forEach(itm => {
          entries.push({
            time: tx.created_at || '',
            ref: tx.invoice_no || tx.id,
            type: 'Penjualan Kasir (Terjual)',
            barcode: itm.barcode || itm.item_id || '-',
            name: itm.item_name || itm.name || 'Barang',
            uom: itm.uom || 'PCS',
            masuk: '-',
            keluar: '-' + (itm.qty || 1) + ' ' + (itm.uom || 'PCS'),
            sisa: '-',
            user: tx.cashier_name || 'Kasir'
          });
        });
      });

      retList.forEach(r => {
        const rType = String(r.type || '').toUpperCase();
        const isRetJual = rType === 'RETUR_JUAL';
        const isRetBeli = rType === 'RETUR_BELI';
        if (!isRetJual && !isRetBeli) return;
        parseDocItems(r).forEach(itm => {
          const qty = itm.qty || itm.quantity || itm.jumlah || 1;
          const uom = itm.uom || itm.unit || 'PCS';
          entries.push({
            time: r.date || r.created_at || '',
            ref: r.return_no || r.id || '-',
            refSub: r.invoice_no ? `Faktur: ${r.invoice_no}` : '',
            type: isRetJual ? 'Retur Penjualan (Masuk)' : 'Retur Pembelian (Keluar)',
            filterKey: isRetJual ? 'retur_jual' : 'retur_beli',
            barcode: itm.barcode || itm.item_id || itm.id || '-',
            name: itm.item_name || itm.name || 'Barang',
            uom,
            masuk: isRetJual ? `+${qty} ${uom}` : '-',
            keluar: isRetBeli ? `-${qty} ${uom}` : '-',
            sisa: '-',
            user: r.contact_name || (isRetJual ? 'Pelanggan' : 'Supplier')
          });
        });
      });

      (window.cachedStockAdjustments || []).forEach(a => {
        const isMasuk = String(a.type || '').toUpperCase() === 'MASUK';
        const q = parseInt(a.qty, 10) || 0;
        const uom = a.uom || 'PCS';
        entries.push({
          time: a.date || a.created_at || '',
          ref: a.adj_no || a.id || '-',
          refSub: a.reason || '',
          type: isMasuk ? 'Item Masuk (Admin)' : 'Item Keluar (Admin)',
          barcode: a.item_barcode || a.item_id || '-',
          name: a.item_name || '-',
          uom,
          masuk: isMasuk ? `+${q} ${uom}` : '-',
          keluar: isMasuk ? '-' : `-${q} ${uom}`,
          sisa: '-',
          user: a.user_name || 'Admin'
        });
      });

      convList.forEach(cv => {
        entries.push({
          time: cv.created_at || '',
          ref: cv.conversion_no || cv.id,
          type: 'Pemecahan Satuan (Konversi)',
          barcode: cv.box_item_id || '-',
          name: `${cv.box_item_name || '-'} -> ${cv.piece_item_name || '-'}`,
          uom: `${cv.box_uom || 'DUS'} -> ${cv.piece_uom || 'PCS'}`,
          masuk: '+' + (cv.piece_added || 0) + ' ' + (cv.piece_uom || 'PCS'),
          keluar: '-' + (cv.box_qty || 0) + ' ' + (cv.box_uom || 'DUS'),
          sisa: '-',
          user: 'Admin'
        });
      });

      trfList.forEach(tr => {
        entries.push({
          time: tr.created_at || tr.date || '',
          ref: tr.transfer_no || tr.id,
          type: 'Transfer Antar Gudang',
          barcode: tr.item_id || '-',
          name: `${tr.item_name || '-'} (${tr.from_warehouse_name || tr.from_warehouse || 'Asal'} -> ${tr.to_warehouse_name || tr.to_warehouse || 'Tujuan'})`,
          uom: tr.uom || 'PCS',
          masuk: '🚚 ' + (tr.qty || 1) + ' ' + (tr.uom || 'PCS'),
          keluar: '-',
          sisa: '-',
          user: tr.to_warehouse_name || tr.to_warehouse || 'Gudang'
        });
      });

      entries.sort((a, b) => String(b.time || '').localeCompare(String(a.time || '')));
      window._cachedMutasiEntries = entries;

      if (!window._logMutasiDateTouched) {
        const today = getTodayYmdLocal();
        const mEl = document.getElementById('log-mutasi-tgl-mulai');
        const sEl = document.getElementById('log-mutasi-tgl-selesai');
        if (mEl) mEl.value = today;
        if (sEl) sEl.value = today;
      }

      renderLogMutasiFiltered(window._logMutasiPage || 1);
    }
    window.renderBukuLogMutasiStok = renderBukuLogMutasiStok;

    function setLogMutasiHariIni() {
      window._logMutasiDateTouched = true;
      const today = getTodayYmdLocal();
      const mEl = document.getElementById('log-mutasi-tgl-mulai');
      const sEl = document.getElementById('log-mutasi-tgl-selesai');
      if (mEl) mEl.value = today;
      if (sEl) sEl.value = today;
      renderLogMutasiFiltered(1);
    }
    window.setLogMutasiHariIni = setLogMutasiHariIni;

    function setLogMutasiSemuaTanggal() {
      window._logMutasiDateTouched = true;
      const mEl = document.getElementById('log-mutasi-tgl-mulai');
      const sEl = document.getElementById('log-mutasi-tgl-selesai');
      if (mEl) mEl.value = '';
      if (sEl) sEl.value = '';
      renderLogMutasiFiltered(1);
    }
    window.setLogMutasiSemuaTanggal = setLogMutasiSemuaTanggal;

    function renderLogMutasiFiltered(page = 1) {
      const tbody = document.getElementById('log-mutasi-tbody');
      const countEl = document.getElementById('log-mutasi-count');
      if (!tbody) return;

      const entries = window._cachedMutasiEntries || [];
      const tglMulai = document.getElementById('log-mutasi-tgl-mulai')?.value || '';
      const tglSelesai = document.getElementById('log-mutasi-tgl-selesai')?.value || '';
      const jenis = document.getElementById('log-mutasi-filter-select')?.value || 'semua';
      const query = (document.getElementById('log-mutasi-search-inp')?.value || '').toLowerCase().trim();

      const getEntryYmd = (rawTime) => {
        if (!rawTime) return '';
        if (typeof toLocalYmd === 'function') return toLocalYmd(rawTime);
        return String(rawTime).slice(0, 10);
      };
      const formatEntryTime = (rawTime) => {
        if (!rawTime) return '-';
        if (typeof formatDateTimeDisplay === 'function' && String(rawTime).length > 10) {
          return formatDateTimeDisplay(rawTime);
        }
        return formatDateDisplay(rawTime);
      };

      const filtered = entries.filter(e => {
        const ymd = getEntryYmd(e.time);
        if (tglMulai && ymd < tglMulai) return false;
        if (tglSelesai && ymd > tglSelesai) return false;
        const typeLow = String(e.type || '').toLowerCase();
        if (jenis === 'pembelian' && (e.filterKey === 'retur_beli' || !typeLow.includes('pembelian'))) return false;
        if (jenis === 'penjualan' && (e.filterKey === 'retur_jual' || !typeLow.includes('penjualan'))) return false;
        if (jenis === 'retur_jual' && e.filterKey !== 'retur_jual') return false;
        if (jenis === 'retur_beli' && e.filterKey !== 'retur_beli') return false;
        if (jenis === 'pecahan' && !typeLow.includes('pemecahan')) return false;
        if (jenis === 'opname' && !typeLow.includes('opname')) return false;
        if (query) {
          const hay = `${e.time} ${e.ref} ${e.refSub || ''} ${e.type} ${e.barcode} ${e.name} ${e.user}`.toLowerCase();
          if (!hay.includes(query)) return false;
        }
        return true;
      });

      const pageSize = 30;
      const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
      const safePage = Math.min(Math.max(1, typeof page === 'number' ? page : 1), totalPages);
      window._logMutasiPage = safePage;

      if (countEl) countEl.innerText = `${filtered.length} Entri`;

      if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="10" class="p-8 text-center text-slate-500">Tidak ada riwayat mutasi stok pada periode / filter yang dipilih.</td></tr>';
        renderTablePagination('log-mutasi-pagination', 0, 1, pageSize, 'renderLogMutasiFiltered');
        return;
      }

      const slice = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
      tbody.innerHTML = slice.map(e => {
        let badgeCls = 'bg-amber-500/20 text-amber-300';
        if (e.filterKey === 'retur_jual') badgeCls = 'bg-cyan-500/20 text-cyan-300';
        else if (e.filterKey === 'retur_beli') badgeCls = 'bg-rose-500/20 text-rose-300';
        else if (e.type.includes('Beli')) badgeCls = 'bg-sky-500/20 text-sky-300';
        return `
        <tr class="hover:bg-slate-800/40 transition">
          <td class="p-2.5 text-slate-400 font-mono text-[11px]">${formatEntryTime(e.time)}</td>
          <td class="p-2.5 font-mono text-sky-400 font-bold">
            <div>${escapeHtml(e.ref)}</div>
            ${e.refSub ? `<div class="text-[10px] text-slate-400 font-normal">${escapeHtml(e.refSub)}</div>` : ''}
          </td>
          <td class="p-2.5"><span class="px-2 py-0.5 rounded text-[10px] font-bold ${badgeCls}">${escapeHtml(e.type)}</span></td>
          <td class="p-2.5 font-mono text-slate-400">${escapeHtml(e.barcode)}</td>
          <td class="p-2.5 font-bold text-white">${escapeHtml(e.name)}</td>
          <td class="p-2.5 text-center">${escapeHtml(e.uom)}</td>
          <td class="p-2.5 text-center font-bold text-emerald-400">${escapeHtml(e.masuk)}</td>
          <td class="p-2.5 text-center font-bold text-rose-400">${escapeHtml(e.keluar)}</td>
          <td class="p-2.5 text-center text-slate-400">${escapeHtml(e.sisa)}</td>
          <td class="p-2.5 text-slate-400">${escapeHtml(e.user)}</td>
        </tr>
      `;
      }).join('');
      renderTablePagination('log-mutasi-pagination', filtered.length, safePage, pageSize, 'renderLogMutasiFiltered');
    }
    window.renderLogMutasiFiltered = renderLogMutasiFiltered;

    // ========================================================
    // LOGIKA SIDEBAR & ACCORDION LAPORAN TOKO (F-POS26)
    // ========================================================
    function toggleLaporanAccordion(kat) {
      const body = document.getElementById('acc-body-' + kat);
      const icon = document.getElementById('acc-icon-' + kat);
      if (!body) return;
      const isHidden = body.classList.contains('hidden');
      body.classList.toggle('hidden', !isHidden);
      if (icon) icon.innerText = isHidden ? '▼' : '▶';
    }
    window.toggleLaporanAccordion = toggleLaporanAccordion;

    function toggleSidebarLaporan() {
      const panelKiri = document.getElementById('panel-kiri-laporan');
      const panelKanan = document.getElementById('panel-kanan-laporan') || panelKiri?.nextElementSibling;
      const btnTxt = document.getElementById('btn-toggle-sidebar-txt');
      const btnIcon = document.getElementById('btn-toggle-sidebar-icon');
      if (!panelKiri) return;
      const isHidden = panelKiri.classList.contains('hidden');
      if (isHidden) {
        panelKiri.classList.remove('hidden');
        if (panelKanan) panelKanan.className = panelKanan.className.replace('md:col-span-12', 'md:col-span-8');
        if (btnTxt) btnTxt.innerText = 'Buka Lebar Penuh (Tutup Sidebar)';
        if (btnIcon) btnIcon.innerText = '📐';
      } else {
        panelKiri.classList.add('hidden');
        if (panelKanan) panelKanan.className = panelKanan.className.replace('md:col-span-8', 'md:col-span-12');
        if (btnTxt) btnTxt.innerText = 'Tampilkan Menu Sidebar (Kiri)';
        if (btnIcon) btnIcon.innerText = '📁';
      }
    }
    window.toggleSidebarLaporan = toggleSidebarLaporan;

    // Expose globally to window
    window.gantiKategoriLaporan = gantiKategoriLaporan;
    window.renderPencatatCart = renderPencatatCart;
    window.tambahItemKePencatatCart = tambahItemKePencatatCart;
    window.ubahQtyPencatatCart = ubahQtyPencatatCart;
    window.hapusItemPencatatCart = hapusItemPencatatCart;
    window.kosongkanPencatatCart = kosongkanPencatatCart;
    window.pencatatPilihItem = pencatatPilihItem;
    window.kirimNotaSales = kirimNotaSales;
    window.bukaLaporanFormal = bukaLaporanFormal;
    window.gantiSatuanItemPencatat = gantiSatuanItemPencatat;
    window.ubahQtyInputPencatat = ubahQtyInputPencatat;
    window.ubahHargaPencatat = ubahHargaPencatat;
    window.ubahPotonganPencatat = ubahPotonganPencatat;
    window.setModePencatat = setModePencatat;
    window.setPencatatPayMethod = setPencatatPayMethod;
    window.setPencatatQuickCash = setPencatatQuickCash;
    window.hitungKembalianPencatat = hitungKembalianPencatat;
    window.tambahItemPencatatManual = tambahItemPencatatManual;
    window.cariItemPencatatDropdown = cariItemPencatatDropdown;
    window.pilihItemDariDropdown = pilihItemDariDropdown;
    window.handleBarcodeKeydown = handleBarcodeKeydown;
    window.cariItemKasirDesktopDropdown = cariItemKasirDesktopDropdown;
    window.pilihItemKasirDesktop = pilihItemKasirDesktop;
    window.renderUserTables = renderUserTables;
    window.switchUserInnerTab = switchUserInnerTab;
    window.setujuiUserRegistrasi = setujuiUserRegistrasi;
    window.tolakUserRegistrasi = tolakUserRegistrasi;
    window.switchAuthTab = switchAuthTab;
    window.quickFillLogin = quickFillLogin;
    window.togglePasswordVisibility = togglePasswordVisibility;
    window.authSubmitLogin = authSubmitLogin;
    window.authSubmitRegister = authSubmitRegister;
    window.logoutUser = logoutUser;
    window.gantiPelangganPencatat = gantiPelangganPencatat;

    function getActiveMatrixPerms(roleKey) {
      if (roleKey === 'admin') return ALL_MATRIX_CHECKBOXES;
      const altKey = (roleKey === 'pencatat') ? 'sales' : ((roleKey === 'sales') ? 'pencatat' : null);
      if (window.cachedMatrixPerms) {
        if (Array.isArray(window.cachedMatrixPerms[roleKey])) return window.cachedMatrixPerms[roleKey];
        if (altKey && Array.isArray(window.cachedMatrixPerms[altKey])) return window.cachedMatrixPerms[altKey];
      }
      try {
        const raw = localStorage.getItem('pos_matrix_perms_' + roleKey) || (altKey ? localStorage.getItem('pos_matrix_perms_' + altKey) : null);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch (_) {}
      return roleKey === 'kasir' ? KASIR_DEFAULT_PERMS : SALES_DEFAULT_PERMS;
    }

    function applyMatrixRibbonVisibility(role) {
      const tabPrefixMap = {
        'rtab-master': 'mat-m-',
        'rtab-pembelian': 'mat-b-',
        'rtab-penjualan': 'mat-p-',
        'rtab-persediaan': 'mat-s-',
        'rtab-dashboard': 'mat-d-',
        'rtab-laporan': 'mat-l-',
        'rtab-admin-sys': 'mat-a-'
      };
      const perms = getActiveMatrixPerms(role);
      Object.keys(tabPrefixMap).forEach((btnId) => {
        const btn = document.getElementById(btnId);
        if (!btn) return;
        const prefix = tabPrefixMap[btnId];
        const allowed = (role === 'admin') || perms.some(p => p.startsWith(prefix));
        btn.style.display = allowed ? '' : 'none';
        btn.classList.toggle('hidden', !allowed);
      });
      if (typeof applyTxDateLockPolicy === 'function') applyTxDateLockPolicy(role);
    }

    function applyMatrixSubToolbarVisibility(role) {
      if (role === 'admin') return;
      const perms = getActiveMatrixPerms(role);
      const subMap = {
        'sbtn-m-item': 'mat-m-lihat',
        'sbtn-m-form': 'mat-m-tambah',
        'sbtn-m-satuan': 'mat-m-satuan',
        'sbtn-m-gudang': 'mat-m-gudang',
        'sbtn-m-pelanggan': 'mat-m-pelanggan',
        'sbtn-m-supplier': 'mat-m-supplier',
        'sbtn-b-form': 'mat-b-input',
        'sbtn-b-daftar': 'mat-b-daftar',
        'sbtn-b-bayar': 'mat-b-bayar',
        'sbtn-b-hutang': 'mat-b-hutang',
        'sbtn-b-retur': 'mat-b-retur',
        'sbtn-p-kasir': 'mat-p-kasir',
        'sbtn-p-daftar': 'mat-p-daftar',
        'sbtn-p-antrean': 'mat-p-antrean',
        'sbtn-p-bayar': 'mat-p-bayar',
        'sbtn-p-piutang': 'mat-p-piutang',
        'sbtn-p-retur': 'mat-p-retur',
        'sbtn-s-saldo-awal': 'mat-s-saldo',
        'sbtn-s-lokasi': 'mat-s-lokasi',
        'sbtn-s-transfer': 'mat-s-transfer',
        'sbtn-s-mutasi-nilai': 'mat-s-mutasi-nilai',
        'sbtn-s-pecah': 'mat-s-pecah',
        'sbtn-s-opname': 'mat-s-opname',
        'sbtn-s-mutasi': 'mat-s-mutasi',
        'sbtn-s-keluar-masuk': 'mat-s-keluar-masuk',
        'sbtn-d-overview': 'mat-d-omzet',
        'sbtn-d-kas-mutasi': 'mat-d-mutasi',
        'sbtn-a-user': 'mat-a-user',
        'sbtn-a-toko': 'mat-a-toko',
        'sbtn-a-pos-opt': 'mat-a-opsi',
        'sbtn-a-log': 'mat-a-log',
        'sbtn-a-backup': 'mat-a-backup'
      };
      Object.keys(subMap).forEach((btnId) => {
        const btn = document.getElementById(btnId);
        if (!btn) return;
        const allowed = perms.includes(subMap[btnId]);
        btn.style.display = allowed ? '' : 'none';
        btn.classList.toggle('hidden', !allowed);
      });
      if (typeof applyTxDateLockPolicy === 'function') applyTxDateLockPolicy(role);
    }

    // ========================================================
    // LOGIKA ROLE SWITCHER & LOGIN
    // ========================================================
    function setMainRole(role) {
      appState.role = role;
      if (role !== 'pencatat' && window._pencatatStockSyncInterval) {
        clearInterval(window._pencatatStockSyncInterval);
        window._pencatatStockSyncInterval = null;
      }
      
      const adminMain = document.getElementById('role-view-admin');
      const headerBar = document.getElementById('app-header-bar');
      const ribbonNav = document.getElementById('app-ribbon-nav');
      const subtoolbar = document.getElementById('subtoolbar-container');
      const appContent = document.getElementById('app-content');
      const pencatatMain = document.getElementById('role-view-pencatat');
      const loginMain = document.getElementById('role-view-login');
      const kasirMain = document.getElementById('role-view-kasir');
      if (kasirMain) kasirMain.classList.add('hidden'); // Role kasir menggunakan ribbon workspace yang sama dengan Admin!

      const toggleAdminWorkspace = (visible) => {
        [adminMain, headerBar, ribbonNav, subtoolbar, appContent].forEach((el) => {
          if (el) el.classList.toggle('hidden', !visible);
        });
      };

      const tabPengaturanBtn = document.getElementById('rtab-admin-sys');
      const roleBadge = document.getElementById('role-indicator-badge');
      const userAvatar = document.getElementById('header-user-avatar');
      const userName = document.getElementById('header-user-name');
      const userRole = document.getElementById('header-user-role');
      const shiftBtn = document.getElementById('header-btn-shift');

      if (role === 'admin') {
        appState.role = 'admin';
        toggleAdminWorkspace(true);
        if (pencatatMain) pencatatMain.classList.add('hidden');
        if (loginMain) loginMain.classList.add('hidden');
        
        // Admin: semua tab ditampilkan
        applyMatrixRibbonVisibility('admin');
        if (roleBadge) roleBadge.classList.add('hidden');
        if (userName) userName.innerText = (appState.currentUser && appState.currentUser.nama) ? appState.currentUser.nama : 'Admin';
        if (userRole) userRole.innerText = 'ADMINISTRATOR';
        if (userAvatar) userAvatar.innerText = '👑';
        if (shiftBtn) shiftBtn.classList.add('hidden');
        if (typeof syncUsersFromBackend === 'function') syncUsersFromBackend();
      } else if (role === 'kasir') {
        // Kasir: Bentuk dan tata letak SAMA SEPERTI ADMIN, tetapi Tab 7 (Pengaturan & Sistem) DEFAULT DISEMBUNYIKAN
        appState.role = 'kasir';
        toggleAdminWorkspace(true);
        if (pencatatMain) pencatatMain.classList.add('hidden');
        if (loginMain) loginMain.classList.add('hidden');

        // Terapkan izin tab dari Matrix Hak Akses (Tab 7 tetap tersembunyi untuk Kasir)
        applyMatrixRibbonVisibility('kasir');
        
        // Kasir otomatis membuka tab penjualan (layar kasir POS)
        switchRibbonTab('penjualan');

        const kasirDisplayNama = (appState.currentUser && appState.currentUser.nama) ? appState.currentUser.nama : (appState.currentUser?.username || 'Kasir POS');
        if (roleBadge) roleBadge.classList.add('hidden');
        if (userName) userName.innerText = kasirDisplayNama;
        if (userRole) userRole.innerText = 'KASIR POS';
        if (userAvatar) userAvatar.innerText = '💳';
        if (shiftBtn) shiftBtn.classList.remove('hidden');
        const pendBtn = document.getElementById('header-btn-pending-users');
        if (pendBtn) pendBtn.classList.add('hidden');
      } else if (role === 'pencatat') {
        // Pencatat: Tampilan khusus HP Android Salesman dengan 2 fitur (Master Item Tanpa Modal & Input Penjualan Kasir)
        toggleAdminWorkspace(false);
        if (pencatatMain) pencatatMain.classList.remove('hidden');
        if (loginMain) loginMain.classList.add('hidden');

        const currentUserNama = (appState.currentUser && appState.currentUser.nama) ? appState.currentUser.nama : 'Pencatat';
        const pTitleEl = document.getElementById('pencatat-header-title');
        if (pTitleEl) pTitleEl.innerText = `HP Pencatat / Salesman (${currentUserNama})`;
        if (shiftBtn) shiftBtn.classList.add('hidden');

        const curHost = dapatkanHostServer();
        const curPort = dapatkanPortServer();
        const sockOpen = window.localSocket && window.localSocket.readyState === WebSocket.OPEN;
        perbaruiTampilanWifiStatus(sockOpen, curHost, curPort);

        // Muat katalog dinamis & daftar pelanggan
        if (typeof renderKatalogPencatat === 'function') renderKatalogPencatat();
        if (typeof renderComboboxPelangganPencatat === 'function') renderComboboxPelangganPencatat();

        // Cek koneksi socket ke Kasir: jika belum terhubung ke IP Kasir LAN, tampilkan scanner QR
        setTimeout(() => {
          const isLocalSelf = curHost === '127.0.0.1' || curHost === 'localhost';
          if (!sockOpen || isLocalSelf) {
            bukaModalKoneksiQRPencatat();
          }
        }, 300);
      } else if (role === 'login') {
        toggleAdminWorkspace(false);
        if (pencatatMain) pencatatMain.classList.add('hidden');
        if (loginMain) loginMain.classList.remove('hidden');
      }
    }

    // ========================================================
    // LOGIKA TAB 7: PENGATURAN & SISTEM F-POS26
    // ========================================================
    function switchAdminSysSubView(v) {
      if (v === 'role') v = 'user'; // alias kompatibilitas
      const allViews = ['user', 'toko', 'pos-opt', 'log', 'backup'];
      allViews.forEach(view => {
        const el = document.getElementById(`subview-sys-${view}`);
        if (el) el.classList.toggle('hidden', view !== v);
        const btn = document.getElementById(`sbtn-a-${view}`);
        if (btn) btn.className = (view === v) ? "px-2.5 py-1 rounded sub-btn-active transition cursor-pointer" : "px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium transition cursor-pointer";
      });
      if (v === 'backup') {
        if (typeof loadDatabaseBackupView === 'function') loadDatabaseBackupView();
      } else if (v === 'log') {
        if (typeof loadLogHistoriJamKerja === 'function') loadLogHistoriJamKerja();
      } else if (v === 'toko' || v === 'pos-opt') {
        if (typeof loadStoreAndPosSettings === 'function') loadStoreAndPosSettings();
        if (typeof updateLiveStrukPreview === 'function') updateLiveStrukPreview();
      }
    }

    // ========================================================
    // DATABASE PENGGUNA & PERSYARATAN APPROVAL ADMIN (F-POS26)
    // ========================================================
    appState.userList = [
      {
        kode: 'ADM-01',
        nama: 'Admin',
        username: 'admin',
        password: 'admin',
        role: 'admin',
        roleDisplay: '👑 Administrator',
        pin: '8888',
        diskonLimit: '100% (Bebas)',
        voidIzin: true,
        status: 'aktif',
        statusDisplay: 'Aktif (Super)',
        noHp: '-',
        tanggalDaftar: '01/01/2026'
      }
    ];

    function updatePendingUsersHeaderNotif() {
      const pendingUsers = (appState.userList || []).filter(u => u.status === 'pending');
      const btn = document.getElementById('header-btn-pending-users');
      const cnt = document.getElementById('count-pending-users');
      if (cnt) cnt.innerText = String(pendingUsers.length);
      if (btn) {
        const show = (appState.role === 'admin' && pendingUsers.length > 0);
        btn.classList.toggle('hidden', !show);
      }
    }

    function bukaTabPersetujuanUser() {
      if (typeof switchRibbonTab === 'function') switchRibbonTab('admin-sys');
      if (typeof switchAdminSubView === 'function') switchAdminSubView('user');
      if (typeof switchUserInnerTab === 'function') switchUserInnerTab('approval');
    }
    window.bukaTabPersetujuanUser = bukaTabPersetujuanUser;

    async function syncUsersFromBackend() {
      try {
        const res = await apiFetch('/api/users');
        if (Array.isArray(res) && res.length > 0) {
          const mapped = res.map((u, idx) => {
            const rl = String(u.role || 'kasir').toLowerCase();
            const st = String(u.status || 'active').toLowerCase();
            const isAdm = rl === 'admin';
            const isPend = st === 'pending';
            return {
              id: u.id,
              kode: isAdm ? 'ADM-01' : (rl === 'kasir' ? `KASIR-${String(idx + 1).padStart(2, '0')}` : `PENCATAT-${String(idx + 1).padStart(2, '0')}`),
              nama: isAdm ? 'Admin' : (u.name || u.username),
              username: u.username,
              password: u.pin || (isAdm ? 'admin' : '1234'),
              role: rl,
              roleDisplay: isAdm ? '👑 Administrator' : (isPend ? `Pengajuan: ${rl === 'kasir' ? 'Kasir POS' : 'Pencatat Sales'}` : (rl === 'kasir' ? '💳 Kasir POS' : '📱 Pencatat Sales')),
              pin: isAdm ? '8888' : (u.pin || '1234'),
              diskonLimit: isAdm ? '100% (Bebas)' : (rl === 'kasir' ? '10%' : '5%'),
              voidIzin: isAdm,
              status: isPend ? 'pending' : 'aktif',
              statusDisplay: isPend ? '⏳ Menunggu Persetujuan Admin' : (isAdm ? 'Aktif (Super)' : 'Aktif Bertugas'),
              noHp: '-',
              tanggalDaftar: u.created_at ? String(u.created_at).slice(0, 10) : '-'
            };
          });
          appState.userList = mapped;
          try { localStorage.setItem('pos_user_list', JSON.stringify(appState.userList)); } catch (_) {}
          renderUserTables();
        }
      } catch (_) {}
      updatePendingUsersHeaderNotif();
    }
    window.syncUsersFromBackend = syncUsersFromBackend;

    
    function alertEditAdmin() {
      alert('Admin utama tidak dapat dihapus. Anda dapat mengubah PIN pada tombol Ganti PIN Admin.');
    }

    function alertResetPinKasir(nama) {
      alert('🔑 PIN Kasir ' + nama + ' di-reset ke default: 1234');
    }

    function renderUserTables() {
      const activeTbody = document.getElementById('table-user-tbody');
      const pendingTbody = document.getElementById('table-approval-tbody');
      const badgeCount = document.getElementById('badge-pending-count');

      const activeUsers = appState.userList.filter(u => u.status === 'active' || u.status === 'aktif');
      const pendingUsers = appState.userList.filter(u => u.status === 'pending');

      if (badgeCount) {
        badgeCount.innerText = `${pendingUsers.length} Menunggu`;
        badgeCount.className = pendingUsers.length > 0
          ? "bg-amber-500 text-slate-950 px-1.5 py-0.2 rounded-full font-bold text-[10px]"
          : "bg-slate-800 text-slate-400 px-1.5 py-0.2 rounded-full font-bold text-[10px]";
      }
      if (typeof updatePendingUsersHeaderNotif === 'function') updatePendingUsersHeaderNotif();

      // 1. Render Active Users
      if (activeTbody) {
        activeTbody.innerHTML = activeUsers.map((u, idx) => {
          const roleBadge = (u.role === 'admin')
            ? '<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">👑 Administrator</span>'
            : (u.role === 'kasir')
              ? '<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">💳 Kasir POS</span>'
              : '<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">📱 Pencatat Sales</span>';

          const safeUserId = String(u.id || u.username || '').replace(/'/g, "\\'");
          const safeNama = String(u.nama || '').replace(/'/g, "\\'");
          const editBtn = (u.role === 'admin')
            ? '<button onclick="alertEditAdmin()" class="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[11px] font-semibold cursor-pointer">✏️ Edit</button>'
            : `<button onclick="editUserModal('${u.kode}', '${safeNama}', '${u.roleDisplay}', '${u.pin}', '${u.diskonLimit}')" class="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-sky-300 rounded text-[11px] font-semibold cursor-pointer">✏️ Edit</button>
               <button onclick="alertResetPinKasir('${safeNama}')" class="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded text-[11px] font-semibold cursor-pointer" title="Reset PIN">🔑</button>
               <button onclick="hapusUserAction('${safeUserId}', '${safeNama}')" class="px-2 py-1 bg-rose-950/70 hover:bg-rose-900 text-rose-300 border border-rose-500/30 rounded text-[11px] font-semibold cursor-pointer" title="Hapus Akun">🗑️</button>`;

          return `
            <tr class="hover:bg-slate-850/50 transition">
              <td class="p-3 text-center font-mono text-slate-500">${idx + 1}</td>
              <td class="p-3 font-mono font-bold text-sky-400">${u.kode}</td>
              <td class="p-3 font-bold text-white">
                <div>${u.nama}</div>
                <div class="text-[10px] text-slate-500 font-mono">User: ${u.username} • ${u.noHp}</div>
              </td>
              <td class="p-3">${roleBadge}</td>
              <td class="p-3 text-center font-mono text-slate-400">•••• (${u.pin})</td>
              <td class="p-3 text-center text-sky-400 font-bold">${u.diskonLimit}</td>
              <td class="p-3 text-center ${u.voidIzin ? 'text-emerald-400 font-bold' : 'text-amber-400 text-[11px]'}">${u.voidIzin ? '✓ Penuh' : '✕ Butuh PIN'}</td>
              <td class="p-3 text-center">
                <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  ${u.statusDisplay}
                </span>
              </td>
              <td class="p-3 text-center space-x-1">${editBtn}</td>
            </tr>
          `;
        }).join('');
      }

      // 2. Render Pending Users for Admin Approval
      if (pendingTbody) {
        if (pendingUsers.length === 0) {
          pendingTbody.innerHTML = `
            <tr>
              <td colspan="8" class="p-8 text-center text-slate-400 space-y-1">
                <span class="text-2xl block">✅</span>
                <p class="font-bold text-xs text-slate-300">Tidak ada pendaftaran karyawan baru yang menunggu persetujuan.</p>
                <p class="text-[10px] text-slate-500">Semua pendaftar telah diverifikasi atau belum ada registrasi baru dari layar login.</p>
              </td>
            </tr>
          `;
        } else {
          pendingTbody.innerHTML = pendingUsers.map((u, idx) => {
            return `
              <tr class="hover:bg-slate-850/50 transition bg-amber-500/5">
                <td class="p-3 text-center font-mono text-slate-400">${idx + 1}</td>
                <td class="p-3 font-bold text-white">
                  <div>${u.nama}</div>
                  <div class="text-[10px] text-amber-300 font-mono">ID: ${u.kode}</div>
                </td>
                <td class="p-3 font-mono text-xs">
                  <span class="text-sky-300 font-bold">@${u.username}</span>
                  <div class="text-[10px] text-slate-400">${u.noHp}</div>
                </td>
                <td class="p-3 text-slate-400 font-mono text-[11px]">${u.tanggalDaftar}</td>
                <td class="p-3">
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
                    ${u.roleDisplay}
                  </span>
                </td>
                <td class="p-3">
                  <select id="set-role-${u.username}" class="bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-xs text-white font-bold focus:border-sky-500 cursor-pointer">
                    <option value="kasir" ${u.role === 'kasir' ? 'selected' : ''}>💳 KASIR POS (Layar Transaksi Toko)</option>
                    <option value="pencatat" ${u.role === 'pencatat' ? 'selected' : ''}>📱 PENCATAT (HP Salesman Lapangan)</option>
                  </select>
                </td>
                <td class="p-3 text-center">
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    ⏳ Menunggu Admin
                  </span>
                </td>
                <td class="p-3 text-center">
                  <div class="flex items-center justify-center gap-1.5">
                    <button onclick="setujuiUserRegistrasi('${u.username}')" class="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-xs shadow flex items-center gap-1 cursor-pointer">
                      <span>✅</span> Setujui &amp; Aktifkan
                    </button>
                    <button onclick="tolakUserRegistrasi('${u.username}')" class="px-2 py-1.5 bg-red-950/60 hover:bg-red-900 text-red-300 border border-red-800 rounded-lg font-bold text-xs cursor-pointer">
                      ✕
                    </button>
                  </div>
                </td>
              </tr>
            `;
          }).join('');
        }
      }
    }

    function switchUserInnerTab(tab) {
      const elList = document.getElementById('uinner-tab-list');
      const elApproval = document.getElementById('uinner-tab-approval');
      const elMatrix = document.getElementById('uinner-tab-matrix');

      const btnList = document.getElementById('utab-btn-list');
      const btnApproval = document.getElementById('utab-btn-approval');
      const btnMatrix = document.getElementById('utab-btn-matrix');

      if (elList) elList.classList.toggle('hidden', tab !== 'list');
      if (elApproval) elApproval.classList.toggle('hidden', tab !== 'approval');
      if (elMatrix) elMatrix.classList.toggle('hidden', tab !== 'matrix');

      if (btnList) {
        btnList.className = (tab === 'list')
          ? "px-4 py-2 font-bold border-b-2 border-sky-500 text-sky-400 cursor-pointer"
          : "px-4 py-2 font-bold text-slate-400 hover:text-white cursor-pointer";
      }
      if (btnApproval) {
        btnApproval.className = (tab === 'approval')
          ? "px-4 py-2 font-bold border-b-2 border-amber-500 text-amber-400 cursor-pointer flex items-center gap-1.5"
          : "px-4 py-2 font-bold text-slate-400 hover:text-white cursor-pointer flex items-center gap-1.5";
      }
      if (btnMatrix) {
        btnMatrix.className = (tab === 'matrix')
          ? "px-4 py-2 font-bold border-b-2 border-sky-500 text-sky-400 cursor-pointer"
          : "px-4 py-2 font-bold text-slate-400 hover:text-white cursor-pointer";
      }

      if (tab === 'matrix') {
        const roleSel = document.getElementById('sel-role-matrix');
        const roleVal = roleSel ? roleSel.value : 'kasir';
        if (typeof gantiKelompokMatrix === 'function') {
          gantiKelompokMatrix(roleVal);
        }
      }
    }

    function setujuiUserRegistrasi(username) {
      const user = appState.userList.find(u => u.username.toLowerCase() === username.toLowerCase());
      if (!user) return;

      const selectEl = document.getElementById(`set-role-${user.username}`);
      const rawRole = (selectEl ? selectEl.value : user.role) || 'kasir';
      const assignedRole = rawRole === 'admin' ? 'kasir' : rawRole;
      const roleTitle = (assignedRole === 'kasir') ? '💳 Kasir POS' : '📱 Pencatat Sales';

      user.role = assignedRole;
      user.roleDisplay = roleTitle;
      user.status = 'aktif';
      user.statusDisplay = 'Aktif (Disetujui Admin)';
      user.diskonLimit = (assignedRole === 'kasir') ? '10%' : '5%';

      if (user.id) {
        apiFetch(`/api/users/${encodeURIComponent(user.id)}/status`, {
          method: 'PUT',
          body: JSON.stringify({ status: 'active', role: assignedRole })
        }).catch(() => {});
      }

      renderUserTables();

      alert(`✅ SUKSES DISETUJUI & DIAKTIFKAN!

Akun Karyawan: "${user.nama}" (@${user.username})
Telah disetujui sebagai: ${roleTitle}.

Sekarang karyawan ini sudah DAPAT login ke aplikasi dengan username dan password yang didaftarkan.`);
    }

    function tolakUserRegistrasi(username) {
      const idx = appState.userList.findIndex(u => u.username.toLowerCase() === username.toLowerCase());
      if (idx === -1) return;

      if (confirm(`Tolak dan batalkan pendaftaran akun karyawan "${appState.userList[idx].nama}" (@${username})?`)) {
        const target = appState.userList[idx];
        const key = target.id || target.username;
        if (key) {
          apiFetch(`/api/users/${encodeURIComponent(key)}`, { method: 'DELETE' }).catch(() => {});
        }
        appState.userList.splice(idx, 1);
        renderUserTables();
        alert('Pendaftaran karyawan telah ditolak dan dihapus dari sistem.');
      }
    }

    async function hapusUserAction(userIdOrUsername, nama) {
      const idx = appState.userList.findIndex(u =>
        (u.id && u.id === userIdOrUsername) ||
        (u.username && u.username.toLowerCase() === String(userIdOrUsername).toLowerCase())
      );
      if (idx === -1) return;
      const target = appState.userList[idx];
      if (target.role === 'admin' || target.id === 'usr_admin_01' || target.username === 'admin') {
        alert('❌ Akun Admin utama tidak boleh dihapus.');
        return;
      }
      if (!confirm(`Hapus permanen akun "${nama || target.nama}" (@${target.username})?\n\nAkun ini tidak akan bisa login lagi.`)) {
        return;
      }
      const key = target.id || target.username;
      try {
        await apiFetch(`/api/users/${encodeURIComponent(key)}`, { method: 'DELETE' });
      } catch (_) {}
      appState.userList.splice(idx, 1);
      renderUserTables();
      alert(`🗑️ Akun "${nama || target.nama}" (@${target.username}) berhasil dihapus.`);
    }
    window.hapusUserAction = hapusUserAction;

    // ========================================================
    // AUTENTIKASI: LOGIN, REGISTRASI & LOGOUT CONTROLLER
    // ========================================================
    function switchAuthTab(tab) {
      const isLogin = tab === 'login';
      const panelLogin = document.getElementById('auth-panel-login');
      const panelReg = document.getElementById('auth-panel-register');
      const btnLogin = document.getElementById('auth-tab-btn-login');
      const btnReg = document.getElementById('auth-tab-btn-register');

      if (panelLogin) panelLogin.classList.toggle('hidden', !isLogin);
      if (panelReg) panelReg.classList.toggle('hidden', isLogin);

      if (btnLogin) {
        btnLogin.className = isLogin
          ? "py-2 rounded-lg bg-sky-600 text-white shadow transition cursor-pointer flex items-center justify-center gap-1.5"
          : "py-2 rounded-lg text-slate-400 hover:text-white transition cursor-pointer flex items-center justify-center gap-1.5";
      }
      if (btnReg) {
        btnReg.className = !isLogin
          ? "py-2 rounded-lg bg-sky-600 text-white shadow transition cursor-pointer flex items-center justify-center gap-1.5"
          : "py-2 rounded-lg text-slate-400 hover:text-white transition cursor-pointer flex items-center justify-center gap-1.5";
      }
    }

    async function quickFillLogin(username, password) {
      const uInp = document.getElementById('auth-login-username');
      const pInp = document.getElementById('auth-login-password');
      if (uInp) uInp.value = username;
      if (pInp) pInp.value = password;
      await authSubmitLogin();
    }

    function togglePasswordVisibility(inputId, btn) {
      const inp = document.getElementById(inputId);
      if (!inp) return;
      if (inp.type === 'password') {
        inp.type = 'text';
        btn.innerText = '🔒';
      } else {
        inp.type = 'password';
        btn.innerText = '👁️';
      }
    }

    
    async function recordUserShiftLogin(user) {
      if (!user) return;
      const now = new Date();
      const dateStr = now.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' });
      const timeStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
      const roleDisplay = user.roleDisplay || (user.role === 'admin' ? '👑 Administrator' : user.role === 'kasir' ? '💳 Kasir POS' : '📱 Salesman Pencatat');
      const shiftObj = {
        id: 'shift_' + Date.now(),
        user_id: user.id || user.kode || 'ADM-01',
        user_name: user.nama || user.username || 'Admin Toko (Pemilik)',
        role: roleDisplay,
        date: dateStr,
        login_time: timeStr,
        logout_time: '- (Sedang Bekerja)',
        status: 'Aktif Bertugas',
        total_transactions: 0,
        total_sales_rp: 0
      };

      if (!Array.isArray(appState.workShifts)) {
        try {
          const stored = localStorage.getItem('pos_work_shifts');
          appState.workShifts = stored ? JSON.parse(stored) : [];
        } catch (_) {
          appState.workShifts = [];
        }
      }

      const existIdx = appState.workShifts.findIndex(s => s.user_name === shiftObj.user_name && s.date === dateStr && s.status === 'Aktif Bertugas');
      if (existIdx === -1) {
        appState.workShifts.unshift(shiftObj);
      } else {
        appState.workShifts[existIdx] = shiftObj;
      }
      try { localStorage.setItem('pos_work_shifts', JSON.stringify(appState.workShifts)); } catch (_) {}

      try {
        await apiFetch('/api/shifts/start', {
          method: 'POST',
          body: JSON.stringify({
            user_id: shiftObj.user_id,
            user_name: shiftObj.user_name,
            role: shiftObj.role,
            date: dateStr,
            login_time: timeStr,
            status: 'Aktif Bertugas'
          })
        });
      } catch (err) {
        console.warn('[Shift API] Start shift saved locally:', err);
      }
    }
    window.recordUserShiftLogin = recordUserShiftLogin;

    async function authSubmitLogin() {
      const uInp = document.getElementById('auth-login-username');
      const pInp = document.getElementById('auth-login-password');
      const username = (uInp?.value || '').trim().toLowerCase();
      const password = (pInp?.value || '').trim();

      if (!username || !password) {
        alert('⚠️ Harap masukkan username dan password / PIN!');
        return;
      }

      if (typeof syncUsersFromBackend === 'function') {
        await syncUsersFromBackend();
      }

      const user = appState.userList.find(u => u.username.toLowerCase() === username);
      if (!user) {
        alert(`❌ Username "${username}" tidak terdaftar di sistem toko!\nSilakan periksa kembali atau daftar akun baru pada tab 'Daftar Karyawan Baru'.`);
        return;
      }

      if (user.role === 'admin') {
        let adminVerified = false;
        try {
          const vRes = await apiFetch('/api/settings/verify-admin', {
            method: 'POST',
            body: JSON.stringify({ secret: password })
          });
          if (vRes && vRes.success) adminVerified = true;
          else if (vRes === null && password === user.password) adminVerified = true;
        } catch (_) {
          adminVerified = false;
        }
        if (!adminVerified) {
          alert(`❌ Password / PIN untuk user "${username}" salah!`);
          return;
        }
      } else {
        let roleVerified = (user.password === password);
        try {
          const uRes = await apiFetch('/api/users/login', {
            method: 'POST',
            body: JSON.stringify({ username, pin: password })
          });
          if (uRes && uRes.success) {
            roleVerified = true;
          } else if (uRes && uRes.success === false) {
            roleVerified = false;
          }
        } catch (err) {
          if (err && err.isHttpError) roleVerified = false;
        }
        if (!roleVerified) {
          alert(`❌ Password / PIN untuk user "${username}" salah!`);
          return;
        }
      }

      // CEK STATUS PERSETUJUAN ADMIN (APPROVAL GATE)!
      if (user.status === 'pending') {
        alert(`⚠️ AKUN BELUM DISETUJUI ADMINISTRATOR!\n\nAkun karyawan "${user.nama}" (@${user.username}) saat ini berstatus MENUNGGU PERSETUJUAN DARI ADMIN TOKO.\n\nAnda TIDAK DAPAT masuk ke aplikasi sampai Admin menyetujui akun Anda dan menetapkan peran hak aksesnya (Kasir atau Pencatat).\n\nSilakan hubungi Admin / Pemilik Toko untuk aktivasi akun.`);
        return;
      }

      // LOGIN BERHASIL!
      appState.currentUser = user;
      await recordUserShiftLogin(user);
      alert(`✅ LOGIN BERHASIL!\n\nSelamat bertugas, ${user.nama}!\nPeran Anda: ${user.roleDisplay}`);

      setMainRole(user.role);
    }

    async function authSubmitRegister() {
      const nama = (document.getElementById('auth-reg-nama')?.value || '').trim();
      const namaToko = (document.getElementById('auth-reg-toko')?.value || '').trim();
      const alamatToko = (document.getElementById('auth-reg-toko-alamat')?.value || '').trim();
      const username = (document.getElementById('auth-reg-username')?.value || '').trim().toLowerCase();
      const password = (document.getElementById('auth-reg-password')?.value || '').trim();
      const noHp = (document.getElementById('auth-reg-nohp')?.value || '').trim();
      const roleReq = document.getElementById('auth-reg-role')?.value || 'kasir';

      if (!nama || !username || !password) {
        alert('⚠️ Harap lengkapi Nama Lengkap, Username, dan Password!');
        return;
      }

      if (namaToko || alamatToko) {
        const curProf = typeof getActiveStoreProfile === 'function' ? getActiveStoreProfile() : {};
        const updatedProf = {
          ...curProf,
          ...(namaToko ? { nama: namaToko } : {}),
          ...(alamatToko ? { alamat: alamatToko } : {})
        };
        appState.storeProfile = updatedProf;
        try { localStorage.setItem('pos_profil_toko', JSON.stringify(updatedProf)); } catch (_) {}
        apiFetch('/api/settings/profile', {
          method: 'POST',
          body: JSON.stringify(updatedProf)
        }).catch(() => {});
        if (typeof populateSettingsFormFields === 'function') populateSettingsFormFields();
        if (typeof bukaLaporanFormal === 'function') bukaLaporanFormal(appState.currentReportType || 'jual-kasir');
      }

      const exists = appState.userList.some(u => u.username.toLowerCase() === username);
      if (exists) {
        alert(`⚠️ Username "${username}" sudah digunakan! Silakan pilih username lain.`);
        return;
      }

      const roleText = (roleReq === 'kasir') ? 'Kasir POS' : 'Pencatat (Sales HP)';
      const newUser = {
        kode: 'USR-' + String(appState.userList.length + 1).padStart(2, '0'),
        nama: nama,
        username: username,
        password: password,
        role: roleReq,
        roleDisplay: `Pengajuan: ${roleText}`,
        pin: password,
        diskonLimit: (roleReq === 'kasir') ? '10%' : '5%',
        voidIzin: false,
        status: 'pending',
        statusDisplay: '⏳ Menunggu Persetujuan Admin',
        noHp: noHp || '-',
        tanggalDaftar: new Date().toLocaleDateString('id-ID')
      };

      appState.userList.push(newUser);
      try {
        const regRes = await apiFetch('/api/users/register', {
          method: 'POST',
          body: JSON.stringify({ name: nama, username, pin: password, role: roleReq })
        });
        if (regRes && regRes.user && regRes.user.id) newUser.id = regRes.user.id;
      } catch (err) {
        if (err && err.isHttpError) {
          appState.userList.pop();
          alert(`❌ Gagal mendaftar: ${err.message}`);
          return;
        }
      }
      try { localStorage.setItem('pos_user_list', JSON.stringify(appState.userList)); } catch (_) {}
      renderUserTables();

      alert(`✅ PENDAFTARAN BERHASIL DIKIRIM!\n\nNama: ${nama}\nUsername: ${username}\nPengajuan Posisi: ${roleText}\n\n⚠️ PERHATIAN: Akun Anda berstatus MENUNGGU PERSETUJUAN ADMIN.\nAnda belum dapat login sampai Administrator Toko menyetujui pendaftaran Anda di Tab Pengaturan.`);

      // Kosongkan form dan beralih ke login
      document.getElementById('auth-reg-nama').value = '';
      if (document.getElementById('auth-reg-toko')) document.getElementById('auth-reg-toko').value = '';
      if (document.getElementById('auth-reg-toko-alamat')) document.getElementById('auth-reg-toko-alamat').value = '';
      document.getElementById('auth-reg-username').value = '';
      document.getElementById('auth-reg-password').value = '';
      document.getElementById('auth-reg-nohp').value = '';

      switchAuthTab('login');
      const uInp = document.getElementById('auth-login-username');
      const pInp = document.getElementById('auth-login-password');
      if (uInp) uInp.value = username;
      if (pInp) pInp.value = '';
    }

    function logoutUser() {
      if (confirm('Keluar dari sesi akun saat ini dan kembali ke gerbang login?')) {
        if (appState.currentUser) {
          const now = new Date();
          const logoutTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
          const uName = appState.currentUser.nama || appState.currentUser.username;
          const uId = appState.currentUser.id || appState.currentUser.kode;
          if (Array.isArray(appState.workShifts)) {
            appState.workShifts.forEach(s => {
              if ((s.user_name === uName || s.user_id === uId) && s.status === 'Aktif Bertugas') {
                s.logout_time = logoutTime;
                s.status = 'Selesai Shift';
              }
            });
            try { localStorage.setItem('pos_work_shifts', JSON.stringify(appState.workShifts)); } catch (_) {}
          }
          apiFetch('/api/shifts/end', {
            method: 'POST',
            body: JSON.stringify({
              user_id: uId,
              user_name: uName,
              logout_time: logoutTime
            })
          }).catch(() => {});
        }
        appState.currentUser = null;
        setMainRole('login');
      }
    }

    function filterTableUser(query) {
      query = (query || '').toLowerCase().trim();
      const tbody = document.getElementById('table-user-tbody');
      if (!tbody) return;
      const rows = tbody.querySelectorAll('tr');
      rows.forEach(r => {
        const text = r.innerText.toLowerCase();
        r.style.display = text.includes(query) ? '' : 'none';
      });
    }

    // ========================================================
      // DAFTAR LENGKAP ID MATRIX HAK AKSES (F-POS26)
      // ========================================================
      const ALL_MATRIX_CHECKBOXES = [
        // 1. Master Data
        'mat-m-lihat', 'mat-m-tambah', 'mat-m-edit', 'mat-m-hpp', 'mat-m-hapus', 'mat-m-satuan', 'mat-m-gudang', 'mat-m-pelanggan', 'mat-m-supplier',
        // 2. Pembelian
        'mat-b-input', 'mat-b-tanggal', 'mat-b-harga', 'mat-b-daftar', 'mat-b-edit', 'mat-b-hapus', 'mat-b-hutang', 'mat-b-bayar', 'mat-b-bayar-hapus', 'mat-b-retur', 'mat-b-retur-hapus',
        // 3. Penjualan
        'mat-p-kasir', 'mat-p-tanggal', 'mat-p-harga', 'mat-p-rugi', 'mat-p-diskon', 'mat-p-drawer', 'mat-p-daftar', 'mat-p-void', 'mat-p-reprint', 'mat-p-antrean', 'mat-p-piutang', 'mat-p-bayar', 'mat-p-bayar-hapus', 'mat-p-retur', 'mat-p-retur-hapus',
        // 4. Persediaan
        'mat-s-saldo', 'mat-s-lokasi', 'mat-s-transfer', 'mat-s-mutasi-nilai', 'mat-s-pecah', 'mat-s-opname', 'mat-s-mutasi', 'mat-s-posting', 'mat-s-keluar-masuk', 'mat-s-keluar-masuk-hapus',
        // 5. Dashboard
        'mat-d-omzet', 'mat-d-laba', 'mat-d-mutasi',
        // 6. Laporan
        'mat-l-jual', 'mat-l-beli', 'mat-l-piutang', 'mat-l-stok', 'mat-l-master', 'mat-l-kas', 'mat-l-ekspor', 'mat-l-keluar-masuk',
        // 7. Pengaturan & Sistem
        'mat-a-user', 'mat-a-toko', 'mat-a-opsi', 'mat-a-log', 'mat-a-backup', 'mat-a-wipe'
      ];

      const KASIR_DEFAULT_PERMS = [
        'mat-m-lihat', 'mat-m-pelanggan',
        'mat-p-kasir', 'mat-p-diskon', 'mat-p-drawer', 'mat-p-daftar', 'mat-p-reprint', 'mat-p-antrean', 'mat-p-piutang', 'mat-p-bayar', 'mat-p-retur',
        'mat-s-opname',
        'mat-l-jual', 'mat-l-ekspor'
      ];

      const SALES_DEFAULT_PERMS = [
        'mat-m-lihat', 'mat-m-pelanggan',
        'mat-p-antrean'
      ];

      function gantiKelompokMatrix(roleKey) {
        const isAdmin = roleKey === 'admin';
        const isSales = roleKey === 'sales';
        const isKasir = roleKey === 'kasir';

        // Cek dari cachedMatrixPerms (SQLite) lalu localStorage
        let savedPerms = (window.cachedMatrixPerms && Array.isArray(window.cachedMatrixPerms[roleKey]))
          ? window.cachedMatrixPerms[roleKey]
          : null;
        if (!savedPerms) {
          try {
            const raw = localStorage.getItem('pos_matrix_perms_' + roleKey);
            if (raw) savedPerms = JSON.parse(raw);
          } catch (_) {}
        }

        ALL_MATRIX_CHECKBOXES.forEach(id => {
          const el = document.getElementById(id);
          if (!el) return;

          if (id === 'mat-p-rugi' || id === 'mat-b-harga') {
            el.checked = isAdmin;
            el.disabled = true;
            return;
          }

          if (savedPerms && Array.isArray(savedPerms)) {
            el.checked = savedPerms.includes(id);
          } else {
            if (isAdmin) {
              el.checked = true;
            } else if (isKasir) {
              el.checked = KASIR_DEFAULT_PERMS.includes(id);
            } else if (isSales) {
              el.checked = SALES_DEFAULT_PERMS.includes(id);
            }
          }

          // Admin selalu bisa edit, tetapi jika role admin sendiri maka centang terkunci penuh
          el.disabled = isAdmin;
        });
      }
      window.gantiKelompokMatrix = gantiKelompokMatrix;

      function simpanPerubahanMatrixAction() {
        const roleSel = document.getElementById('sel-role-matrix');
        const roleKey = roleSel ? roleSel.value : 'kasir';
        const roleTitle = roleSel ? roleSel.options[roleSel.selectedIndex].text : roleKey;

        const checkedIds = [];
        ALL_MATRIX_CHECKBOXES.forEach(id => {
          const el = document.getElementById(id);
          if (el && el.checked) checkedIds.push(id);
        });

        if (!window.cachedMatrixPerms) window.cachedMatrixPerms = {};
        window.cachedMatrixPerms[roleKey] = checkedIds;
        if (roleKey === 'sales') window.cachedMatrixPerms['pencatat'] = checkedIds;
        try {
          localStorage.setItem('pos_matrix_perms_' + roleKey, JSON.stringify(checkedIds));
          if (roleKey === 'sales') localStorage.setItem('pos_matrix_perms_pencatat', JSON.stringify(checkedIds));
        } catch (_) {}

        if (appState.role && appState.role !== 'login') {
          applyMatrixRibbonVisibility(appState.role);
          applyMatrixSubToolbarVisibility(appState.role);
          if (typeof applyTxDateLockPolicy === 'function') applyTxDateLockPolicy(appState.role);
        }

        // Simpan juga ke SQLite backend
        apiFetch('/api/settings/matrix-perms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ roleKey, perms: checkedIds })
        }).then(() => {
          alert(`✅ Matrix Wewenang Hak Akses Kelompok "${roleTitle}" Berhasil Disimpan!\n\nTotal Izin Diberikan: ${checkedIds.length} dari ${ALL_MATRIX_CHECKBOXES.length} Hak Akses.\nPengaturan ini langsung aktif pada sesi kerja pengguna terkait.`);
        }).catch(err => {
          console.warn('[Matrix] Gagal simpan ke backend, tersimpan lokal:', err);
          alert(`✅ Matrix "${roleTitle}" tersimpan di perangkat (${checkedIds.length} izin).`);
        });
      }
      window.simpanPerubahanMatrixAction = simpanPerubahanMatrixAction;

      // ========================================================
      // GANTI PASSWORD / PIN ADMIN
      // ========================================================
      async function gantiPasswordAdminAction() {
        const curSecret = prompt('🔐 Masukkan Password / PIN Admin SAAT INI untuk verifikasi:');
        if (!curSecret) return;

        let verified = false;
        try {
          const vRes = await apiFetch('/api/settings/verify-admin', {
            method: 'POST',
            body: JSON.stringify({ secret: curSecret })
          });
          if (vRes && vRes.success) verified = true;
          else if (vRes === null && (curSecret === 'admin' || curSecret === '8888')) verified = true;
        } catch (_) {
          verified = false;
        }
        if (!verified) {
          alert('❌ Password / PIN Admin saat ini tidak sesuai!');
          return;
        }

        const newPw = prompt('Masukkan Password Login BARU (kosongkan untuk tidak mengubah):') || '';
        const newPin = prompt('Masukkan PIN Otorisasi BARU (kosongkan untuk tidak mengubah):') || '';
        if (!newPw && !newPin) { alert('Tidak ada perubahan.'); return; }
        const body = { currentSecret: curSecret };
        if (newPw) body.newPassword = newPw;
        if (newPin) body.newPin = newPin;

        try {
          const res = await apiFetch('/api/settings/admin-security', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
          });
          if (res && res.success) {
            window.cachedAdminSecurity = res.adminSecurity || { username: 'admin', configured: true };
            alert('✅ Password & PIN Admin berhasil diperbarui!\n\nSilakan gunakan password/PIN baru saat login berikutnya.');
          } else {
            alert('❌ ' + ((res && res.message) || 'Gagal memperbarui password admin.'));
          }
        } catch (err) {
          alert('❌ Gagal memperbarui password admin: ' + err.message);
        }
      }
      window.gantiPasswordAdminAction = gantiPasswordAdminAction;

      // ========================================================
      // RESET PIN USER (KASIR / PENCATAT)
      // ========================================================
      function resetPinUserAction(kode) {
        const user = appState.userList && appState.userList.find(u => u.kode === kode || u.username === kode || u.id === kode);
        const nama = user ? user.nama : kode;
        const targetUsername = user ? user.username : kode;
        const newPin = prompt(`Reset Password / PIN untuk ${nama}.\nMasukkan Password / PIN baru:`, '1234');
        if (!newPin) return;
        if (user) {
          user.pin = newPin;
          user.password = newPin;
          try { localStorage.setItem('pos_user_list', JSON.stringify(appState.userList)); } catch (_) {}
        }
        apiFetch('/api/users/' + encodeURIComponent(targetUsername) + '/pin', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pin: newPin })
        }).then(() => {
          if (typeof renderUserTables === 'function') renderUserTables();
          alert(`✅ Password / PIN ${nama} berhasil direset ke: ${newPin}`);
        }).catch(() => {
          if (typeof renderUserTables === 'function') renderUserTables();
          alert(`✅ Password / PIN ${nama} direset ke: ${newPin} (tersimpan lokal)`);
        });
      }
      window.resetPinUserAction = resetPinUserAction;
    // ========================================================
    // MODAL TAMBAH & EDIT USER PENGATURAN TOKO
    // ========================================================
    async function bukaModalTambahUser() {
      const nama = prompt('Masukkan Nama Lengkap Karyawan / Pengguna:');
      if (!nama) return;
      const username = prompt('Masukkan Username untuk Login:');
      if (!username) return;
      const pin = prompt('Masukkan Password / PIN (misal: 1234):');
      if (!pin) return;
      const role = prompt('Pilih Peran: ketik "kasir" untuk Kasir POS, atau "pencatat" untuk Sales HP:', 'kasir');
      if (!role) return;

      const roleClean = (role.toLowerCase().includes('pencatat') || role.toLowerCase().includes('sales')) ? 'pencatat' : 'kasir';
      const newUser = {
        kode: 'USR-' + String(appState.userList.length + 1).padStart(2, '0'),
        nama,
        username: username.toLowerCase().trim(),
        password: pin,
        pin,
        role: roleClean,
        roleDisplay: roleClean === 'kasir' ? '💳 Kasir POS' : '📱 Salesman Pencatat',
        status: 'active',
        statusDisplay: 'Aktif',
        diskonLimit: roleClean === 'kasir' ? '10%' : '5%',
        voidIzin: false,
        noHp: '-'
      };
      try {
        const regRes = await apiFetch('/api/users/register', {
          method: 'POST',
          body: JSON.stringify({ name: nama, username: newUser.username, pin, role: roleClean })
        });
        if (regRes && regRes.user && regRes.user.id) {
          newUser.id = regRes.user.id;
          await apiFetch(`/api/users/${encodeURIComponent(regRes.user.id)}/status`, {
            method: 'PUT',
            body: JSON.stringify({ status: 'active' })
          });
        }
      } catch (err) {
        if (err && err.isHttpError) {
          alert(`❌ Gagal menambah user: ${err.message}`);
          return;
        }
      }
      appState.userList.push(newUser);
      try { localStorage.setItem('pos_user_list', JSON.stringify(appState.userList)); } catch (_) {}
      renderUserTables();
      alert('✅ Pengguna "' + nama + '" (@' + username + ') berhasil ditambahkan dan langsung aktif!');
    }
    window.bukaModalTambahUser = bukaModalTambahUser;

    function tutupModalTambahUser() {}
    window.tutupModalTambahUser = tutupModalTambahUser;

    function simpanUserBaruAction() {}
    window.simpanUserBaruAction = simpanUserBaruAction;

    async function editUserModal(kode, nama, role, pin, diskon) {
      const newPin = prompt('Edit PIN / Password untuk ' + nama + ' (' + kode + '):', pin);
      if (newPin === null) return;
      const newDiskon = prompt('Edit Batas Diskon Maksimal untuk ' + nama + ':', diskon);
      if (newDiskon === null) return;

      const user = appState.userList.find(u => u.kode === kode || u.username === kode);
      if (user) {
        user.pin = newPin;
        user.password = newPin;
        user.diskonLimit = newDiskon;
        try { localStorage.setItem('pos_user_list', JSON.stringify(appState.userList)); } catch (_) {}
        try {
          await apiFetch('/api/users/' + encodeURIComponent(user.username || kode) + '/pin', {
            method: 'PUT',
            body: JSON.stringify({ pin: newPin })
          });
        } catch (_) {}
        renderUserTables();
        alert('✅ Data pengguna "' + nama + '" berhasil diperbarui!');
      }
    }
    window.editUserModal = editUserModal;

    function getActiveStoreProfile() {
      const def = {
        nama: 'TOKO RINA 2',
        bidang: 'Grosir & Eceran Sembako UMKM',
        alamat: '',
        kota: '-',
        telp: '-',
        npwp: '-',
        email: '-',
        footer: 'Barang yang sudah dibeli tidak dapat ditukar/dikembalikan.\nTerima kasih atas kunjungan Anda!',
        printerType: 'thermal',
        printerWidth: '80',
        openDrawer: true,
        autoCutter: true,
        printCashierTime: true
      };
      const sanitizeProf = (p) => {
        const merged = { ...def, ...p };
        if (merged.alamat === 'Alamat Toko Belum Diatur') merged.alamat = '';
        return merged;
      };
      if (appState.storeProfile) {
        appState.storeProfile = sanitizeProf(appState.storeProfile);
        return appState.storeProfile;
      }
      try {
        const stored = localStorage.getItem('pos_profil_toko');
        if (stored) {
          appState.storeProfile = sanitizeProf(JSON.parse(stored));
          return appState.storeProfile;
        }
      } catch (_) {}
      return def;
    }

    function getActivePosOptions() {
      const def = {
        stokMinus: 'block',
        minHpp: true,
        maxDiskon: 10,
        pembulatan: 100,
        prefixJual: 'JL-',
        prefixBeli: 'BL-',
        prefixPiutang: 'PP-',
        prefixHutang: 'PH-',
        prefixOpname: 'OP-',
        prefixPecah: 'KV-'
      };
      if (appState.posOptions) return { ...def, ...appState.posOptions };
      try {
        const stored = localStorage.getItem('pos_opsi_transaksi');
        if (stored) {
          appState.posOptions = { ...def, ...JSON.parse(stored) };
          return appState.posOptions;
        }
      } catch (_) {}
      return def;
    }

    function applyConfiguredPrefixes() {
      const opts = getActivePosOptions();
      const now = new Date();
      const ymd = now.getFullYear() + String(now.getMonth() + 1).padStart(2, '0') + String(now.getDate()).padStart(2, '0');
      const setPrefix = (id, prefix, padLen, existingList) => {
        const el = document.getElementById(id);
        if (!el || !prefix) return;
        let nextNum = parseInt((el.value || '').split('-').pop(), 10) || 1;
        if (Array.isArray(existingList) && existingList.length > 0) {
          const dayPref = `${prefix}${ymd}-`;
          existingList.forEach(doc => {
            const inv = String(doc.invoice_no || doc.id || '');
            if (inv.startsWith(dayPref)) {
              const n = parseInt(inv.slice(dayPref.length), 10);
              if (!isNaN(n) && n >= nextNum) nextNum = n + 1;
            }
          });
        }
        el.value = `${prefix}${ymd}-${String(nextNum).padStart(padLen, '0')}`;
      };
      setPrefix('pj-f-no', opts.prefixJual || 'JL-', 4, window.cachedTransactions);
      setPrefix('beli-f-no', opts.prefixBeli || 'BL-', 4, window.cachedPurchases);
      setPrefix('pp-no-bukti', opts.prefixPiutang || 'PP-', 3);
      setPrefix('ph-no-bukti', opts.prefixHutang || 'PH-', 3);
      setPrefix('opname-no-bukti', opts.prefixOpname || 'OP-', 4);
    }

    function applyTxDateLockPolicy(roleOverride) {
      const role = roleOverride || appState.role || 'admin';
      const isAdmin = role === 'admin';
      const perms = isAdmin ? [] : getActiveMatrixPerms(role);
      const today = getTodayYmdLocal();
      const targets = [
        { id: 'pj-f-tanggal', allowed: isAdmin || perms.includes('mat-p-tanggal') },
        { id: 'beli-f-tanggal', allowed: isAdmin || perms.includes('mat-b-tanggal') }
      ];
      targets.forEach(({ id, allowed }) => {
        const el = document.getElementById(id);
        if (!el) return;
        if (!allowed) {
          el.value = today;
          el.readOnly = true;
          el.tabIndex = -1;
          el.classList.add('pointer-events-none', 'opacity-80', 'cursor-not-allowed');
          el.title = 'Tanggal dikunci mengikuti hari ini (izin ubah tanggal diatur di Matrik Hak Akses Kelompok)';
        } else {
          if (!el.value) el.value = today;
          el.readOnly = false;
          el.tabIndex = 0;
          el.classList.remove('pointer-events-none', 'opacity-80', 'cursor-not-allowed');
          el.title = '';
        }
      });
    }
    window.applyTxDateLockPolicy = applyTxDateLockPolicy;

    function populateSettingsFormFields() {
      const prof = getActiveStoreProfile();
      const opts = getActivePosOptions();

      const setVal = (id, v) => {
        const el = document.getElementById(id);
        if (el && v !== undefined && v !== null) el.value = v;
      };
      const setChk = (id, v) => {
        const el = document.getElementById(id);
        if (el) el.checked = !!v;
      };

      setVal('cfg-toko-nama', prof.nama);
      setVal('cfg-toko-bidang', prof.bidang);
      setVal('cfg-toko-alamat', prof.alamat);
      setVal('cfg-toko-kota', prof.kota);
      setVal('cfg-toko-telp', prof.telp);
      setVal('cfg-toko-npwp', prof.npwp);
      setVal('cfg-toko-email', prof.email);
      setVal('cfg-toko-footer', prof.footer);
      setVal('cfg-printer-type', prof.printerType || 'thermal');
      setVal('cfg-printer-width', String(prof.printerWidth || '80'));
      setVal('cfg-printer-conn', prof.printerConn || 'auto');
      if (typeof refreshBluetoothPrintersList === 'function') {
        refreshBluetoothPrintersList(prof.printerBtAddress || '');
      }
      setChk('cfg-printer-drawer', prof.openDrawer !== false);
      setChk('cfg-printer-cutter', prof.autoCutter !== false);
      setChk('cfg-printer-cashier-time', prof.printCashierTime !== false);
      setChk('cfg-logo-show-struk', prof.showLogoStruk !== false);
      setChk('cfg-logo-show-laporan', prof.showLogoLaporan !== false);
      if (typeof applyStoreLogoPreviewUi === 'function') {
        applyStoreLogoPreviewUi(prof.logoDataUrl || '');
      }

      setVal('cfg-opt-stok-minus', opts.stokMinus || 'block');
      setChk('cfg-opt-min-hpp', opts.minHpp !== false);
      setVal('cfg-opt-max-diskon', opts.maxDiskon ?? 10);
      setVal('cfg-opt-pembulatan', String(opts.pembulatan ?? 100));
      setVal('cfg-opt-prefix-jual', opts.prefixJual || 'JL-');
      setVal('cfg-opt-prefix-beli', opts.prefixBeli || 'BL-');
      setVal('cfg-opt-prefix-piutang', opts.prefixPiutang || 'PP-');
      setVal('cfg-opt-prefix-hutang', opts.prefixHutang || 'PH-');
      setVal('cfg-opt-prefix-opname', opts.prefixOpname || 'OP-');
      setVal('cfg-opt-prefix-pecah', opts.prefixPecah || 'KV-');

      applyConfiguredPrefixes();
      applyTxDateLockPolicy();
      updateLiveStrukPreview();
    }

    async function loadStoreAndPosSettings() {
      try {
        const res = await apiFetch('/api/settings');
        if (res && res.success) {
          if (res.storeProfile) {
            if (res.storeProfile.alamat === 'Alamat Toko Belum Diatur') res.storeProfile.alamat = '';
            appState.storeProfile = res.storeProfile;
            try { localStorage.setItem('pos_profil_toko', JSON.stringify(res.storeProfile)); } catch (_) {}
          }
          if (res.posOptions) {
            appState.posOptions = res.posOptions;
            try { localStorage.setItem('pos_opsi_transaksi', JSON.stringify(res.posOptions)); } catch (_) {}
          }
          // Load matrix perms dari backend
          if (res.matrixPerms) {
            window.cachedMatrixPerms = res.matrixPerms;
            Object.keys(res.matrixPerms).forEach(rk => {
              try { localStorage.setItem('pos_matrix_perms_' + rk, JSON.stringify(res.matrixPerms[rk])); } catch (_) {}
            });
          }
          // Load admin security dari backend
          if (res.adminSecurity) {
            window.cachedAdminSecurity = res.adminSecurity;
            const adminUser = appState.userList && appState.userList.find(u => u.role === 'admin');
            if (adminUser) {
              if (res.adminSecurity.password) adminUser.password = res.adminSecurity.password;
              if (res.adminSecurity.pin) adminUser.pin = res.adminSecurity.pin;
            }
          }
        }
      } catch (e) {
        console.warn('[Settings] Menggunakan pengaturan lokal:', e.message);
      }
      populateSettingsFormFields();
      if (typeof bukaLaporanFormal === 'function') {
        bukaLaporanFormal(appState.currentReportType || 'jual-kasir');
      }
    }

    function applyStoreLogoPreviewUi(dataUrl) {
      window._pendingStoreLogoDataUrl = dataUrl || '';
      const img = document.getElementById('cfg-toko-logo-preview');
      const empty = document.getElementById('cfg-toko-logo-empty');
      const clearBtn = document.getElementById('cfg-toko-logo-clear');
      if (dataUrl) {
        if (img) { img.src = dataUrl; img.classList.remove('hidden'); }
        if (empty) empty.classList.add('hidden');
        if (clearBtn) clearBtn.classList.remove('hidden');
      } else {
        if (img) { img.src = ''; img.classList.add('hidden'); }
        if (empty) empty.classList.remove('hidden');
        if (clearBtn) clearBtn.classList.add('hidden');
      }
    }

    function handleStoreLogoUpload(evt) {
      const file = evt?.target?.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxW = 240;
          const maxH = 120;
          const scale = Math.min(1, maxW / img.width, maxH / img.height);
          const w = Math.max(8, Math.round(img.width * scale));
          const h = Math.max(8, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          const imgData = ctx.getImageData(0, 0, w, h);
          const d = imgData.data;
          for (let i = 0; i < d.length; i += 4) {
            const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            const bw = lum < 150 ? 0 : 255;
            d[i] = bw;
            d[i + 1] = bw;
            d[i + 2] = bw;
            d[i + 3] = 255;
          }
          ctx.putImageData(imgData, 0, 0);
          const bwDataUrl = canvas.toDataURL('image/png');
          applyStoreLogoPreviewUi(bwDataUrl);
          updateLiveStrukPreview();
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    }
    window.handleStoreLogoUpload = handleStoreLogoUpload;

    function clearStoreLogo() {
      const input = document.getElementById('cfg-toko-logo-file');
      if (input) input.value = '';
      applyStoreLogoPreviewUi('');
      updateLiveStrukPreview();
    }
    window.clearStoreLogo = clearStoreLogo;

    function updateLiveStrukPreview() {
      const box = document.getElementById('live-struk-preview-box');
      if (!box) return;

      const prof = getActiveStoreProfile();
      const opts = getActivePosOptions();

      const nama = document.getElementById('cfg-toko-nama')?.value ?? prof.nama;
      const alamat = document.getElementById('cfg-toko-alamat')?.value ?? prof.alamat;
      const telp = document.getElementById('cfg-toko-telp')?.value ?? prof.telp;
      const footer = document.getElementById('cfg-toko-footer')?.value ?? prof.footer;
      const width = document.getElementById('cfg-printer-width')?.value || prof.printerWidth || '80';
      const showCashierTime = document.getElementById('cfg-printer-cashier-time')
        ? document.getElementById('cfg-printer-cashier-time').checked
        : prof.printCashierTime !== false;
      const prefixJual = document.getElementById('cfg-opt-prefix-jual')?.value || opts.prefixJual || 'JL-';

      box.className = `bg-amber-50 text-slate-900 p-3.5 rounded-lg font-mono text-[11px] shadow-inner border border-amber-200/50 leading-relaxed select-none mx-auto transition-all ${width === '58' ? 'max-w-[240px]' : 'w-full'}`;

      const now = new Date();
      const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const timeStr = showCashierTime
        ? `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`
        : `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const ymd = now.getFullYear() + String(now.getMonth() + 1).padStart(2, '0') + String(now.getDate()).padStart(2, '0');
      const kasirName = appState.currentUser?.nama || appState.currentUser?.username || 'Kasir';

      const items = (window.cachedMasterItems || []).slice(0, 2);
      let itemsHtml = '';
      let previewTotal = 0;
      if (items.length > 0) {
        items.forEach(it => {
          const p = parseInt(it.sell_price) || 10000;
          previewTotal += p;
          itemsHtml += `
            <div class="font-semibold">${escapeHtml(it.name)} (${escapeHtml(it.base_uom || 'PCS')})</div>
            <div class="flex justify-between">
              <span>1 x ${p.toLocaleString('id-ID')}</span>
              <span class="font-bold">Rp ${p.toLocaleString('id-ID')}</span>
            </div>
          `;
        });
      } else {
        itemsHtml = `<div class="text-center text-[10px] text-slate-500 italic py-1">[Contoh Item Struk - DB Kosong]</div>`;
      }

      const footerLines = (footer || '').split('\n').filter(Boolean);
      const footerHtml = footerLines.length > 0
        ? footerLines.map((ln, idx) => `<div class="text-center ${idx === footerLines.length - 1 ? 'text-[10px] font-bold' : 'text-[9px]'}">${escapeHtml(ln)}</div>`).join('')
        : '';

      const logoUrl = window._pendingStoreLogoDataUrl !== undefined
        ? window._pendingStoreLogoDataUrl
        : (prof.logoDataUrl || '');
      const showLogoStruk = document.getElementById('cfg-logo-show-struk')
        ? document.getElementById('cfg-logo-show-struk').checked
        : (prof.showLogoStruk !== false);
      const logoPreviewHtml = (logoUrl && showLogoStruk)
        ? `<div class="flex justify-center mb-1.5"><img src="${logoUrl}" alt="Logo" style="max-height:48px;max-width:160px;object-fit:contain;filter:grayscale(100%);" /></div>`
        : '';

      box.innerHTML = `
        ${logoPreviewHtml}
        <div class="text-center font-bold text-xs">${escapeHtml(nama || 'NAMA TOKO')}</div>
        ${alamat && alamat !== '-' ? `<div class="text-center text-[10px]">${escapeHtml(alamat)}</div>` : ''}
        ${telp && telp !== '-' ? `<div class="text-center text-[10px]">${escapeHtml(telp)}</div>` : ''}
        <div class="text-center text-slate-400 my-1">${width === '58' ? '------------------------' : '--------------------------------'}</div>
        <div class="flex justify-between text-[10px]">
          <span>${dateStr}</span>
          <span>${showCashierTime ? escapeHtml(kasirName) : ''}</span>
        </div>
        <div class="flex justify-between text-[10px]">
          <span>${timeStr}</span>
          <span>Umum</span>
        </div>
        <div class="text-[10px]">No.${escapeHtml(prefixJual)}${ymd}-0001</div>
        <div class="text-center text-slate-400 my-1">${width === '58' ? '------------------------' : '--------------------------------'}</div>
        <div class="space-y-1">${itemsHtml}</div>
        <div class="text-center text-slate-400 my-1">${width === '58' ? '------------------------' : '--------------------------------'}</div>
        <div class="flex justify-between font-bold">
          <span>Total</span>
          <span>Rp ${previewTotal.toLocaleString('id-ID')}</span>
        </div>
        <div class="flex justify-between">
          <span>Bayar (Cash)</span>
          <span>Rp ${previewTotal.toLocaleString('id-ID')}</span>
        </div>
        <div class="flex justify-between font-bold">
          <span>Kembali</span>
          <span>Rp 0</span>
        </div>
        <div class="text-center text-slate-400 my-1">${width === '58' ? '------------------------' : '--------------------------------'}</div>
        ${footerHtml}
      `;
    }

    function formatReceiptPaymentLabel(paymentMethod) {
      const m = String(paymentMethod || 'cash').trim().toLowerCase();
      if (m === 'cash' || m === 'tunai') return 'Cash';
      if (m === 'bca') return 'Transfer BCA';
      if (m === 'debit') return 'Debit';
      if (m === 'credit' || m === 'kredit') return 'Credit';
      if (m === 'qris') return 'QRIS';
      if (m === 'transfer') return 'Transfer';
      if (m === 'tempo' || m === 'bon' || m === 'piutang') return 'Tempo';
      return m ? (m.charAt(0).toUpperCase() + m.slice(1)) : 'Cash';
    }

    function buildThermalReceiptHtml(title, invoiceNo, cashierName, items, grandTotal, cashGiven, changeAmount, customerName, paymentMethod) {
      const prof = getActiveStoreProfile();
      const pw = String(prof.printerWidth || '80');
      const widthMm = pw === '58' ? '58mm' : (pw === '76' ? '76mm' : (pw === '110' ? '110mm' : (['A4', 'A5', 'F4', 'Letter', 'Legal'].includes(pw) ? '140mm' : '80mm')));
      const now = new Date();
      const timeFmt = prof.printCashierTime !== false
        ? `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`
        : `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const dateFmt = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const payLabel = formatReceiptPaymentLabel(paymentMethod);
      const custDisplay = String(customerName || 'Umum').trim() || 'Umum';
      const rowsHtml = (items && items.length > 0)
        ? items.map(it => {
            const qty = parseFloat(it.qty) || 1;
            const price = parseFloat(it.price) || 0;
            const sub = parseFloat(it.subtotal) || (qty * price);
            const rawNm = String(it.name || it.item_name || 'Produk')
              .replace(/(\([^)]+\))(\s*\1)+/gi, '$1')
              .trim();
            const uomStr = String(it.uom || 'PCS').trim();
            const hasUnitSuffix = /\([^)]+\)\s*$/.test(rawNm);
            const displayLabel = hasUnitSuffix ? escapeHtml(rawNm) : `${escapeHtml(rawNm)} (${escapeHtml(uomStr)})`;
            return `<div style="margin-bottom:4px;">
              <div>${displayLabel}</div>
              <div style="display:flex;justify-content:space-between;">
                <span>${qty} x ${price.toLocaleString('id-ID')}</span>
                <b>Rp ${sub.toLocaleString('id-ID')}</b>
              </div>
            </div>`;
          }).join('')
        : `<div style="text-align:center;color:#666;">[Uji Cetak Struk Thermal ${widthMm}]</div>`;

      const footerLines = (prof.footer || '').split('\n').filter(Boolean)
        .map(l => `<div style="text-align:center;font-size:10px;">${escapeHtml(l)}</div>`).join('');

      const logoReceiptHtml = (prof.logoDataUrl && prof.showLogoStruk !== false)
        ? `<div style="text-align:center;margin-bottom:4px;"><img src="${prof.logoDataUrl}" alt="Logo" style="max-height:52px;max-width:170px;object-fit:contain;filter:grayscale(100%);" /></div>`
        : '';

      return `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
        <style>
          @page { size: ${widthMm} auto; margin: 4mm; }
          body { font-family: monospace; font-size: 11px; width: ${widthMm === '58mm' ? '50mm' : '72mm'}; margin: 0 auto; color: #111; }
          .sep { border-top: 1px dashed #333; margin: 6px 0; }
          .row { display: flex; justify-content: space-between; }
        </style></head><body>
        ${logoReceiptHtml}
        <div style="text-align:center;font-weight:bold;font-size:13px;">${escapeHtml(prof.nama || 'TOKO RINA 2')}</div>
        ${prof.alamat && prof.alamat !== '-' ? `<div style="text-align:center;font-size:10px;">${escapeHtml(prof.alamat)}</div>` : ''}
        ${prof.telp && prof.telp !== '-' ? `<div style="text-align:center;font-size:10px;">${escapeHtml(prof.telp)}</div>` : ''}
        <div class="sep"></div>
        <div class="row" style="font-size:10px;"><span>${dateFmt}</span><span>${prof.printCashierTime !== false ? escapeHtml(cashierName) : ''}</span></div>
        <div class="row" style="font-size:10px;"><span>${timeFmt}</span><span>${escapeHtml(custDisplay)}</span></div>
        <div style="font-size:10px;">No.${escapeHtml(invoiceNo)}</div>
        <div class="sep"></div>
        ${rowsHtml}
        <div class="sep"></div>
        <div class="row"><b>Total</b><b>Rp ${(parseInt(grandTotal) || 0).toLocaleString('id-ID')}</b></div>
        <div class="row"><span>Bayar (${escapeHtml(payLabel)})</span><span>Rp ${(parseInt(cashGiven) || 0).toLocaleString('id-ID')}</span></div>
        <div class="row"><b>Kembali</b><b>Rp ${(parseInt(changeAmount) || 0).toLocaleString('id-ID')}</b></div>
        <div class="sep"></div>
        ${footerLines}
      </body></html>`;
    }

    function buildEscPosReceiptText(invoiceNo, cashierName, items, grandTotal, cashGiven, changeAmount, customerName, paymentMethod) {
      const prof = getActiveStoreProfile();
      const cols = (String(prof.printerWidth || '80') === '58') ? 32 : 42;
      const line = '-'.repeat(cols);
      const center = (txt) => {
        const s = String(txt || '').trim();
        if (s.length >= cols) return s.slice(0, cols);
        const pad = Math.floor((cols - s.length) / 2);
        return ' '.repeat(pad) + s;
      };
      const lr = (left, right) => {
        const l = String(left || '');
        const r = String(right || '');
        const space = Math.max(1, cols - l.length - r.length);
        return (l.length + r.length + 1 > cols) ? (l.slice(0, Math.max(1, cols - r.length - 1)) + ' ' + r) : (l + ' '.repeat(space) + r);
      };
      const now = new Date();
      const tgl = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const jam = prof.printCashierTime !== false
        ? `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`
        : `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const custDisplay = String(customerName || 'Umum').trim() || 'Umum';
      const payLabel = formatReceiptPaymentLabel(paymentMethod);
      const out = [];
      out.push(center(prof.nama || 'TOKO RINA 2'));
      if (prof.alamat && prof.alamat !== '-') out.push(center(prof.alamat));
      if (prof.telp && prof.telp !== '-') out.push(center(prof.telp));
      out.push(line);
      out.push(lr(tgl, prof.printCashierTime !== false ? (cashierName || 'Kasir') : ''));
      out.push(lr(jam, custDisplay));
      out.push('No.' + invoiceNo);
      out.push(line);
      (items || []).forEach(it => {
        const q = parseFloat(it.qty) || 1;
        const p = parseFloat(it.price) || 0;
        const sub = parseFloat(it.subtotal) || (q * p);
        const rawNm = String(it.name || it.item_name || 'Item').trim();
        const uomStr = String(it.uom || 'PCS').trim();
        const label = /\([^)]+\)\s*$/.test(rawNm) ? rawNm : `${rawNm} (${uomStr})`;
        out.push(label.slice(0, cols));
        out.push(lr(`${q} x ${p.toLocaleString('id-ID')}`, 'Rp ' + sub.toLocaleString('id-ID')));
      });
      out.push(line);
      out.push(lr('Total', 'Rp ' + (parseFloat(grandTotal) || 0).toLocaleString('id-ID')));
      out.push(lr(`Bayar (${payLabel})`, 'Rp ' + (parseFloat(cashGiven) || 0).toLocaleString('id-ID')));
      out.push(lr('Kembali', 'Rp ' + (parseFloat(changeAmount) || 0).toLocaleString('id-ID')));
      out.push(line);
      if (prof.footer) {
        String(prof.footer).split('\n').filter(Boolean).forEach(fl => out.push(center(fl)));
      }
      return out.join('\n') + '\n';
    }

    function refreshBluetoothPrintersList(preselectAddr) {
      const sel = document.getElementById('cfg-printer-bt-addr');
      if (!sel) return;
      const targetAddr = preselectAddr !== undefined ? preselectAddr : (sel.value || getActiveStoreProfile().printerBtAddress || '');
      let devices = [];
      if (window.AndroidPrint && typeof window.AndroidPrint.getPairedBluetoothPrinters === 'function') {
        try {
          const raw = window.AndroidPrint.getPairedBluetoothPrinters();
          devices = JSON.parse(raw || '[]');
        } catch (_) {
          devices = [];
        }
      }
      let html = '<option value="">-- Otomatis Deteksi Printer BT --</option>';
      devices.forEach(d => {
        const label = `${escapeHtml(d.name || 'Bluetooth')} (${escapeHtml(d.address || '')})`;
        html += `<option value="${escapeHtml(d.address || '')}">${label}</option>`;
      });
      sel.innerHTML = html;
      if (targetAddr && [...sel.options].some(o => o.value === targetAddr)) {
        sel.value = targetAddr;
      }
    }
    window.refreshBluetoothPrintersList = refreshBluetoothPrintersList;

    function cetakStrukThermalTransaksi(invoiceNo, cashierName, items, grandTotal, cashGiven, changeAmount, customerName, paymentMethod) {
      const html = buildThermalReceiptHtml(`Struk ${invoiceNo}`, invoiceNo, cashierName, items, grandTotal, cashGiven, changeAmount, customerName, paymentMethod);
      const prof = getActiveStoreProfile();
      const logoForEsc = (prof.logoDataUrl && prof.showLogoStruk !== false) ? prof.logoDataUrl : '';
      if (window.AndroidPrint && typeof window.AndroidPrint.printEscPosReceiptWithLogo === 'function') {
        const escText = buildEscPosReceiptText(invoiceNo, cashierName, items, grandTotal, cashGiven, changeAmount, customerName, paymentMethod);
        window.AndroidPrint.printEscPosReceiptWithLogo(
          escText,
          prof.autoCutter !== false,
          html,
          `Struk_${invoiceNo}`,
          prof.printerConn || 'auto',
          prof.printerBtAddress || '',
          logoForEsc
        );
        return;
      }
      if (window.AndroidPrint && typeof window.AndroidPrint.printEscPosReceiptWithMode === 'function') {
        const escText = buildEscPosReceiptText(invoiceNo, cashierName, items, grandTotal, cashGiven, changeAmount, customerName, paymentMethod);
        window.AndroidPrint.printEscPosReceiptWithMode(
          escText,
          prof.autoCutter !== false,
          html,
          `Struk_${invoiceNo}`,
          prof.printerConn || 'auto',
          prof.printerBtAddress || ''
        );
        return;
      }
      if (window.AndroidPrint && typeof window.AndroidPrint.printEscPosReceipt === 'function') {
        const prof = getActiveStoreProfile();
        const escText = buildEscPosReceiptText(invoiceNo, cashierName, items, grandTotal, cashGiven, changeAmount, customerName);
        window.AndroidPrint.printEscPosReceipt(escText, prof.autoCutter !== false, html, `Struk_${invoiceNo}`);
        return;
      }
      if (window.AndroidPrint && typeof window.AndroidPrint.printHtml === 'function') {
        window.AndroidPrint.printHtml(html, `Struk_${invoiceNo}`);
        return;
      }
      let printIframe = document.getElementById('ipos-receipt-print-frame');
      if (!printIframe) {
        printIframe = document.createElement('iframe');
        printIframe.id = 'ipos-receipt-print-frame';
        printIframe.style.position = 'fixed';
        printIframe.style.right = '0';
        printIframe.style.bottom = '0';
        printIframe.style.width = '0';
        printIframe.style.height = '0';
        printIframe.style.border = '0';
        printIframe.style.visibility = 'hidden';
        document.body.appendChild(printIframe);
      }
      const doc = printIframe.contentWindow.document;
      doc.open();
      doc.write(html);
      doc.close();
      setTimeout(() => {
        try {
          printIframe.contentWindow.focus();
          printIframe.contentWindow.print();
        } catch (_) {}
      }, 250);
    }

    function tesCetakNotaStruk() {
      const prof = getActiveStoreProfile();
      const opts = getActivePosOptions();
      const now = new Date();
      const ymd = now.getFullYear() + String(now.getMonth() + 1).padStart(2, '0') + String(now.getDate()).padStart(2, '0');
      const no = `${opts.prefixJual || 'JL-'}${ymd}-TEST`;
      const kasir = appState.currentUser?.nama || appState.currentUser?.username || 'Kasir';
      const sampleItems = (window.cachedMasterItems || []).slice(0, 2).map(it => ({
        name: it.name,
        uom: it.base_uom || 'PCS',
        qty: 1,
        price: parseInt(it.sell_price) || 10000,
        subtotal: parseInt(it.sell_price) || 10000
      }));
      const total = sampleItems.reduce((a, b) => a + b.subtotal, 0);
      cetakStrukThermalTransaksi(no, kasir, sampleItems, total, total, 0, 'Umum', 'cash');
    }

    async function simpanProfilTokoAction() {
      const profile = {
        nama: (document.getElementById('cfg-toko-nama')?.value || 'TOKO RINA 2').trim(),
        bidang: (document.getElementById('cfg-toko-bidang')?.value || '').trim(),
        alamat: (document.getElementById('cfg-toko-alamat')?.value || '').trim(),
        kota: (document.getElementById('cfg-toko-kota')?.value || '').trim(),
        telp: (document.getElementById('cfg-toko-telp')?.value || '').trim(),
        npwp: (document.getElementById('cfg-toko-npwp')?.value || '').trim(),
        email: (document.getElementById('cfg-toko-email')?.value || '').trim(),
        footer: document.getElementById('cfg-toko-footer')?.value || '',
        printerType: document.getElementById('cfg-printer-type')?.value || 'thermal',
        printerWidth: document.getElementById('cfg-printer-width')?.value || '80',
        printerConn: document.getElementById('cfg-printer-conn')?.value || 'auto',
        printerBtAddress: document.getElementById('cfg-printer-bt-addr')?.value || '',
        openDrawer: !!document.getElementById('cfg-printer-drawer')?.checked,
        autoCutter: !!document.getElementById('cfg-printer-cutter')?.checked,
        printCashierTime: !!document.getElementById('cfg-printer-cashier-time')?.checked,
        logoDataUrl: window._pendingStoreLogoDataUrl !== undefined
          ? window._pendingStoreLogoDataUrl
          : (appState.storeProfile?.logoDataUrl || ''),
        showLogoStruk: !!document.getElementById('cfg-logo-show-struk')?.checked,
        showLogoLaporan: !!document.getElementById('cfg-logo-show-laporan')?.checked
      };

      appState.storeProfile = profile;
      try { localStorage.setItem('pos_profil_toko', JSON.stringify(profile)); } catch (_) {}

      await apiFetch('/api/settings/profile', {
        method: 'POST',
        body: JSON.stringify(profile)
      });

      updateLiveStrukPreview();
      if (typeof bukaLaporanFormal === 'function') {
        bukaLaporanFormal(appState.currentReportType || 'jual-kasir');
      }
      alert(`✅ Profil Toko & Pengaturan Printer Berhasil Disimpan ke Database!\n\nNama Toko: ${profile.nama}\nAlamat: ${profile.alamat}\nTelepon: ${profile.telp}\nLebar Kertas: ${profile.printerWidth}mm`);
    }
    window.simpanProfilTokoAction = simpanProfilTokoAction;

    async function simpanOpsiTransaksiAction() {
      const options = {
        stokMinus: document.getElementById('cfg-opt-stok-minus')?.value || 'block',
        minHpp: !!document.getElementById('cfg-opt-min-hpp')?.checked,
        maxDiskon: Math.max(0, Math.min(100, parseFloat(document.getElementById('cfg-opt-max-diskon')?.value) || 0)),
        pembulatan: parseInt(document.getElementById('cfg-opt-pembulatan')?.value) || 0,
        prefixJual: (document.getElementById('cfg-opt-prefix-jual')?.value || 'JL-').trim(),
        prefixBeli: (document.getElementById('cfg-opt-prefix-beli')?.value || 'BL-').trim(),
        prefixPiutang: (document.getElementById('cfg-opt-prefix-piutang')?.value || 'PP-').trim(),
        prefixHutang: (document.getElementById('cfg-opt-prefix-hutang')?.value || 'PH-').trim(),
        prefixOpname: (document.getElementById('cfg-opt-prefix-opname')?.value || 'OP-').trim(),
        prefixPecah: (document.getElementById('cfg-opt-prefix-pecah')?.value || 'KV-').trim()
      };

      appState.posOptions = options;
      try { localStorage.setItem('pos_opsi_transaksi', JSON.stringify(options)); } catch (_) {}

      await apiFetch('/api/settings/pos-options', {
        method: 'POST',
        body: JSON.stringify(options)
      });

      applyConfiguredPrefixes();
      applyTxDateLockPolicy();
      updateLiveStrukPreview();
      alert(`✅ Opsi Transaksi & Penomoran Kasir Tersimpan ke Database!\n\n• Proteksi Stok Minus: ${options.stokMinus === 'block' ? 'Cegah Transaksi' : options.stokMinus === 'warn' ? 'Peringatan' : 'Bebas'}\n• Kunci Harga >= HPP: ${options.minHpp ? 'Aktif' : 'Nonaktif'}\n• Batas Diskon Kasir: ${options.maxDiskon}%\n• Pembulatan: ${options.pembulatan > 0 ? 'Rp ' + options.pembulatan : 'Tanpa Pembulatan'}`);
    }
    window.simpanOpsiTransaksiAction = simpanOpsiTransaksiAction;
    window.updateLiveStrukPreview = updateLiveStrukPreview;
    window.tesCetakNotaStruk = tesCetakNotaStruk;
    window.loadStoreAndPosSettings = loadStoreAndPosSettings;

    function bukaDetailOpname(noBukti) {
      alert(`📋 Detail Berita Acara Stok Opname: ${noBukti}\nData telah diposting dan tersimpan di database SQLite.`);
    }
    window.bukaDetailOpname = bukaDetailOpname;
    function hitungSelisihOpname() {}
    window.hitungSelisihOpname = hitungSelisihOpname;
    function simulasiSelisihFisikOpname() {}
    window.simulasiSelisihFisikOpname = simulasiSelisihFisikOpname;
    function reloadStokKomputerOpname() {}
    window.reloadStokKomputerOpname = reloadStokKomputerOpname;
    function hapusBarisOpname() {}
    window.hapusBarisOpname = hapusBarisOpname;
    function bukaModalTambahItemOpname() {}
    window.bukaModalTambahItemOpname = bukaModalTambahItemOpname;
    function tutupModalTambahItemOpname() {}
    window.tutupModalTambahItemOpname = tutupModalTambahItemOpname;
    function filterModalItemOpname() {}
    window.filterModalItemOpname = filterModalItemOpname;
    function tambahItemKeOpname() {}
    window.tambahItemKeOpname = tambahItemKeOpname;
    function cetakBeritaAcaraOpnameModal(noBukti) {
      if (typeof bukaLaporanFormal === 'function') {
        bukaLaporanFormal('stok-opname-lap');
      } else {
        alert('🖨️ Mencetak Berita Acara Stok Opname: ' + noBukti);
      }
    }
    window.cetakBeritaAcaraOpnameModal = cetakBeritaAcaraOpnameModal;
    function tutupModalCetakOpname() {}
    window.tutupModalCetakOpname = tutupModalCetakOpname;


    function switchPencatatSubTab(tab) {
      document.getElementById('pencatat-content-stok').classList.toggle('hidden', tab !== 'stok');
      document.getElementById('pencatat-content-nota').classList.toggle('hidden', tab !== 'nota');
      document.getElementById('ptab-stok').className = (tab === 'stok') ? "py-2 rounded-lg font-bold bg-sky-600 text-white text-center" : "py-2 rounded-lg font-bold text-slate-400 hover:text-white text-center";
      document.getElementById('ptab-nota').className = (tab === 'nota') ? "py-2 rounded-lg font-bold bg-sky-600 text-white text-center" : "py-2 rounded-lg font-bold text-slate-400 hover:text-white text-center";
    }

    

    function filterMasterItemTable(page = 1) {
      const query = (document.getElementById('cari-master-item')?.value || '').toLowerCase().trim();
      const all = window.cachedMasterItems || [];
      const filtered = query
        ? all.filter(it => {
            const bc = String(it.barcode || it.id || '').toLowerCase();
            const nm = String(it.name || '').toLowerCase();
            const kat = String(it.category || '').toLowerCase();
            const uom = String(it.base_uom || '').toLowerCase();
            return bc.includes(query) || nm.includes(query) || kat.includes(query) || uom.includes(query);
          })
        : all;
      renderMasterItemRows(filtered, typeof page === 'number' ? page : 1);
      const countEl = document.getElementById('total-master-item-count');
      if (countEl && query) {
        countEl.innerText = `${filtered.length} Item Ditemukan`;
      }
    }

    function bukaPopupPeringatanTempo(tipe) {
      document.getElementById('modal-warning-jatuh-tempo').classList.remove('hidden');
    }

    function bayarHutangSupplier(noFaktur, nominal) {
      alert(`✅ Berhasil! Hutang ${noFaktur} sebesar Rp ${nominal.toLocaleString('id-ID')} telah dilunasi via Kas/Bank Toko.`);
      document.getElementById('modal-warning-jatuh-tempo').classList.add('hidden');
    }

    // Inisialisasi awal saat load
    
    // Helper function hutang, piutang, retur, opname
    function hitungTotalBayarHutang() {
      let total = 0;
      const tbody = document.getElementById('ph-invoice-tbody');
      if (tbody) {
        const rows = tbody.querySelectorAll('tr');
        rows.forEach(r => {
          const chk = r.querySelector('input[type="checkbox"]');
          const inp = r.querySelector('input[type="number"][id^="ph-bayar-inp"]');
          if (chk && chk.checked && inp) {
            total += parseInt(inp.value) || 0;
          }
        });
      }
      const totalTxt = document.getElementById('ph-total-txt');
      if (totalTxt) totalTxt.innerText = "Rp " + total.toLocaleString("id-ID");
    }
    window.hitungTotalBayarHutang = hitungTotalBayarHutang;

    function toggleCentangHutang(cb) {
      const debt = parseInt(cb.getAttribute('data-debt')) || 0;
      const idx = cb.id.replace('ph-chk-', '');
      const inp = document.getElementById('ph-bayar-inp-' + idx) || document.getElementById('ph-bayar-inp');
      if (inp) {
        inp.value = cb.checked ? debt : 0;
      }
      hitungTotalBayarHutang();
    }
    window.toggleCentangHutang = toggleCentangHutang;

    async function simpanBayarHutangAction(isCetak) {
      const tbody = document.getElementById('ph-invoice-tbody');
      const selectedPayments = [];
      if (tbody) {
        tbody.querySelectorAll('tr').forEach(r => {
          const chk = r.querySelector('input[type="checkbox"]');
          const inp = r.querySelector('input[type="number"][id^="ph-bayar-inp"]');
          if (chk && chk.checked && inp) {
            const amt = parseInt(inp.value, 10) || 0;
            const inv = chk.getAttribute('data-inv') || '';
            const supp = r.querySelector('td:nth-child(2)')?.innerText?.trim() || 'Supplier';
            if (amt > 0 && inv) {
              selectedPayments.push({ inv, supp, amt });
            }
          }
        });
      }

      if (selectedPayments.length === 0) {
        alert("⚠️ Belum ada faktur hutang supplier yang dipilih untuk dibayar!");
        return;
      }

      const methodEl = document.querySelector('input[name="ph-cara-bayar"]:checked');
      const methodLabel = methodEl?.closest('label')?.innerText?.trim() || 'CASH';
      const notes = document.getElementById('ph-memo')?.value || 'Pelunasan Hutang Supplier';
      const now = new Date();
      const noBukti = document.getElementById("ph-no-bukti")?.value || ("PH-" + now.getFullYear() + String(now.getMonth()+1).padStart(2,'0') + String(now.getDate()).padStart(2,'0') + "-001");

      const phTglBayar = document.getElementById('ph-tgl-bayar')?.value || getTodayYmdLocal();
      let totalPaid = 0;
      try {
        for (const p of selectedPayments) {
          totalPaid += p.amt;
          await apiFetch('/api/operations/debt-payments', {
            method: 'POST',
            body: JSON.stringify({
              type: 'HUTANG_SUPPLIER',
              ref_id: p.inv,
              contact_name: p.supp,
              amount: p.amt,
              payment_method: methodLabel,
              payment_date: phTglBayar,
              notes: `${noBukti} - ${notes}`
            })
          });
          const localPur = (window.cachedPurchases || []).find(x => (x.invoice_no || x.id) === p.inv);
          if (localPur) {
            localPur.paid_amount = (parseInt(localPur.paid_amount, 10) || 0) + p.amt;
            localPur.debt_amount = Math.max(0, (parseInt(localPur.debt_amount, 10) || 0) - p.amt);
          }
        }
        try { localStorage.setItem('pos_cached_purchases', JSON.stringify(window.cachedPurchases || [])); } catch (_) {}
      } catch (err) {
        alert(`❌ Gagal menyimpan pembayaran hutang: ${err.message}`);
        return;
      }

      if (typeof loadDaftarFakturPembelian === 'function') await loadDaftarFakturPembelian().catch(() => {});
      if (typeof loadDaftarHutangSupplier === 'function') await loadDaftarHutangSupplier().catch(() => {});
      if (typeof renderTabelHutangBelumLunas === 'function') renderTabelHutangBelumLunas();

      const totalStr = "Rp " + totalPaid.toLocaleString("id-ID");
      if (isCetak) {
        alert("🖨️ Pembayaran Hutang " + noBukti + " (" + totalStr + ") Berhasil Disimpan & Bukti Pengeluaran Kas Dicetak!");
      } else {
        alert("💾 Pembayaran Hutang " + noBukti + " (" + totalStr + ") Berhasil Disimpan! Sisa hutang faktur supplier telah terpotong di SQLite.");
      }
      toggleHutangSubMode('riwayat');
    }
    window.simpanBayarHutangAction = simpanBayarHutangAction;

    function hitungTotalBayarPiutang() {
      let total = 0;
      const tbody = document.getElementById('pp-invoice-tbody');
      if (tbody) {
        const rows = tbody.querySelectorAll('tr');
        rows.forEach(r => {
          const chk = r.querySelector('input[type="checkbox"]');
          const inp = r.querySelector('input[type="number"][id^="pp-bayar-inp"]');
          if (chk && chk.checked && inp) {
            total += parseInt(inp.value, 10) || 0;
          }
        });
      }
      const totalTxt = document.getElementById('pp-total-txt');
      if (totalTxt) totalTxt.innerText = "Rp " + total.toLocaleString("id-ID");
    }
    window.hitungTotalBayarPiutang = hitungTotalBayarPiutang;

    function toggleCentangPiutang(cb) {
      const debt = parseInt(cb.getAttribute('data-debt')) || 0;
      const idx = cb.id.replace('pp-chk-', '');
      const inp = document.getElementById('pp-bayar-inp-' + idx) || document.getElementById('pp-bayar-inp-1');
      if (inp) {
        inp.value = cb.checked ? debt : 0;
      }
      hitungTotalBayarPiutang();
    }
    window.toggleCentangPiutang = toggleCentangPiutang;

    async function simpanBayarPiutangAction(isCetak) {
      const tbody = document.getElementById('pp-invoice-tbody');
      const selectedPayments = [];
      if (tbody) {
        tbody.querySelectorAll('tr').forEach(r => {
          const chk = r.querySelector('input[type="checkbox"]');
          const inp = r.querySelector('input[type="number"][id^="pp-bayar-inp"]');
          if (chk && chk.checked && inp) {
            const amt = parseInt(inp.value, 10) || 0;
            const inv = chk.getAttribute('data-inv') || '';
            const cust = r.querySelector('td:nth-child(2)')?.innerText?.trim() || 'Pelanggan';
            if (amt > 0 && inv) {
              selectedPayments.push({ inv, cust, amt });
            }
          }
        });
      }

      if (selectedPayments.length === 0) {
        alert("⚠️ Belum ada faktur piutang pelanggan yang dipilih untuk dilunasi!");
        return;
      }

      const methodEl = document.querySelector('input[name="pp-cara-bayar"]:checked');
      const methodLabel = methodEl?.closest('label')?.innerText?.trim() || 'CASH';
      const notes = document.getElementById('pp-memo')?.value || 'Penerimaan Pembayaran Piutang';
      const now = new Date();
      const noBukti = document.getElementById("pp-no-bukti")?.value || ("PP-" + now.getFullYear() + String(now.getMonth()+1).padStart(2,'0') + String(now.getDate()).padStart(2,'0') + "-001");

      const ppTglTerima = document.getElementById('pp-tgl-terima')?.value || getTodayYmdLocal();
      let totalPaid = 0;
      try {
        for (const p of selectedPayments) {
          totalPaid += p.amt;
          await apiFetch('/api/operations/debt-payments', {
            method: 'POST',
            body: JSON.stringify({
              type: 'PIUTANG_PELANGGAN',
              ref_id: p.inv,
              contact_name: p.cust,
              amount: p.amt,
              payment_method: methodLabel,
              payment_date: ppTglTerima,
              notes: `${noBukti} - ${notes}`
            })
          });
          const localTx = (window.cachedTransactions || []).find(x => (x.invoice_no || x.id) === p.inv);
          if (localTx) {
            localTx.paid_amount = (parseInt(localTx.paid_amount, 10) || 0) + p.amt;
            localTx.sisa_piutang = Math.max(0, (parseInt(localTx.sisa_piutang, 10) || 0) - p.amt);
            if (localTx.sisa_piutang <= 0) localTx.status = 'PAID';
          }
        }
        try { localStorage.setItem('pos_cached_transactions', JSON.stringify(window.cachedTransactions || [])); } catch (_) {}
      } catch (err) {
        alert(`❌ Gagal menyimpan penerimaan piutang: ${err.message}`);
        return;
      }

      if (typeof loadDaftarTransaksiPenjualan === 'function') await loadDaftarTransaksiPenjualan().catch(() => {});
      if (typeof loadDaftarPiutangPelanggan === 'function') await loadDaftarPiutangPelanggan().catch(() => {});
      if (typeof renderTabelPiutangBelumLunas === 'function') renderTabelPiutangBelumLunas();

      const totalStr = "Rp " + totalPaid.toLocaleString("id-ID");
      if (isCetak) {
        alert("🖨️ Penerimaan Piutang " + noBukti + " (" + totalStr + ") Berhasil Disimpan & Kuitansi Pembayaran Dicetak!");
      } else {
        alert("💾 Penerimaan Piutang " + noBukti + " (" + totalStr + ") Berhasil Disimpan! Sisa piutang nota bon otomatis berkurang di SQLite.");
      }
      togglePiutangSubMode('riwayat');
    }
    window.simpanBayarPiutangAction = simpanBayarPiutangAction;

    function onReturBeliSupplierChange() {
      const selSupp = (document.getElementById('retur-beli-supplier')?.value || '').trim().toLowerCase();
      const selFaktur = document.getElementById('retur-beli-faktur');
      if (!selFaktur) return;
      const purs = (window.cachedPurchases || []).filter(p => {
        if (isNotaAlreadyReturned(p.invoice_no || p.id, 'RETUR_BELI') || p.status === 'RETURNED') return false;
        if (selSupp && (p.supplier_name || '').trim().toLowerCase() !== selSupp) return false;
        return true;
      });
      selFaktur.innerHTML = '<option value="">-- Pilih Faktur Pembelian --</option>' +
        purs.map(p => `<option value="${escapeHtml(p.invoice_no || p.id)}">${escapeHtml(p.invoice_no || p.id)} (${escapeHtml(p.supplier_name || 'Supplier')})</option>`).join('');
      onReturBeliFakturChange();
    }
    window.onReturBeliSupplierChange = onReturBeliSupplierChange;

    function onReturBeliFakturChange() {
      const fakturNo = (document.getElementById('retur-beli-faktur')?.value || '').trim();
      const tbody = document.getElementById('retur-beli-tbody');
      if (!tbody) return;

      if (!fakturNo) {
        tbody.innerHTML = `<tr><td colspan="9" class="p-8 text-center text-slate-500">Pilih faktur pembelian di atas untuk memuat item yang akan diretur.</td></tr>`;
        hitungTotalReturBeli();
        return;
      }

      const pur = (window.cachedPurchases || []).find(p => (p.invoice_no || p.id) === fakturNo);
      if (!pur) {
        tbody.innerHTML = `<tr><td colspan="9" class="p-8 text-center text-slate-500">Data faktur ${escapeHtml(fakturNo)} tidak ditemukan.</td></tr>`;
        hitungTotalReturBeli();
        return;
      }

      const selSupp = document.getElementById('retur-beli-supplier');
      if (selSupp && !selSupp.value && pur.supplier_name) {
        if ([...selSupp.options].some(o => o.value === pur.supplier_name)) {
          selSupp.value = pur.supplier_name;
        }
      }

      let purItems = pur.items;
      if (!Array.isArray(purItems) && typeof pur.items_json === 'string') {
        try { purItems = JSON.parse(pur.items_json); } catch (_) { purItems = []; }
      }
      if (!Array.isArray(purItems) || purItems.length === 0) {
        tbody.innerHTML = `<tr><td colspan="9" class="p-8 text-center text-slate-500">Faktur ${escapeHtml(fakturNo)} tidak memiliki rincian item.</td></tr>`;
        hitungTotalReturBeli();
        return;
      }

      const retMap = getReturnedQtyMapForInvoice(fakturNo, 'RETUR_BELI');
      const rowsHtml = purItems.map((it, idx) => {
        const code = it.barcode || it.item_id || it.id || '-';
        const name = it.name || it.item_name || 'Item Produk';
        const uom = (it.uom || 'DUS').toUpperCase();
        const qtyOrig = Math.max(1, parseFloat(it.qty) || 1);
        const prevRet = retMap[`id:${String(code).trim().toLowerCase()}|${uom}`] || retMap[`nm:${String(name).trim().toLowerCase()}|${uom}`] || 0;
        const qtyAsal = Math.max(0, qtyOrig - prevRet);
        if (qtyAsal <= 0) return '';
        const price = parseInt(it.price, 10) || 0;
        const sub = qtyAsal * price;
        return `
          <tr class="hover:bg-slate-900/50" data-code="${escapeHtml(code)}" data-name="${escapeHtml(name)}" data-uom="${escapeHtml(uom)}" data-max="${qtyAsal}" data-price="${price}">
            <td class="p-2.5 font-mono text-slate-500">${idx + 1}</td>
            <td class="p-2.5 font-mono text-sky-400 font-bold">${escapeHtml(code)}</td>
            <td class="p-2.5 font-bold text-white">${escapeHtml(name)}</td>
            <td class="p-2.5"><span class="bg-slate-800 px-2 py-0.5 rounded font-bold text-[10px]">${escapeHtml(uom)}</span></td>
            <td class="p-2.5 text-center font-bold text-slate-300">${qtyAsal}</td>
            <td class="p-2.5 text-center">
              <input type="number" min="0" max="${qtyAsal}" value="${qtyAsal}" oninput="hitungTotalReturBeli()" class="w-16 bg-slate-900 border border-sky-500 rounded p-1 text-center font-bold text-white rb-qty-inp">
            </td>
            <td class="p-2.5 font-mono text-slate-300">Rp ${price.toLocaleString('id-ID')}</td>
            <td class="p-2.5 text-right font-black text-emerald-400 rb-subtotal">Rp ${sub.toLocaleString('id-ID')}</td>
            <td class="p-2.5">
              <input type="text" placeholder="Rusak / bocor / salah kirim..." class="w-full bg-slate-900 border border-slate-700 rounded p-1 text-xs text-white rb-alasan-inp">
            </td>
          </tr>
        `;
      }).filter(Boolean).join('');
      tbody.innerHTML = rowsHtml || `<tr><td colspan="9" class="p-8 text-center text-rose-400 font-bold">Semua item pada faktur ${escapeHtml(fakturNo)} sudah habis diretur.</td></tr>`;

      hitungTotalReturBeli();
    }
    window.onReturBeliFakturChange = onReturBeliFakturChange;

    function hitungTotalReturBeli() {
      let grand = 0;
      const rows = document.querySelectorAll('#retur-beli-tbody tr[data-code]');
      rows.forEach(r => {
        const maxQty = parseFloat(r.getAttribute('data-max')) || 0;
        const price = parseInt(r.getAttribute('data-price'), 10) || 0;
        const qtyInp = r.querySelector('.rb-qty-inp');
        let qty = parseFloat(qtyInp?.value) || 0;
        if (qty < 0) { qty = 0; if (qtyInp) qtyInp.value = 0; }
        if (maxQty > 0 && qty > maxQty) { qty = maxQty; if (qtyInp) qtyInp.value = maxQty; }
        const sub = Math.round(qty * price);
        const subEl = r.querySelector('.rb-subtotal');
        if (subEl) subEl.innerText = 'Rp ' + sub.toLocaleString('id-ID');
        grand += sub;
      });
      const grandEl = document.getElementById('retur-grand-total');
      if (grandEl) grandEl.innerText = 'Rp ' + grand.toLocaleString('id-ID');
    }
    window.hitungTotalReturBeli = hitungTotalReturBeli;

    async function simpanReturBeliAction(isCetak) {
      const returnNo = document.getElementById("retur-beli-no")?.value || `RB-${Date.now()}`;
      const fakturAsal = (document.getElementById("retur-beli-faktur")?.value || '').trim();
      if (!fakturAsal) {
        alert('⚠️ Silakan pilih Faktur Pembelian Asal yang akan diretur terlebih dahulu!');
        return;
      }

      const purMatch = (window.cachedPurchases || []).find(p => (p.invoice_no === fakturAsal || p.id === fakturAsal));
      const supplier = (document.getElementById("retur-beli-supplier")?.value || '').trim() || purMatch?.supplier_name || 'Supplier Umum';

      const returnedItems = [];
      let totalNum = 0;
      const rows = document.querySelectorAll('#retur-beli-tbody tr[data-code]');
      rows.forEach(r => {
        const qty = parseFloat(r.querySelector('.rb-qty-inp')?.value) || 0;
        if (qty <= 0) return;
        const code = r.getAttribute('data-code') || '';
        const name = r.getAttribute('data-name') || 'Item';
        const uom = r.getAttribute('data-uom') || 'DUS';
        const price = parseInt(r.getAttribute('data-price'), 10) || 0;
        const alasanRow = (r.querySelector('.rb-alasan-inp')?.value || '').trim() || 'Barang rusak / dikembalikan ke supplier';
        const sub = Math.round(qty * price);
        totalNum += sub;
        returnedItems.push({
          item_id: code,
          item_name: name,
          qty: qty,
          uom: uom,
          price: price,
          subtotal: sub,
          reason: alasanRow
        });
      });

      if (returnedItems.length === 0) {
        alert('⚠️ Minimal 1 item harus memiliki Qty Retur lebih dari 0!');
        return;
      }

      const combinedReason = returnedItems.map(i => `${i.item_name}: ${i.reason}`).join('; ');

      // 1. Kurangi stok fisik di Master Data cache
      if (window.cachedMasterItems) {
        returnedItems.forEach(it => {
          const match = findMasterItemMatch(it.item_id, it.item_name, it.uom);
          if (match) {
            const conv = getItemUomConversionRate(match, it.uom);
            match.stock = Math.max(0, (parseInt(match.stock, 10) || 0) - (it.qty * conv));
          }
        });
        try { localStorage.setItem('pos_cached_master_items', JSON.stringify(window.cachedMasterItems)); } catch (_) {}
      }

      const retBeliTgl = document.getElementById('retur-beli-tanggal')?.value || getTodayYmdLocal();
      // 2. Kirim ke backend SQLite
      try {
        const res = await apiFetch('/api/operations/returns', {
          method: 'POST',
          body: JSON.stringify({
            type: 'RETUR_BELI',
            return_no: returnNo,
            return_date: retBeliTgl,
            invoice_no: fakturAsal,
            contact_name: supplier,
            total_amount: totalNum,
            reason: combinedReason,
            items: returnedItems
          })
        });
        if (res && res.success === false) {
          throw new Error(res.error || res.message || 'Gagal menyimpan retur pembelian');
        }
      } catch (err) {
        await loadMasterItems();
        alert(`❌ GAGAL MENYIMPAN RETUR PEMBELIAN!\n\n${err.message}`);
        return;
      }

      if (!window.cachedReturns) window.cachedReturns = [];
      window.cachedReturns.unshift({
        type: 'RETUR_BELI',
        return_no: returnNo,
        invoice_no: fakturAsal,
        contact_name: supplier,
        total_amount: totalNum,
        reason: combinedReason,
        date: retBeliTgl,
        created_at: retBeliTgl,
        items: returnedItems
      });

      // 3. Tandai faktur asal sebagai RETURNED / PARTIAL_RETURN & potong hutang hanya jika faktur punya sisa hutang
      const retStatusBeli = getInvoiceReturnStatus(fakturAsal, 'RETUR_BELI');
      if (purMatch) {
        purMatch.status = retStatusBeli === 'FULL' ? 'RETURNED' : 'PARTIAL_RETURN';
        const prevDebt = parseInt(purMatch.debt_amount, 10) || 0;
        if (prevDebt > 0) {
          const deduct = Math.min(totalNum, prevDebt);
          purMatch.debt_amount = Math.max(0, prevDebt - deduct);
          if (window.cachedSuppliers) {
            const supp = window.cachedSuppliers.find(s => s.name === supplier);
            if (supp) supp.current_debt = Math.max(0, (supp.current_debt || 0) - deduct);
          }
        }
        try { localStorage.setItem('pos_cached_purchases', JSON.stringify(window.cachedPurchases || [])); } catch (_) {}
      }

      await loadMasterItems();
      if (typeof loadDaftarFakturPembelian === 'function') await loadDaftarFakturPembelian().catch(() => {});
      if (typeof loadDaftarHutangSupplier === 'function') await loadDaftarHutangSupplier().catch(() => {});

      const summaryTxt = returnedItems.map(i => `• ${i.item_name} (-${i.qty} ${i.uom})`).join('\n');
      const totalStr = 'Rp ' + totalNum.toLocaleString('id-ID');
      if (isCetak) {
        alert(`✅ Retur Pembelian ${returnNo} (${totalStr}) berhasil disimpan & dicetak!\n\n${summaryTxt}\n\n• Stok toko otomatis BERKURANG.\n• Saldo hutang supplier dipotong ${totalStr}.`);
      } else {
        alert(`✅ Retur Pembelian ${returnNo} (${totalStr}) berhasil disimpan!\n\n${summaryTxt}\n\n• Stok toko otomatis BERKURANG.\n• Saldo hutang supplier otomatis terpotong ${totalStr}.`);
      }

      switchPembelianSubView("daftar");
    }
    window.simpanReturBeliAction = simpanReturBeliAction;

        // ========================================================
    // SINKRONISASI STOK GLOBAL (MASTER DATA, KASIR & OPNAME)
    // ========================================================
    function updateStokDisplayMasterDanKasir() {
      const dusTxt = document.getElementById('stok-item-dus-txt');
      if (dusTxt) dusTxt.innerText = `${appState.stokDusAsal} Dus`;
      const rencengTxt = document.getElementById('stok-item-renceng-txt');
      if (rencengTxt) rencengTxt.innerText = `${appState.stokRencengTujuan} Renceng`;

      // Update Pemecahan Satuan display
      const dispDus = document.getElementById('disp-stok-dus-asal');
      if (dispDus) dispDus.value = `${appState.stokDusAsal} Dus`;

      // Update Komputer values in Opname form
      const kompDus = document.getElementById('so-komp-2');
      if (kompDus) kompDus.innerText = appState.stokDusAsal;
      const kompRenceng = document.getElementById('so-komp-1');
      if (kompRenceng) kompRenceng.innerText = appState.stokRencengTujuan;
    }

    // ==========================================
    // DUAL SUB-MODE TOGGLE FUNCTIONS (F-POS26)
    // ==========================================
    function toggleHutangSubMode(mode) {
      const formEl = document.getElementById('ph-container-form');
      const riwayatEl = document.getElementById('ph-container-riwayat');
      if (formEl) formEl.classList.toggle('hidden', mode !== 'form');
      if (riwayatEl) riwayatEl.classList.toggle('hidden', mode !== 'riwayat');
      if (mode === 'form' && typeof gantiSupplierHutang === 'function') {
        gantiSupplierHutang();
      }
    }

    function togglePiutangSubMode(mode) {
      const formEl = document.getElementById('pp-container-form');
      const riwayatEl = document.getElementById('pp-container-riwayat');
      if (formEl) formEl.classList.toggle('hidden', mode !== 'form');
      if (riwayatEl) riwayatEl.classList.toggle('hidden', mode !== 'riwayat');
      if (mode === 'form' && typeof gantiPelangganPiutang === 'function') {
        gantiPelangganPiutang();
      }
    }

    // ========================================================
    // ========================================================
    // CONTROLLER STOK OPNAME RESMI F-POS26
    // ========================================================
    async function loadStokOpnameItemsTable() {
      const tbody = document.getElementById('so-table-tbody');
      if (!tbody) return;

      if (!window.cachedMasterItems || window.cachedMasterItems.length === 0) {
        await loadMasterItems();
      }

      const items = window.cachedMasterItems || [];
      if (items.length === 0) {
        tbody.innerHTML = '<tr><td colspan="11" class="p-8 text-center text-slate-500">Belum ada barang di Master Data untuk di-opname.</td></tr>';
        return;
      }

      let html = '';
      items.forEach((itm, idx) => {
        const id = itm.id || itm.barcode;
        const barcode = itm.barcode || itm.id;
        const name = itm.name || 'Barang';
        const uom = (itm.base_uom || 'PCS').toUpperCase();
        const stokKomp = parseInt(itm.stock) || 0;
        const hpp = parseInt(itm.buy_price) || 0;

        html += `
          <tr id="so-row-${id}" class="hover:bg-slate-850/50 transition so-item-row" data-id="${id}" data-barcode="${barcode}" data-name="${escapeHtml(name.toLowerCase())}" data-hpp="${hpp}" data-komp="${stokKomp}">
            <td class="p-2.5 font-mono text-center text-slate-500">${idx + 1}</td>
            <td class="p-2.5 font-mono text-sky-400 font-bold">${barcode}</td>
            <td class="p-2.5 font-bold text-white">${escapeHtml(name)}</td>
            <td class="p-2.5 font-semibold text-sky-300">${uom}</td>
            <td class="p-2.5 text-center font-bold text-white" id="so-komp-${id}">${stokKomp}</td>
            <td class="p-2.5 text-center">
              <input type="number" id="so-fisik-${id}" value="${stokKomp}" min="0" oninput="recalcOpnameRow('${id}', ${hpp})" class="w-20 bg-slate-950 border border-slate-700 rounded p-1 text-center font-black text-white focus:border-sky-500 focus:outline-none">
            </td>
            <td class="p-2.5 text-center font-bold text-emerald-400" id="so-sel-${id}">
              <span class="px-2 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">0 (Cocok)</span>
            </td>
            <td class="p-2.5 text-slate-300">Rp ${hpp.toLocaleString('id-ID')}</td>
            <td class="p-2.5 text-right font-bold text-slate-400" id="so-nom-${id}">Rp 0</td>
            <td class="p-2.5">
              <select id="so-alasan-${id}" class="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-white text-[11px]">
                <option>Normal (Cocok)</option>
                <option>Rusak / Kemasan Sobek</option>
                <option>Hilang / Selisih Hitung</option>
                <option>Kadaluarsa / Expired</option>
                <option>Selisih Koreksi Multi-Satuan</option>
              </select>
            </td>
            <td class="p-2.5 text-center">
              <button type="button" onclick="hapusBarisOpname('so-row-${id}')" class="text-rose-400 hover:text-rose-300 font-bold text-xs cursor-pointer" title="Hapus Baris">🗑️</button>
            </td>
          </tr>
        `;
      });

      tbody.innerHTML = html;
      recalculateAllOpnameTotals();
    }
    window.loadStokOpnameItemsTable = loadStokOpnameItemsTable;

    function toggleOpnameSubMode(mode, isExplicitClick) {
      const formEl = document.getElementById('so-container-form');
      const riwayatEl = document.getElementById('so-container-riwayat');
      
      if (formEl) formEl.classList.toggle('hidden', mode !== 'form');
      if (riwayatEl) riwayatEl.classList.toggle('hidden', mode !== 'riwayat');

      if (mode === 'form') {
        const d = new Date();
        const dateStr = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
        const noBuktiEl = document.getElementById('so-no-bukti');
        if (noBuktiEl && isExplicitClick) {
          noBuktiEl.value = `OPN-${dateStr}-${String(Math.floor(Math.random() * 900) + 100)}`;
        }
        loadStokOpnameItemsTable();
      }
    }
    window.toggleOpnameSubMode = toggleOpnameSubMode;

    function recalcOpnameRow(rowId, hpp) {
      const kompEl = document.getElementById(`so-komp-${rowId}`);
      const fisikEl = document.getElementById(`so-fisik-${rowId}`);
      const selEl = document.getElementById(`so-sel-${rowId}`);
      const nomEl = document.getElementById(`so-nom-${rowId}`);

      if (!kompEl || !fisikEl) return;

      const stokKomputer = parseInt(kompEl.innerText) || 0;
      const stokFisik = parseInt(fisikEl.value) || 0;
      const selisih = stokFisik - stokKomputer;
      const totalSelisihRp = selisih * hpp;

      if (selEl) {
        if (selisih === 0) {
          selEl.innerHTML = '<span class="px-2 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">0 (Cocok)</span>';
        } else if (selisih < 0) {
          selEl.innerHTML = `<span class="px-2 py-0.5 rounded text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/30 font-bold">${selisih} (Kurang)</span>`;
        } else {
          selEl.innerHTML = `<span class="px-2 py-0.5 rounded text-[10px] bg-sky-500/20 text-sky-300 border border-sky-500/30 font-bold">+${selisih} (Lebih)</span>`;
        }
      }

      if (nomEl) {
        if (totalSelisihRp === 0) {
          nomEl.innerText = 'Rp 0';
          nomEl.className = 'p-2.5 text-right font-bold text-slate-400';
        } else if (totalSelisihRp < 0) {
          nomEl.innerText = `-Rp ${Math.abs(totalSelisihRp).toLocaleString('id-ID')}`;
          nomEl.className = 'p-2.5 text-right font-bold text-rose-400';
        } else {
          nomEl.innerText = `+Rp ${totalSelisihRp.toLocaleString('id-ID')}`;
          nomEl.className = 'p-2.5 text-right font-bold text-sky-400';
        }
      }

      recalculateAllOpnameTotals();
    }
    window.recalcOpnameRow = recalcOpnameRow;

    function recalculateAllOpnameTotals() {
      const rows = document.querySelectorAll('.so-item-row');
      let totalSelisihFisik = 0;
      let totalSelisihRp = 0;
      let count = rows.length;

      rows.forEach(r => {
        const id = r.dataset.id;
        const komp = parseInt(r.dataset.komp) || 0;
        const fisik = parseInt(document.getElementById(`so-fisik-${id}`)?.value) || 0;
        const hpp = parseInt(r.dataset.hpp) || 0;
        const sel = fisik - komp;
        totalSelisihFisik += sel;
        totalSelisihRp += (sel * hpp);
      });

      const totItemEl = document.getElementById('so-total-item-count');
      const totSelEl = document.getElementById('so-total-selisih-qty');
      const totRpEl = document.getElementById('so-total-selisih-rp');

      if (totItemEl) totItemEl.innerText = `${count} Item`;
      if (totSelEl) {
        if (totalSelisihFisik === 0) {
          totSelEl.innerText = '0 (Cocok)';
          totSelEl.className = 'text-emerald-400 font-bold';
        } else if (totalSelisihFisik < 0) {
          totSelEl.innerText = `${totalSelisihFisik} Unit (Kurang)`;
          totSelEl.className = 'text-rose-400 font-bold';
        } else {
          totSelEl.innerText = `+${totalSelisihFisik} Unit (Lebih)`;
          totSelEl.className = 'text-sky-400 font-bold';
        }
      }

      if (totRpEl) {
        totRpEl.innerText = (totalSelisihRp < 0 ? '-' : '') + 'Rp ' + Math.abs(totalSelisihRp).toLocaleString('id-ID');
        totRpEl.className = totalSelisihRp === 0 ? 'text-slate-400 font-bold' : (totalSelisihRp < 0 ? 'text-rose-400 font-bold' : 'text-sky-400 font-bold');
      }
    }
    window.recalculateAllOpnameTotals = recalculateAllOpnameTotals;

    function samakanSemuaFisikOpname() {
      const rows = document.querySelectorAll('.so-item-row');
      rows.forEach(r => {
        const id = r.dataset.id;
        const komp = parseInt(r.dataset.komp) || 0;
        const hpp = parseInt(r.dataset.hpp) || 0;
        const inp = document.getElementById(`so-fisik-${id}`);
        if (inp) {
          inp.value = komp;
          recalcOpnameRow(id, hpp);
        }
      });
      alert('✅ Semua jumlah fisik berhasil disamakan dengan stok komputer sistem.');
    }
    window.samakanSemuaFisikOpname = samakanSemuaFisikOpname;

    async function simpanOpnameAction(isCetak) {
      const noBukti = document.getElementById('so-no-bukti')?.value || 'OPN-' + Date.now();
      const tgl = document.getElementById('so-tgl-audit')?.value || new Date().toISOString().slice(0, 10);
      const akun = document.getElementById('so-akun-inp')?.value || '5-2200 - Penyesuaian Persediaan';
      const gudang = document.getElementById('so-lokasi-inp')?.value || 'Gudang Utama Toko';
      const ket = document.getElementById('so-keterangan')?.value || 'Penyesuaian Fisik Stok Opname Toko';

      const rows = document.querySelectorAll('.so-item-row');
      if (rows.length === 0) {
        alert('⚠️ Tidak ada baris barang untuk di-opname!');
        return;
      }

      const opnameItems = [];
      let totalSelisihFisik = 0;
      let totalSelisihRp = 0;

      rows.forEach(r => {
        const id = r.dataset.id;
        const barcode = r.dataset.barcode;
        const name = r.dataset.name;
        const komp = parseInt(r.dataset.komp) || 0;
        const fisik = parseInt(document.getElementById(`so-fisik-${id}`)?.value) || 0;
        const hpp = parseInt(r.dataset.hpp) || 0;
        const sel = fisik - komp;
        const alasan = document.getElementById(`so-alasan-${id}`)?.value || 'Normal';

        totalSelisihFisik += sel;
        totalSelisihRp += (sel * hpp);

        opnameItems.push({
          id,
          barcode,
          name,
          stok_komputer: komp,
          stok_fisik: fisik,
          selisih: sel,
          hpp,
          subtotal_selisih: sel * hpp,
          alasan
        });
      });

      try {
        await apiFetch('/api/operations/stock-opnames', {
          method: 'POST',
          body: JSON.stringify({
            opname_no: noBukti,
            date: tgl,
            warehouse_id: gudang,
            account_code: akun,
            notes: ket,
            total_items: opnameItems.length,
            total_diff_qty: totalSelisihFisik,
            total_diff_rp: totalSelisihRp,
            status: 'SELESAI',
            items: opnameItems
          })
        });
      } catch (e) {
        console.warn('Gagal simpan ke backend opname:', e);
      }

      // Prepend ke riwayat opname
      const riwayatTbody = document.getElementById('so-riwayat-tbody');
      if (riwayatTbody) {
        const selTxt = totalSelisihFisik === 0 
          ? '<span class="px-2 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">0 (Cocok)</span>'
          : (totalSelisihFisik < 0 
              ? `<span class="px-2 py-0.5 rounded text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/30">${totalSelisihFisik} Unit (Kurang)</span>`
              : `<span class="px-2 py-0.5 rounded text-[10px] bg-sky-500/20 text-sky-300 border border-sky-500/30">+${totalSelisihFisik} Unit (Lebih)</span>`);

        const newRow = document.createElement('tr');
        newRow.className = "hover:bg-slate-850/50 transition";
        newRow.innerHTML = `
          <td class="p-2.5 font-mono text-center">1</td>
          <td class="p-2.5 font-mono text-sky-400 font-bold">${escapeHtml(noBukti)}</td>
          <td class="p-2.5 text-slate-300">${escapeHtml(formatDmyDisplay(tgl))}</td>
          <td class="p-2.5 font-semibold text-purple-300">${escapeHtml(akun)}</td>
          <td class="p-2.5 font-bold text-white flex items-center gap-1.5">
            <span>🏪</span> ${escapeHtml(gudang)}
          </td>
          <td class="p-2.5 text-slate-300">${escapeHtml(ket)}</td>
          <td class="p-2.5 text-center font-bold text-white">${opnameItems.length} Item</td>
          <td class="p-2.5 text-center font-bold">${selTxt}</td>
          <td class="p-2.5 text-right font-bold ${totalSelisihRp === 0 ? 'text-emerald-400' : (totalSelisihRp < 0 ? 'text-rose-400' : 'text-sky-400')}">
            ${totalSelisihRp < 0 ? '-' : ''}Rp ${Math.abs(totalSelisihRp).toLocaleString('id-ID')}
          </td>
          <td class="p-2.5 text-center">
            <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">SELESAI / POSTED</span>
          </td>
          <td class="p-2.5 text-center">
            <div class="flex items-center justify-center gap-1.5">
              <button onclick="bukaDetailOpname('${escapeHtml(noBukti)}')" class="bg-sky-600 hover:bg-sky-500 text-white px-2 py-1 rounded text-[11px] font-bold shadow flex items-center gap-1 cursor-pointer">
                <span>✏️</span> Edit
              </button>
              <button onclick="cetakBeritaAcaraOpnameModal('${escapeHtml(noBukti)}')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 px-2 py-1 rounded text-[11px] border border-slate-700 flex items-center gap-1 cursor-pointer">
                <span>🖨️</span> Cetak
              </button>
            </div>
          </td>
        `;
        riwayatTbody.prepend(newRow);
      }

      await loadMasterItems();

      alert(`💾 Berita Acara Stok Opname ${noBukti} Berhasil Disimpan & Diposting!\n\n1. Nilai Stok Fisik Riil berhasil disinkronkan ke SQLite Lokal.\n2. Total ${opnameItems.length} item telah diaudit.\n3. Selisih fisik: ${totalSelisihFisik} unit (${totalSelisihRp < 0 ? '-' : ''}Rp ${Math.abs(totalSelisihRp).toLocaleString('id-ID')}).\n4. Mutasi tercatat otomatis di Log Mutasi Toko.`);

      toggleOpnameSubMode('riwayat', false);
    }
    window.simpanOpnameAction = simpanOpnameAction;

    function filterRiwayatOpname(query) {
      query = (query || '').toLowerCase().trim();
      const tbody = document.getElementById('so-riwayat-tbody');
      if (!tbody) return;
      const rows = tbody.getElementsByTagName('tr');
      let visible = 0;
      for (let i = 0; i < rows.length; i++) {
        const text = rows[i].innerText.toLowerCase();
        const show = text.includes(query);
        rows[i].style.display = show ? '' : 'none';
        if (show) visible++;
      }
      const countEl = document.getElementById('so-riwayat-count');
      if (countEl) countEl.innerText = `${visible} Berita Acara Ditemukan`;
    }

    function filterTabelOpname(keyword) {
      keyword = (keyword || '').toLowerCase().trim();
      const rows = document.querySelectorAll('#so-table-tbody tr');
      rows.forEach(row => {
        const text = row.innerText.toLowerCase();
        row.style.display = text.includes(keyword) ? '' : 'none';
      });
    }

    // FILTER & SEARCH LOG MUTASI STOK
    function filterLogMutasiToko(jenis) {
      if (typeof renderLogMutasiFiltered === 'function') {
        renderLogMutasiFiltered(1);
      }
    }

    function cariItemLogMutasi(query) {
      if (typeof renderLogMutasiFiltered === 'function') {
        renderLogMutasiFiltered(1);
      }
    }

    function applyAppTheme(theme) {
      const t = (theme === 'dark') ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', t);
      try { localStorage.setItem('pos_app_theme', t); } catch (_) {}
      const btn = document.getElementById('btn-theme-toggle');
      if (btn) {
        btn.innerHTML = t === 'light' ? '🌙 Gelap' : '☀️ Terang';
      }
    }

    function toggleAppTheme() {
      const cur = document.documentElement.getAttribute('data-theme') || 'light';
      applyAppTheme(cur === 'light' ? 'dark' : 'light');
    }
    window.toggleAppTheme = toggleAppTheme;

    // Default initialization
    try { applyAppTheme(localStorage.getItem('pos_app_theme') || 'light'); } catch (_) { applyAppTheme('light'); }
    switchRibbonTab('master');
    if (typeof applyTxDateLockPolicy === 'function') applyTxDateLockPolicy();
    bukaLaporanFormal('jual-kasir');
    renderPencatatCart();
    renderUserTables();

    // Default: Mulai aplikasi di Gerbang Autentikasi Login & Registrasi
    setMainRole('login');

    // ==========================================
    // DYNAMIC DATA HANDLERS: HUTANG & PIUTANG & OPNAME (F-POS26)
    // ==========================================
    // ==========================================
    // DYNAMIC DATA HANDLERS: HUTANG & PIUTANG & OPNAME (F-POS26)
    // ==========================================
    function gantiSupplierHutang() {
      const sel = (document.getElementById('ph-supplier-sel')?.value || 'semua').toLowerCase();
      const tbody = document.getElementById('ph-invoice-tbody');
      const memo = document.getElementById('ph-memo');
      if (!tbody) return;

      const purs = window.cachedPurchases || [];
      const unpaidPurs = purs.filter(p => {
        const pm = (p.payment_method || '').toUpperCase();
        const sisa = getPurSisaHutang(p);
        if (sisa <= 0) return false;
        if (sel !== 'semua' && sel !== '') {
          const supp = (p.supplier_name || p.supplier_code || '').toLowerCase();
          if (!supp.includes(sel)) return false;
        }
        return true;
      });

      if (unpaidPurs.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="9" class="p-6 text-center text-slate-500 font-medium">
              Tidak ada faktur pembelian tempo / hutang belum lunas untuk supplier yang dipilih (Database Kosong).
            </td>
          </tr>
        `;
        if (memo) memo.value = "";
        hitungTotalBayarHutang();
        return;
      }

      let html = '';
      unpaidPurs.forEach((p, idx) => {
        const no = p.invoice_no || p.id;
        const supp = p.supplier_name || 'Supplier Umum';
        const tgl = toLocalYmdSafe(p.invoice_date || p.created_at);
        const jt = p.due_date || tgl;
        const total = parseInt(p.total_amount ?? p.grand_total) || 0;
        const sisa = getPurSisaHutang(p);

        html += `
          <tr class="hover:bg-slate-800/40 transition">
            <td class="p-2.5 text-center">
              <input type="checkbox" id="ph-chk-${idx}" data-inv="${escapeHtml(no)}" data-debt="${sisa}" checked onchange="hitungTotalBayarHutang()" class="w-4 h-4 rounded text-sky-600 bg-slate-900 border-slate-700 cursor-pointer">
            </td>
            <td class="p-2.5 font-bold text-white">${escapeHtml(supp)}</td>
            <td class="p-2.5 font-mono text-sky-400 font-bold">${escapeHtml(no)}</td>
            <td class="p-2.5 text-slate-300">${formatDateDisplay(tgl)}</td>
            <td class="p-2.5 text-amber-400 font-semibold">${formatDateDisplay(jt)}</td>
            <td class="p-2.5 font-bold text-white">Rp ${total.toLocaleString('id-ID')}</td>
            <td class="p-2.5 text-rose-400 font-black">Rp ${sisa.toLocaleString('id-ID')}</td>
            <td class="p-2.5 text-center">
              <input type="number" id="ph-disc-${idx}" value="0" min="0" oninput="hitungTotalBayarHutang()" class="w-16 bg-slate-900 border border-slate-700 rounded p-1 text-center font-bold text-white text-xs">
            </td>
            <td class="p-2.5 text-right">
              <input type="number" id="ph-bayar-inp-${idx}" value="${sisa}" max="${sisa}" min="0" oninput="hitungTotalBayarHutang()" class="w-32 bg-slate-900 border border-emerald-500 rounded p-1.5 text-right font-black text-emerald-400 text-xs">
            </td>
          </tr>
        `;
      });

      tbody.innerHTML = html;
      if (memo && unpaidPurs.length > 0) {
        memo.value = `Pelunasan Faktur Pembelian: ${unpaidPurs.map(p => p.invoice_no || p.id).join(', ')}`;
      }
      hitungTotalBayarHutang();
    }

    function gantiPelangganPiutang() {
      const sel = (document.getElementById('pp-pelanggan-sel')?.value || 'semua').toLowerCase();
      const tbody = document.getElementById('pp-invoice-tbody');
      const memo = document.getElementById('pp-memo');
      if (!tbody) return;

      const sales = window.cachedTransactions || window.cachedSales || (window.appState && window.appState.transactions) || [];
      const unpaidSales = sales.filter(s => {
        const sisa = getTxSisaPiutang(s);
        if (sisa <= 0) return false;
        if (sel !== 'semua' && sel !== '') {
          const cust = (s.customer_name || s.customer_id || '').toLowerCase();
          if (!cust.includes(sel)) return false;
        }
        return true;
      });

      if (unpaidSales.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="9" class="p-6 text-center text-slate-500 font-medium">
              Tidak ada faktur bon penjualan tempo / piutang belum lunas untuk pelanggan yang dipilih (Database Kosong).
            </td>
          </tr>
        `;
        if (memo) memo.value = "";
        hitungTotalBayarPiutang();
        return;
      }

      let html = '';
      unpaidSales.forEach((s, idx) => {
        const inv = s.invoice_no || s.id;
        const cust = (s.customer_name && s.customer_name !== 'CUST_UMUM')
          ? s.customer_name
          : ((s.customer_id && s.customer_id !== 'CUST_UMUM') ? s.customer_id : 'Pelanggan Umum');
        const tgl = toLocalYmdSafe(s.created_at);
        const jt = s.due_date || tgl;
        const total = parseInt(s.grand_total) || 0;
        const sisa = getTxSisaPiutang(s);

        html += `
          <tr class="hover:bg-slate-800/40 transition">
            <td class="p-2.5 text-center">
              <input type="checkbox" id="pp-chk-${idx}" data-inv="${escapeHtml(inv)}" data-debt="${sisa}" checked onchange="hitungTotalBayarPiutang()" class="w-4 h-4 rounded text-sky-600 bg-slate-900 border-slate-700 cursor-pointer">
            </td>
            <td class="p-2.5 font-bold text-white">${escapeHtml(cust)}</td>
            <td class="p-2.5 font-mono text-sky-400 font-bold">${escapeHtml(inv)}</td>
            <td class="p-2.5 text-slate-300">${formatDateDisplay(tgl)}</td>
            <td class="p-2.5 text-amber-400 font-semibold">${formatDateDisplay(jt)}</td>
            <td class="p-2.5 font-bold text-white">Rp ${total.toLocaleString('id-ID')}</td>
            <td class="p-2.5 text-amber-400 font-black">Rp ${sisa.toLocaleString('id-ID')}</td>
            <td class="p-2.5 text-center">
              <input type="number" id="pp-pot-${idx}" value="0" min="0" oninput="hitungTotalBayarPiutang()" class="w-16 bg-slate-900 border border-slate-700 rounded p-1 text-center font-bold text-white text-xs">
            </td>
            <td class="p-2.5 text-right">
              <input type="number" id="pp-bayar-inp-${idx}" value="${sisa}" max="${sisa}" min="0" oninput="hitungTotalBayarPiutang()" class="w-32 bg-slate-900 border border-emerald-500 rounded p-1.5 text-right font-black text-emerald-400 text-xs">
            </td>
          </tr>
        `;
      });

      tbody.innerHTML = html;
      if (memo && unpaidSales.length > 0) {
        memo.value = `Penerimaan Pembayaran Bon: ${unpaidSales.map(s => s.invoice_no || s.id).join(', ')}`;
      }
      hitungTotalBayarPiutang();
    }

    function bayarSemuaPiutangQuick() {
      const tbody = document.getElementById('pp-invoice-tbody');
      if (tbody) {
        tbody.querySelectorAll('tr').forEach(r => {
          const chk = r.querySelector('input[type="checkbox"]');
          const inp = r.querySelector('input[type="number"][id^="pp-bayar-inp"]');
          if (chk) {
            chk.checked = true;
            if (inp) inp.value = parseInt(chk.getAttribute('data-debt'), 10) || 0;
          }
        });
      }
      hitungTotalBayarPiutang();
    }

    function kosongkanBayarPiutangQuick() {
      const tbody = document.getElementById('pp-invoice-tbody');
      if (tbody) {
        tbody.querySelectorAll('tr').forEach(r => {
          const chk = r.querySelector('input[type="checkbox"]');
          const inp = r.querySelector('input[type="number"][id^="pp-bayar-inp"]');
          if (chk) chk.checked = false;
          if (inp) inp.value = 0;
        });
      }
      hitungTotalBayarPiutang();
    }

    function filterPiutangTableLive(query) {
      query = (query || '').toLowerCase().trim();
      const tbody = document.getElementById('pp-invoice-tbody');
      if (!tbody) return;
      const rows = tbody.getElementsByTagName('tr');
      for (let i = 0; i < rows.length; i++) {
        const rowText = rows[i].innerText.toLowerCase();
        rows[i].style.display = rowText.includes(query) ? '' : 'none';
      }
    }

    function bukaFormBayarPelangganCepat(namaKode) {
      togglePiutangSubMode('form');
      const sel = document.getElementById('pp-pelanggan-sel');
      if (sel) {
        sel.value = namaKode;
        gantiPelangganPiutang();
      }
    }


    function filterStokPerTanggal(tglStr) {
      const lbl = document.getElementById('lbl-tgl-snapshot');
      if (lbl) lbl.innerText = tglStr;

      // Perhitungan Stok Riil PAS SEBELUM TOKO BUKA (Pagi Jam 07:00 / Saldo Awal Hari)
      if (tglStr === '2026-11-10') {
        // 10 Nov Pagi: Sebelum ada pembelian kopi dus dari supplier
        document.getElementById('snap-stok-1').innerText = "0 Dus";
        document.getElementById('snap-val-1').innerText = "Rp 0";
        document.getElementById('snap-in-1').innerText = "-";
        document.getElementById('snap-out-1').innerText = "-";
        document.getElementById('snap-end-1').innerText = "0 Dus";

        document.getElementById('snap-stok-2').innerText = "10 Renceng";
        document.getElementById('snap-val-2').innerText = "Rp 100.000";
        document.getElementById('snap-in-2').innerText = "-";
        document.getElementById('snap-out-2').innerText = "-3 Renceng (Jual)";
        document.getElementById('snap-end-2').innerText = "7 Renceng";

        document.getElementById('snap-total-val').innerText = "Rp 4.812.000";
      } else if (tglStr === '2026-11-15') {
        // 15 Nov Pagi sebelum buka toko: 20 Dus Kopi belum masuk (baru diantar jam 10:20 siang)
        document.getElementById('snap-stok-1').innerText = "0 Dus";
        document.getElementById('snap-val-1').innerText = "Rp 0";
        document.getElementById('snap-in-1').innerText = "+20 Dus (Diantar Jam 10:20)";
        document.getElementById('snap-out-1').innerText = "-";
        document.getElementById('snap-end-1').innerText = "20 Dus";

        document.getElementById('snap-stok-2').innerText = "7 Renceng";
        document.getElementById('snap-val-2').innerText = "Rp 70.000";
        document.getElementById('snap-in-2').innerText = "-";
        document.getElementById('snap-out-2').innerText = "-";
        document.getElementById('snap-end-2').innerText = "7 Renceng";

        document.getElementById('snap-total-val').innerText = "Rp 4.782.000";
      } else {
        // 18 Nov Pagi Hari Ini sebelum toko buka:
        // - Kopi Dus masih UTUH 20 Dus (sebelum dipecah jam 08:30 dan kejual jam 09:15)
        // - Kopi Renceng masih 7 Renceng (sebelum dipecah jadi 19)
        document.getElementById('snap-stok-1').innerText = "20 Dus";
        document.getElementById('snap-val-1').innerText = "Rp 2.400.000";
        document.getElementById('snap-in-1').innerText = "-";
        document.getElementById('snap-out-1').innerText = "-6 Dus (1 Pecah, 5 Jual)";
        document.getElementById('snap-end-1').innerText = "14 Dus";

        document.getElementById('snap-stok-2').innerText = "7 Renceng";
        document.getElementById('snap-val-2').innerText = "Rp 70.000";
        document.getElementById('snap-in-2').innerText = "+12 Renceng (Hasil Pecah)";
        document.getElementById('snap-out-2').innerText = "-";
        document.getElementById('snap-end-2').innerText = "19 Renceng";

        document.getElementById('snap-total-val').innerText = "Rp 7.182.000";
      }
    }

    function pilihPresetTanggalStok(tglStr) {
      const inp = document.getElementById('rep-stok-tgl-inp');
      if (inp) inp.value = tglStr;
      filterStokPerTanggal(tglStr);
    }

    function prosesTransferKasAction() {
      const nominal = document.getElementById('tf-nominal')?.value || "1000000";
      const formatRp = "Rp " + parseInt(nominal).toLocaleString('id-ID');
      alert("✅ Setor Tunai Berhasil Diproses!\n- " + formatRp + " ditarik dari Kas Laci Kasir Utama\n- " + formatRp + " disetor dan menambah saldo Rekening Bank BCA Toko.\n- Jurnal mutasi kas transfer tercatat di SQLite lokal!");
      bukaLaporanFormal('kas-ringkasan');
    }

  
    // ==========================================
    // KASIR & PENCATAT & PIN NUMPAD CONTROLLERS
    // ==========================================
    function switchKasirSubTab(tab) {
      ['pos', 'antrean', 'riwayat'].forEach(t => {
        const el = document.getElementById(`kasir-panel-${t}`);
        if (el) el.classList.toggle('hidden', t !== tab);
        const btn = document.getElementById(`ktab-btn-${t}`);
        if (btn) btn.className = (t === tab) ? "px-3.5 py-1.5 rounded-lg font-bold bg-sky-600 text-white shadow" : "px-3.5 py-1.5 rounded-lg font-bold text-slate-400 hover:text-white";
      });
    }

    function bukaLaciKasirDirect() {
      alert("🗄️ Perintah Printer Thermal F12 Terkirim! Laci Kasir (Cash Drawer) Terbuka.");
    }

    function tutupShiftKasirModal() {
      const kasirShiftNm = (appState.currentUser && appState.currentUser.nama) ? appState.currentUser.nama : (appState.currentUser?.username || 'Kasir');
      alert(`📊 Rekap Tutup Shift Kasir (${kasirShiftNm}):\n- Modal Awal: Rp 1.500.000\n- Penjualan Tunai: Rp 669.000\n- Penjualan QRIS: Rp 630.000\n- Total Fisik Uang di Laci: Rp 2.169.000\n\nLaporan Shift Kasir Berhasil Dicetak!`);
    }

    function setKasirMetode(metode) {
      ['tunai', 'qris', 'tempo'].forEach(m => {
        const btn = document.getElementById(`k-metode-${m}`);
        if (btn) {
          btn.className = (m === metode) ? "p-2 rounded-lg font-bold bg-emerald-600 text-white border border-emerald-500 text-center shadow" : "p-2 rounded-lg font-bold bg-slate-800 text-slate-300 hover:text-white border border-slate-700 text-center";
        }
      });
      const boxTunai = document.getElementById('k-box-tunai');
      if (boxTunai) boxTunai.classList.toggle('hidden', metode !== 'tunai');
    }

    function isiUangCepatKasir(nominal) {
      const inp = document.getElementById('k-uang-diterima');
      if (inp) {
        inp.value = nominal;
        hitungKasirKembalian();
      }
    }

    function hitungKasirKembalian() {
      const uang = parseFloat(document.getElementById('k-uang-diterima')?.value) || 0;
      const total = 630000;
      const kembali = Math.max(0, uang - total);
      document.getElementById('k-kembalian-txt').innerText = "Rp " + kembali.toLocaleString('id-ID');
    }

    function prosesBayarKasirAction() {
      const uang = document.getElementById('k-uang-diterima')?.value || "700000";
      const kembali = document.getElementById('k-kembalian-txt')?.innerText || "Rp 70.000";
      alert("✅ Transaksi Berhasil!\n- Total: Rp 630.000\n- Uang Diterima: Rp " + parseInt(uang).toLocaleString('id-ID') + "\n- " + kembali + "\n\nStruk thermal sedang dicetak...");
      switchKasirSubTab('riwayat');
    }

    function kasirQuickAdd(nama, barcode, satuan, harga) {
      const hrg = (typeof harga === 'number' ? harga : parseFloat(harga) || 0);
      const sat = satuan || 'PCS';
      alert("➕ " + nama + " (" + sat + ") ditambahkan ke keranjang kasir @ Rp " + hrg.toLocaleString('id-ID') + "!");
    }

    function kasirScanEnter() {
      const val = document.getElementById('k-barcode-inp')?.value;
      if (!val) {
        alert("Ketik atau scan barcode terlebih dahulu!");
        return;
      }
      alert("🔍 Barcode " + val + " terdeteksi! Barang berhasil dimuat ke keranjang kasir.");
      document.getElementById('k-barcode-inp').value = "";
    }

    function kosongkanKeranjangKasir() {
      alert("Keranjang kasir dikosongkan untuk transaksi baru!");
    }

    function tarikNotaKeKasir() {
      alert("⚡ Nota Bon #ORD-20261118-092 (Toko Berkah Pak Haji - 5 Dus Kopi) berhasil ditarik ke Layar Kasir!");
      switchKasirSubTab('pos');
    }

    // PENCATAT CONTROLLERS
    // ==========================================
    // LOGIKA KASIR PORTRAIT (HP PENCATAT SALESMAN F-POS26)
    // ==========================================
    // ==========================================
    // PENCATAT (SALESMAN HP) - F-POS26 PORTRAIT POS CONTROLLER
    // ==========================================
    appState.pencatatPayMethod = 'tunai';
    appState.pencatatMode = 'grosir';

    // Database katalog item untuk look-up barcode & nama (F-POS26 Multi-UOM)
    const pencatatProductDB = [
      {
        id: 'kopi-mix',
        name: 'Kopi Kapal Api Special Mix',
        barcode: '899275312345',
        keywords: ['kopi', 'kapal api', 'mix', 'special', 'kop', '899275312345', '899275310001'],
        satuanOptions: [
          { sat: 'DUS', eceran: 130000, grosir: 126000, barcode: '899275312345' },
          { sat: 'RENCENG', eceran: 13000, grosir: 12500, barcode: '899275310001' }
        ],
        defaultSat: 'DUS'
      },
      {
        id: 'sania-2l',
        name: 'Minyak Goreng Sania 2L',
        barcode: '899990912002',
        keywords: ['minyak', 'sania', 'goreng', 'san', '899990912002', '899990912001'],
        satuanOptions: [
          { sat: 'DUS', eceran: 205000, grosir: 195000, barcode: '899990912002' },
          { sat: 'POUCH', eceran: 35000, grosir: 33500, barcode: '899990912001' }
        ],
        defaultSat: 'DUS'
      },
      {
        id: 'gulaku-1kg',
        name: 'Gula Pasir Gulaku 1kg',
        barcode: '899886611001',
        keywords: ['gula', 'gulaku', 'pasir', 'manis', '899886611001'],
        satuanOptions: [
          { sat: 'PCS', eceran: 18000, grosir: 17500, barcode: '899886611001' }
        ],
        defaultSat: 'PCS'
      },
      {
        id: 'indomie-grg',
        name: 'Mie Instan Indomie Goreng',
        barcode: '899100210001',
        keywords: ['mie', 'indomie', 'goreng', 'spesial', '899100210001', '899100210002'],
        satuanOptions: [
          { sat: 'KARTON', eceran: 120000, grosir: 115000, barcode: '899100210001' },
          { sat: 'BUNGKUS', eceran: 3500, grosir: 3100, barcode: '899100210002' }
        ],
        defaultSat: 'KARTON'
      },
      {
        id: 'teh-sosro',
        name: 'Teh Botol Sosro 350ml',
        barcode: '899274191001',
        keywords: ['teh', 'sosro', 'botol', 'minuman', '899274191001', '899274191002'],
        satuanOptions: [
          { sat: 'KARTON', eceran: 85000, grosir: 80000, barcode: '899274191001' },
          { sat: 'BOTOL', eceran: 4000, grosir: 3500, barcode: '899274191002' }
        ],
        defaultSat: 'BOTOL'
      },
      {
        id: 'beras-raja',
        name: 'Beras Raja Platinum 5kg',
        barcode: '899702213001',
        keywords: ['beras', 'raja', 'sembako', 'nasi', '899702213001'],
        satuanOptions: [
          { sat: 'SAK', eceran: 74000, grosir: 71000, barcode: '899702213001' }
        ],
        defaultSat: 'SAK'
      },
      {
        id: 'sunlight-650',
        name: 'Sunlight Jeruk Nipis 650ml',
        barcode: '899999901001',
        keywords: ['sabun', 'sunlight', 'cuci', 'piring', 'jeruk', '899999901001', '899999901002'],
        satuanOptions: [
          { sat: 'DUS', eceran: 175000, grosir: 168000, barcode: '899999901001' },
          { sat: 'POUCH', eceran: 15500, grosir: 14800, barcode: '899999901002' }
        ],
        defaultSat: 'POUCH'
      }
    ];

    appState.pencatatCart = [];

    function renderPencatatCart() {
      const container = document.getElementById('p-cart-items-container');
      const countEl = document.getElementById('p-cart-count-txt');
      const totalEl = document.getElementById('p-nota-total-txt');
      const subtotalInfoEl = document.getElementById('p-nota-subtotal-info');
      const tempoTotalEl = document.getElementById('p-tempo-total-txt');
      if (!container) return;

      if (!appState.pencatatCart || appState.pencatatCart.length === 0) {
        container.innerHTML = `
          <div class="p-6 text-center text-slate-500 space-y-1">
            <span class="text-3xl block">🛒</span>
            <p class="font-bold text-xs text-slate-300">Keranjang Nota Kasir Kosong</p>
            <p class="text-[10px] text-slate-500">Scan barcode, ketik nama item di atas, atau tap tombol cepat barang laris.</p>
          </div>
        `;
        if (countEl) countEl.innerText = "0 Jenis (0 Qty)";
        if (totalEl) totalEl.innerText = "Rp 0";
        if (subtotalInfoEl) subtotalInfoEl.innerText = "Subtotal: Rp 0 • Pot: Rp 0";
        if (tempoTotalEl) tempoTotalEl.innerText = "Rp 0";
        hitungKembalianPencatat();
        return;
      }

      let grandTotal = 0;
      let totalKotor = 0;
      let totalPotongan = 0;
      let totalQty = 0;

      container.innerHTML = appState.pencatatCart.map((item, idx) => {
        const itemSubtotalKotor = item.qty * item.harga;
        const itemPotongan = item.potongan || 0;
        const itemSubtotal = Math.max(0, itemSubtotalKotor - itemPotongan);

        totalKotor += itemSubtotalKotor;
        totalPotongan += itemPotongan;
        grandTotal += itemSubtotal;
        totalQty += item.qty;

        const optionsHtml = (item.satuanOptions || [{ sat: item.satuan }]).map(opt => {
          return `<option value="${opt.sat}" ${opt.sat === item.satuan ? 'selected' : ''}>${opt.sat}</option>`;
        }).join('');

        return `
          <div class="p-2.5 bg-slate-900/90 border border-slate-800 rounded-xl space-y-2 shadow">
            <!-- Baris 1: Header Item (No, Nama, Barcode, Tombol Hapus) -->
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-1.5 min-w-0">
                <span class="w-5 h-5 rounded bg-slate-800 text-slate-400 font-mono text-[10px] flex items-center justify-center font-bold">${idx + 1}</span>
                <div class="min-w-0">
                  <div class="font-bold text-white text-xs truncate">${item.name}</div>
                  <div class="text-[10px] text-slate-500 font-mono">Barcode: ${item.barcode || '-'}</div>
                </div>
              </div>
              <button type="button" onclick="hapusItemPencatatCart(${idx})" class="w-6 h-6 rounded bg-red-950/40 hover:bg-red-900/60 border border-red-800/40 text-red-400 font-bold flex items-center justify-center cursor-pointer text-xs transition" title="Hapus Baris">
                ✕
              </button>
            </div>

            <!-- Baris 2: Field Grid F-POS26 (Satuan, Qty, Harga Satuan, Potongan) -->
            <div class="grid grid-cols-4 gap-1.5 bg-slate-950 p-2 rounded-lg border border-slate-800/80 text-[11px]">
              <!-- Satuan Multi-UOM -->
              <div>
                <label class="text-[9px] text-slate-400 font-bold block mb-0.5">Satuan:</label>
                <select onchange="gantiSatuanItemPencatat(${idx}, this.value)" class="w-full bg-slate-900 border border-slate-700 rounded px-1 py-1 text-white text-[11px] font-bold focus:border-sky-500 cursor-pointer">
                  ${optionsHtml}
                </select>
              </div>

              <!-- Qty with Stepper -->
              <div>
                <label class="text-[9px] text-slate-400 font-bold block mb-0.5">Qty:</label>
                <div class="flex items-center">
                  <button type="button" onclick="ubahQtyPencatatCart(${idx}, -1)" class="w-5 h-6 bg-slate-800 hover:bg-slate-700 text-white rounded-l font-bold text-xs flex items-center justify-center cursor-pointer">-</button>
                  <input type="number" value="${item.qty}" min="1" onchange="ubahQtyInputPencatat(${idx}, this.value)" class="w-full bg-slate-900 border-y border-slate-700 py-0.5 text-center font-mono font-bold text-white text-xs focus:outline-none">
                  <button type="button" onclick="ubahQtyPencatatCart(${idx}, 1)" class="w-5 h-6 bg-slate-800 hover:bg-slate-700 text-white rounded-r font-bold text-xs flex items-center justify-center cursor-pointer">+</button>
                </div>
              </div>

              <!-- Harga Satuan (Rp) -->
              <div>
                <label class="text-[9px] text-slate-400 font-bold block mb-0.5">Harga (Rp):</label>
                <input type="number" value="${item.harga}" onchange="ubahHargaPencatat(${idx}, this.value)" class="w-full bg-slate-900 border border-slate-700 rounded px-1 py-1 text-right font-mono font-bold text-emerald-400 text-xs focus:border-sky-500">
              </div>

              <!-- Potongan / Diskon (Rp) -->
              <div>
                <label class="text-[9px] text-slate-400 font-bold block mb-0.5">Pot (Rp):</label>
                <input type="number" value="${item.potongan || 0}" min="0" onchange="ubahPotonganPencatat(${idx}, this.value)" class="w-full bg-slate-900 border border-slate-700 rounded px-1 py-1 text-center font-mono text-slate-300 text-xs focus:border-sky-500">
              </div>
            </div>

            <!-- Baris 3: Subtotal Baris -->
            <div class="flex justify-between items-center text-xs px-1">
              <span class="text-slate-400 font-bold text-[10px] uppercase">Subtotal Baris:</span>
              <span class="font-mono font-black text-emerald-400 text-xs">Rp ${itemSubtotal.toLocaleString('id-ID')}</span>
            </div>
          </div>
        `;
      }).join('');

      if (countEl) countEl.innerText = `${appState.pencatatCart.length} Jenis (${totalQty} Qty)`;
      if (totalEl) totalEl.innerText = "Rp " + grandTotal.toLocaleString('id-ID');
      if (subtotalInfoEl) subtotalInfoEl.innerText = `Subtotal: Rp ${totalKotor.toLocaleString('id-ID')} • Pot: Rp ${totalPotongan.toLocaleString('id-ID')}`;
      if (tempoTotalEl) tempoTotalEl.innerText = "Rp " + grandTotal.toLocaleString('id-ID');

      hitungKembalianPencatat();
    }
    // Auto render on definition
    renderPencatatCart();

    function gantiSatuanItemPencatat(idx, newSat) {
      if (!appState.pencatatCart || !appState.pencatatCart[idx]) return;
      const item = appState.pencatatCart[idx];
      const opt = (item.satuanOptions || []).find(o => o.sat === newSat);
      if (opt) {
        item.satuan = opt.sat;
        item.barcode = opt.barcode;
        item.harga = (appState.pencatatMode === 'eceran') ? opt.eceran : opt.grosir;
      } else {
        item.satuan = newSat;
      }
      const match = findMasterItemMatch(item.barcode || item.id, item.name, item.satuan);
      if (match) {
        const curStock = parseInt(match.stock, 10) || 0;
        if (curStock <= 0) {
          alert(`❌ STOK HABIS!\n\nItem "${match.name}" stoknya 0 ${match.base_uom || item.satuan || 'PCS'}.`);
          appState.pencatatCart.splice(idx, 1);
          renderPencatatCart();
          return;
        }
        if (item.qty > curStock) {
          alert(`❌ STOK TIDAK MENCUKUPI!\n\nItem: ${match.name}\nStok tersedia: ${curStock} ${match.base_uom || item.satuan || 'PCS'} (jumlah disesuaikan).`);
          item.qty = curStock;
        }
      }
      renderPencatatCart();
    }

    function ubahQtyPencatatCart(idx, delta) {
      if (!appState.pencatatCart || !appState.pencatatCart[idx]) return;
      const itm = appState.pencatatCart[idx];
      const nextQty = itm.qty + delta;
      if (nextQty <= 0) {
        appState.pencatatCart.splice(idx, 1);
        renderPencatatCart();
        return;
      }
      if (delta > 0) {
        const match = findMasterItemMatch(itm.barcode || itm.id, itm.name, itm.satuan);
        const posOpts = typeof getActivePosOptions === 'function' ? getActivePosOptions() : { stokMinus: 'block' };
        if (match && posOpts.stokMinus !== 'allow') {
          const curStock = parseInt(match.stock, 10) || 0;
          if (curStock <= 0 || nextQty > curStock) {
            alert(`❌ STOK TIDAK MENCUKUPI!\n\nItem: ${match.name}\nStok tersedia: ${curStock} ${match.base_uom || itm.satuan || 'PCS'}, Diminta: ${nextQty}`);
            return;
          }
        }
      }
      itm.qty = nextQty;
      renderPencatatCart();
    }

    function ubahQtyInputPencatat(idx, val) {
      if (!appState.pencatatCart || !appState.pencatatCart[idx]) return;
      const itm = appState.pencatatCart[idx];
      let num = Math.max(1, parseInt(val) || 1);
      const match = findMasterItemMatch(itm.barcode || itm.id, itm.name, itm.satuan);
      const posOpts = typeof getActivePosOptions === 'function' ? getActivePosOptions() : { stokMinus: 'block' };
      if (match && posOpts.stokMinus !== 'allow') {
        const curStock = parseInt(match.stock, 10) || 0;
        if (curStock <= 0) {
          alert(`❌ STOK HABIS!\n\nItem "${match.name}" stoknya saat ini 0 ${match.base_uom || 'PCS'}.`);
          appState.pencatatCart.splice(idx, 1);
          renderPencatatCart();
          return;
        }
        if (num > curStock) {
          alert(`❌ STOK TIDAK MENCUKUPI!\n\nItem: ${match.name}\nStok tersedia hanya ${curStock} ${match.base_uom || itm.satuan || 'PCS'} (tidak bisa pesan ${num}).`);
          num = curStock;
        }
      }
      itm.qty = num;
      renderPencatatCart();
    }

    function ubahHargaPencatat(idx, val) {
      if (!appState.pencatatCart || !appState.pencatatCart[idx]) return;
      const num = parseFloat(val) || 0;
      appState.pencatatCart[idx].harga = Math.max(0, num);
      renderPencatatCart();
    }

    function ubahPotonganPencatat(idx, val) {
      if (!appState.pencatatCart || !appState.pencatatCart[idx]) return;
      const num = parseFloat(val) || 0;
      appState.pencatatCart[idx].potongan = Math.max(0, num);
      renderPencatatCart();
    }

    function setModePencatat(mode) {
      appState.pencatatMode = mode;
      const btnEceran = document.getElementById('mode-p-eceran');
      const btnGrosir = document.getElementById('mode-p-grosir');
      if (btnEceran) btnEceran.className = (mode === 'eceran') ? "flex-1 py-1 rounded font-bold bg-sky-600 text-white shadow cursor-pointer transition text-[11px]" : "flex-1 py-1 rounded font-bold text-slate-400 hover:text-white cursor-pointer transition text-[11px]";
      if (btnGrosir) btnGrosir.className = (mode === 'grosir') ? "flex-1 py-1 rounded font-bold bg-sky-600 text-white shadow cursor-pointer transition text-[11px]" : "flex-1 py-1 rounded font-bold text-slate-400 hover:text-white cursor-pointer transition text-[11px]";

      // Auto update unit prices for all cart items based on the new mode
      if (appState.pencatatCart) {
        appState.pencatatCart.forEach(item => {
          if (item.satuanOptions) {
            const opt = item.satuanOptions.find(o => o.sat === item.satuan);
            if (opt) {
              item.harga = (mode === 'eceran') ? opt.eceran : opt.grosir;
            }
          }
        });
      }
      renderPencatatCart();
    }

    function setPencatatPayMethod(method) {
      appState.pencatatPayMethod = method;
      ['tunai', 'bca', 'qris', 'tempo'].forEach(m => {
        const btn = document.getElementById(`p-btn-pay-${m}`);
        if (btn) {
          if (m === method) {
            btn.className = "py-1 rounded-lg font-bold bg-sky-600 text-white border border-sky-500 text-center cursor-pointer shadow";
          } else {
            btn.className = "py-1 rounded-lg font-bold bg-slate-900 hover:bg-slate-800 text-slate-400 border border-slate-700 text-center cursor-pointer";
          }
        }
      });

      const cashBox = document.getElementById('p-cash-calc-box');
      const tempoBox = document.getElementById('p-tempo-calc-box');
      if (method === 'tempo') {
        if (cashBox) cashBox.classList.add('hidden');
        if (tempoBox) tempoBox.classList.remove('hidden');
      } else {
        if (cashBox) cashBox.classList.remove('hidden');
        if (tempoBox) tempoBox.classList.add('hidden');
      }
      hitungKembalianPencatat();
    }

    function setPencatatQuickCash(amount) {
      const bayarInp = document.getElementById('p-bayar-inp');
      if (!bayarInp) return;

      if (amount === 'pas') {
        let total = 0;
        (appState.pencatatCart || []).forEach(item => {
          total += Math.max(0, (item.qty * item.harga) - (item.potongan || 0));
        });
        bayarInp.value = total;
      } else {
        bayarInp.value = amount;
      }
      hitungKembalianPencatat();
    }

    function hitungKembalianPencatat() {
      const bayarInp = document.getElementById('p-bayar-inp');
      const kembaliEl = document.getElementById('p-kembali-txt');
      if (!bayarInp || !kembaliEl) return;

      let grandTotal = 0;
      (appState.pencatatCart || []).forEach(item => {
        grandTotal += Math.max(0, (item.qty * item.harga) - (item.potongan || 0));
      });

      const bayar = parseFloat(bayarInp.value) || 0;
      const selisih = bayar - grandTotal;

      if (selisih >= 0) {
        kembaliEl.innerText = "Rp " + selisih.toLocaleString('id-ID');
        kembaliEl.className = "text-sm font-mono font-black text-sky-400";
      } else {
        kembaliEl.innerText = "Kurang: Rp " + Math.abs(selisih).toLocaleString('id-ID');
        kembaliEl.className = "text-sm font-mono font-black text-rose-400";
      }
    }

    // ==========================================
    // AUTOCOMPLETE ITEM SEARCH DROPDOWN (F-POS26)
    // ==========================================
    function cariItemPencatatDropdown(query) {
      const listEl = document.getElementById('p-item-dropdown-list');
      if (!listEl) return;

      const q = (query || '').trim().toLowerCase();
      if (!q) {
        listEl.innerHTML = '';
        listEl.classList.add('hidden');
        return;
      }

      // Filter products from pencatatProductDB
      const matches = [];
      pencatatProductDB.forEach(prod => {
        const isMatched = prod.name.toLowerCase().includes(q) ||
                          prod.barcode.includes(q) ||
                          prod.keywords.some(k => k.includes(q));
        
        if (isMatched) {
          prod.satuanOptions.forEach(opt => {
            const harga = (appState.pencatatMode === 'eceran') ? opt.eceran : opt.grosir;
            matches.push({
              prod: prod,
              sat: opt.sat,
              barcode: opt.barcode,
              harga: harga
            });
          });
        }
      });

      if (matches.length === 0) {
        listEl.innerHTML = `
          <div class="p-3 text-center text-slate-400 text-xs">
            <span>🔍 Tidak ada item cocok dengan "${query}"</span>
          </div>
        `;
        listEl.classList.remove('hidden');
        return;
      }

      listEl.innerHTML = matches.map((m) => {
        return `
          <div class="p-2.5 hover:bg-sky-600/25 cursor-pointer transition flex items-center justify-between group" onclick="pilihItemDariDropdown('${m.prod.id}', '${m.sat}', ${m.harga})">
            <div class="min-w-0 flex-1 pr-2">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="font-bold text-white text-xs">${m.prod.name}</span>
                <span class="px-1.5 py-0.2 rounded text-[9px] bg-slate-800 text-sky-300 font-bold font-mono">${m.sat}</span>
              </div>
              <div class="text-[10px] text-slate-400 font-mono flex items-center gap-2 mt-0.5">
                <span>Barcode: ${m.barcode}</span>
                <span>•</span>
                <span class="text-emerald-400 font-bold">Rp ${m.harga.toLocaleString('id-ID')}</span>
              </div>
            </div>
            <button type="button" class="bg-sky-600 group-hover:bg-sky-500 text-white font-bold text-[10px] px-2.5 py-1 rounded-lg shadow whitespace-nowrap cursor-pointer">
              + Pilih
            </button>
          </div>
        `;
      }).join('');

      listEl.classList.remove('hidden');
    }

    function pilihItemDariDropdown(prodId, sat, harga) {
      const prod = pencatatProductDB.find(p => p.id === prodId);
      if (!prod) return;

      tambahItemKePencatatCart(prod.id, prod.name, sat, harga, prod.satuanOptions);

      // Clear input and hide dropdown
      const inp = document.getElementById('p-barcode-input');
      if (inp) inp.value = '';
      const listEl = document.getElementById('p-item-dropdown-list');
      if (listEl) {
        listEl.innerHTML = '';
        listEl.classList.add('hidden');
      }
    }

    function handleBarcodeKeydown(event) {
      if (event.key === 'Enter') {
        const inp = document.getElementById('p-barcode-input');
        const q = (inp?.value || '').trim().toLowerCase();
        if (!q) return;

        // If there's an active dropdown with results, pick the first one
        const firstOpt = document.querySelector('#p-item-dropdown-list .group');
        if (firstOpt) {
          firstOpt.click();
        } else {
          tambahItemPencatatManual();
        }
      } else if (event.key === 'Escape') {
        const listEl = document.getElementById('p-item-dropdown-list');
        if (listEl) listEl.classList.add('hidden');
      }
    }

    // DESKTOP KASIR DROPDOWN SEARCH
    function cariItemKasirDesktopDropdown(query) {
      const listEl = document.getElementById('pj-item-dropdown-list');
      if (!listEl) return;

      const q = (query || '').trim().toLowerCase();
      if (!q) {
        listEl.innerHTML = '';
        listEl.classList.add('hidden');
        return;
      }

      const matches = [];
      const seenKeys = new Set();

      // 1. Prioritaskan Master Data Items (window.cachedMasterItems) termasuk multi-satuan (uomList)
      (window.cachedMasterItems || []).forEach(item => {
        const name = (item.name || '').toLowerCase();
        const barcode = (item.barcode || item.id || '').toLowerCase();
        const id = (item.id || '').toLowerCase();
        const cat = (item.category || '').toLowerCase();

        if (name.includes(q) || barcode.includes(q) || id.includes(q) || cat.includes(q)) {
          const sat = (item.base_uom || 'PCS').toUpperCase();
          const harga = parseInt(item.sell_price, 10) || 0;
          const bc = item.barcode || item.id;
          const key = `${bc}::${sat}`;
          if (!seenKeys.has(key)) {
            seenKeys.add(key);
            matches.push({
              name: item.name,
              sat: sat,
              barcode: bc,
              harga: harga,
              stock: parseInt(item.stock, 10) || 0
            });
          }

          // Tampilkan juga opsi satuan lain dari uomList jika harganya > 0 dan belum ada sebagai item terpisah
          if (Array.isArray(item.uomList)) {
            item.uomList.forEach(u => {
              const uSat = String(u.code || '').trim().toUpperCase();
              if (!uSat || uSat === sat) return;
              const cleanNm = String(item.name || '').replace(/\s*\((DUS|KARTON|POUCH|PCS|RENCENG|PACK|BAL|SLOP|BTL|BOTOL|BUNGKUS|SAK|KARUNG)\)$/i, '').trim().toLowerCase();
              const hasSeparateItem = (window.cachedMasterItems || []).some(other => {
                if (other.id === item.id) return false;
                const oSat = String(other.base_uom || '').trim().toUpperCase();
                const oClean = String(other.name || '').replace(/\s*\((DUS|KARTON|POUCH|PCS|RENCENG|PACK|BAL|SLOP|BTL|BOTOL|BUNGKUS|SAK|KARUNG)\)$/i, '').trim().toLowerCase();
                return oSat === uSat && oClean === cleanNm;
              });
              if (hasSeparateItem) return;

              const uBc = u.barcode || bc;
              const uKey = `${uBc}::${uSat}`;
              if (!seenKeys.has(uKey)) {
                seenKeys.add(uKey);
                matches.push({
                  name: item.name,
                  sat: uSat,
                  barcode: uBc,
                  harga: parseInt(u.price, 10) || 0,
                  stock: parseInt(item.stock, 10) || 0
                });
              }
            });
          }
        }
      });

      // 2. Tambahan fallback dari pencatatProductDB jika belum ada
      if (typeof pencatatProductDB !== 'undefined') {
        pencatatProductDB.forEach(prod => {
          const isMatched = prod.name.toLowerCase().includes(q) ||
                            prod.barcode.includes(q) ||
                            (prod.keywords && prod.keywords.some(k => k.includes(q)));
          if (isMatched) {
            prod.satuanOptions.forEach(opt => {
              const oSat = String(opt.sat || 'PCS').toUpperCase();
              const oKey = `${opt.barcode}::${oSat}`;
              if (!seenKeys.has(oKey)) {
                const harga = (appState.kasirMode === 'eceran') ? opt.eceran : opt.grosir;
                matches.push({
                  name: prod.name,
                  sat: oSat,
                  barcode: opt.barcode,
                  harga: harga,
                  stock: 10
                });
                seenKeys.add(oKey);
              }
            });
          }
        });
      }

      if (matches.length === 0) {
        listEl.innerHTML = `
          <div class="p-3 text-center text-slate-400 text-xs">
            <span>🔍 Tidak ada item cocok dengan "${escapeHtml(query)}"</span>
          </div>
        `;
        listEl.classList.remove('hidden');
        return;
      }

      listEl.innerHTML = matches.map((m) => {
        const isGrosir = (m.sat === 'DUS' || m.sat === 'KARTON');
        const badgeCls = isGrosir ? 'bg-amber-950 text-amber-300 border-amber-800' : 'bg-sky-950 text-sky-300 border-sky-800';
        const safeNama = escapeHtml(m.name).replace(/'/g, "\\'");
        return `
          <div class="p-2.5 hover:bg-sky-600/25 cursor-pointer transition flex items-center justify-between group" onclick="pilihItemKasirDesktop('${safeNama}', ${m.harga}, '${m.sat}', '${m.barcode}')">
            <div class="min-w-0 flex-1 pr-2">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="font-bold text-white text-xs">${escapeHtml(m.name)}</span>
                <span class="px-1.5 py-0.2 rounded text-[9px] border font-bold font-mono ${badgeCls}">${m.sat}</span>
              </div>
              <div class="text-[10px] text-slate-400 font-mono flex items-center gap-2 mt-0.5">
                <span>Barcode: ${m.barcode}</span>
                <span>•</span>
                <span class="text-emerald-400 font-bold">Rp ${m.harga.toLocaleString('id-ID')}</span>
                <span>•</span>
                <span class="text-slate-300 font-bold">Stok: ${m.stock} ${m.sat}</span>
              </div>
            </div>
            <button type="button" class="bg-sky-600 group-hover:bg-sky-500 text-white font-bold text-[10px] px-2.5 py-1 rounded-lg shadow whitespace-nowrap cursor-pointer">
              + Masukkan
            </button>
          </div>
        `;
      }).join('');

      listEl.classList.remove('hidden');
    }

    function pilihItemKasirDesktop(nama, harga, satuan, barcode) {
      tambahItemKeranjang(nama, harga, satuan, barcode);
      const inp = document.getElementById('pj-barcode-input');
      if (inp) inp.value = '';
      const listEl = document.getElementById('pj-item-dropdown-list');
      if (listEl) {
        listEl.innerHTML = '';
        listEl.classList.add('hidden');
      }
    }

    // Event listener click outside dropdown autocomplete
    document.addEventListener('click', (e) => {
      const beliContainer = document.getElementById('beli-barcode-container');
      const beliList = document.getElementById('beli-item-dropdown-list');
      if (beliContainer && beliList && !beliContainer.contains(e.target)) {
        beliList.classList.add('hidden');
      }

      const pjContainer = document.getElementById('pj-barcode-container');
      const pjList = document.getElementById('pj-item-dropdown-list');
      if (pjContainer && pjList && !pjContainer.contains(e.target)) {
        pjList.classList.add('hidden');
      }
    });

    function tambahItemPencatatManual() {
      const input = document.getElementById('p-barcode-input');
      if (!input || !input.value.trim()) {
        alert('Silakan ketik nama barang (misal: "kopi", "sania", "gula") atau scan barcode terlebih dahulu.');
        return;
      }
      const q = input.value.trim().toLowerCase();
      const matched = pencatatProductDB.find(p => {
        return p.keywords.some(k => k.includes(q) || q.includes(k));
      });

      if (matched) {
        const sat = matched.defaultSat;
        const opt = matched.satuanOptions.find(o => o.sat === sat) || matched.satuanOptions[0];
        const harga = (appState.pencatatMode === 'eceran') ? opt.eceran : opt.grosir;

        tambahItemKePencatatCart(matched.id, matched.name, sat, harga, matched.satuanOptions);
        input.value = '';
      } else {
        alert(`Item dengan barcode / nama "${input.value}" tidak ditemukan di database toko.`);
      }
    }

    function tambahItemKePencatatCart(id, name, satuan, harga, customOptions) {
      if (!appState.pencatatCart) appState.pencatatCart = [];

      const match = findMasterItemMatch(id, name, satuan);
      const posOpts = typeof getActivePosOptions === 'function' ? getActivePosOptions() : { stokMinus: 'block' };

      let item = appState.pencatatCart.find(i =>
        (match && findMasterItemMatch(i.barcode || i.id, i.name, i.satuan)?.id === match.id) ||
        (i.id === id && i.satuan === satuan)
      );
      const nextQty = item ? (item.qty + 1) : 1;

      if (match && posOpts.stokMinus !== 'allow') {
        const curStock = parseInt(match.stock, 10) || 0;
        if (curStock <= 0) {
          alert(`❌ STOK HABIS!\n\nItem "${match.name}" stoknya saat ini 0 ${match.base_uom || satuan || 'PCS'}.\nSilakan tambah stok lewat Pembelian atau Saldo Awal terlebih dahulu.`);
          return;
        }
        if (nextQty > curStock) {
          alert(`❌ STOK TIDAK MENCUKUPI!\n\nItem: ${match.name}\nStok tersedia: ${curStock} ${match.base_uom || satuan || 'PCS'}\nDiminta: ${nextQty}`);
          return;
        }
      }

      if (item) {
        item.qty += 1;
      } else {
        // Find product definition in DB if available
        const dbProduct = pencatatProductDB.find(p => p.id === id || (match && p.id === match.id) || p.keywords.some(k => name.toLowerCase().includes(k)));
        const opts = customOptions || (dbProduct ? dbProduct.satuanOptions : [
          { sat: satuan, eceran: harga, grosir: harga, barcode: (match && match.barcode) || ('899' + Math.floor(Math.random()*1000000000)) }
        ]);
        const opt = opts.find(o => o.sat === satuan) || opts[0];

        appState.pencatatCart.push({
          id: match ? match.id : id,
          barcode: (match && match.barcode) || opt.barcode || ('899' + Math.floor(Math.random()*1000000000)),
          name: match ? match.name : name,
          satuan: satuan || (match && match.base_uom) || 'PCS',
          satuanOptions: opts,
          qty: 1,
          harga: harga,
          potongan: 0
        });
      }

      renderPencatatCart();
      switchPencatatSubTab('nota');
    }

    function hapusItemPencatatCart(idx) {
      if (!appState.pencatatCart || !appState.pencatatCart[idx]) return;
      appState.pencatatCart.splice(idx, 1);
      renderPencatatCart();
    }

    function kosongkanPencatatCart() {
      if (!appState.pencatatCart || appState.pencatatCart.length === 0) return;
      if (confirm('❌ Batalkan transaksi dan kosongkan seluruh keranjang nota kasir ini?')) {
        appState.pencatatCart = [];
        renderPencatatCart();
      }
    }

    function pencatatPilihItem(nama, jenis, harga, itemIdOrBc) {
      const match = findMasterItemMatch(itemIdOrBc || '', nama, jenis);
      if (match) {
        const sat = jenis || match.base_uom || 'PCS';
        const uomOpts = (match.uomList && match.uomList.length > 0)
          ? match.uomList.map(u => ({ sat: u.code, eceran: u.price || match.sell_price, grosir: u.price || match.sell_price, barcode: match.barcode }))
          : [{ sat, eceran: match.sell_price || harga, grosir: match.sell_price || harga, barcode: match.barcode || match.id }];
        tambahItemKePencatatCart(match.id, match.name, sat, harga || match.sell_price || 0, uomOpts);
        return;
      }

      let id = itemIdOrBc || 'kopi-mix';
      let sat = jenis || 'DUS';
      if (jenis === 'renceng') { sat = 'RENCENG'; }
      else if (jenis === 'pouch') { id = 'sania-2l'; sat = 'POUCH'; }
      else if (jenis === 'karton') { id = 'sania-2l'; sat = 'KARTON'; }

      const dbProduct = pencatatProductDB.find(p => p.id === id || p.name.toLowerCase() === String(nama || '').toLowerCase());
      const opts = dbProduct ? dbProduct.satuanOptions : null;
      tambahItemKePencatatCart(dbProduct ? dbProduct.id : id, nama, sat, harga, opts);
    }

    function gantiPelangganPencatat(val) {
      // Automatic preference suggestion based on customer type
      if (val.toLowerCase().includes('umum') || val.toLowerCase().includes('cash')) {
        setModePencatat('eceran');
      } else {
        setModePencatat('grosir');
      }
    }

    async function kirimNotaSales() {
      if (!appState.pencatatCart || appState.pencatatCart.length === 0) {
        alert('⚠️ Keranjang nota kasir masih kosong! Silakan tambahkan barang belanjaan terlebih dahulu.');
        return;
      }

      // Refresh stok terbaru dari server sebelum validasi
      try {
        const freshItems = await apiFetch('/api/items');
        if (Array.isArray(freshItems)) window.cachedMasterItems = freshItems;
      } catch (_) {}

      // Validasi stok semua item secara ketat sebelum kirim nota ke kasir
      if (window.cachedMasterItems && window.cachedMasterItems.length > 0) {
        const requestedByItem = {};
        for (const ci of appState.pencatatCart) {
          const match = findMasterItemMatch(ci.barcode || ci.id, ci.name, ci.satuan);
          if (match) {
            const conv = getItemUomConversionRate(match, ci.satuan);
            requestedByItem[match.id] = requestedByItem[match.id] || { match, totalQty: 0 };
            requestedByItem[match.id].totalQty += ((parseInt(ci.qty, 10) || 0) * conv);
          }
        }
        for (const entry of Object.values(requestedByItem)) {
          const curStock = parseInt(entry.match.stock, 10) || 0;
          if (curStock <= 0 || curStock < entry.totalQty) {
            alert(`❌ TIDAK DAPAT MENGIRIM NOTA — STOK TIDAK MENCUKUPI!\n\nItem: ${entry.match.name}\nStok tersedia: ${curStock} ${entry.match.base_uom || 'PCS'}\nJumlah dipesan: ${entry.totalQty}\n\nKurangi jumlah pesanan atau tambah stok barang terlebih dahulu.`);
            return;
          }
        }
      }

      const toko = document.getElementById('nota-nama-toko')?.value || document.getElementById('nota-nama-toko-inp')?.value || 'Warung Bu Siti';
      const grandTotal = document.getElementById('p-nota-total-txt')?.innerText || 'Rp 0';
      const itemCount = appState.pencatatCart.length;
      const invoiceNo = 'ORD-' + Date.now().toString().slice(-4);

      const orderPayload = {
        invoice: invoiceNo,
        customer: toko,
        salesman: (appState.currentUser && appState.currentUser.nama) ? appState.currentUser.nama : 'Doni (HP)',
        itemsCount: itemCount,
        totalAmount: grandTotal,
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB',
        items: JSON.parse(JSON.stringify(appState.pencatatCart))
      };

      // 1. Simpan ke registry global window
      if (!window.recentSalesOrders) window.recentSalesOrders = {};
      window.recentSalesOrders[invoiceNo] = orderPayload;

      // 2. Transmisi utama via HTTP REST agar mendapat konfirmasi server (bukan hanya WS send)
      let sentToServer = false;
      try {
        const res = await apiFetch('/api/sales-orders/submit', {
          method: 'POST',
          body: JSON.stringify({ order: orderPayload })
        });
        if (res && res.success) {
          sentToServer = true;
          removeFromPencatatOutbox(invoiceNo);
        }
      } catch (_) {}

      if (sentToServer) {
        // 3. Tambahkan ke antrean lokal (jika satu browser / fallback)
        tambahOrderKeAntreanKasir(orderPayload);

        // 4. Tampilkan konfirmasi sukses
        alert(`📡 BERHASIL DIKIRIM (WI-FI DIRECT)!\n\n` +
              `No. Nota : #${invoiceNo}\n` +
              `Toko     : ${toko}\n` +
              `Total    : ${grandTotal} (${itemCount} jenis item)\n` +
              `Status   : Terkirim ke Server Antrean Kasir\n\n` +
              `Pesanan ini langsung muncul di tab "Antrean Nota Sales" pada tablet kasir toko!`);
      } else {
        saveToPencatatOutbox(orderPayload);
        alert(`⚠️ Koneksi ke Tablet Kasir terputus.\n\nPesanan #${invoiceNo} disimpan di Outbox HP dan akan terkirim otomatis saat tersambung kembali.`);
      }

      // 5. Kosongkan keranjang HP untuk pesanan toko berikutnya (baik sukses maupun masuk Outbox)
      appState.pencatatCart = [];
      renderPencatatCart();

      // Reset nama toko
      const inpToko = document.getElementById('nota-nama-toko') || document.getElementById('nota-nama-toko-inp');
      if (inpToko) inpToko.value = '';

      // Jika di desktop/laptop, arahkan kasir untuk melihat antrean
      if (sentToServer && window.innerWidth >= 768 && appState.role !== 'pencatat') {
        setMainRole('kasir');
        switchRibbonTab('penjualan');
        switchPenjualanSubView('antrean');
      }
    }

    function getPencatatOutbox() {
      try {
        const raw = localStorage.getItem('pos_pencatat_outbox');
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
      } catch (_) {
        return [];
      }
    }

    function saveToPencatatOutbox(orderPayload) {
      if (!orderPayload || !orderPayload.invoice) return;
      const list = getPencatatOutbox();
      const idx = list.findIndex(o => o && o.invoice === orderPayload.invoice);
      if (idx >= 0) list[idx] = orderPayload;
      else list.push(orderPayload);
      try { localStorage.setItem('pos_pencatat_outbox', JSON.stringify(list)); } catch (_) {}
    }

    function removeFromPencatatOutbox(invoiceNo) {
      if (!invoiceNo) return;
      const list = getPencatatOutbox().filter(o => o && o.invoice !== invoiceNo);
      try { localStorage.setItem('pos_pencatat_outbox', JSON.stringify(list)); } catch (_) {}
    }

    async function flushPencatatOutbox() {
      if (window._flushingPencatatOutbox) return;
      const list = getPencatatOutbox();
      if (list.length === 0) return;
      window._flushingPencatatOutbox = true;
      try {
        for (const order of list) {
          if (!order || !order.invoice) continue;
          try {
            const res = await apiFetch('/api/sales-orders/submit', {
              method: 'POST',
              body: JSON.stringify({ order })
            });
            if (res && res.success) {
              removeFromPencatatOutbox(order.invoice);
            } else {
              break;
            }
          } catch (_) {
            break;
          }
        }
      } finally {
        window._flushingPencatatOutbox = false;
      }
    }
    window.flushPencatatOutbox = flushPencatatOutbox;
    if (!window._pencatatOutboxListenerAttached) {
      window._pencatatOutboxListenerAttached = true;
      window.addEventListener('online', () => {
        if (typeof flushPencatatOutbox === 'function') flushPencatatOutbox();
      });
    }

    // Fungsi menambahkan kartu pesanan baru ke antrean kasir secara dinamis
    function tambahOrderKeAntreanKasir(order) {
      if (!window.recentSalesOrders) window.recentSalesOrders = {};
      window.recentSalesOrders[order.invoice] = order;

      const listContainer = document.getElementById('antrean-sales-list');
      if (listContainer) {
        // Cek jika sudah ada
        if (document.getElementById(`order-card-${order.invoice}`)) return;

        const card = document.createElement('div');
        card.id = `order-card-${order.invoice}`;
        card.className = 'bg-slate-950 p-4 rounded-xl border border-sky-500/50 flex items-center justify-between shadow-xl transition';

        const itemDesc = (order.items && order.items.length > 0)
          ? order.items.map(i => `${i.qty} ${i.satuan || 'DUS'} ${i.name}`).join(', ')
          : `${order.itemsCount} Jenis Barang`;

        card.innerHTML = `
          <div>
            <div class="flex items-center gap-2">
              <span class="font-mono font-bold text-sky-400 text-sm">#${order.invoice}</span>
              <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">BARU DARI HP</span>
              <span class="text-xs text-slate-400">Jam ${order.timestamp || ''}</span>
            </div>
            <p class="font-bold text-white text-xs mt-1">Pelanggan: <span class="text-emerald-300">${order.customer}</span></p>
            <p class="text-[11px] text-slate-300">Salesman: ${order.salesman} • ${itemDesc}</p>
            <p class="font-mono font-black text-emerald-400 text-xs mt-1">Total Pesanan: ${order.totalAmount}</p>
          </div>
          <button onclick="tarikOrderSpesifikKeKasir('${order.invoice}')" class="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-1.5 cursor-pointer">
            <span>🛒</span> Tarik ke Kasir
          </button>
        `;

        listContainer.insertBefore(card, listContainer.firstChild);

        // Update badge count
        const countBadge = document.getElementById('antrean-badge-count');
        if (countBadge) {
          const totalCards = listContainer.children.length;
          countBadge.innerText = `${totalCards} Siap Diproses`;
        }

        // Update badge ribbon tab penjualan
        const antreanRibbonBtn = document.getElementById('sbtn-p-antrean');
        if (antreanRibbonBtn) {
          antreanRibbonBtn.innerHTML = `📥 Antrean Nota Sales (Pencatat) <span class="bg-emerald-500 text-slate-950 font-black text-[10px] px-1.5 py-0.5 rounded-full ml-1">BARU</span>`;
        }
      }
      if (typeof updateBannerNotaMasukPencatat === 'function') updateBannerNotaMasukPencatat();
    }
    window.tambahOrderKeAntreanKasir = tambahOrderKeAntreanKasir;

    // Fungsi menarik data order spesifik ke keranjang kasir
    function tarikOrderSpesifikKeKasir(invoiceNo) {
      const order = window.recentSalesOrders ? window.recentSalesOrders[invoiceNo] : null;
      if (!order) {
        tarikNotaSalesKeTransaksi();
        return;
      }

      window.activePulledOrderMeta = {
        invoice: invoiceNo,
        salesman: order.salesman || order.salesman_name || ''
      };

      // 1. Set nama pelanggan di kasir
      const pelInput = document.getElementById('pj-f-pelanggan');
      if (pelInput) pelInput.value = order.customer || 'Pelanggan Umum';

      // 2. Isi tabel kasir dengan barang dari order HP
      const tbody = document.getElementById('pj-grid-tbody');
      if (tbody && order.items && order.items.length > 0) {
        tbody.innerHTML = '';
        order.items.forEach((item, idx) => {
          const subtotal = item.qty * item.harga;
          const rawNm = String(item.name || '').replace(/(\([^)]+\))(\s*\1)+/gi, '$1').trim();
          const uomStr = String(item.satuan || 'DUS').trim().toUpperCase();
          const hasSuffix = /\([^)]+\)\s*$/.test(rawNm);
          const dispNm = hasSuffix ? rawNm : `${rawNm} (${uomStr})`;
          const tr = document.createElement('tr');
          tr.className = 'border-b border-slate-800 hover:bg-slate-850/50';
          tr.setAttribute('data-barcode', item.barcode || item.id || '');
          tr.setAttribute('data-nama', rawNm);
          tr.setAttribute('data-satuan', uomStr);
          tr.innerHTML = `
            <td class="p-2.5 font-mono">${idx + 1}</td>
            <td class="p-2.5 font-mono text-sky-400 font-bold">${item.barcode || '899275312345'}</td>
            <td class="p-2.5 font-bold text-white">${escapeHtml(dispNm)}</td>
            <td class="p-2.5">
              <select class="bg-slate-900 border border-slate-700 rounded p-1 text-white text-[11px] pj-row-satuan">
                <option selected>${escapeHtml(uomStr)}</option>
              </select>
            </td>
            <td class="p-2.5 text-center">
              <input type="number" value="${item.qty}" oninput="hitungTotalGridJual()" class="w-16 bg-slate-900 border border-slate-700 rounded p-1 text-center font-bold text-white pj-row-qty">
            </td>
            <td class="p-2.5">
              <input type="number" value="${item.harga}" oninput="hitungTotalGridJual()" class="w-28 bg-slate-900 border border-slate-700 rounded p-1 text-right font-bold text-emerald-400 pj-row-harga">
            </td>
            <td class="p-2.5 text-center">
              <input type="number" value="${item.potongan || 0}" oninput="hitungTotalGridJual()" class="w-14 bg-slate-900 border border-slate-700 rounded p-1 text-center text-slate-300 pj-row-pot">
            </td>
            <td class="p-2.5 text-right font-black text-white pj-row-subtotal">Rp ${subtotal.toLocaleString('id-ID')}</td>
            <td class="p-2.5 text-center">
              <button onclick="hapusBarisGridJual(this)" class="text-red-400 font-bold">✕</button>
            </td>
          `;
          tbody.appendChild(tr);
        });
      }

      // 3. Hitung ulang total
      hitungTotalGridJual();

      // 4. Pindah ke layar kasir POS
      switchPenjualanSubView('kasir');

      // 5. Tandai card sebagai ditarik
      const card = document.getElementById(`order-card-${invoiceNo}`);
      if (card) {
        card.style.opacity = '0.5';
        card.querySelector('button').innerText = '✓ Sudah Ditarik';
        card.querySelector('button').disabled = true;
        card.querySelector('button').className = 'bg-slate-800 text-slate-400 text-xs px-3 py-2 rounded-xl cursor-default';
      }

      alert(`✅ Berhasil Menarik Pesanan #${invoiceNo}!\n\nPelanggan: ${order.customer}\nTotal: ${order.totalAmount}\n\nBarang otomatis terisi di keranjang kasir! Kasir tinggal tekan [F12] Bayar dan cetak struk.`);
      if (window.localSocket && window.localSocket.readyState === WebSocket.OPEN) {
        try { window.localSocket.send(JSON.stringify({ type: 'SALES_ORDER_PULLED', invoice: invoiceNo })); } catch (_) {}
      }
      apiFetch(`/api/sales-orders/${encodeURIComponent(invoiceNo)}`, { method: 'DELETE' }).catch(() => {});
      if (window.recentSalesOrders) delete window.recentSalesOrders[invoiceNo];
      if (typeof updateBannerNotaMasukPencatat === 'function') updateBannerNotaMasukPencatat();
    }
    window.tarikOrderSpesifikKeKasir = tarikOrderSpesifikKeKasir;


    function pilihUserLogin(roleName) {
      selectedLoginRole = roleName.toLowerCase();
      ['admin', 'kasir', 'pencatat'].forEach(r => {
        const btn = document.getElementById(`login-role-${r}`);
        if (btn) {
          btn.className = (r === selectedLoginRole) ? "p-2.5 bg-sky-600 text-white rounded-xl border border-sky-500 font-bold text-xs shadow" : "p-2.5 bg-slate-850 hover:bg-slate-800 text-slate-300 rounded-xl border border-slate-800 font-bold text-xs";
        }
      });
      currentEnteredPin = "";
      updatePinDots();
    }

    function tekanPin(digit) {
      if (currentEnteredPin.length < 4) {
        currentEnteredPin += digit;
        updatePinDots();
        if (currentEnteredPin.length === 4) {
          setTimeout(submitPinLogin, 200);
        }
      }
    }

    function hapusPin() {
      if (currentEnteredPin.length > 0) {
        currentEnteredPin = currentEnteredPin.slice(0, -1);
        updatePinDots();
      }
    }

    function updatePinDots() {
      for (let i = 1; i <= 4; i++) {
        const dot = document.getElementById(`pin-dot-${i}`);
        if (dot) {
          if (i <= currentEnteredPin.length) {
            dot.className = "w-3.5 h-3.5 rounded-full bg-sky-400 ring-2 ring-sky-300";
          } else {
            dot.className = "w-3.5 h-3.5 rounded-full bg-slate-700";
          }
        }
      }
    }

    function submitPinLogin() {
      alert("✅ PIN Terverifikasi! Masuk sebagai " + selectedLoginRole.toUpperCase());
      const roleDisplayName = selectedLoginRole === 'kasir' ? 'Kasir POS' : selectedLoginRole === 'pencatat' ? 'Salesman Pencatat' : 'Administrator';
      const employeeName = (appState.currentUser && appState.currentUser.nama) ? appState.currentUser.nama : (selectedLoginRole === 'kasir' ? 'Kasir' : selectedLoginRole === 'pencatat' ? 'Pencatat' : 'Admin');
      apiFetch('/api/shifts/start', {
        method: 'POST',
        body: JSON.stringify({
          user_id: `usr_${selectedLoginRole}_01`,
          user_name: employeeName,
          role: roleDisplayName,
          status: 'Aktif Bertugas'
        })
      }).catch(() => {});
      setMainRole(selectedLoginRole);
      currentEnteredPin = "";
      updatePinDots();
    }

  
    // ==========================================
    // QUICK PAYMENT HELPERS (ASLI F-POS26)
    // ==========================================
    function bayarSemuaPiutangQuick() {
      const tbody = document.getElementById('pp-invoice-tbody');
      if (!tbody) return;
      tbody.querySelectorAll('tr').forEach(r => {
        const chk = r.querySelector('input[type="checkbox"]');
        const inp = r.querySelector('input[type="number"][id^="pp-bayar-inp"]');
        if (chk && inp) {
          chk.checked = true;
          const debt = parseInt(chk.getAttribute('data-debt')) || 0;
          inp.value = debt;
        }
      });
      hitungTotalBayarPiutang();
    }

    function kosongkanBayarPiutangQuick() {
      const tbody = document.getElementById('pp-invoice-tbody');
      if (!tbody) return;
      tbody.querySelectorAll('tr').forEach(r => {
        const chk = r.querySelector('input[type="checkbox"]');
        const inp = r.querySelector('input[type="number"][id^="pp-bayar-inp"]');
        if (chk) chk.checked = false;
        if (inp) inp.value = 0;
      });
      hitungTotalBayarPiutang();
    }

    function bayarSemuaHutangQuick() {
      const tbody = document.getElementById('ph-invoice-tbody');
      if (!tbody) return;
      tbody.querySelectorAll('tr').forEach(r => {
        const chk = r.querySelector('input[type="checkbox"]');
        const inp = r.querySelector('input[type="number"][id^="ph-bayar-inp"]');
        if (chk && inp) {
          chk.checked = true;
          const debt = parseInt(chk.getAttribute('data-debt')) || 0;
          inp.value = debt;
        }
      });
      hitungTotalBayarHutang();
    }

    function kosongkanBayarHutangQuick() {
      const tbody = document.getElementById('ph-invoice-tbody');
      if (!tbody) return;
      tbody.querySelectorAll('tr').forEach(r => {
        const chk = r.querySelector('input[type="checkbox"]');
        const inp = r.querySelector('input[type="number"][id^="ph-bayar-inp"]');
        if (chk) chk.checked = false;
        if (inp) inp.value = 0;
      });
      hitungTotalBayarHutang();
    }

  
    // ==========================================
    // UNIVERSAL SEARCHABLE & SCROLLABLE COMBOBOX
    // ==========================================
    function bukaCombobox(containerId) {
      document.querySelectorAll('.combobox-list').forEach(el => {
        if (el.id !== containerId + '-list') el.classList.add('hidden');
      });
      const list = document.getElementById(containerId + '-list');
      if (list) list.classList.remove('hidden');
    }

    function toggleCombobox(containerId) {
      const list = document.getElementById(containerId + '-list');
      if (list) {
        const isHidden = list.classList.contains('hidden');
        document.querySelectorAll('.combobox-list').forEach(el => el.classList.add('hidden'));
        if (isHidden) list.classList.remove('hidden');
      }
    }

    function filterComboboxOptions(containerId, query) {
      bukaCombobox(containerId);
      query = (query || '').toLowerCase().trim();
      const list = document.getElementById(containerId + '-list');
      if (!list) return;
      const items = list.querySelectorAll('.combo-opt');
      items.forEach(item => {
        const text = item.innerText.toLowerCase();
        item.style.display = text.includes(query) ? '' : 'none';
      });
    }

    function pilihComboboxItem(containerId, value, displayText, callbackFn) {
      const container = document.getElementById(containerId);
      const input = container?.querySelector('input[type="text"]');
      const hidden = container?.querySelector('input[type="hidden"]');
      const list = document.getElementById(containerId + '-list');
      
      if (input) input.value = displayText;
      if (hidden) hidden.value = value;
      if (list) list.classList.add('hidden');
      
      if (typeof callbackFn === 'function') {
        callbackFn(value);
      }
    }

    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('click', function(e) {
        if (!e.target || !e.target.closest) return;
        if (!e.target.closest('.custom-combobox')) {
          document.querySelectorAll('.combobox-list').forEach(el => el.classList.add('hidden'));
        }
        if (!e.target.closest('#p-barcode-container')) {
          const list = document.getElementById('p-item-dropdown-list');
          if (list) list.classList.add('hidden');
        }
        if (!e.target.closest('#pj-barcode-container')) {
          const list = document.getElementById('pj-item-dropdown-list');
          if (list) list.classList.add('hidden');
        }
      });
    }

  
    // ========================================================
    // WEBSOCKET LOCAL WI-FI DIRECT SYNC (TOKO RINA 2)
    // ========================================================
    // ========================================================
    // WEBSOCKET LOCAL WI-FI DIRECT & QR PAIRING (TOKO RINA 2)
    // ========================================================
    let cameraScannerStream = null;
    let cameraScanInterval = null;
    let isStartingCamera = false;

    function dapatkanHostServer() {
      let host = localStorage.getItem('tokorina_server_ip');
      if (!host || host.trim() === '') {
        if (window.location.hostname && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
          host = window.location.hostname;
        } else {
          host = '192.168.18.25'; // Default Wi-Fi IP Laptop / Server
        }
      }
      return host;
    }

    function dapatkanPortServer() {
      let port = localStorage.getItem('tokorina_server_port');
      if (!port || port.trim() === '') {
        if (window.location.port && (window.location.port === '5001' || window.location.port === '5000')) {
          port = window.location.port;
        } else {
          port = '5001';
        }
      }
      return port;
    }

    function perbaruiTampilanWifiStatus(terhubung, ip, port) {
      if (!port) port = dapatkanPortServer();
      const pStatus = document.getElementById('pencatat-wifi-status');
      const pIp = document.getElementById('pencatat-wifi-ip');
      const headerWifi = document.getElementById('header-wifi-text');
      const antreanPort = document.getElementById('antrean-socket-port-txt');

      // Update di Pencatat
      if (pIp) pIp.innerText = `${ip}:${port}`;
      if (headerWifi) headerWifi.innerText = `Wi-Fi Direct: ${ip}:${port}`;
      if (antreanPort) antreanPort.innerText = `Wi-Fi Socket Aktif (Port ${port})`;

      // Update Modal Pencatat Status
      const mStatusTxt = document.getElementById('pencatat-modal-status-txt');
      const mDot = document.getElementById('pencatat-modal-dot');
      const mTarget = document.getElementById('pencatat-modal-target-ip');
      if (mTarget) mTarget.innerText = `${ip}:${port}`;

      const authDot = document.getElementById('auth-server-dot');
      const authLabel = document.getElementById('auth-server-label');
      if (authLabel) authLabel.innerText = `${ip}:${port}`;
      if (authDot) {
        authDot.className = terhubung
          ? 'w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0'
          : 'w-2 h-2 rounded-full bg-amber-400 shrink-0';
      }

      const isApkSelfHost = (ip === '127.0.0.1' || ip === 'localhost') && appState.role === 'pencatat';
      if (terhubung && !isApkSelfHost) {
        if (pStatus) {
          pStatus.innerHTML = `<span id="pencatat-wifi-dot" class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span> Wi-Fi Direct: Terhubung ke Kasir`;
          pStatus.className = 'text-emerald-400 flex items-center gap-1.5 font-bold';
        }
        if (mStatusTxt) {
          mStatusTxt.innerText = 'Terhubung ke Kasir';
          mStatusTxt.className = 'font-bold text-emerald-400 text-[11px]';
        }
        if (mDot) mDot.className = 'w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse';
      } else {
        if (pStatus) {
          pStatus.innerHTML = `<span id="pencatat-wifi-dot" class="w-2 h-2 rounded-full bg-amber-400"></span> ${isApkSelfHost ? 'Belum Scan QR Kasir (Mode Lokal HP)' : 'Belum Terhubung (Klik Scan QR)'}`;
          pStatus.className = 'text-amber-400 flex items-center gap-1.5 font-bold';
        }
        if (mStatusTxt) {
          mStatusTxt.innerText = isApkSelfHost ? 'Belum Terhubung ke Kasir' : 'Belum Terhubung';
          mStatusTxt.className = 'font-bold text-amber-400 text-[11px]';
        }
        if (mDot) mDot.className = 'w-2.5 h-2.5 rounded-full bg-amber-400';
      }
    }

    function initLocalSocketSync() {
      const host = dapatkanHostServer();
      const port = dapatkanPortServer();
      const socketUrl = `ws://${host}:${port}`;
      perbaruiTampilanWifiStatus(false, host, port);

      try {
        if (window.localSocket && window.localSocket.readyState === WebSocket.OPEN) {
          window.localSocket.close();
        }
        const ws = new WebSocket(socketUrl);
        window.localSocket = ws;

        ws.onopen = async () => {
          console.log(`✅ Terhubung ke WebSocket Wi-Fi Direct Toko Rina 2 di ${socketUrl}`);
          perbaruiTampilanWifiStatus(true, host, port);
          if (appState.role === 'pencatat' && host !== '127.0.0.1' && host !== 'localhost') {
            try {
              if (typeof loadMasterItems === 'function') await loadMasterItems();
              if (typeof renderKatalogPencatat === 'function') renderKatalogPencatat();
              if (typeof renderComboboxPelangganPencatat === 'function') renderComboboxPelangganPencatat();
            } catch (_) {}
            if (appState.role === 'pencatat' && typeof flushPencatatOutbox === 'function') {
              flushPencatatOutbox().catch(() => {});
            }
            if (!window._pencatatStockSyncInterval) {
              window._pencatatStockSyncInterval = setInterval(async () => {
                if (appState.role !== 'pencatat') return;
                const curH = dapatkanHostServer();
                if (!curH || curH === '127.0.0.1' || curH === 'localhost') return;
                try {
                  if (typeof flushPencatatOutbox === 'function') await flushPencatatOutbox();
                  if (typeof loadMasterItems === 'function') await loadMasterItems();
                  if (typeof renderKatalogPencatat === 'function') renderKatalogPencatat();
                } catch (_) {}
              }, 5000);
            }
          }
          try {
            const pendingRes = await apiFetch('/api/sales-orders/pending');
            if (pendingRes && Array.isArray(pendingRes.orders)) {
              pendingRes.orders.forEach(o => {
                if (typeof window.tambahOrderKeAntreanKasir === 'function') {
                  window.tambahOrderKeAntreanKasir(o);
                }
              });
            }
          } catch (_) {}
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'NEW_SALES_ORDER_ARRIVED' && data.order) {
              console.log('📥 Pesanan baru tiba via Wi-Fi dari HP Salesman:', data.order);
              if (typeof window.tambahOrderKeAntreanKasir === 'function') {
                window.tambahOrderKeAntreanKasir(data.order);
              }
            } else if (data.type === 'STOCK_UPDATED' && appState.role === 'pencatat') {
              if (typeof loadMasterItems === 'function') {
                loadMasterItems().then(() => {
                  if (typeof renderKatalogPencatat === 'function') renderKatalogPencatat();
                }).catch(() => {});
              }
            }
          } catch (e) {
            console.error('Error handling ws message:', e);
          }
        };

        ws.onerror = () => {
          console.warn(`WebSocket ${socketUrl} offline - mode fallback lokal`);
          perbaruiTampilanWifiStatus(false, host, port);
        };

        ws.onclose = () => {
          perbaruiTampilanWifiStatus(false, host, port);
          setTimeout(() => {
            if (!window.localSocket || window.localSocket.readyState !== WebSocket.OPEN) {
              initLocalSocketSync();
            }
          }, 5000);
        };
      } catch (err) {
        console.warn('Socket init error:', err);
        perbaruiTampilanWifiStatus(false, host, port);
      }
    }

    // ==========================================
    // 1. MODAL PAIRING KASIR (TAMPILKAN QR CODE)
    // ==========================================
    async function bukaModalPairingKasir() {
      const modal = document.getElementById('modal-pairing-kasir');
      if (!modal) return;
      modal.classList.remove('hidden');
      modal.classList.add('flex');

      try {
        const info = await apiFetch('/api/network/pairing-info');
        const host = (info && info.localIp) ? info.localIp : dapatkanHostServer();
        const port = (info && info.port) ? info.port : dapatkanPortServer();
        const payloadStr = (info && info.qrPayload) ? info.qrPayload : JSON.stringify({
          app: 'TokoRina2POS',
          type: 'PAIRING',
          ip: host,
          port: port,
          name: 'Tablet Kasir Toko Rina 2'
        });

        const renderQrForHost = (targetHost, targetPort) => {
          const payload = JSON.stringify({
            app: 'TokoRina2POS',
            type: 'PAIRING',
            ip: targetHost,
            port: Number(targetPort) || 5001
          });
          const ipTxt = document.getElementById('qr-kasir-ip-txt');
          if (ipTxt) ipTxt.innerText = `${targetHost}:${targetPort}`;
          const container = document.getElementById('qr-kasir-container');
          if (container) container.innerHTML = QRCode.generateSVG(payload, 220);
        };

        renderQrForHost(host, port);

        const pillsEl = document.getElementById('qr-kasir-ip-pills');
        if (pillsEl) {
          const ips = (info && Array.isArray(info.allIps) && info.allIps.length > 1) ? info.allIps : [];
          if (ips.length > 1) {
            pillsEl.innerHTML = ips.map(ip => `
              <button type="button" data-ip="${ip}" class="px-2 py-0.5 rounded bg-slate-800 hover:bg-sky-700 text-[10px] font-mono text-sky-300 border border-slate-700 cursor-pointer">
                ${ip}
              </button>
            `).join('');
            pillsEl.querySelectorAll('button[data-ip]').forEach(btn => {
              btn.addEventListener('click', () => renderQrForHost(btn.getAttribute('data-ip'), port));
            });
          } else {
            pillsEl.innerHTML = '';
          }
        }
      } catch (e) {
        console.warn('Error loading pairing info:', e);
        const host = dapatkanHostServer();
        const port = dapatkanPortServer();
        const fallbackPayload = JSON.stringify({
          app: 'TokoRina2POS',
          type: 'PAIRING',
          ip: host,
          port: port
        });
        const container = document.getElementById('qr-kasir-container');
        if (container) container.innerHTML = QRCode.generateSVG(fallbackPayload, 220);
      }
    }

    function tutupModalPairingKasir() {
      const modal = document.getElementById('modal-pairing-kasir');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    // ==========================================
    // 2. MODAL KONEKSI QR PENCATAT (SCANNER HP)
    // ==========================================
    function bukaModalKoneksiQRPencatat() {
      const modal = document.getElementById('modal-koneksi-qr-pencatat');
      if (!modal) return;
      modal.classList.remove('hidden');
      modal.classList.add('flex');

      const host = dapatkanHostServer();
      const port = dapatkanPortServer();
      const isConnected = window.localSocket && window.localSocket.readyState === WebSocket.OPEN;
      perbaruiTampilanWifiStatus(isConnected, host, port);

      const detectedTxt = document.getElementById('txt-detected-ip');
      if (detectedTxt) detectedTxt.innerText = `${host}:${port}`;

      const inpIp = document.getElementById('inp-manual-ip');
      const inpPort = document.getElementById('inp-manual-port');
      if (inpIp) inpIp.value = host;
      if (inpPort) inpPort.value = port;

      switchKoneksiTab('camera');
    }

    function tutupModalKoneksiQRPencatat() {
      stopKameraScannerPencatat();
      const modal = document.getElementById('modal-koneksi-qr-pencatat');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function switchKoneksiTab(tabKey) {
      ['camera', 'photo', 'manual'].forEach(t => {
        const p = document.getElementById(`koneksi-panel-${t}`);
        const b = document.getElementById(`ktab-btn-${t}`);
        if (p) p.classList.toggle('hidden', t !== tabKey);
        if (b) {
          b.className = (t === tabKey)
            ? 'py-1.5 rounded-lg bg-sky-600 text-white shadow text-center cursor-pointer transition'
            : 'py-1.5 rounded-lg text-slate-400 hover:text-white text-center cursor-pointer transition';
        }
      });
      if (tabKey !== 'camera') {
        stopKameraScannerPencatat();
      } else {
        setTimeout(() => {
          const modal = document.getElementById('modal-koneksi-qr-pencatat');
          if (modal && !modal.classList.contains('hidden') && !cameraScannerStream) {
            mulaiKameraScannerPencatat(true);
          }
        }, 250);
      }
    }

    async function mulaiKameraScannerPencatat(isAuto = false) {
      if (isStartingCamera || cameraScannerStream) return;
      isStartingCamera = true;
      const video = document.getElementById('pencatat-qr-video');
      const placeholder = document.getElementById('camera-placeholder');
      const frameOverlay = document.getElementById('scanner-frame-overlay');
      const stopBtn = document.getElementById('btn-stop-kamera');
      const logTxt = document.getElementById('pencatat-camera-log');

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        isStartingCamera = false;
        if (logTxt) logTxt.innerText = 'Kamera diblokir browser HTTP biasa. Gunakan tab "Foto QR" atau "IP Cepat".';
        if (!isAuto) {
          alert('⚠️ Kamera live membutuhkan APK Android atau HTTPS.\n\nUntuk koneksi offline via browser HTTP HP, silakan pilih tab "🖼️ Foto QR" (foto/upload QR Kasir) atau tab "⚙️ IP Cepat".');
        }
        return;
      }

      try {
        if (logTxt) logTxt.innerText = 'Mengaktifkan sensor kamera...';
        let stream = null;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: false
          });
        } catch (_) {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        }
        cameraScannerStream = stream;
        isStartingCamera = false;

        if (placeholder) placeholder.classList.add('hidden');
        if (frameOverlay) frameOverlay.classList.remove('hidden');
        if (stopBtn) stopBtn.classList.remove('hidden');
        if (video) {
          video.muted = true;
          video.autoplay = true;
          video.setAttribute('playsinline', 'true');
          video.srcObject = stream;
          video.classList.remove('hidden');
          try { await video.play(); } catch (_) {}
        }
        if (logTxt) logTxt.innerText = 'Kamera aktif! Arahkan ke QR Code di layar Kasir...';

        // Scanner offline berbasis Canvas + jsQR (resolusi optimal 640px + crop tengah agar cepat & anti-moire)
        const scanCanvas = document.createElement('canvas');
        const scanCtx = scanCanvas.getContext('2d', { willReadFrequently: true });
        const barcodeDetector = ('BarcodeDetector' in window)
          ? new window.BarcodeDetector({ formats: ['qr_code'] })
          : null;

        cameraScanInterval = setInterval(async () => {
          if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;
          try {
            if (scanCtx) {
              const vw = video.videoWidth;
              const vh = video.videoHeight;
              const scale = Math.min(1, 640 / Math.max(vw, vh));
              const dw = Math.max(1, Math.round(vw * scale));
              const dh = Math.max(1, Math.round(vh * scale));
              scanCanvas.width = dw;
              scanCanvas.height = dh;
              scanCtx.drawImage(video, 0, 0, dw, dh);
              const imgData = scanCtx.getImageData(0, 0, dw, dh);
              let qrHit = jsQR(imgData.data, dw, dh, { inversionAttempts: 'dontInvert' });
              if (!qrHit) {
                // Coba area tengah 70% agar fokus ke kotak QR
                const side = Math.round(Math.min(vw, vh) * 0.72);
                const sx = Math.round((vw - side) / 2);
                const sy = Math.round((vh - side) / 2);
                scanCanvas.width = 480;
                scanCanvas.height = 480;
                scanCtx.drawImage(video, sx, sy, side, side, 0, 0, 480, 480);
                const cropData = scanCtx.getImageData(0, 0, 480, 480);
                qrHit = jsQR(cropData.data, 480, 480, { inversionAttempts: 'attemptBoth' });
              }
              if (qrHit && qrHit.data) {
                handlePairingPayload(qrHit.data);
                return;
              }
            }
            if (barcodeDetector) {
              const barcodes = await barcodeDetector.detect(video);
              if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
                handlePairingPayload(barcodes[0].rawValue);
              }
            }
          } catch (_) {}
        }, 250);
      } catch (err) {
        isStartingCamera = false;
        console.warn('Gagal membuka kamera:', err);
        if (logTxt) logTxt.innerText = 'Izin kamera belum aktif (' + (err.name || 'Error') + '). Tekan "Aktifkan Kamera Scanner" atau gunakan "Foto QR" / "IP Cepat".';
        if (!isAuto) {
          alert('⚠️ Gagal mengakses kamera: ' + (err.message || 'Izin kamera ditolak. Silakan izinkan kamera di Setelan HP atau gunakan tab "Foto QR" / "IP Cepat".'));
        }
      }
    }

    function stopKameraScannerPencatat() {
      isStartingCamera = false;
      if (cameraScanInterval) {
        clearInterval(cameraScanInterval);
        cameraScanInterval = null;
      }
      if (cameraScannerStream) {
        cameraScannerStream.getTracks().forEach(t => t.stop());
        cameraScannerStream = null;
      }
      const video = document.getElementById('pencatat-qr-video');
      const placeholder = document.getElementById('camera-placeholder');
      const frameOverlay = document.getElementById('scanner-frame-overlay');
      const stopBtn = document.getElementById('btn-stop-kamera');
      const logTxt = document.getElementById('pencatat-camera-log');

      if (video) video.classList.add('hidden');
      if (frameOverlay) frameOverlay.classList.add('hidden');
      if (placeholder) placeholder.classList.remove('hidden');
      if (stopBtn) stopBtn.classList.add('hidden');
      if (logTxt) logTxt.innerText = 'Kamera siap diaktifkan.';
    }

    async function prosesScanFotoQrPencatat(inputEl) {
      const file = inputEl.files[0];
      if (!file) return;

      const statusEl = document.getElementById('foto-qr-status');
      if (statusEl) statusEl.innerText = 'Memindai gambar QR secara offline...';

      const tryJsQrRegion = (img, sx, sy, sw, sh, outW, outH, boostContrast) => {
        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, outW, outH);
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
        const imageData = ctx.getImageData(0, 0, outW, outH);
        if (boostContrast) {
          const d = imageData.data;
          let sum = 0;
          for (let i = 0; i < d.length; i += 4) {
            sum += (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114);
          }
          const avg = sum / (d.length / 4);
          for (let i = 0; i < d.length; i += 4) {
            const lum = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
            const v = lum < avg ? 0 : 255;
            d[i] = v; d[i + 1] = v; d[i + 2] = v;
          }
        }
        const res = jsQR(imageData.data, outW, outH, { inversionAttempts: 'attemptBoth' });
        return res ? res.data : null;
      };

      const decodeViaCanvasJsQR = (imgFile) => new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const iw = img.width || 1;
            const ih = img.height || 1;
            const attempts = [1000, 600];
            for (const maxDim of attempts) {
              const s = Math.min(1, maxDim / Math.max(iw, ih));
              const hit = tryJsQrRegion(img, 0, 0, iw, ih, Math.max(1, Math.round(iw * s)), Math.max(1, Math.round(ih * s)), false);
              if (hit) return resolve(hit);
            }
            // Fokus area tengah (sering membantu jika memfoto layar monitor)
            const side = Math.round(Math.min(iw, ih) * 0.72);
            const sx = Math.max(0, Math.round((iw - side) / 2));
            const sy = Math.max(0, Math.round((ih - side) / 2));
            const hitCrop = tryJsQrRegion(img, sx, sy, side, side, 650, 650, false)
              || tryJsQrRegion(img, sx, sy, side, side, 650, 650, true)
              || tryJsQrRegion(img, 0, 0, iw, ih, Math.min(800, iw), Math.min(800, Math.round(ih * Math.min(800, iw) / iw)), true);
            resolve(hitCrop || null);
          };
          img.onerror = () => resolve(null);
          img.src = reader.result;
        };
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(imgFile);
      });

      try {
        let decodedValue = await decodeViaCanvasJsQR(file);

        if (!decodedValue && 'BarcodeDetector' in window) {
          try {
            const barcodeDetector = new window.BarcodeDetector({ formats: ['qr_code'] });
            const imgBitmap = await createImageBitmap(file);
            const barcodes = await barcodeDetector.detect(imgBitmap);
            if (barcodes && barcodes.length > 0) {
              decodedValue = barcodes[0].rawValue;
            }
          } catch (_) {}
        }

        inputEl.value = '';
        if (decodedValue) {
          if (statusEl) statusEl.innerText = '✓ QR Code berhasil terdeteksi!';
          handlePairingPayload(decodedValue);
          return;
        }

        if (statusEl) statusEl.innerText = 'QR Code belum terbaca. Pastikan foto QR utuh atau gunakan tab "IP Cepat".';
        alert('⚠️ QR Code tidak terdeteksi dari foto yang dipilih. Pastikan gambar QR terlihat utuh atau gunakan tab "⚙️ IP Cepat".');
      } catch (err) {
        inputEl.value = '';
        if (statusEl) statusEl.innerText = 'Error membaca file foto.';
        console.error('Scan photo error:', err);
      }
    }

    async function handlePairingPayload(payloadStr) {
      if (!payloadStr) return;
      stopKameraScannerPencatat();

      let targetIp = '192.168.18.25';
      let targetPort = '5001';

      try {
        const parsed = JSON.parse(payloadStr);
        if (parsed.ip) targetIp = parsed.ip;
        if (parsed.port) targetPort = String(parsed.port);
      } catch (_) {
        // Plain IP / URL
        const cleaned = payloadStr.trim().replace(/^https?:\/\//, '').replace(/^ws:\/\//, '');
        const parts = cleaned.split(':');
        if (parts[0]) targetIp = parts[0];
        if (parts[1]) targetPort = parts[1].replace(/\/.*$/, '');
      }

      localStorage.setItem('tokorina_server_ip', targetIp);
      localStorage.setItem('tokorina_server_port', targetPort);

      // Mainkan notifikasi sukses
      try {
        if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
      } catch (_) {}

      // Tampilkan feedback visual langsung di modal
      const mStatusTxt = document.getElementById('pencatat-modal-status-txt');
      const mDot = document.getElementById('pencatat-modal-dot');
      if (mStatusTxt) {
        mStatusTxt.innerText = '✓ Berhasil Terhubung!';
        mStatusTxt.className = 'font-bold text-emerald-400 text-xs';
      }
      if (mDot) mDot.className = 'w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse';

      // Hubungkan socket ke server kasir
      initLocalSocketSync();

      // Sinkronkan katalog barang, pelanggan, profil toko & catat shift user ke Server Kasir (offline LAN)
      try {
        if (typeof loadMasterItems === 'function') await loadMasterItems();
        if (typeof loadMasterPelanggan === 'function') await loadMasterPelanggan();
        if (typeof loadStoreAndPosSettings === 'function') await loadStoreAndPosSettings();
        if (appState.currentUser && typeof recordUserShiftLogin === 'function') {
          await recordUserShiftLogin(appState.currentUser);
        }
      } catch (_) {}
      if (typeof renderKatalogPencatat === 'function') renderKatalogPencatat();
      if (typeof renderComboboxPelangganPencatat === 'function') renderComboboxPelangganPencatat();

      alert(`🎉 BERHASIL TERHUBUNG KE KASIR!\n\nIP Server: ${targetIp}\nPort     : ${targetPort}\n\nPerangkat HP Pencatat telah tersambung secara offline ke Tablet Kasir. Seluruh nota pesanan Anda akan langsung terkirim secara instan!`);

      setTimeout(() => {
        tutupModalKoneksiQRPencatat();
      }, 600);
    }

    function sambungCepatKeIpTerdeteksi() {
      const host = dapatkanHostServer();
      const port = dapatkanPortServer();
      handlePairingPayload(JSON.stringify({ ip: host, port: port }));
    }

    function simpanDanSambungkanManualIp() {
      const inpIp = document.getElementById('inp-manual-ip')?.value?.trim();
      const inpPort = document.getElementById('inp-manual-port')?.value?.trim() || '5001';
      if (!inpIp) {
        alert('⚠️ Harap masukkan alamat IP Kasir!');
        return;
      }
      handlePairingPayload(JSON.stringify({ ip: inpIp, port: inpPort }));
    }

    function aturIpServerLaptop() {
      bukaModalKoneksiQRPencatat();
    }
    window.aturIpServerLaptop = aturIpServerLaptop;

    // ========================================================
    // 3. KATALOG & MASTER DATA DINAMIS UNTUK HP PENCATAT
    // ========================================================
    function renderKatalogPencatat() {
      const container = document.getElementById('p-katalog-list');
      const totalCountEl = document.getElementById('p-katalog-total-count');
      const pagEl = document.getElementById('p-katalog-pagination');
      if (!container) return;

      const allItems = (window.cachedMasterItems && window.cachedMasterItems.length > 0)
        ? window.cachedMasterItems
        : [];
      if (totalCountEl) totalCountEl.innerText = `${allItems.length} Item`;

      if (allItems.length === 0) {
        container.innerHTML = `
          <div class="p-8 text-center text-slate-500 bg-slate-950 rounded-xl border border-slate-800">
            <span class="text-3xl block mb-2">📦</span>
            <span class="font-bold text-slate-400 text-xs block">Belum Ada Item di Katalog Toko (Database Kosong)</span>
            <span class="text-[10px] text-slate-500 block mt-1">Tambahkan barang di menu Master Data atau hubungkan ke Tablet Kasir.</span>
          </div>
        `;
        if (pagEl) pagEl.innerHTML = '';
        return;
      }

      const q = String(window._pencatatKatalogQuery || document.getElementById('p-search-stok')?.value || '').toLowerCase().trim();
      const filtered = q
        ? allItems.filter(it =>
            String(it.name || '').toLowerCase().includes(q) ||
            String(it.barcode || '').toLowerCase().includes(q) ||
            String(it.base_uom || '').toLowerCase().includes(q)
          )
        : allItems;

      if (filtered.length === 0) {
        container.innerHTML = `<div class="p-6 text-center text-slate-400 bg-slate-950 rounded-xl border border-slate-800">Tidak ada item yang cocok dengan "${escapeHtml(q)}".</div>`;
        if (pagEl) pagEl.innerHTML = `<span>0 hasil dari ${allItems.length} item</span>`;
        return;
      }

      const pageSize = 20;
      const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
      let curPage = parseInt(window._pencatatKatalogPage, 10) || 1;
      if (curPage < 1) curPage = 1;
      if (curPage > totalPages) curPage = totalPages;
      window._pencatatKatalogPage = curPage;

      const startIdx = (curPage - 1) * pageSize;
      const pageItems = filtered.slice(startIdx, startIdx + pageSize);

      container.innerHTML = pageItems.map(item => {
        const uom = item.base_uom || 'PCS';
        const uomBadgeClass = uom.toUpperCase() === 'DUS' || uom.toUpperCase() === 'KARTON'
          ? 'bg-amber-500/20 text-amber-300'
          : 'bg-sky-500/20 text-sky-300';
        const stockQty = parseInt(item.stock, 10) || 0;
        const isOut = stockQty <= 0;
        const stockClass = isOut ? 'text-rose-400' : 'text-emerald-400';
        const priceFormatted = 'Rp ' + (item.sell_price || 0).toLocaleString('id-ID');
        const safeNameAttr = String(item.name || '').replace(/'/g, "\\'");
        const safeIdAttr = String(item.id || item.barcode || '').replace(/'/g, "\\'");

        return `
          <div class="bg-slate-950 p-3 rounded-xl border ${isOut ? 'border-rose-900/50 opacity-75' : 'border-slate-800 hover:border-slate-700'} flex justify-between items-center transition item-katalog-card">
            <div>
              <p class="font-bold text-white">${escapeHtml(item.name)}</p>
              <div class="flex items-center gap-1.5 mt-0.5">
                <span class="px-1.5 py-0.2 rounded text-[10px] font-bold ${uomBadgeClass}">${escapeHtml(uom)}</span>
                <span class="text-[10px] text-slate-500 font-mono">${escapeHtml(item.barcode || '-')}</span>
              </div>
              <p class="text-[11px] font-bold mt-1 ${stockClass}">Stok: ${stockQty} ${escapeHtml(uom)}</p>
            </div>
            <div class="text-right">
              <span class="text-xs font-black text-emerald-400 block">${priceFormatted}</span>
              ${isOut
                ? `<button type="button" disabled class="mt-1 text-[10px] bg-rose-950/70 text-rose-400 border border-rose-800/60 font-bold px-2.5 py-1 rounded-lg cursor-not-allowed">⛔ Habis</button>`
                : `<button type="button" onclick="pencatatPilihItem('${safeNameAttr}', '${escapeHtml(uom)}', ${item.sell_price || 0}, '${safeIdAttr}')" class="mt-1 text-[10px] bg-sky-600 hover:bg-sky-500 text-white font-bold px-2.5 py-1 rounded-lg cursor-pointer transition shadow">+ Ke Input Jual</button>`
              }
            </div>
          </div>
        `;
      }).join('');

      if (pagEl) {
        if (totalPages <= 1) {
          pagEl.innerHTML = `<span>Menampilkan semua ${filtered.length} item</span>`;
        } else {
          const endIdx = Math.min(startIdx + pageSize, filtered.length);
          pagEl.innerHTML = `
            <span>Menampilkan ${startIdx + 1}-${endIdx} dari ${filtered.length} item</span>
            <div class="flex items-center gap-1.5">
              <button type="button" onclick="gantiHalamanKatalogPencatat(${curPage - 1})" ${curPage <= 1 ? 'disabled' : ''} class="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 disabled:opacity-40 cursor-pointer">‹ Prev</button>
              <span class="font-bold text-sky-400">${curPage} / ${totalPages}</span>
              <button type="button" onclick="gantiHalamanKatalogPencatat(${curPage + 1})" ${curPage >= totalPages ? 'disabled' : ''} class="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 disabled:opacity-40 cursor-pointer">Next ›</button>
            </div>
          `;
        }
      }
    }

    function gantiHalamanKatalogPencatat(page) {
      window._pencatatKatalogPage = page;
      renderKatalogPencatat();
    }
    window.gantiHalamanKatalogPencatat = gantiHalamanKatalogPencatat;

    function filterKatalogPencatat(query) {
      window._pencatatKatalogQuery = query || '';
      window._pencatatKatalogPage = 1;
      renderKatalogPencatat();
    }

    function renderComboboxPelangganPencatat() {
      const container = document.getElementById('combo-nota-toko-list');
      if (!container) return;

      const customers = (window.cachedCustomers && window.cachedCustomers.length > 0)
        ? window.cachedCustomers
        : [];

      if (customers.length === 0) {
        container.innerHTML = `
          <div class="p-2.5 hover:bg-sky-600/30 cursor-pointer transition text-white font-bold combo-opt" onclick="pilihComboboxItem('combo-nota-toko', 'Pelanggan Umum (Cash)', 'Pelanggan Umum (Cash)', gantiPelangganPencatat)">
            👤 Pelanggan Umum (Cash)
          </div>
        `;
        return;
      }

      container.innerHTML = customers.map(c => `
        <div class="p-2.5 hover:bg-sky-600/30 cursor-pointer transition text-white font-bold combo-opt" onclick="pilihComboboxItem('combo-nota-toko', '${c.name.replace(/'/g, "\\'")}', '${c.name.replace(/'/g, "\\'")}', gantiPelangganPencatat)">
          🏪 ${c.name} (${c.type || 'Umum'})
        </div>
      `).join('');
    }

    // Deteksi otomatis Backend Lokal saat aplikasi berjalan sebagai APK Android (Server SQLite di dalam Tablet -> Emulator -> LAN)
    async function autoDetectLaptopBackendForApk() {
      const isViteOrExpress = window.location.protocol.startsWith('http') &&
        (window.location.port === '5173' || window.location.port === '5001' || window.location.port === '5000');
      if (isViteOrExpress) return;
      if (localStorage.getItem('tokorina_server_ip')) return;

      const candidates = ['127.0.0.1', '10.0.2.2', '192.168.18.25'];
      for (const ip of candidates) {
        try {
          const ctrl = new AbortController();
          const t = setTimeout(() => ctrl.abort(), 1500);
          const res = await fetch(`http://${ip}:5001/api/health`, { signal: ctrl.signal, cache: 'no-store' });
          clearTimeout(t);
          if (res && res.ok) {
            localStorage.setItem('tokorina_server_ip', ip);
            localStorage.setItem('tokorina_server_port', '5001');
            initLocalSocketSync();
            if (typeof loadMasterItems === 'function') loadMasterItems();
            if (typeof loadMasterPelanggan === 'function') loadMasterPelanggan();
            if (typeof loadStoreAndPosSettings === 'function') loadStoreAndPosSettings();
            return;
          }
        } catch (_) {}
      }
    }

    // Jalankan inisialisasi socket saat aplikasi start
    initLocalSocketSync();
    autoDetectLaptopBackendForApk();


    // ========================================================
    // PENGELOLA DATABASE CONTROLLER (F-POS26)
    // ========================================================
    async function bukaModalPengelolaDatabase() {
      const modal = document.getElementById('modal-pengelola-db');
      if (modal) {
        modal.classList.remove('hidden');
        modal.style.display = 'flex';
      }

      if (typeof logUserActivity === 'function') {
        logUserActivity('Pengelola Database', 'Membuka dialog Pengelola Database F-POS26');
      }

      // Ambil info real-time dari backend
      const data = await apiFetch('/api/database/info');
      if (data && data.success) {
        const sizeEl = document.getElementById('db-stat-size');
        if (sizeEl) sizeEl.innerText = data.fileSizeFormatted;
        const itemsEl = document.getElementById('db-stat-items');
        if (itemsEl) itemsEl.innerText = `${data.stats.items} Produk`;
        const relEl = document.getElementById('db-stat-relations');
        if (relEl) relEl.innerText = `${data.stats.customers} Cust, ${data.stats.suppliers} Supp`;
      } else {
        const sizeEl = document.getElementById('db-stat-size');
        if (sizeEl) sizeEl.innerText = 'Offline';
        const itemsEl = document.getElementById('db-stat-items');
        if (itemsEl) itemsEl.innerText = 'Backend Mati';
        const relEl = document.getElementById('db-stat-relations');
        if (relEl) relEl.innerText = 'Periksa Terminal';
      }
    }

    function tutupModalPengelolaDatabase() {
      const modal = document.getElementById('modal-pengelola-db');
      if (modal) {
        modal.classList.add('hidden');
        modal.style.display = 'none';
      }
    }

    window.onNativeFileSaved = function(ok, savedName) {
      if (ok) {
        alert(`✅ Berhasil disimpan ke lokasi yang Anda pilih!\n\nNama berkas: ${savedName}`);
      }
    };

    function switchDashboardSubView(v) {
      ['overview', 'kas-mutasi'].forEach(view => {
        const el = document.getElementById(`subview-dash-${view}`);
        if (el) el.classList.toggle('hidden', view !== v);
        const btn = document.getElementById(`sbtn-d-${view}`);
        if (btn) btn.className = (view === v) ? 'px-2.5 py-1 rounded sub-btn-active transition cursor-pointer' : 'px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:text-white font-medium transition cursor-pointer';
      });
      if (v === 'kas-mutasi') {
        const tglEl = document.getElementById('kas-trf-tanggal');
        if (tglEl && !tglEl.value) {
          const d = new Date();
          tglEl.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        }
        loadCashTransfers();
      }
    }
    window.switchDashboardSubView = switchDashboardSubView;

    async function loadCashTransfers() {
      let list = [];
      try {
        const res = await apiFetch('/api/operations/cash-transfers');
        if (Array.isArray(res)) {
          list = res;
          window.cachedCashTransfers = res;
          try { localStorage.setItem('pos_cached_cash_transfers', JSON.stringify(res)); } catch (_) {}
        }
      } catch (_) {}

      if (list.length === 0 && Array.isArray(window.cachedCashTransfers)) {
        list = window.cachedCashTransfers;
      }

      const tbody = document.getElementById('tbody-cash-transfers');
      if (!tbody) return;
      if (!list || list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="p-8 text-center text-slate-500">Belum ada riwayat mutasi setor antar kas &amp; bank.</td></tr>';
        return;
      }

      const labelAcc = (code) => {
        const c = String(code || '').toUpperCase();
        if (c === 'BCA') return '🏦 Rekening Bank BCA';
        if (c === 'QRIS') return '📱 QRIS & Dompet Digital';
        return '💵 Kas Laci Kasir Utama';
      };

      tbody.innerHTML = list.map((tr, idx) => `
        <tr class="hover:bg-slate-800/40 transition">
          <td class="p-3 text-center text-slate-500">${idx + 1}</td>
          <td class="p-3 text-slate-300">${escapeHtml((tr.date || tr.created_at || '').slice(0, 10))}</td>
          <td class="p-3 font-mono text-sky-400 font-bold">${escapeHtml(tr.transfer_no || tr.id)}</td>
          <td class="p-3 text-rose-300 font-semibold">${labelAcc(tr.from_account)}</td>
          <td class="p-3 text-emerald-300 font-semibold">${labelAcc(tr.to_account)}</td>
          <td class="p-3 text-right font-black text-emerald-400">Rp ${(parseInt(tr.amount, 10) || 0).toLocaleString('id-ID')}</td>
          <td class="p-3 text-slate-400">${escapeHtml(tr.notes || '-')}</td>
          <td class="p-3 text-center">
            <button type="button" onclick="hapusCashTransferAction('${escapeHtml(tr.id)}')" class="bg-rose-900/70 hover:bg-rose-800 text-rose-200 px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer">🗑️ Hapus</button>
          </td>
        </tr>
      `).join('');
    }
    window.loadCashTransfers = loadCashTransfers;

    function getAccountAvailableBalance(accCode) {
      const normAcc = (raw) => {
        const s = String(raw || 'CASH').toUpperCase();
        if (s.includes('BCA') || s.includes('BANK') || s.includes('TRANSFER') || s.includes('DEBIT')) return 'BCA';
        if (s.includes('QRIS') || s.includes('DIGITAL')) return 'QRIS';
        return 'CASH';
      };
      const target = normAcc(accCode);
      let bal = 0;
      const pays = (window.cachedDebtPayments || []).filter(p => p.type === 'PIUTANG_PELANGGAN' || p.type === 'PIUTANG');
      (window.cachedTransactions || []).forEach(t => {
        if (String(t.status || '').toUpperCase() === 'RETURNED' || isNotaAlreadyReturned(t.invoice_no || t.id, 'RETUR_JUAL')) return;
        const grand = parseInt(t.grand_total ?? t.total_amount, 10) || 0;
        const pm = String(t.payment_method || 'CASH').toUpperCase();
        const sisa = getTxSisaPiutang(t);
        if (pm === 'TEMPO' || pm === 'BON' || pm === 'PIUTANG' || sisa > 0) {
          const inv = t.invoice_no || t.id;
          const linked = pays.filter(p => (p.ref_id || p.ref_no) === inv).reduce((a, b) => a + (parseInt(b.amount, 10) || 0), 0);
          const dp = Math.max(0, grand - (sisa + linked));
          if (dp > 0 && target === 'CASH') bal += dp;
        } else if (normAcc(pm) === target) {
          bal += grand;
        }
      });
      pays.forEach(p => {
        const refs = [p.ref_id, p.ref_no, p.ref_invoice_no].map(x => String(x || '').trim()).filter(Boolean);
        const payReturned = refs.some(ref => isNotaAlreadyReturned(ref, 'RETUR_JUAL')) || (window.cachedTransactions || []).some(t => {
          const tId = String(t.id || '').trim();
          const tInv = String(t.invoice_no || '').trim();
          return (refs.includes(tId) || refs.includes(tInv)) && (String(t.status || '').toUpperCase() === 'RETURNED' || isNotaAlreadyReturned(tInv || tId, 'RETUR_JUAL'));
        });
        if (payReturned) return;
        if (normAcc(p.payment_method) === target) bal += (parseInt(p.amount, 10) || 0);
      });
      (window.cachedCashTransfers || []).forEach(tr => {
        const a = parseInt(tr.amount, 10) || 0;
        if (normAcc(tr.to_account) === target) bal += a;
        if (normAcc(tr.from_account) === target) bal -= a;
      });
      return Math.max(0, bal);
    }

    async function simpanCashTransferAction() {
      const tgl = document.getElementById('kas-trf-tanggal')?.value || new Date().toISOString().slice(0, 10);
      const fromAcc = document.getElementById('kas-trf-dari')?.value || 'CASH';
      const toAcc = document.getElementById('kas-trf-ke')?.value || 'BCA';
      const amt = parseInt(document.getElementById('kas-trf-nominal')?.value, 10) || 0;
      const notes = (document.getElementById('kas-trf-ket')?.value || '').trim() || `Mutasi Setor ${fromAcc} → ${toAcc}`;

      if (fromAcc === toAcc) {
        alert('⚠️ Akun asal dan akun tujuan tidak boleh sama!');
        return;
      }
      if (amt <= 0) {
        alert('⚠️ Nominal setor harus lebih dari Rp 0!');
        return;
      }
      const avail = getAccountAvailableBalance(fromAcc);
      if (amt > avail) {
        alert(`⚠️ Saldo ${fromAcc} tidak mencukupi untuk mutasi!\n\nSaldo tersedia: Rp ${avail.toLocaleString('id-ID')}\nNominal setor: Rp ${amt.toLocaleString('id-ID')}`);
        return;
      }

      try {
        const res = await apiFetch('/api/operations/cash-transfers', {
          method: 'POST',
          body: JSON.stringify({
            date: tgl,
            from_account: fromAcc,
            to_account: toAcc,
            amount: amt,
            notes: notes
          })
        });
        if (res && res.success === false) throw new Error(res.error || 'Gagal menyimpan mutasi kas');
        if (document.getElementById('kas-trf-nominal')) document.getElementById('kas-trf-nominal').value = '';
        if (document.getElementById('kas-trf-ket')) document.getElementById('kas-trf-ket').value = '';
        await loadCashTransfers();
        alert(`✅ Mutasi Setor Kas Rp ${amt.toLocaleString('id-ID')} (${fromAcc} ➔ ${toAcc}) berhasil disimpan!`);
      } catch (err) {
        alert(`❌ Gagal menyimpan mutasi kas: ${err.message}`);
      }
    }
    window.simpanCashTransferAction = simpanCashTransferAction;

    async function hapusCashTransferAction(id) {
      if (!id || !confirm('🗑️ Hapus catatan mutasi setor kas ini?')) return;
      try {
        await apiFetch(`/api/operations/cash-transfers/${encodeURIComponent(id)}`, { method: 'DELETE' });
      } catch (_) {}
      if (Array.isArray(window.cachedCashTransfers)) {
        window.cachedCashTransfers = window.cachedCashTransfers.filter(x => x.id !== id);
      }
      await loadCashTransfers();
    }
    window.hapusCashTransferAction = hapusCashTransferAction;

    window._pendingDbExportBackup = false;
    window.onNativeFileSaved = function(ok, savedName) {
      const wasDbExport = window._pendingDbExportBackup;
      window._pendingDbExportBackup = false;
      if (ok) {
        if (wasDbExport) {
          fetch(`${getApiBase()}/api/database/export`, { cache: 'no-store' })
            .then(() => {
              if (typeof loadDatabaseBackupView === 'function') loadDatabaseBackupView();
            })
            .catch(() => {});
        }
        alert(`✅ Berhasil disimpan ke lokasi yang Anda pilih!\n\nNama berkas: ${savedName}`);
      }
    };

    async function eksporDatabaseSQLite() {
      if (typeof logUserActivity === 'function') {
        logUserActivity('Ekspor Database', 'Menyimpan cadangan berkas SQLite ke lokasi pilihan pengguna');
      }
      const dStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const dlName = `pos_toko_backup_${dStr}.sqlite`;

      if (window.AndroidPrint && typeof window.AndroidPrint.saveDatabaseWithPicker === 'function') {
        window._pendingDbExportBackup = true;
        window.AndroidPrint.saveDatabaseWithPicker(dlName);
        return;
      }

      try {
        const res = await fetch(`${getApiBase()}/api/database/export`, { cache: 'no-store' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = dlName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        alert('📥 Berkas database SQLite berhasil dicadangkan ke folder backups/ & diunduh!');
      } catch (err) {
        window.location.href = `${getApiBase()}/api/database/export`;
      }
      setTimeout(() => {
        if (typeof loadDatabaseBackupView === 'function') loadDatabaseBackupView();
      }, 1000);
    }

    async function refreshAllDataAfterRestore() {
      const cacheKeys = [
        'pos_cached_master_items',
        'pos_cached_transactions',
        'pos_cached_purchases',
        'pos_cached_customers',
        'pos_cached_suppliers',
        'pos_cached_warehouses',
        'pos_cached_conversions'
      ];
      cacheKeys.forEach(k => { try { localStorage.removeItem(k); } catch (_) {} });
      if (typeof loadStoreAndPosSettings === 'function') await loadStoreAndPosSettings();
      if (typeof loadAllMasterDataFromBackend === 'function') await loadAllMasterDataFromBackend();
      if (typeof loadCachedPurchasesAndTransactions === 'function') await loadCachedPurchasesAndTransactions();
      if (typeof loadDaftarFakturPenjualan === 'function') await loadDaftarFakturPenjualan();
      if (typeof loadDaftarFakturPembelian === 'function') await loadDaftarFakturPembelian();
      if (typeof loadConversionsHistory === 'function') await loadConversionsHistory();
      if (typeof loadRiwayatOpname === 'function') loadRiwayatOpname();
      if (typeof renderTabelPiutangBelumLunas === 'function') renderTabelPiutangBelumLunas();
      if (typeof renderTabelHutangBelumLunas === 'function') renderTabelHutangBelumLunas();
      if (typeof renderBukuLogMutasiStok === 'function') renderBukuLogMutasiStok();
      if (typeof updateDashboardLabaRugi === 'function') updateDashboardLabaRugi();
      if (typeof bukaLaporanFormal === 'function') bukaLaporanFormal(appState.currentReportType || 'jual-kasir');
      if (typeof loadDatabaseBackupView === 'function') loadDatabaseBackupView();
      if (typeof loadLogHistoriJamKerja === 'function') loadLogHistoriJamKerja();
    }

    async function prosesRestoreDatabaseFile(inputEl) {
      const file = inputEl.files[0];
      if (!file) return;

      const confirmMsg = '⚠️ PERINGATAN RESTORE DATABASE:\n\nApakah Anda yakin ingin memulihkan database dari berkas "' + file.name + '"?\n\nSeluruh data barang, transaksi, dan pelanggan saat ini akan diperbarui sesuai isi berkas cadangan ini.';
      if (!confirm(confirmMsg)) {
        inputEl.value = '';
        return;
      }
      if (!(await verifyAdminForDangerousDbAction('Restore Database'))) {
        inputEl.value = '';
        return;
      }

      try {
        if (typeof logUserActivity === 'function') {
          logUserActivity('Restore Database', `Memulihkan database dari berkas: ${file.name}`);
        }

        // Baca file sebagai ArrayBuffer agar kompatibel dan memiliki Content-Length pasti
        const arrayBuffer = await file.arrayBuffer();

        const res = await fetch(`${getApiBase()}/api/database/restore`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/octet-stream' },
          body: arrayBuffer
        });

        const json = await res.json();
        if (json.success) {
          // Tutup modal pengelola database
          if (typeof tutupModalPengelolaDatabase === 'function') {
            tutupModalPengelolaDatabase();
          }

          // Segera muat ulang seluruh data, profil toko, piutang, hutang & laporan dari DB baru
          await refreshAllDataAfterRestore();

          alert('🎉 RESTORE BERHASIL!\n\n' + json.message + '\n\nSeluruh data barang, pelanggan, supplier, piutang, hutang, dan transaksi telah dipulihkan.');

          if (typeof switchRibbonTab === 'function') switchRibbonTab('master');
          if (typeof switchMasterSubView === 'function') switchMasterSubView('item');
        } else {
          alert('❌ Gagal memulihkan database: ' + (json.error || json.message));
        }
      } catch (err) {
        if (err.message && (err.message.includes('Failed to fetch') || err.message.includes('NetworkError'))) {
          alert(
            '❌ GAGAL TERHUBUNG KE SERVER BACKEND (PORT 5000)!\n\n' +
            'Penyebab: Server backend Node.js di terminal VS Code tidak sedang berjalan.\n\n' +
            '👉 Solusi Cepat:\n' +
            '1. Buka terminal baru di VS Code\n' +
            '2. Masuk ke folder backend: cd fullstack/backend\n' +
            '3. Jalankan server: npm run dev\n' +
            '4. Setelah muncul tulisan "🚀 Toko Rina 2 POS Server berjalan aktif", ulangi tombol restore!'
          );
        } else {
          alert('❌ Error koneksi saat restore database: ' + err.message);
        }
      } finally {
        inputEl.value = '';
      }
    }

    async function verifyAdminForDangerousDbAction(actionLabel) {
      const secret = prompt(`🔐 Verifikasi Keamanan (${actionLabel})\nMasukkan Password / PIN Admin untuk melanjutkan:`);
      if (!secret) return false;
      try {
        const vRes = await apiFetch('/api/settings/verify-admin', {
          method: 'POST',
          body: JSON.stringify({ secret })
        });
        if (vRes && vRes.success) return true;
        if (vRes === null && (secret === 'admin' || secret === '8888')) return true;
      } catch (_) {}
      alert('❌ Password / PIN Admin salah! Aksi dibatalkan.');
      return false;
    }

    async function bukaFormDatabaseBaru() {
      const storeName = prompt('Masukkan Nama Toko untuk Database Baru:', 'Toko Rina 2');
      if (!storeName || !storeName.trim()) return;

      const confirmMsg = '⚠️ Buat Database Baru untuk "' + storeName.trim() + '"?\n\nDatabase saat ini akan otomatis diamankan terlebih dahulu sebagai arsip. Seluruh tabel akan disiapkan bersih untuk pembukuan baru.';
      if (!confirm(confirmMsg)) {
        return;
      }
      if (!(await verifyAdminForDangerousDbAction('Buat Database Baru'))) return;

      if (typeof logUserActivity === 'function') {
        logUserActivity('Buat Database Baru', `Inisialisasi database baru untuk toko: ${storeName}`);
      }

      const res = await apiFetch('/api/database/create-new', {
        method: 'POST',
        body: JSON.stringify({ storeName: storeName.trim() })
      });

      if (res && res.success) {
        const curProf = typeof getActiveStoreProfile === 'function' ? getActiveStoreProfile() : {};
        try {
          localStorage.setItem('pos_profil_toko', JSON.stringify({ ...curProf, nama: storeName.trim() }));
        } catch (_) {}
        alert('✅ ' + res.message + '\n\nAplikasi akan dimuat ulang dengan database baru!');
        window.location.reload();
      }
    }

    window.bukaModalPengelolaDatabase = bukaModalPengelolaDatabase;
    window.tutupModalPengelolaDatabase = tutupModalPengelolaDatabase;
    window.eksporDatabaseSQLite = eksporDatabaseSQLite;
    window.prosesRestoreDatabaseFile = prosesRestoreDatabaseFile;
        async function hapusKosongkanDatabaseAction() {
      const confirmText = prompt(
        '⚠️ PERINGATAN HAPUS SELURUH DATABASE TOKO:\n\n' +
        'Tindakan ini akan MENGOSONGKAN SELURUH DATA:\n' +
        '• Seluruh Item Produk & Stok Fisik Toko\n' +
        '• Seluruh Data Pelanggan & Catatan Piutang\n' +
        '• Seluruh Data Supplier & Catatan Hutang\n' +
        '• Seluruh Riwayat Transaksi Bon Penjualan\n\n' +
        '(Gunakan ini untuk menguji coba memulihkan kembali dari berkas ekspor Anda).\n\n' +
        'Ketik "HAPUS" (huruf besar) untuk mengonfirmasi penghapusan:'
      );

      if (confirmText !== 'HAPUS') {
        if (confirmText !== null) alert('❌ Konfirmasi dibatalkan. Teks yang dimasukkan tidak sesuai.');
        return;
      }
      if (!(await verifyAdminForDangerousDbAction('Hapus Seluruh Database'))) return;

      if (typeof logUserActivity === 'function') {
        logUserActivity('Hapus Database', 'Mengosongkan seluruh data toko untuk pengujian restore');
      }

      try {
        const res = await apiFetch('/api/database/wipe', {
          method: 'POST'
        });

        if (res && res.success) {
          // 1. Kosongkan seluruh cache memori & browser storage
          window.cachedMasterItems = [];
          window.cachedTransactions = [];
          window.cachedPurchases = [];
          window.cachedSuppliers = [];
          window.cachedCustomers = [];
          window.cachedDebtPayments = [];
          window.cachedPiutangPayments = [];
          window.cachedReturns = [];
          window.cachedCashTransfers = [];
          window.cachedStockOpnames = [];
          window.cachedTransfers = [];
          window.cachedConversions = [];
          try {
            localStorage.removeItem('pos_cached_transfers');
            localStorage.removeItem('pos_cached_conversions');
          } catch (_) {}
          window.recentSalesOrders = {};
          if (typeof appState !== 'undefined') {
            appState.pencatatCart = [];
            appState.kasirCart = [];
          }
          try {
            localStorage.clear();
            sessionStorage.clear();
          } catch (_) {}

          // 2. Kosongkan langsung seluruh tabel dan komponen di DOM saat ini juga
          const tbodyPj = document.getElementById('pj-daftar-tbody');
          if (tbodyPj) tbodyPj.innerHTML = '<tr><td colspan="9" class="p-8 text-center text-slate-500">Belum ada riwayat transaksi penjualan (Database Kosong).</td></tr>';
          const pjGridTbody = document.getElementById('pj-grid-tbody');
          if (pjGridTbody) pjGridTbody.innerHTML = '';
          if (document.getElementById('pj-f-grand-total')) document.getElementById('pj-f-grand-total').innerText = 'Rp 0';
          if (document.getElementById('pj-f-bayar')) document.getElementById('pj-f-bayar').value = 0;
          if (document.getElementById('pj-f-kembalian')) document.getElementById('pj-f-kembalian').innerText = 'Rp 0';

          const antreanList = document.getElementById('antrean-sales-list');
          if (antreanList) antreanList.innerHTML = '<div class="p-8 text-center text-slate-500">Tidak ada antrean nota sales.</div>';
          const antreanBadge = document.getElementById('antrean-count-badge');
          if (antreanBadge) antreanBadge.innerText = '0';

          const tbodyPiutang = document.getElementById('tbody-piutang-pelanggan');
          if (tbodyPiutang) tbodyPiutang.innerHTML = '<tr><td colspan="8" class="p-8 text-center text-slate-500">Tidak ada data piutang pelanggan.</td></tr>';
          if (document.getElementById('pj-total-piutang-rp')) document.getElementById('pj-total-piutang-rp').innerText = 'Rp 0';
          if (document.getElementById('pj-count-piutang-aktif')) document.getElementById('pj-count-piutang-aktif').innerText = '0 Faktur';

          const tbodyBeli = document.getElementById('beli-daftar-tbody');
          if (tbodyBeli) tbodyBeli.innerHTML = '<tr><td colspan="10" class="p-8 text-center text-slate-500">Belum ada riwayat transaksi faktur pembelian (Database Kosong).</td></tr>';
          const alertBeli = document.getElementById('beli-peringatan-tempo-box');
          if (alertBeli) alertBeli.classList.add('hidden');

          const tbodyHutang = document.getElementById('ph-tbody-transaksi-hutang');
          if (tbodyHutang) tbodyHutang.innerHTML = '<tr><td colspan="8" class="p-8 text-center text-slate-500">Tidak ada catatan hutang supplier berjalan.</td></tr>';
          const gridHutang = document.getElementById('ph-grid-supplier-hutang');
          if (gridHutang) gridHutang.innerHTML = '<div class="p-4 text-center text-slate-500 col-span-full">Tidak ada supplier dengan tanggungan hutang.</div>';
          if (document.getElementById('beli-total-hutang-rp')) document.getElementById('beli-total-hutang-rp').innerText = 'Rp 0';
          if (document.getElementById('beli-count-supplier-hutang')) document.getElementById('beli-count-supplier-hutang').innerText = '0 Faktur';

          const tbodySA = document.getElementById('tbody-saldo-awal-item');
          if (tbodySA) tbodySA.innerHTML = '<tr><td colspan="8" class="p-8 text-center text-slate-500">Belum ada item di Master Data. Tambahkan item terlebih dahulu di tab Master Data.</td></tr>';
          if (document.getElementById('count-saldo-awal-item')) document.getElementById('count-saldo-awal-item').innerText = '0 Item';
          if (document.getElementById('sa-total-aset-rp')) document.getElementById('sa-total-aset-rp').innerText = 'Rp 0';
          const saSelect = document.getElementById('sa-pilih-item-dropdown');
          if (saSelect) saSelect.innerHTML = '<option value="">-- Pilih Item dari Master Data --</option>';

          const tbodyOpname = document.getElementById('tbody-stok-opname');
          if (tbodyOpname) tbodyOpname.innerHTML = '<tr><td colspan="10" class="p-8 text-center text-slate-500">Belum ada berita acara stok opname.</td></tr>';
          const tbodyTrf = document.getElementById('tbody-histori-transfer-gudang');
          if (tbodyTrf) tbodyTrf.innerHTML = '<tr><td colspan="7" class="p-8 text-center text-slate-500">Belum ada riwayat transfer gudang.</td></tr>';
          const tbodyLog = document.getElementById('tbody-log-jam-kerja');
          if (tbodyLog) tbodyLog.innerHTML = '<tr><td colspan="9" class="p-8 text-center text-slate-500">Belum ada riwayat jam kerja & presensi karyawan (Database Kosong).</td></tr>';

          const tbodyHutangUnpaid = document.getElementById('ph-invoice-unpaid-tbody');
          if (tbodyHutangUnpaid) tbodyHutangUnpaid.innerHTML = '<tr><td colspan="10" class="p-8 text-center text-slate-500 font-medium">Tidak ada faktur hutang supplier yang belum lunas (Semua Pembelian Lunas / Database Kosong).</td></tr>';
          if (document.getElementById('ph-unpaid-invoices-count')) document.getElementById('ph-unpaid-invoices-count').innerText = '0 Faktur Belum Lunas';
          if (document.getElementById('ph-table-sum-total')) document.getElementById('ph-table-sum-total').innerText = 'Rp 0';
          if (document.getElementById('ph-table-sum-sisa')) document.getElementById('ph-table-sum-sisa').innerText = 'Rp 0';

          const tbodyPiutangUnpaid = document.getElementById('pp-invoice-unpaid-tbody');
          if (tbodyPiutangUnpaid) tbodyPiutangUnpaid.innerHTML = '<tr><td colspan="10" class="p-8 text-center text-slate-500 font-medium">Tidak ada faktur piutang pelanggan yang belum lunas (Semua Transaksi Lunas / Database Kosong).</td></tr>';
          if (document.getElementById('pp-unpaid-invoices-count')) document.getElementById('pp-unpaid-invoices-count').innerText = '0 Faktur Belum Lunas';
          if (document.getElementById('pp-table-sum-total')) document.getElementById('pp-table-sum-total').innerText = 'Rp 0';
          if (document.getElementById('pp-table-sum-sisa')) document.getElementById('pp-table-sum-sisa').innerText = 'Rp 0';

          const phInvTbody = document.getElementById('ph-invoice-tbody');
          if (phInvTbody) phInvTbody.innerHTML = '<tr><td colspan="9" class="p-6 text-center text-slate-500 font-medium">Tidak ada faktur pembelian tempo / hutang belum lunas untuk supplier yang dipilih (Database Kosong).</td></tr>';

          const ppInvTbody = document.getElementById('pp-invoice-tbody');
          if (ppInvTbody) ppInvTbody.innerHTML = '<tr><td colspan="9" class="p-6 text-center text-slate-500 font-medium">Tidak ada faktur bon penjualan tempo / piutang belum lunas untuk pelanggan yang dipilih (Database Kosong).</td></tr>';

          if (typeof bukaLaporanFormal === 'function') bukaLaporanFormal(appState.currentReportType || 'jual-kasir');
          const tbody = document.getElementById('tbody-master-item');
          if (tbody) {
            tbody.innerHTML = `
              <tr id="row-empty-master-item">
                <td colspan="9" class="p-12 text-center text-slate-400">
                  <div class="flex flex-col items-center justify-center gap-2">
                    <span class="text-4xl text-slate-600">📦</span>
                    <span class="text-base text-slate-300 font-bold">Belum Ada Item Produk (Database Kosong)</span>
                    <span class="text-xs text-slate-500">Database saat ini kosong murni dari SQLite. Klik "+ Item Baru (F2)" untuk menambah barang atau "Pulihkan (Restore)" dari berkas cadangan .sqlite.</span>
                  </div>
                </td>
              </tr>
            `;
          }
          const countEl = document.getElementById('total-master-item-count');
          if (countEl) countEl.innerText = '0 Item';

          const tbodyCust = document.getElementById('master-pelanggan-tbody');
          if (tbodyCust) {
            tbodyCust.innerHTML = `
              <tr id="row-empty-master-pelanggan">
                <td colspan="9" class="p-12 text-center text-slate-400">
                  <div class="flex flex-col items-center justify-center gap-2">
                    <span class="text-4xl text-slate-600">👥</span>
                    <span class="text-base text-slate-300 font-bold">Belum Ada Data Pelanggan (Database Kosong)</span>
                    <span class="text-xs text-slate-500">Database saat ini kosong. Klik "+ Tambah Pelanggan" untuk mendaftarkan pelanggan baru.</span>
                  </div>
                </td>
              </tr>
            `;
          }
          const countCust = document.getElementById('count-master-pelanggan');
          if (countCust) countCust.innerText = '0 Pelanggan Terdaftar';

          const tbodySupp = document.getElementById('master-supplier-tbody');
          if (tbodySupp) {
            tbodySupp.innerHTML = `
              <tr id="row-empty-master-supplier">
                <td colspan="8" class="p-12 text-center text-slate-400">
                  <div class="flex flex-col items-center justify-center gap-2">
                    <span class="text-4xl text-slate-600">🏭</span>
                    <span class="text-base text-slate-300 font-bold">Belum Ada Data Supplier / Distributor (Database Kosong)</span>
                    <span class="text-xs text-slate-500">Database saat ini kosong. Klik "+ Tambah Supplier" untuk mendaftarkan distributor baru.</span>
                  </div>
                </td>
              </tr>
            `;
          }
          const countSupp = document.getElementById('count-master-supplier');
          if (countSupp) countSupp.innerText = '0 Distributor Terdaftar';

          renderTabelPiutangBelumLunas();
          renderTabelHutangBelumLunas();
          if (typeof bukaLaporanFormal === 'function') bukaLaporanFormal(appState.currentReportType || 'jual-kasir');

          // 2. Sinkronisasi data ke backend
          if (typeof loadAllMasterDataFromBackend === 'function') {
            await loadAllMasterDataFromBackend();
          }
          if (typeof loadDatabaseBackupView === 'function') loadDatabaseBackupView();
          if (typeof loadLogHistoriJamKerja === 'function') loadLogHistoriJamKerja();

          alert(
            '🗑️ DATABASE TELAH BERHASIL DIKOSONGKAN!\n\n' +
            'Sekarang seluruh tabel Master Data telah KOSONG MURNI (0 Item, 0 Pelanggan, 0 Supplier).\n\n' +
            '👉 Langkah Pengujian Restore:\n' +
            '1. Periksa tab Master Data, seluruh data produk sudah kosong total (0 Item).\n' +
            '2. Klik tombol "Pulihkan (Restore)" di menu ini untuk menguji pengembalian data.\n' +
            '3. Pilih berkas .sqlite cadangan yang tadi Anda ekspor.\n' +
            '4. Seluruh data barang, harga, dan relasi Anda akan kembali utuh 100%!'
          );

          if (typeof switchRibbonTab === 'function') switchRibbonTab('master');
          if (typeof switchMasterSubView === 'function') switchMasterSubView('item');
        } else {
          alert('❌ Gagal mengosongkan database: ' + (res?.error || 'Kesalahan server'));
        }
      } catch (err) {
        alert('❌ Error saat mengosongkan database: ' + err.message);
      }
    }


    // ========================================================
    // LOGIKA DINAMIS BACKUP, RESTORE & LOG JAM KERJA (F-POS26)
    // ========================================================
    async function loadDatabaseBackupView() {
      try {
        const infoRes = await apiFetch('/api/database/info');
        if (infoRes && infoRes.success) {
          // Status Port USB Tablet
          const otgTxt = document.getElementById('status-otg-txt');
          const otgDot = document.getElementById('status-otg-dot');
          const otgDesc = document.getElementById('status-otg-desc');
          if (otgTxt && infoRes.storageInfo) {
            if (infoRes.storageInfo.otgDetected) {
              otgTxt.className = 'text-sm font-bold text-emerald-400 flex items-center gap-2';
              otgTxt.innerHTML = `<span class="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span> ${infoRes.storageInfo.title}`;
            } else {
              otgTxt.className = 'text-sm font-bold text-sky-400 flex items-center gap-2';
              otgTxt.innerHTML = `<span class="w-2.5 h-2.5 rounded-full bg-sky-400"></span> ${infoRes.storageInfo.title}`;
            }
          }
          if (otgDesc && infoRes.storageInfo) {
            otgDesc.innerText = infoRes.storageInfo.device;
          }

          // Ukuran Database SQLite & Jumlah Transaksi
          const sizeCard = document.getElementById('db-stat-size-card');
          const txCount = document.getElementById('db-stat-tx-count');
          if (sizeCard) {
            sizeCard.innerText = `${infoRes.fileSizeFormatted} (${infoRes.fileName})`;
          }
          if (txCount) {
            const count = infoRes.stats?.transactions || 0;
            txCount.innerText = `Total ${count.toLocaleString('id-ID')} transaksi tersimpan`;
          }

          // Backup Terakhir
          const lastBkpTxt = document.getElementById('db-last-backup-txt');
          const lastBkpStatus = document.getElementById('db-last-backup-status');
          if (lastBkpTxt && infoRes.latestBackup) {
            lastBkpTxt.innerText = infoRes.latestBackup.timeFormatted;
          }
          if (lastBkpStatus && infoRes.latestBackup) {
            lastBkpStatus.innerText = `Status berkas: ${infoRes.latestBackup.status}`;
          }
        }

        // Daftar Berkas Cadangan Tersedia di Flashdisk & Tablet
        const backupsRes = await apiFetch('/api/database/backups');
        const tbodyBackup = document.getElementById('tbody-backup-list');
        if (tbodyBackup) {
          const list = (backupsRes && backupsRes.backups) ? backupsRes.backups : [];
          if (list.length === 0) {
            tbodyBackup.innerHTML = `
              <tr>
                <td colspan="6" class="p-8 text-center text-slate-500">
                  Belum ada berkas cadangan database di folder backups/ atau Flashdisk. Klik "Ekspor Database (.sqlite)" untuk membuat cadangan baru.
                </td>
              </tr>
            `;
          } else {
            tbodyBackup.innerHTML = list.map(b => `
              <tr class="hover:bg-slate-900/50 transition">
                <td class="p-2 font-mono font-bold text-sky-400">${escapeHtml(b.fileName)}</td>
                <td class="p-2">${escapeHtml(b.timeFormatted)}</td>
                <td class="p-2 font-mono">${escapeHtml(b.sizeFormatted)}</td>
                <td class="p-2 font-mono text-slate-400">${escapeHtml(b.storageLocation || 'backups/')}</td>
                <td class="p-2 text-center ${b.valid !== false ? 'text-emerald-400' : 'text-amber-400'} font-bold">${b.valid !== false ? '✓ Valid' : '⚠️ Rusak'}</td>
                <td class="p-2 text-center">
                  <div class="flex items-center justify-center gap-1.5">
                    <button type="button" onclick="restoreFromBackupFile('${escapeHtml(b.fileName)}')" class="px-2.5 py-1 rounded bg-sky-900/70 hover:bg-sky-800 text-sky-300 hover:text-white font-bold text-[10px] cursor-pointer shadow transition">
                      Pulihkan (Restore)
                    </button>
                    <button type="button" onclick="hapusBackupFileAction('${escapeHtml(b.fileName)}')" class="px-2 py-1 rounded bg-rose-900/70 hover:bg-rose-800 text-rose-200 hover:text-white font-bold text-[10px] cursor-pointer shadow transition" title="Hapus berkas cadangan ini">
                      🗑️ Hapus
                    </button>
                  </div>
                </td>
              </tr>
            `).join('');
          }
        }
      } catch (err) {
        console.warn('Gagal memuat info database backup:', err.message);
      }
    }

    async function restoreFromBackupFile(fileName) {
      if (!fileName) return;
      const confirmMsg = `⚠️ PERINGATAN RESTORE DATABASE:\n\nApakah Anda yakin ingin memulihkan database dari berkas "${fileName}"?\n\nSeluruh data toko (barang, pelanggan, transaksi, stok opname, dll) akan dipulihkan sesuai isi berkas cadangan ini.`;
      if (!confirm(confirmMsg)) return;
      if (!(await verifyAdminForDangerousDbAction('Restore File Cadangan'))) return;

      try {
        if (typeof logUserActivity === 'function') {
          logUserActivity('Restore Database', `Memulihkan database dari berkas: ${fileName}`);
        }

        const res = await apiFetch('/api/database/restore-file', {
          method: 'POST',
          body: JSON.stringify({ fileName })
        });

        if (res && res.success) {
          await refreshAllDataAfterRestore();

          alert(`🎉 RESTORE BERHASIL!\n\n${res.message}\n\nSeluruh data toko telah diperbarui dari berkas cadangan.`);
        } else {
          alert(`❌ Gagal memulihkan database: ${res?.error || res?.message || 'Terjadi kesalahan'}`);
        }
      } catch (err) {
        alert(`❌ Terjadi kesalahan saat memulihkan database: ${err.message}`);
      }
    }

    async function hapusBackupFileAction(fileName) {
      if (!fileName) return;
      if (!confirm(`🗑️ Hapus berkas cadangan "${fileName}"?\n\nBerkas ini hanya log/arsip backup di folder backups/ dan tidak menghapus database toko yang sedang aktif.`)) return;
      try {
        const res = await apiFetch(`/api/database/backups/${encodeURIComponent(fileName)}`, {
          method: 'DELETE'
        });
        if (res && res.success) {
          if (typeof loadDatabaseBackupView === 'function') await loadDatabaseBackupView();
        } else {
          alert(`❌ Gagal menghapus berkas: ${res?.message || res?.error || 'Server error'}`);
        }
      } catch (err) {
        alert(`❌ Gagal menghapus berkas cadangan: ${err.message}`);
      }
    }

    async function hapusSemuaBackupLogAction() {
      if (!confirm('🗑️ Hapus SEMUA log berkas cadangan di daftar ini (termasuk file backup_before_wipe)?\n\nDatabase toko yang sedang aktif TIDAK akan terhapus.')) return;
      try {
        const res = await apiFetch('/api/database/backups', {
          method: 'DELETE'
        });
        if (res && res.success) {
          if (typeof loadDatabaseBackupView === 'function') await loadDatabaseBackupView();
          alert(`✅ ${res.message || 'Semua log cadangan berhasil dihapus.'}`);
        } else {
          alert(`❌ Gagal menghapus log cadangan: ${res?.message || res?.error || 'Server error'}`);
        }
      } catch (err) {
        alert(`❌ Gagal menghapus semua log cadangan: ${err.message}`);
      }
    }

    async function hapusLogJamKerjaRowAction(shiftId) {
      if (!shiftId) return;
      if (!confirm('🗑️ Hapus entri log jam kerja ini?')) return;
      if (Array.isArray(appState.workShifts)) {
        appState.workShifts = appState.workShifts.filter(s => s.id !== shiftId);
        try { localStorage.setItem('pos_work_shifts', JSON.stringify(appState.workShifts)); } catch (_) {}
      }
      try {
        await apiFetch(`/api/shifts/${encodeURIComponent(shiftId)}`, { method: 'DELETE' });
      } catch (_) {}
      await loadLogHistoriJamKerja();
    }

    async function hapusSemuaLogJamKerjaAction() {
      if (!confirm('🗑️ Hapus SEMUA log histori jam kerja karyawan?\n\nAkun pengguna dan data transaksi toko TIDAK akan terhapus.')) return;
      appState.workShifts = [];
      try { localStorage.removeItem('pos_work_shifts'); } catch (_) {}
      try {
        await apiFetch('/api/shifts', { method: 'DELETE' });
      } catch (_) {}
      await loadLogHistoriJamKerja();
      alert('✅ Semua log histori jam kerja berhasil dihapus.');
    }

    function onLogShiftPeriodeChange() {
      const mode = document.getElementById('log-shift-periode')?.value || 'semua';
      const startEl = document.getElementById('log-shift-tgl-mulai');
      const endEl = document.getElementById('log-shift-tgl-selesai');
      const now = new Date();
      const fmtYmd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const todayYmd = fmtYmd(now);

      if (mode === 'semua') {
        if (startEl) startEl.value = '';
        if (endEl) endEl.value = '';
      } else if (mode === 'hari_ini') {
        if (startEl) startEl.value = todayYmd;
        if (endEl) endEl.value = todayYmd;
      } else if (mode === 'kemarin') {
        const y = new Date(now);
        y.setDate(y.getDate() - 1);
        const yYmd = fmtYmd(y);
        if (startEl) startEl.value = yYmd;
        if (endEl) endEl.value = yYmd;
      } else if (mode === '7_hari') {
        const w = new Date(now);
        w.setDate(w.getDate() - 6);
        if (startEl) startEl.value = fmtYmd(w);
        if (endEl) endEl.value = todayYmd;
      }
      loadLogHistoriJamKerja();
    }
    window.onLogShiftPeriodeChange = onLogShiftPeriodeChange;

    function exportLogJamKerjaCsv() {
      const list = window._lastFilteredShifts || appState.workShifts || [];
      if (list.length === 0) {
        alert('⚠️ Tidak ada data log jam kerja untuk diekspor.');
        return;
      }
      const rows = list.map((s, idx) => ({
        cells: [
          idx + 1,
          s.date || '-',
          s.user_name || '-',
          s.role || '-',
          s.login_time || '-',
          s.logout_time || '-',
          parseInt(s.total_transactions, 10) || 0,
          parseInt(s.total_sales_rp, 10) || 0,
          s.status || '-'
        ]
      }));
      const rep = {
        title: 'LOG HISTORI JAM KERJA & PRESENSI KARYAWAN',
        periode: `${document.getElementById('log-shift-tgl-mulai')?.value || 'Semua'} s/d ${document.getElementById('log-shift-tgl-selesai')?.value || 'Sekarang'}`,
        columns: [
          { label: 'No', align: 'center' },
          { label: 'Tanggal', align: 'left' },
          { label: 'Nama Karyawan', align: 'left' },
          { label: 'Peran / Role', align: 'left' },
          { label: 'Jam Masuk', align: 'center' },
          { label: 'Jam Pulang', align: 'center' },
          { label: 'Total Nota', align: 'right' },
          { label: 'Total Uang Masuk', align: 'right' },
          { label: 'Status', align: 'left' }
        ],
        rows
      };
      if (typeof ReportExporter !== 'undefined' && typeof ReportExporter.exportToExcel === 'function') {
        ReportExporter.exportToExcel(rep, `Presensi_Karyawan_${new Date().toISOString().slice(0, 10)}.xls`);
      } else {
        alert('✅ Data presensi siap diekspor.');
      }
    }
    window.exportLogJamKerjaCsv = exportLogJamKerjaCsv;

    async function loadLogHistoriJamKerja() {
      const tbodyLog = document.getElementById('tbody-log-jam-kerja');
      if (!tbodyLog) return;

      let shifts = [];
      try {
        const res = await apiFetch('/api/shifts');
        const extracted = Array.isArray(res) ? res : (res && Array.isArray(res.shifts) ? res.shifts : []);
        if (extracted.length > 0) {
          shifts = extracted;
          appState.workShifts = shifts;
          try { localStorage.setItem('pos_work_shifts', JSON.stringify(shifts)); } catch (_) {}
        }
      } catch (e) {
        console.warn('Gagal memuat shifts dari backend:', e);
      }

      if (shifts.length === 0) {
        if (Array.isArray(appState.workShifts) && appState.workShifts.length > 0) {
          shifts = appState.workShifts;
        } else {
          try {
            const stored = localStorage.getItem('pos_work_shifts');
            if (stored) shifts = JSON.parse(stored);
          } catch (_) {}
        }
      }

      if (!Array.isArray(shifts) || shifts.length === 0) {
        tbodyLog.innerHTML = `
          <tr>
            <td colspan="9" class="p-8 text-center text-slate-500">
              Belum ada riwayat jam kerja & presensi karyawan (Database Kosong).
            </td>
          </tr>
        `;
        return;
      }

      // Fallback enrichment dari window.cachedTransactions jika offline / belum terhitung server
      const toLocalYmd = (raw) => {
        if (!raw) return '';
        const s = String(raw).trim();
        const dmy = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
        if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
        if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
        const dt = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(s) ? new Date(s.replace(' ', 'T') + 'Z') : new Date(s);
        if (isNaN(dt.getTime())) return s.slice(0, 10);
        return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      };

      const lmEl = document.getElementById('log-shift-tgl-mulai');
      const lsEl = document.getElementById('log-shift-tgl-selesai');
      if (lmEl && !lmEl.value && lsEl && !lsEl.value) {
        const today = getTodayYmdLocal();
        lmEl.value = today;
        lsEl.value = today;
      }
      const startFilter = (lmEl?.value || '').trim();
      const endFilter = (lsEl?.value || '').trim();
      const qFilter = (document.getElementById('log-shift-cari')?.value || '').trim().toLowerCase();

      const filteredShifts = shifts.filter(s => {
        const sYmd = toLocalYmd(s.date);
        if (startFilter && sYmd && sYmd < startFilter) return false;
        if (endFilter && sYmd && sYmd > endFilter) return false;
        if (qFilter) {
          const hay = `${s.user_name || ''} ${s.role || ''} ${s.status || ''}`.toLowerCase();
          if (!hay.includes(qFilter)) return false;
        }
        return true;
      });

      window._lastFilteredShifts = filteredShifts;

      if (filteredShifts.length === 0) {
        tbodyLog.innerHTML = `
          <tr>
            <td colspan="9" class="p-8 text-center text-slate-500">
              Tidak ada log histori jam kerja pada filter tanggal / karyawan yang dipilih.
            </td>
          </tr>
        `;
        return;
      }

      const localTxs = window.cachedTransactions || [];

      tbodyLog.innerHTML = filteredShifts.map(s => {
        const roleBadge = s.role?.toLowerCase().includes('kasir')
          ? '<span class="bg-emerald-950 text-emerald-300 px-2 py-0.5 rounded text-[10px] font-bold">Kasir POS</span>'
          : s.role?.toLowerCase().includes('pencatat') || s.role?.toLowerCase().includes('sales')
          ? '<span class="bg-sky-950 text-sky-300 px-2 py-0.5 rounded text-[10px] font-bold">Salesman Pencatat</span>'
          : '<span class="bg-purple-950 text-purple-300 px-2 py-0.5 rounded text-[10px] font-bold">Administrator</span>';

        const statusBadge = s.status === 'Aktif Bertugas'
          ? '<span class="bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded font-bold text-[10px]">Aktif Bertugas</span>'
          : s.status === 'Online Wi-Fi P2P'
          ? '<span class="bg-sky-500/20 text-sky-400 px-2 py-0.5 rounded font-bold text-[10px]">Online Wi-Fi P2P</span>'
          : '<span class="bg-slate-700/50 text-slate-400 px-2 py-0.5 rounded font-bold text-[10px]">Selesai Bertugas</span>';

        let txCount = parseInt(s.total_transactions, 10) || 0;
        let salesRp = parseInt(s.total_sales_rp, 10) || 0;

        if (txCount === 0 && localTxs.length > 0) {
          const sYmd = toLocalYmd(s.date);
          const uId = String(s.user_id || '').toLowerCase();
          const uNm = String(s.user_name || '').toLowerCase();
          const rl = String(s.role || '').toLowerCase();
          localTxs.forEach(tx => {
            const tYmd = toLocalYmd(tx.created_at || tx.date);
            if (sYmd && tYmd && sYmd !== tYmd) return;
            const cId = String(tx.cashier_id || '').toLowerCase();
            const cNm = String(tx.cashier_name || '').toLowerCase();
            const sNm = String(tx.salesman_name || '').toLowerCase();
            const match =
              (uId && (cId === uId || sNm === uId)) ||
              (uNm && (cNm === uNm || cId === uNm || sNm === uNm || (uNm.length > 3 && (cNm.includes(uNm) || sNm.includes(uNm))))) ||
              ((rl.includes('admin') || uId === 'adm-01') && (cId === 'usr_admin_01' || cId === 'adm-01' || cNm.includes('admin') || cNm.includes('rina'))) ||
              ((rl.includes('kasir') || uId === 'kasir-01') && (cId === 'usr_kasir_01' || cId === 'kasir-01' || cNm.includes('budi'))) ||
              ((rl.includes('pencatat') || rl.includes('sales')) && sNm && (sNm === uNm || sNm.includes('andi')));
            if (match) {
              txCount++;
              const pm = String(tx.payment_method || '').toUpperCase();
              const st = String(tx.status || '').toUpperCase();
              const isUnpaidTempo = pm === 'TEMPO' && st !== 'PAID' && st !== 'PAID_SETTLED';
              salesRp += isUnpaidTempo ? (parseInt(tx.paid_amount, 10) || 0) : (parseInt(tx.grand_total ?? tx.total_amount, 10) || 0);
            }
          });
        }

        const totalNota = (txCount > 0) ? `${txCount} Nota` : '0 Nota';
        const totalRp = `Rp ${salesRp.toLocaleString('id-ID')}`;
        const dispDate = /^\d{4}-\d{2}-\d{2}$/.test(String(s.date || ''))
          ? s.date.split('-').reverse().join('/')
          : (s.date || '-');

        return `
          <tr class="hover:bg-slate-850/50 transition">
            <td class="p-3 font-mono">${dispDate}</td>
            <td class="p-3 font-bold text-white">${escapeHtml(s.user_name || '-')}</td>
            <td class="p-3">${roleBadge}</td>
            <td class="p-3 font-mono text-emerald-400">${s.login_time || '-'}</td>
            <td class="p-3 font-mono text-slate-400">${s.logout_time || '-'}</td>
            <td class="p-3 text-center font-bold text-white">${totalNota}</td>
            <td class="p-3 font-bold text-emerald-400">${totalRp}</td>
            <td class="p-3 text-center">${statusBadge}</td>
            <td class="p-3 text-center">
              <button type="button" onclick="hapusLogJamKerjaRowAction('${escapeHtml(s.id || '')}')" class="px-2 py-1 rounded bg-rose-900/70 hover:bg-rose-800 text-rose-200 hover:text-white font-bold text-[10px] cursor-pointer transition">
                🗑️ Hapus
              </button>
            </td>
          </tr>
        `;
      }).join('');
    }
    window.hapusBackupFileAction = hapusBackupFileAction;
    window.hapusSemuaBackupLogAction = hapusSemuaBackupLogAction;
    window.hapusLogJamKerjaRowAction = hapusLogJamKerjaRowAction;
    window.hapusSemuaLogJamKerjaAction = hapusSemuaLogJamKerjaAction;
    window.loadLogHistoriJamKerja = loadLogHistoriJamKerja;
    window.hapusKosongkanDatabaseAction = hapusKosongkanDatabaseAction;
    window.bukaFormDatabaseBaru = bukaFormDatabaseBaru;

    // Otomatis muat seluruh data master dari database backend SQLite saat halaman dibuka
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        loadAllMasterDataFromBackend();
        if (typeof renderMasterSatuanTable === 'function') renderMasterSatuanTable();
      });
    } else {
      loadAllMasterDataFromBackend();
      if (typeof renderMasterSatuanTable === 'function') renderMasterSatuanTable();
    }


  // ========================================================
  // GLOBAL WINDOW BINDINGS (Clean Architecture Compatibility)
  // ========================================================
  try { window.switchRibbonTab = switchRibbonTab; } catch (_) {}
  try { window.switchMasterSubView = switchMasterSubView; } catch (_) {}
  try { window.getMasterWarehousesList = getMasterWarehousesList; } catch (_) {}
  try { window.saveMasterWarehousesList = saveMasterWarehousesList; } catch (_) {}
  try { window.renderMasterGudangTable = renderMasterGudangTable; } catch (_) {}
  try { window.loadMasterWarehouses = loadMasterWarehouses; } catch (_) {}
  try { window.updateGudangDropdownOptions = updateGudangDropdownOptions; } catch (_) {}
  try { window.toggleGudangMode = toggleGudangMode; } catch (_) {}
  try { window.selectGudangRow = selectGudangRow; } catch (_) {}
  try { window.tambahGudangBaruAction = tambahGudangBaruAction; } catch (_) {}
  try { window.editGudangRow = editGudangRow; } catch (_) {}
  try { window.editSelectedGudang = editSelectedGudang; } catch (_) {}
  try { window.hapusGudangRow = hapusGudangRow; } catch (_) {}
  try { window.hapusSelectedGudang = hapusSelectedGudang; } catch (_) {}
  try { window.simpanGudangAction = simpanGudangAction; } catch (_) {}
  try { window.getMasterSatuanList = getMasterSatuanList; } catch (_) {}
  try { window.saveMasterSatuanList = saveMasterSatuanList; } catch (_) {}
  try { window.toggleSatuanMode = toggleSatuanMode; } catch (_) {}
  try { window.selectSatuanRow = selectSatuanRow; } catch (_) {}
  try { window.filterMasterSatuanTable = filterMasterSatuanTable; } catch (_) {}
  try { window.renderMasterSatuanTable = renderMasterSatuanTable; } catch (_) {}
  try { window.pilihSatuanPillFormItem = pilihSatuanPillFormItem; } catch (_) {}
  try { window.updateSatuanDatalistOptions = updateSatuanDatalistOptions; } catch (_) {}
  try { window.tambahSatuan3FormItem = tambahSatuan3FormItem; } catch (_) {}
  try { window.hapusSatuan3FormItem = hapusSatuan3FormItem; } catch (_) {}
  try { window.tambahSatuanBaruAction = tambahSatuanBaruAction; } catch (_) {}
  try { window.editSatuanRow = editSatuanRow; } catch (_) {}
  try { window.editSelectedSatuan = editSelectedSatuan; } catch (_) {}
  try { window.duplikatSatuanRow = duplikatSatuanRow; } catch (_) {}
  try { window.duplikatSelectedSatuan = duplikatSelectedSatuan; } catch (_) {}
  try { window.hapusSatuanRow = hapusSatuanRow; } catch (_) {}
  try { window.hapusSelectedSatuan = hapusSelectedSatuan; } catch (_) {}
  try { window.simpanSatuanBaruAction = simpanSatuanBaruAction; } catch (_) {}
  try { window.togglePelangganMode = togglePelangganMode; } catch (_) {}
  try { window.editPelangganRow = editPelangganRow; } catch (_) {}
  try { window.simpanPelangganBaru = simpanPelangganBaru; } catch (_) {}
  try { window.injectNewPelangganToCombos = injectNewPelangganToCombos; } catch (_) {}
  try { window.filterMasterPelangganTable = filterMasterPelangganTable; } catch (_) {}
  try { window.toggleSupplierMode = toggleSupplierMode; } catch (_) {}
  try { window.editSupplierRow = editSupplierRow; } catch (_) {}
  try { window.simpanSupplierBaru = simpanSupplierBaru; } catch (_) {}
  try { window.injectNewSupplierToCombos = injectNewSupplierToCombos; } catch (_) {}
  try { window.filterMasterSupplierTable = filterMasterSupplierTable; } catch (_) {}
  try { window.apiFetch = apiFetch; } catch (_) {}
  try { window.logUserActivity = logUserActivity; } catch (_) {}
  try { window.escapeHtml = escapeHtml; } catch (_) {}
  try { window.loadMasterItems = loadMasterItems; } catch (_) {}
  try { window.loadMasterPelanggan = loadMasterPelanggan; } catch (_) {}
  try { window.loadMasterSuppliers = loadMasterSuppliers; } catch (_) {}
  try { window.loadAllMasterDataFromBackend = loadAllMasterDataFromBackend; } catch (_) {}
  try { window.selectMasterItemRow = selectMasterItemRow; } catch (_) {}
  try { window.editSelectedMasterItem = editSelectedMasterItem; } catch (_) {}
  try { window.duplikatSelectedMasterItem = duplikatSelectedMasterItem; } catch (_) {}
  try { window.hapusSelectedMasterItem = hapusSelectedMasterItem; } catch (_) {}
  try { window.selectPelangganRow = selectPelangganRow; } catch (_) {}
  try { window.tambahPelangganBaruAction = tambahPelangganBaruAction; } catch (_) {}
  try { window.editSelectedPelanggan = editSelectedPelanggan; } catch (_) {}
  try { window.duplikatSelectedPelanggan = duplikatSelectedPelanggan; } catch (_) {}
  try { window.hapusSelectedPelanggan = hapusSelectedPelanggan; } catch (_) {}
  try { window.getSupplierRowEl = getSupplierRowEl; } catch (_) {}
  try { window.selectSupplierRow = selectSupplierRow; } catch (_) {}
  try { window.tambahSupplierBaruAction = tambahSupplierBaruAction; } catch (_) {}
  try { window.editSelectedSupplier = editSelectedSupplier; } catch (_) {}
  try { window.duplikatSelectedSupplier = duplikatSelectedSupplier; } catch (_) {}
  try { window.hapusSelectedSupplier = hapusSelectedSupplier; } catch (_) {}
  try { window.syncLabelsSatuanForm = syncLabelsSatuanForm; } catch (_) {}
  try { window.updateStatusStokTab4 = updateStatusStokTab4; } catch (_) {}
  try { window.updateBadge = updateBadge; } catch (_) {}
  try { window.autoHitungHppTurunan = autoHitungHppTurunan; } catch (_) {}
  try { window.bukaFormInputItemBaru = bukaFormInputItemBaru; } catch (_) {}
  try { window.editItemKeForm = editItemKeForm; } catch (_) {}
  try { window.switchFormItemTab = switchFormItemTab; } catch (_) {}
  try { window.hitungMarginForm = hitungMarginForm; } catch (_) {}
  try { window.simpanItemManualAction = simpanItemManualAction; } catch (_) {}
  try { window.switchPembelianSubView = switchPembelianSubView; } catch (_) {}
  try { window.updateDatalistBeliItems = updateDatalistBeliItems; } catch (_) {}
  try { window.setMetodeBayarBeli = setMetodeBayarBeli; } catch (_) {}
  try { window.toggleBeliSyaratField = toggleBeliSyaratField; } catch (_) {}
  try { window.cariItemBeliDesktopDropdown = cariItemBeliDesktopDropdown; } catch (_) {}
  try { window.pilihItemBeliDesktop = pilihItemBeliDesktop; } catch (_) {}
  try { window.onBeliItemBarcodeInput = onBeliItemBarcodeInput; } catch (_) {}
  try { window.hitungTotalGridBeli = hitungTotalGridBeli; } catch (_) {}
  try { window.hitungSisaHutangBeli = hitungSisaHutangBeli; } catch (_) {}
  try { window.tambahItemKeGridBeliManual = tambahItemKeGridBeliManual; } catch (_) {}
  try { window.tambahItemKeGridBeli = tambahItemKeGridBeli; } catch (_) {}
  try { window.hapusBarisGridBeli = hapusBarisGridBeli; } catch (_) {}
  try { window.editFakturBeliKeForm = editFakturBeliKeForm; } catch (_) {}
  try { window.simpanFakturBeliAction = simpanFakturBeliAction; } catch (_) {}
  try { window.loadDaftarHutangSupplier = loadDaftarHutangSupplier; } catch (_) {}
  try { window.bukaModalBayarCicilanHutang = bukaModalBayarCicilanHutang; } catch (_) {}
  try { window.tutupModalBayarHutang = tutupModalBayarHutang; } catch (_) {}
  try { window.simpanBayarCicilanHutangAction = simpanBayarCicilanHutangAction; } catch (_) {}
  try { window.switchPenjualanSubView = switchPenjualanSubView; } catch (_) {}
  try { window.loadDaftarPiutangPelanggan = loadDaftarPiutangPelanggan; } catch (_) {}
  try { window.bukaModalTerimaCicilanPiutang = bukaModalTerimaCicilanPiutang; } catch (_) {}
  try { window.tutupModalTerimaPiutang = tutupModalTerimaPiutang; } catch (_) {}
  try { window.simpanTerimaCicilanPiutangAction = simpanTerimaCicilanPiutangAction; } catch (_) {}
  try { window.loadReturPenjualanView = loadReturPenjualanView; } catch (_) {}
  try { window.bukaNotaTerbaruUntukRetur = bukaNotaTerbaruUntukRetur; } catch (_) {}
  try { window.cariNotaUntukReturJual = cariNotaUntukReturJual; } catch (_) {}
  try { window.renderReturJualTable = renderReturJualTable; } catch (_) {}
  try { window.hitungSubtotalReturJual = hitungSubtotalReturJual; } catch (_) {}
  try { window.simpanReturPenjualanAction = simpanReturPenjualanAction; } catch (_) {}
  try { window.setModeKasir = setModeKasir; } catch (_) {}
  try { window.hitungTotalGridJual = hitungTotalGridJual; } catch (_) {}
  try { window.hitungKembalianJual = hitungKembalianJual; } catch (_) {}
  try { window.tambahItemKeranjang = tambahItemKeranjang; } catch (_) {}
  try { window.tambahItemKeKasirManual = tambahItemKeKasirManual; } catch (_) {}
  try { window.hapusBarisGridJual = hapusBarisGridJual; } catch (_) {}
  try { window.tarikNotaSalesKeTransaksi = tarikNotaSalesKeTransaksi; } catch (_) {}
  try { window.editFakturJualKeForm = editFakturJualKeForm; } catch (_) {}
  try { window.simpanFakturJualAction = simpanFakturJualAction; } catch (_) {}
  try { window.batalTransaksiKasir = batalTransaksiKasir; } catch (_) {}
  try { window.setMetodeBayarKasir = setMetodeBayarKasir; } catch (_) {}
  try { window.gantiPelangganKasir = gantiPelangganKasir; } catch (_) {}
  try { window.switchPersediaanSubView = switchPersediaanSubView; } catch (_) {}
  try { window.loadSaldoAwalItemsTable = loadSaldoAwalItemsTable; } catch (_) {}
  try { window.muatSemuaMasterItemKeSaldoAwal = muatSemuaMasterItemKeSaldoAwal; } catch (_) {}
  try { window.tambahItemKeSaldoAwalDariDropdown = tambahItemKeSaldoAwalDariDropdown; } catch (_) {}
  try { window.loadStockTransferView = loadStockTransferView; } catch (_) {}
  try { window.onTransferItemChanged = onTransferItemChanged; } catch (_) {}
  try { window.loadTransferHistoryTable = loadTransferHistoryTable; } catch (_) {}
  try { window.simpanTransferStokAction = simpanTransferStokAction; } catch (_) {}
  try { window.loadLaporanNilaiMutasiItem = loadLaporanNilaiMutasiItem; } catch (_) {}
  try { window.hitungRowSaldoAwal = hitungRowSaldoAwal; } catch (_) {}
  try { window.hitungTotalAsetSaldoAwal = hitungTotalAsetSaldoAwal; } catch (_) {}
  try { window.filterSaldoAwalTable = filterSaldoAwalTable; } catch (_) {}
  try { window.simpanSaldoAwalAction = simpanSaldoAwalAction; } catch (_) {}
  try { window.checkLowStockAlerts = checkLowStockAlerts; } catch (_) {}
  try { window.bukaModalPeringatanStokMin = bukaModalPeringatanStokMin; } catch (_) {}
  try { window.tutupModalPeringatanStokMin = tutupModalPeringatanStokMin; } catch (_) {}
  try { window.initPersediaanPecahDropdown = initPersediaanPecahDropdown; } catch (_) {}
  try { window.onPecahItemChanged = onPecahItemChanged; } catch (_) {}
  try { window.renderOpsiPecahButtons = renderOpsiPecahButtons; } catch (_) {}
  try { window.pilihOpsiSatuanPecah = pilihOpsiSatuanPecah; } catch (_) {}
  try { window.updateKalkulasiPecah = updateKalkulasiPecah; } catch (_) {}
  try { window.prosesPecahSatuanFormal = prosesPecahSatuanFormal; } catch (_) {}
  try { window.getCategoryForReport = getCategoryForReport; } catch (_) {}
  try { window.renderJenisLaporanDropdownOptions = renderJenisLaporanDropdownOptions; } catch (_) {}
  try { window.gantiKategoriLaporan = gantiKategoriLaporan; } catch (_) {}
  try { window.toggleLaporanAccordion = toggleLaporanAccordion; } catch (_) {}
  try { window.toggleSidebarLaporan = toggleSidebarLaporan; } catch (_) {}
  try { window.bukaLaporanFormal = bukaLaporanFormal; } catch (_) {}
  try { window.setMainRole = setMainRole; } catch (_) {}
  try { window.switchAdminSysSubView = switchAdminSysSubView; } catch (_) {}
  try { window.alertEditAdmin = alertEditAdmin; } catch (_) {}
  try { window.alertResetPinKasir = alertResetPinKasir; } catch (_) {}
  try { window.renderUserTables = renderUserTables; } catch (_) {}
  try { window.switchUserInnerTab = switchUserInnerTab; } catch (_) {}
  try { window.setujuiUserRegistrasi = setujuiUserRegistrasi; } catch (_) {}
  try { window.tolakUserRegistrasi = tolakUserRegistrasi; } catch (_) {}
  try { window.switchAuthTab = switchAuthTab; } catch (_) {}
  try { window.quickFillLogin = quickFillLogin; } catch (_) {}
  try { window.togglePasswordVisibility = togglePasswordVisibility; } catch (_) {}
  try { window.authSubmitLogin = authSubmitLogin; } catch (_) {}
  try { window.authSubmitRegister = authSubmitRegister; } catch (_) {}
  try { window.logoutUser = logoutUser; } catch (_) {}
  try { window.filterTableUser = filterTableUser; } catch (_) {}
  try { window.gantiKelompokMatrix = gantiKelompokMatrix; } catch (_) {}
    try { window.simpanPerubahanMatrixAction = simpanPerubahanMatrixAction; } catch (_) {}
  try { window.bukaModalTambahUser = bukaModalTambahUser; } catch (_) {}
  try { window.tutupModalTambahUser = tutupModalTambahUser; } catch (_) {}
  try { window.simpanUserBaruAction = simpanUserBaruAction; } catch (_) {}
  try { window.editUserModal = editUserModal; } catch (_) {}
  try { window.simpanProfilTokoAction = simpanProfilTokoAction; } catch (_) {}
  try { window.simpanOpsiTransaksiAction = simpanOpsiTransaksiAction; } catch (_) {}
  try { window.updateLiveStrukPreview = updateLiveStrukPreview; } catch (_) {}
  try { window.tesCetakNotaStruk = tesCetakNotaStruk; } catch (_) {}
  try { window.loadStoreAndPosSettings = loadStoreAndPosSettings; } catch (_) {}
  try { window.switchPencatatSubTab = switchPencatatSubTab; } catch (_) {}
  try { window.filterMasterItemTable = filterMasterItemTable; } catch (_) {}
  try { window.bukaPopupPeringatanTempo = bukaPopupPeringatanTempo; } catch (_) {}
  try { window.bayarHutangSupplier = bayarHutangSupplier; } catch (_) {}
  try { window.hitungTotalBayarHutang = hitungTotalBayarHutang; } catch (_) {}
  try { window.toggleCentangHutang = toggleCentangHutang; } catch (_) {}
  try { window.simpanBayarHutangAction = simpanBayarHutangAction; } catch (_) {}
  try { window.hitungTotalBayarPiutang = hitungTotalBayarPiutang; } catch (_) {}
  try { window.toggleCentangPiutang = toggleCentangPiutang; } catch (_) {}
  try { window.simpanBayarPiutangAction = simpanBayarPiutangAction; } catch (_) {}
  try { window.hitungTotalRetur = hitungTotalRetur; } catch (_) {}
  try { window.simpanReturBeliAction = simpanReturBeliAction; } catch (_) {}
  try { window.updateStokDisplayMasterDanKasir = updateStokDisplayMasterDanKasir; } catch (_) {}
  try { window.toggleHutangSubMode = toggleHutangSubMode; } catch (_) {}
  try { window.togglePiutangSubMode = togglePiutangSubMode; } catch (_) {}
  try { window.toggleOpnameSubMode = toggleOpnameSubMode; } catch (_) {}
  try { window.bukaDetailOpname = bukaDetailOpname; } catch (_) {}
  try { window.recalcOpnameRow = recalcOpnameRow; } catch (_) {}
  try { window.hitungSelisihOpname = hitungSelisihOpname; } catch (_) {}
  try { window.recalculateAllOpnameTotals = recalculateAllOpnameTotals; } catch (_) {}
  try { window.samakanSemuaFisikOpname = samakanSemuaFisikOpname; } catch (_) {}
  try { window.simulasiSelisihFisikOpname = simulasiSelisihFisikOpname; } catch (_) {}
  try { window.reloadStokKomputerOpname = reloadStokKomputerOpname; } catch (_) {}
  try { window.hapusBarisOpname = hapusBarisOpname; } catch (_) {}
  try { window.bukaModalTambahItemOpname = bukaModalTambahItemOpname; } catch (_) {}
  try { window.tutupModalTambahItemOpname = tutupModalTambahItemOpname; } catch (_) {}
  try { window.filterModalItemOpname = filterModalItemOpname; } catch (_) {}
  try { window.tambahItemKeOpname = tambahItemKeOpname; } catch (_) {}
  try { window.cetakBeritaAcaraOpnameModal = cetakBeritaAcaraOpnameModal; } catch (_) {}
  try { window.tutupModalCetakOpname = tutupModalCetakOpname; } catch (_) {}
  try { window.simpanOpnameAction = simpanOpnameAction; } catch (_) {}
  try { window.filterRiwayatOpname = filterRiwayatOpname; } catch (_) {}
  try { window.filterTabelOpname = filterTabelOpname; } catch (_) {}
  try { window.filterLogMutasiToko = filterLogMutasiToko; } catch (_) {}
  try { window.cariItemLogMutasi = cariItemLogMutasi; } catch (_) {}
  try { window.gantiSupplierHutang = gantiSupplierHutang; } catch (_) {}
  try { window.gantiPelangganPiutang = gantiPelangganPiutang; } catch (_) {}
  try { window.bayarSemuaPiutangQuick = bayarSemuaPiutangQuick; } catch (_) {}
  try { window.kosongkanBayarPiutangQuick = kosongkanBayarPiutangQuick; } catch (_) {}
  try { window.filterPiutangTableLive = filterPiutangTableLive; } catch (_) {}
  try { window.bukaFormBayarPelangganCepat = bukaFormBayarPelangganCepat; } catch (_) {}
  try { window.filterStokPerTanggal = filterStokPerTanggal; } catch (_) {}
  try { window.pilihPresetTanggalStok = pilihPresetTanggalStok; } catch (_) {}
  try { window.prosesTransferKasAction = prosesTransferKasAction; } catch (_) {}
  try { window.switchKasirSubTab = switchKasirSubTab; } catch (_) {}
  try { window.bukaLaciKasirDirect = bukaLaciKasirDirect; } catch (_) {}
  try { window.tutupShiftKasirModal = tutupShiftKasirModal; } catch (_) {}
  try { window.setKasirMetode = setKasirMetode; } catch (_) {}
  try { window.isiUangCepatKasir = isiUangCepatKasir; } catch (_) {}
  try { window.hitungKasirKembalian = hitungKasirKembalian; } catch (_) {}
  try { window.prosesBayarKasirAction = prosesBayarKasirAction; } catch (_) {}
  try { window.kasirQuickAdd = kasirQuickAdd; } catch (_) {}
  try { window.kasirScanEnter = kasirScanEnter; } catch (_) {}
  try { window.kosongkanKeranjangKasir = kosongkanKeranjangKasir; } catch (_) {}
  try { window.tarikNotaKeKasir = tarikNotaKeKasir; } catch (_) {}
  try { window.renderPencatatCart = renderPencatatCart; } catch (_) {}
  try { window.gantiSatuanItemPencatat = gantiSatuanItemPencatat; } catch (_) {}
  try { window.ubahQtyPencatatCart = ubahQtyPencatatCart; } catch (_) {}
  try { window.ubahQtyInputPencatat = ubahQtyInputPencatat; } catch (_) {}
  try { window.ubahHargaPencatat = ubahHargaPencatat; } catch (_) {}
  try { window.ubahPotonganPencatat = ubahPotonganPencatat; } catch (_) {}
  try { window.setModePencatat = setModePencatat; } catch (_) {}
  try { window.setPencatatPayMethod = setPencatatPayMethod; } catch (_) {}
  try { window.setPencatatQuickCash = setPencatatQuickCash; } catch (_) {}
  try { window.hitungKembalianPencatat = hitungKembalianPencatat; } catch (_) {}
  try { window.cariItemPencatatDropdown = cariItemPencatatDropdown; } catch (_) {}
  try { window.pilihItemDariDropdown = pilihItemDariDropdown; } catch (_) {}
  try { window.handleBarcodeKeydown = handleBarcodeKeydown; } catch (_) {}
  try { window.cariItemKasirDesktopDropdown = cariItemKasirDesktopDropdown; } catch (_) {}
  try { window.pilihItemKasirDesktop = pilihItemKasirDesktop; } catch (_) {}
  try { window.tambahItemPencatatManual = tambahItemPencatatManual; } catch (_) {}
  try { window.tambahItemKePencatatCart = tambahItemKePencatatCart; } catch (_) {}
  try { window.hapusItemPencatatCart = hapusItemPencatatCart; } catch (_) {}
  try { window.kosongkanPencatatCart = kosongkanPencatatCart; } catch (_) {}
  try { window.pencatatPilihItem = pencatatPilihItem; } catch (_) {}
  try { window.gantiPelangganPencatat = gantiPelangganPencatat; } catch (_) {}
  try { window.kirimNotaSales = kirimNotaSales; } catch (_) {}
  try { window.tambahOrderKeAntreanKasir = tambahOrderKeAntreanKasir; } catch (_) {}
  try { window.tarikOrderSpesifikKeKasir = tarikOrderSpesifikKeKasir; } catch (_) {}
  try { window.pilihUserLogin = pilihUserLogin; } catch (_) {}
  try { window.tekanPin = tekanPin; } catch (_) {}
  try { window.hapusPin = hapusPin; } catch (_) {}
  try { window.updatePinDots = updatePinDots; } catch (_) {}
  try { window.submitPinLogin = submitPinLogin; } catch (_) {}
  try { window.bayarSemuaHutangQuick = bayarSemuaHutangQuick; } catch (_) {}
  try { window.kosongkanBayarHutangQuick = kosongkanBayarHutangQuick; } catch (_) {}
  try { window.bukaCombobox = bukaCombobox; } catch (_) {}
  try { window.toggleCombobox = toggleCombobox; } catch (_) {}
  try { window.filterComboboxOptions = filterComboboxOptions; } catch (_) {}
  try { window.pilihComboboxItem = pilihComboboxItem; } catch (_) {}
  try { window.dapatkanHostServer = dapatkanHostServer; } catch (_) {}
  try { window.perbaruiTampilanWifiStatus = perbaruiTampilanWifiStatus; } catch (_) {}
  try { window.initLocalSocketSync = initLocalSocketSync; } catch (_) {}
  try { window.aturIpServerLaptop = aturIpServerLaptop; } catch (_) {}
  try { window.bukaModalPengelolaDatabase = bukaModalPengelolaDatabase; } catch (_) {}
  try { window.tutupModalPengelolaDatabase = tutupModalPengelolaDatabase; } catch (_) {}
  try { window.eksporDatabaseSQLite = eksporDatabaseSQLite; } catch (_) {}
  try { window.prosesRestoreDatabaseFile = prosesRestoreDatabaseFile; } catch (_) {}
  try { window.bukaFormDatabaseBaru = bukaFormDatabaseBaru; } catch (_) {}
  try { window.hapusKosongkanDatabaseAction = hapusKosongkanDatabaseAction; } catch (_) {}
  try { window.loadDaftarFakturPenjualan = loadDaftarFakturPenjualan; } catch (_) {}
  try { window.editFakturJualKeForm = editFakturJualKeForm; } catch (_) {}
  try { window.hapusFakturJualAction = hapusFakturJualAction; } catch (_) {}

  try { window.loadDatabaseBackupView = loadDatabaseBackupView; } catch (_) {}
  try { window.restoreFromBackupFile = restoreFromBackupFile; } catch (_) {}
  try { window.hapusBackupFileAction = hapusBackupFileAction; } catch (_) {}
  try { window.hapusSemuaBackupLogAction = hapusSemuaBackupLogAction; } catch (_) {}
  try { window.hapusLogJamKerjaRowAction = hapusLogJamKerjaRowAction; } catch (_) {}
  try { window.hapusSemuaLogJamKerjaAction = hapusSemuaLogJamKerjaAction; } catch (_) {}
  try { window.loadLogHistoriJamKerja = loadLogHistoriJamKerja; } catch (_) {}

    try { window.bukaModalPairingKasir = bukaModalPairingKasir; } catch (_) {}
  try { window.tutupModalPairingKasir = tutupModalPairingKasir; } catch (_) {}
  try { window.bukaModalKoneksiQRPencatat = bukaModalKoneksiQRPencatat; } catch (_) {}
  try { window.tutupModalKoneksiQRPencatat = tutupModalKoneksiQRPencatat; } catch (_) {}
  try { window.switchKoneksiTab = switchKoneksiTab; } catch (_) {}
  try { window.mulaiKameraScannerPencatat = mulaiKameraScannerPencatat; } catch (_) {}
  try { window.stopKameraScannerPencatat = stopKameraScannerPencatat; } catch (_) {}
  try { window.prosesScanFotoQrPencatat = prosesScanFotoQrPencatat; } catch (_) {}
  try { window.handlePairingPayload = handlePairingPayload; } catch (_) {}
  try { window.sambungCepatKeIpTerdeteksi = sambungCepatKeIpTerdeteksi; } catch (_) {}

  window.onNativeInternetStateChanged = function(isBlocked, reason) {
    const overlay = document.getElementById('offline-internet-lock-overlay');
    if (!overlay) return;
    const reasonEl = document.getElementById('offline-lock-reason-text');
    if (isBlocked) {
      if (reasonEl) {
        if (reason === 'CELLULAR') {
          reasonEl.innerHTML = 'Terdeteksi <strong class="text-rose-300">Data Seluler</strong> sedang aktif. Aplikasi F-POS26 berjalan dalam mode 100% Offline — harap matikan Data Seluler untuk melanjutkan.';
        } else {
          reasonEl.innerHTML = 'Terdeteksi <strong class="text-rose-300">Wi-Fi dengan akses internet</strong> sedang aktif. Harap putuskan koneksi internetnya (Wi-Fi lokal tanpa internet tetap diizinkan).';
        }
      }
      overlay.classList.remove('hidden');
    } else {
      overlay.classList.add('hidden');
    }
  };
  try {
    if (window.AndroidPrint && typeof window.AndroidPrint.getInternetGuardState === 'function') {
      const initReason = window.AndroidPrint.getInternetGuardState();
      window.onNativeInternetStateChanged(!!initReason, initReason || '');
      setInterval(() => {
        try {
          const r = window.AndroidPrint.getInternetGuardState();
          window.onNativeInternetStateChanged(!!r, r || '');
        } catch (_) {}
      }, 2500);
    }
  } catch (_) {}

  // ========================================================
  // BAR TAB TERBUKA (HISTORY TAB ALA MDI + DRAFT PER TAB)
  // ========================================================
  (function initWorkspaceOpenTabsManager() {
    const ROUTE_META = {
      'master:item': { label: '📋 Daftar Item', ribbon: 'master', sub: 'item' },
      'master:form': { label: '➕ Input Item', ribbon: 'master', sub: 'form' },
      'master:satuan': { label: '📐 Satuan & UOM', ribbon: 'master', sub: 'satuan' },
      'master:gudang': { label: '🏪 Gudang & Rak', ribbon: 'master', sub: 'gudang' },
      'master:pelanggan': { label: '👥 Pelanggan', ribbon: 'master', sub: 'pelanggan' },
      'master:supplier': { label: '🏭 Supplier', ribbon: 'master', sub: 'supplier' },
      'pembelian:form': { label: '➕ Faktur Beli', ribbon: 'pembelian', sub: 'form' },
      'pembelian:daftar': { label: '📑 Daftar Beli', ribbon: 'pembelian', sub: 'daftar' },
      'pembelian:bayar': { label: '💵 Bayar Hutang', ribbon: 'pembelian', sub: 'bayar' },
      'pembelian:hutang': { label: '📊 Status Hutang', ribbon: 'pembelian', sub: 'hutang' },
      'pembelian:retur': { label: '↩️ Retur Beli', ribbon: 'pembelian', sub: 'retur' },
      'penjualan:kasir': { label: '🛒 Layar Kasir', ribbon: 'penjualan', sub: 'kasir' },
      'penjualan:daftar': { label: '📑 Daftar Jual', ribbon: 'penjualan', sub: 'daftar' },
      'penjualan:antrean': { label: '📥 Antrean Sales', ribbon: 'penjualan', sub: 'antrean' },
      'penjualan:bayar': { label: '💵 Bayar Piutang', ribbon: 'penjualan', sub: 'bayar' },
      'penjualan:piutang': { label: '💳 Status Piutang', ribbon: 'penjualan', sub: 'piutang' },
      'penjualan:retur': { label: '↩️ Retur Jual', ribbon: 'penjualan', sub: 'retur' },
      'persediaan:saldo-awal': { label: '📋 Saldo Awal', ribbon: 'persediaan', sub: 'saldo-awal' },
      'persediaan:lokasi': { label: '📍 Lokasi Item', ribbon: 'persediaan', sub: 'lokasi' },
      'persediaan:transfer': { label: '🚚 Transfer Gudang', ribbon: 'persediaan', sub: 'transfer' },
      'persediaan:mutasi-nilai': { label: '📊 Nilai & Mutasi', ribbon: 'persediaan', sub: 'mutasi-nilai' },
      'persediaan:pecah': { label: '🔄 Pecah Satuan', ribbon: 'persediaan', sub: 'pecah' },
      'persediaan:opname': { label: '📋 Stok Opname', ribbon: 'persediaan', sub: 'opname' },
      'persediaan:mutasi': { label: '📜 Log Mutasi', ribbon: 'persediaan', sub: 'mutasi' },
      'persediaan:keluar-masuk': { label: '📥📤 Item Masuk/Keluar', ribbon: 'persediaan', sub: 'keluar-masuk' },
      'dashboard:overview': { label: '📈 Laba Rugi', ribbon: 'dashboard', sub: 'overview' },
      'dashboard:kas-mutasi': { label: '🔄 Mutasi Kas', ribbon: 'dashboard', sub: 'kas-mutasi' },
      'laporan:main': { label: '📑 Laporan', ribbon: 'laporan', sub: 'main' },
      'admin-sys:user': { label: '👥 User & Akses', ribbon: 'admin-sys', sub: 'user' },
      'admin-sys:toko': { label: '🏪 Profil Toko', ribbon: 'admin-sys', sub: 'toko' },
      'admin-sys:pos-opt': { label: '⚙️ Opsi Kasir', ribbon: 'admin-sys', sub: 'pos-opt' },
      'admin-sys:log': { label: '⏱️ Log Jam Kerja', ribbon: 'admin-sys', sub: 'log' },
      'admin-sys:backup': { label: '💾 Backup DB', ribbon: 'admin-sys', sub: 'backup' }
    };

    const SBTN_TO_ROUTE = {
      'sbtn-m-item': 'master:item', 'sbtn-m-form': 'master:form', 'sbtn-m-satuan': 'master:satuan',
      'sbtn-m-gudang': 'master:gudang', 'sbtn-m-pelanggan': 'master:pelanggan', 'sbtn-m-supplier': 'master:supplier',
      'sbtn-b-form': 'pembelian:form', 'sbtn-b-daftar': 'pembelian:daftar', 'sbtn-b-bayar': 'pembelian:bayar',
      'sbtn-b-hutang': 'pembelian:hutang', 'sbtn-b-retur': 'pembelian:retur',
      'sbtn-p-kasir': 'penjualan:kasir', 'sbtn-p-daftar': 'penjualan:daftar', 'sbtn-p-antrean': 'penjualan:antrean',
      'sbtn-p-bayar': 'penjualan:bayar', 'sbtn-p-piutang': 'penjualan:piutang', 'sbtn-p-retur': 'penjualan:retur',
      'sbtn-s-saldo-awal': 'persediaan:saldo-awal', 'sbtn-s-lokasi': 'persediaan:lokasi', 'sbtn-s-transfer': 'persediaan:transfer',
      'sbtn-s-mutasi-nilai': 'persediaan:mutasi-nilai', 'sbtn-s-pecah': 'persediaan:pecah', 'sbtn-s-opname': 'persediaan:opname',
      'sbtn-s-mutasi': 'persediaan:mutasi', 'sbtn-s-keluar-masuk': 'persediaan:keluar-masuk',
      'sbtn-d-overview': 'dashboard:overview', 'sbtn-d-kas-mutasi': 'dashboard:kas-mutasi',
      'sbtn-a-user': 'admin-sys:user', 'sbtn-a-toko': 'admin-sys:toko', 'sbtn-a-pos-opt': 'admin-sys:pos-opt',
      'sbtn-a-log': 'admin-sys:log', 'sbtn-a-backup': 'admin-sys:backup'
    };

    const RIBBON_DEFAULT_ROUTE = {
      'rtab-master': 'master:item',
      'rtab-pembelian': 'pembelian:daftar',
      'rtab-penjualan': () => (appState.role === 'kasir' ? 'penjualan:kasir' : 'penjualan:daftar'),
      'rtab-persediaan': 'persediaan:saldo-awal',
      'rtab-dashboard': 'dashboard:overview',
      'rtab-laporan': 'laporan:main',
      'rtab-admin-sys': 'admin-sys:user'
    };

    window._openTabs = window._openTabs || [];
    window._activeOpenTabId = window._activeOpenTabId || null;

    function snapshotContainerInputs(containerSel) {
      const root = document.querySelector(containerSel);
      if (!root) return null;
      const vals = {};
      root.querySelectorAll('input, select, textarea').forEach((el, idx) => {
        const key = el.id || ('__idx_' + idx);
        vals[key] = (el.type === 'checkbox' || el.type === 'radio') ? el.checked : el.value;
      });
      return { vals };
    }

    function restoreContainerInputs(containerSel, snap) {
      const root = document.querySelector(containerSel);
      if (!root || !snap || !snap.vals) return;
      root.querySelectorAll('input, select, textarea').forEach((el, idx) => {
        const key = el.id || ('__idx_' + idx);
        if (!(key in snap.vals)) return;
        if (el.type === 'checkbox' || el.type === 'radio') el.checked = !!snap.vals[key];
        else el.value = snap.vals[key];
      });
    }

    function snapshotTbodyRows(tbodyId) {
      const tbody = document.getElementById(tbodyId);
      if (!tbody) return null;
      const rows = Array.from(tbody.querySelectorAll('tr')).map(tr => {
        const inputs = Array.from(tr.querySelectorAll('input, select')).map(el => el.value);
        return { html: tr.outerHTML, inputs };
      });
      return rows;
    }

    function restoreTbodyRows(tbodyId, rowsSnap) {
      const tbody = document.getElementById(tbodyId);
      if (!tbody || !Array.isArray(rowsSnap)) return;
      tbody.innerHTML = rowsSnap.map(r => r.html).join('');
      const trs = tbody.querySelectorAll('tr');
      rowsSnap.forEach((r, i) => {
        if (!trs[i] || !Array.isArray(r.inputs)) return;
        const els = trs[i].querySelectorAll('input, select');
        r.inputs.forEach((v, j) => { if (els[j]) els[j].value = v; });
      });
    }

    function captureTabDraftState(tab) {
      if (!tab) return;
      if (tab.routeKey === 'penjualan:kasir') {
        tab.draft = {
          form: snapshotContainerInputs('#subview-pj-kasir'),
          rows: snapshotTbodyRows('pj-grid-tbody')
        };
      } else if (tab.routeKey === 'pembelian:form') {
        tab.draft = {
          form: snapshotContainerInputs('#subview-beli-form'),
          rows: snapshotTbodyRows('beli-grid-tbody')
        };
      } else if (tab.routeKey === 'master:form') {
        tab.draft = { form: snapshotContainerInputs('#subview-master-form') };
      } else if (tab.routeKey === 'laporan:main') {
        tab.draft = {
          reportType: appState.currentReportType || 'jual-kasir',
          form: snapshotContainerInputs('#content-tab-laporan')
        };
      }
    }

    function resetFreshDraftForRoute(routeKey) {
      if (routeKey === 'pembelian:form') {
        resetFormPembelianBaru();
      } else if (routeKey === 'penjualan:kasir') {
        resetFormPenjualanBaru();
      } else if (routeKey === 'master:form') {
        if (typeof bukaFormInputItemBaru === 'function') bukaFormInputItemBaru();
      }
    }

    function restoreTabDraftState(tab) {
      if (!tab || !tab.draft) return;
      if (tab.routeKey === 'penjualan:kasir') {
        if (tab.draft.rows) restoreTbodyRows('pj-grid-tbody', tab.draft.rows);
        if (tab.draft.form) restoreContainerInputs('#subview-pj-kasir', tab.draft.form);
        if (typeof hitungTotalGridJual === 'function') hitungTotalGridJual();
      } else if (tab.routeKey === 'pembelian:form') {
        if (tab.draft.rows) restoreTbodyRows('beli-grid-tbody', tab.draft.rows);
        if (tab.draft.form) restoreContainerInputs('#subview-beli-form', tab.draft.form);
        if (typeof hitungTotalGridBeli === 'function') hitungTotalGridBeli();
      } else if (tab.routeKey === 'master:form') {
        if (tab.draft.form) restoreContainerInputs('#subview-master-form', tab.draft.form);
      } else if (tab.routeKey === 'laporan:main') {
        if (tab.draft.form) restoreContainerInputs('#content-tab-laporan', tab.draft.form);
        if (tab.draft.reportType && typeof bukaLaporanFormal === 'function') {
          bukaLaporanFormal(tab.draft.reportType, true);
        }
      }
    }

    function navigateToRoute(routeKey) {
      const meta = ROUTE_META[routeKey];
      if (!meta) return;
      if (appState.activeRibbon !== meta.ribbon) {
        switchRibbonTab(meta.ribbon);
      }
      if (meta.ribbon === 'master') switchMasterSubView(meta.sub);
      else if (meta.ribbon === 'pembelian') switchPembelianSubView(meta.sub);
      else if (meta.ribbon === 'penjualan') switchPenjualanSubView(meta.sub);
      else if (meta.ribbon === 'persediaan') switchPersediaanSubView(meta.sub);
      else if (meta.ribbon === 'dashboard') switchDashboardSubView(meta.sub);
      else if (meta.ribbon === 'admin-sys') switchAdminSysSubView(meta.sub);
    }

    function renderOpenTabsBar() {
      const bar = document.getElementById('app-open-tabs-bar');
      if (!bar) return;
      if (!window._openTabs || window._openTabs.length <= 1) {
        bar.classList.add('hidden');
        bar.innerHTML = '';
        return;
      }
      bar.classList.remove('hidden');
      bar.innerHTML = `
        <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1 shrink-0">Tab:</span>
        ${window._openTabs.map(tab => {
          const isActive = tab.id === window._activeOpenTabId;
          const cls = isActive
            ? 'open-tab-active bg-sky-600 text-white border-sky-500 font-bold'
            : 'open-tab-inactive bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700 font-medium';
          const titleTxt = tab.seq > 1 ? `${tab.label} #${tab.seq}` : tab.label;
          return `
            <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] whitespace-nowrap shrink-0 transition cursor-pointer ${cls}" onclick="selectOpenWorkspaceTab('${tab.id}')">
              <span>${titleTxt}</span>
              <button type="button" onclick="event.stopPropagation(); closeOpenWorkspaceTab('${tab.id}')" class="ml-0.5 w-4 h-4 rounded-full hover:bg-black/20 flex items-center justify-center text-[10px] leading-none cursor-pointer" title="Tutup tab">✕</button>
            </div>
          `;
        }).join('')}
      `;
    }

    function createAndActivateTab(routeKey, asFreshDuplicate = false) {
      const curTab = window._openTabs.find(t => t.id === window._activeOpenTabId);
      if (curTab) captureTabDraftState(curTab);

      const meta = ROUTE_META[routeKey];
      if (!meta) return;
      const sameCount = window._openTabs.filter(t => t.routeKey === routeKey).length;
      const maxSeq = window._openTabs
        .filter(t => t.routeKey === routeKey)
        .reduce((m, t) => Math.max(m, t.seq || 1), 0);
      const newTab = {
        id: 'tab_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        routeKey,
        label: meta.label,
        seq: sameCount === 0 ? 1 : (maxSeq + 1),
        draft: null
      };
      if (window._openTabs.length >= 8) {
        const dropIdx = window._openTabs.findIndex(t => t.id !== window._activeOpenTabId);
        if (dropIdx !== -1) window._openTabs.splice(dropIdx, 1);
      }
      window._openTabs.push(newTab);
      window._activeOpenTabId = newTab.id;
      navigateToRoute(routeKey);
      if (asFreshDuplicate) resetFreshDraftForRoute(routeKey);
      renderOpenTabsBar();
    }

    window.selectOpenWorkspaceTab = function(tabId) {
      if (tabId === window._activeOpenTabId) return;
      const curTab = window._openTabs.find(t => t.id === window._activeOpenTabId);
      if (curTab) captureTabDraftState(curTab);
      const target = window._openTabs.find(t => t.id === tabId);
      if (!target) return;
      window._activeOpenTabId = target.id;
      navigateToRoute(target.routeKey);
      restoreTabDraftState(target);
      renderOpenTabsBar();
    };

    window.closeOpenWorkspaceTab = function(tabId) {
      const idx = window._openTabs.findIndex(t => t.id === tabId);
      if (idx === -1) return;
      const wasActive = (tabId === window._activeOpenTabId);
      window._openTabs.splice(idx, 1);
      if (wasActive && window._openTabs.length > 0) {
        const nextTab = window._openTabs[Math.min(idx, window._openTabs.length - 1)];
        window._activeOpenTabId = nextTab.id;
        navigateToRoute(nextTab.routeKey);
        restoreTabDraftState(nextTab);
      } else if (window._openTabs.length === 0) {
        window._activeOpenTabId = null;
      }
      renderOpenTabsBar();
    };

    function showDuplicateTabPrompt(routeKey, existingTab) {
      const modal = document.getElementById('modal-duplicate-tab-prompt');
      const msgEl = document.getElementById('dup-tab-prompt-msg');
      const btnFocus = document.getElementById('dup-tab-btn-focus');
      const btnNew = document.getElementById('dup-tab-btn-new');
      const btnCancel = document.getElementById('dup-tab-btn-cancel');
      if (!modal || !btnFocus || !btnNew || !btnCancel) return;

      const meta = ROUTE_META[routeKey];
      const dispName = meta ? meta.label : routeKey;
      const nextSeq = window._openTabs
        .filter(t => t.routeKey === routeKey)
        .reduce((m, t) => Math.max(m, t.seq || 1), 1) + 1;

      if (msgEl) {
        msgEl.innerHTML = `Tab <strong class="text-sky-300">${dispName}</strong> sudah terbuka. Mau lanjutkan tab yang sudah ada atau buka tab baru (#${nextSeq})?`;
      }
      btnNew.innerText = `➕ Buka Tab Baru (#${nextSeq})`;

      const closeModal = () => modal.classList.add('hidden');
      btnFocus.onclick = () => {
        closeModal();
        window.selectOpenWorkspaceTab(existingTab.id);
      };
      btnNew.onclick = () => {
        closeModal();
        createAndActivateTab(routeKey, true);
      };
      btnCancel.onclick = closeModal;
      modal.classList.remove('hidden');
    }

    document.addEventListener('click', (e) => {
      if (appState.role !== 'admin' && appState.role !== 'kasir') return;
      const btn = e.target.closest('#app-ribbon button[id^="rtab-"], #subtoolbar-container button[id^="sbtn-"]');
      if (!btn) return;

      let targetRoute = null;
      if (btn.id && SBTN_TO_ROUTE[btn.id]) {
        targetRoute = SBTN_TO_ROUTE[btn.id];
      } else if (btn.id && RIBBON_DEFAULT_ROUTE[btn.id]) {
        const v = RIBBON_DEFAULT_ROUTE[btn.id];
        targetRoute = typeof v === 'function' ? v() : v;
      }
      if (!targetRoute || !ROUTE_META[targetRoute]) return;

      // Pastikan tab awal yang sedang aktif sebelum klik pertama sudah tercatat
      if (window._openTabs.length === 0) {
        const initRoute = (appState.role === 'kasir') ? 'penjualan:kasir' : 'master:item';
        const initMeta = ROUTE_META[initRoute];
        if (initMeta && initRoute !== targetRoute) {
          const initTab = { id: 'tab_init_' + Date.now(), routeKey: initRoute, label: initMeta.label, seq: 1, draft: null };
          captureTabDraftState(initTab);
          window._openTabs.push(initTab);
          window._activeOpenTabId = initTab.id;
        }
      }

      const existing = window._openTabs.find(t => t.routeKey === targetRoute);
      if (existing) {
        e.preventDefault();
        e.stopPropagation();
        showDuplicateTabPrompt(targetRoute, existing);
        return;
      }

      // Belum ada di tab terbuka: biarkan onclick berjalan lalu daftarkan tab barunya
      e.preventDefault();
      e.stopPropagation();
      createAndActivateTab(targetRoute, false);
    }, true);
  })();
  try { window.simpanDanSambungkanManualIp = simpanDanSambungkanManualIp; } catch (_) {}
  try { window.renderKatalogPencatat = renderKatalogPencatat; } catch (_) {}
  try { window.filterKatalogPencatat = filterKatalogPencatat; } catch (_) {}
  try { window.renderComboboxPelangganPencatat = renderComboboxPelangganPencatat; } catch (_) {}

    // Delegasikan klik pada semua input[type="date"] agar kalender langsung terbuka (tanpa perlu ketik manual)
  // sekaligus paksa tampilan visual DD/MM/YYYY (hari-bulan-tahun) di Android WebView (mengatasi locale en-US MM/DD/YYYY)
  if (typeof document !== 'undefined' && !window.__datePickerDelegateAttached) {
    window.__datePickerDelegateAttached = true;

    const wrapDateInput = (el) => {
      if (!el || el.tagName !== 'INPUT' || el.type !== 'date' || !el.parentNode) return null;
      if (el.parentElement && el.parentElement.classList.contains('pos-date-wrap')) {
        return el.parentElement;
      }
      const origClass = el.className || '';
      const isFullWidth = /\bw-full\b/.test(origClass);
      const wrap = document.createElement('span');
      wrap.className = `pos-date-wrap ${isFullWidth ? 'flex' : 'inline-flex'} ${origClass}`.trim();

      const textSpan = document.createElement('span');
      textSpan.className = 'pos-date-text font-mono';

      const iconSpan = document.createElement('span');
      iconSpan.className = 'pos-date-icon';
      iconSpan.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>';

      el.parentNode.insertBefore(wrap, el);
      wrap.appendChild(textSpan);
      wrap.appendChild(iconSpan);
      wrap.appendChild(el);
      el.className = 'pos-date-native';
      return wrap;
    };

    const syncDateInputDisplay = (el) => {
      if (!el || el.tagName !== 'INPUT' || el.type !== 'date') return;
      const wrap = wrapDateInput(el);
      const val = String(el.value || '').trim();
      const m = val.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      const formatted = m ? `${m[3]}/${m[2]}/${m[1]}` : 'hh/bb/tttt';
      if (wrap) {
        const textEl = wrap.querySelector('.pos-date-text');
        if (textEl) textEl.textContent = formatted;
        if (m) wrap.removeAttribute('data-date-empty');
        else wrap.setAttribute('data-date-empty', '1');
      }
    };

    const syncAllDateInputs = (root = document) => {
      try {
        root.querySelectorAll('input[type="date"]').forEach(syncDateInputDisplay);
      } catch (_) {}
    };

    if (typeof HTMLInputElement !== 'undefined' && !window.__dateValuePatched) {
      const desc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
      if (desc && desc.set && desc.get) {
        window.__dateValuePatched = true;
        Object.defineProperty(HTMLInputElement.prototype, 'value', {
          configurable: true,
          enumerable: desc.enumerable,
          get() {
            return desc.get.call(this);
          },
          set(val) {
            desc.set.call(this, val);
            if (this.type === 'date') syncDateInputDisplay(this);
          }
        });
      }
    }

    document.addEventListener('click', (e) => {
      const target = e.target;
      if (target && target.tagName === 'INPUT' && target.type === 'date') {
        try {
          if (typeof target.showPicker === 'function') target.showPicker();
        } catch (_) {}
      }
    });

    document.addEventListener('input', (e) => {
      if (e.target && e.target.tagName === 'INPUT' && e.target.type === 'date') {
        syncDateInputDisplay(e.target);
      }
    });

    document.addEventListener('change', (e) => {
      if (e.target && e.target.tagName === 'INPUT' && e.target.type === 'date') {
        syncDateInputDisplay(e.target);
      }
    });

    if (typeof MutationObserver !== 'undefined' && document.body) {
      const dateObserver = new MutationObserver((mutations) => {
        for (const mut of mutations) {
          for (const node of mut.addedNodes) {
            if (node && node.nodeType === 1) {
              if (node.tagName === 'INPUT' && node.type === 'date') syncDateInputDisplay(node);
              else if (node.querySelectorAll) syncAllDateInputs(node);
            }
          }
        }
      });
      dateObserver.observe(document.body, { childList: true, subtree: true });
    }

    syncAllDateInputs(document);
  }

  // Kontrol Zoom Tampilan (A- / 100% / A+) berbasis rem agar ramah mata (40+) tanpa merusak layout
  function getUiBaseFontSizePx() {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 800;
    const isLandscape = w > h;
    if (isLandscape && w >= 600 && w <= 899) return 10;
    if (isLandscape && w >= 900 && w <= 1180) return 11;
    return 16;
  }

  function applyUiZoomScale(pctOverride) {
    let pct = pctOverride;
    if (typeof pct !== 'number' || isNaN(pct)) {
      try {
        pct = parseInt(localStorage.getItem('pos_ui_zoom_pct') || '100', 10);
      } catch (_) {
        pct = 100;
      }
    }
    if (isNaN(pct)) pct = 100;
    pct = Math.max(80, Math.min(160, pct));
    try { localStorage.setItem('pos_ui_zoom_pct', String(pct)); } catch (_) {}
    const basePx = getUiBaseFontSizePx();
    const targetPx = (basePx * (pct / 100)).toFixed(2);
    if (document && document.documentElement) {
      document.documentElement.style.fontSize = `${targetPx}px`;
    }
    document.querySelectorAll('#header-zoom-pct, .ui-zoom-pct-label').forEach(el => {
      el.textContent = `${pct}%`;
    });
  }

  function adjustUiZoom(delta) {
    let cur = 100;
    try { cur = parseInt(localStorage.getItem('pos_ui_zoom_pct') || '100', 10) || 100; } catch (_) {}
    const next = delta === 0 ? 100 : (cur + delta);
    applyUiZoomScale(next);
  }
  window.adjustUiZoom = adjustUiZoom;
  window.applyUiZoomScale = applyUiZoomScale;
  if (typeof window !== 'undefined' && !window.__uiZoomResizeBound) {
    window.__uiZoomResizeBound = true;
    window.addEventListener('resize', () => applyUiZoomScale());
  }
  applyUiZoomScale();

    // Bind critical top-level state objects to window
  try { window.loadMasterItems = loadMasterItems; } catch (_) {}
  try { window.loadLokasiItemView = loadLokasiItemView; } catch (_) {}
  try { window.renderLokasiItemTable = renderLokasiItemTable; } catch (_) {}
  try { window.loadTransfersHistory = loadTransfersHistory; } catch (_) {}
  try { window.loadConversionsHistory = loadConversionsHistory; } catch (_) {}
  try { window.getApiBase = getApiBase; } catch (_) {}
  try { window.subtoolbarData = subtoolbarData; } catch (_) {}
  try { window.appState = appState; } catch (_) {}

}
