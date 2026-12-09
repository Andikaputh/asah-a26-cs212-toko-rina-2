export function renderModals() {
  return `
  <!-- MODAL: DAFTAR PERINGATAN STOK MINIMUM (F-POS26) -->
  <div id="modal-warning-stok-min" role="dialog" aria-modal="true" class="fixed inset-0 z-50 bg-black/80 hidden items-center justify-center p-4">
    <div class="bg-slate-900 border border-amber-500/50 rounded-2xl max-w-4xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] flex flex-col">
      <!-- HEADER -->
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center text-xl font-bold border border-amber-500/30">
            ⚠️
          </div>
          <div>
            <h3 class="text-base font-bold text-white flex items-center gap-2">
              Peringatan Stok Minimum / Reorder Point (F-POS26)
              <span id="badge-modal-count-min" class="bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs px-2 py-0.5 rounded-full font-bold">0 Item</span>
            </h3>
            <p class="text-xs text-slate-400">Daftar barang yang stok fisiknya sudah mencapai atau berada di bawah batas minimum yang ditentukan di Master Data.</p>
          </div>
        </div>
        <button type="button" onclick="tutupModalPeringatanStokMin()" class="text-slate-400 hover:text-white text-lg font-bold p-1 rounded-lg hover:bg-slate-800 cursor-pointer">
          ✕
        </button>
      </div>

      <!-- PANDUAN CEPAT -->
      <div class="bg-amber-950/30 border border-amber-800/40 rounded-xl p-3 text-xs flex items-center gap-2.5 text-amber-200">
        <span class="text-base">💡</span>
        <span>Jika kemasan eceran (Renceng / Pcs) menipis, Anda dapat langsung melakukan <strong>Pemecahan Satuan dari Dus</strong>. Jika kemasan Dus menipis, segera buat <strong>Faktur Pembelian</strong> ke supplier.</span>
      </div>

      <!-- TABEL DAFTAR BARANG MENIPIS -->
      <div class="overflow-y-auto flex-1 border border-slate-800 rounded-xl">
        <table class="w-full text-left text-xs border-collapse">
          <thead>
            <tr class="bg-slate-950 text-slate-400 uppercase font-semibold border-b border-slate-800 sticky top-0 z-10">
              <th class="p-3 w-12 text-center">No</th>
              <th class="p-3">Kode / Barcode</th>
              <th class="p-3">Nama Item Produk</th>
              <th class="p-3 text-center">Satuan</th>
              <th class="p-3 text-center">Sisa Stok Fisik</th>
              <th class="p-3 text-center">Batas Minimum</th>
              <th class="p-3 text-center">Status</th>
              <th class="p-3 text-center">Aksi Cepat</th>
            </tr>
          </thead>
          <tbody id="tbody-warning-stok-min" class="divide-y divide-slate-800 text-slate-300">
            <!-- Diisi secara dinamis via JS -->
          </tbody>
        </table>
      </div>

      <!-- FOOTER -->
      <div class="border-t border-slate-800 pt-3 flex items-center justify-between text-xs text-slate-500">
        <span>Pantau berkala batas stok minimum agar operasional toko tetap lancar tanpa kehabisan stok barang.</span>
        <div class="flex items-center gap-2">
          <button type="button" onclick="tutupModalPeringatanStokMin(); switchRibbonTab('persediaan'); switchPersediaanSubView('pecah');" class="bg-purple-700 hover:bg-purple-600 text-white font-bold px-3 py-1.5 rounded-lg shadow cursor-pointer transition">
            🔄 Buka Menu Pemecahan Satuan
          </button>
          <button type="button" onclick="tutupModalPeringatanStokMin()" class="bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg border border-slate-700 font-bold cursor-pointer">
            Tutup (ESC)
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- MODAL: PEMBAYARAN CICILAN HUTANG SUPPLIER -->
  <div id="modal-bayar-cicilan-hutang" role="dialog" aria-modal="true" class="fixed inset-0 z-50 bg-black/80 hidden items-center justify-center p-4">
    <div class="bg-slate-900 border border-amber-500/50 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <h3 class="text-base font-bold text-white flex items-center gap-2">
          <span>💰</span> Pembayaran Cicilan Hutang Supplier (F-POS26)
        </h3>
        <button onclick="tutupModalBayarHutang()" class="text-slate-400 hover:text-white font-bold p-1">✕</button>
      </div>
      <div class="space-y-3 text-xs">
        <div>
          <label class="text-slate-400 block mb-1">Nama Supplier / Distributor:</label>
          <input type="text" id="inp-pay-supp-name" readonly class="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 font-bold text-white">
          <input type="hidden" id="inp-pay-supp-id">
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="text-slate-400 block mb-1">Sisa Hutang Saat Ini:</label>
            <input type="text" id="inp-pay-supp-sisa" readonly class="w-full bg-slate-950 border border-amber-500/50 rounded-lg p-2 font-mono font-bold text-amber-400">
          </div>
          <div>
            <label class="text-emerald-400 font-bold block mb-1">Nominal Cicilan Dibayar (Rp) <span class="text-rose-400">*</span>:</label>
            <input type="number" id="inp-pay-supp-amount" value="500000" min="1000" class="w-full bg-slate-950 border border-emerald-500 rounded-lg p-2 font-mono font-black text-emerald-400 text-sm focus:outline-none">
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="text-slate-400 block mb-1">Tanggal Pembayaran:</label>
            <input type="date" id="inp-pay-supp-date" class="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white">
          </div>
          <div>
            <label class="text-slate-400 block mb-1">Metode Pembayaran:</label>
            <select id="inp-pay-supp-method" class="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-bold">
              <option value="TRANSFER">🏦 Transfer Bank BCA</option>
              <option value="CASH">💵 Kas Tunai Toko</option>
              <option value="MANDIRI">🏦 Transfer Bank Mandiri</option>
            </select>
          </div>
        </div>
        <div>
          <label class="text-slate-400 block mb-1">Catatan / Keterangan Transfer:</label>
          <input type="text" id="inp-pay-supp-notes" placeholder="Contoh: Cicilan tahap 1 faktur kopi..." class="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white">
        </div>
      </div>
      <div class="border-t border-slate-800 pt-3 flex justify-end gap-2 text-xs">
        <button onclick="tutupModalBayarHutang()" class="bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-lg font-bold">Batal</button>
        <button onclick="simpanBayarCicilanHutangAction()" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-5 py-2 rounded-lg shadow">💾 Simpan Pembayaran</button>
      </div>
    </div>
  </div>

  <!-- MODAL: PENERIMAAN CICILAN PIUTANG PELANGGAN -->
  <div id="modal-terima-cicilan-piutang" role="dialog" aria-modal="true" class="fixed inset-0 z-50 bg-black/80 hidden items-center justify-center p-4">
    <div class="bg-slate-900 border border-sky-500/50 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <h3 class="text-base font-bold text-white flex items-center gap-2">
          <span>💵</span> Penerimaan Cicilan Bon Piutang Pelanggan (F-POS26)
        </h3>
        <button onclick="tutupModalTerimaPiutang()" class="text-slate-400 hover:text-white font-bold p-1">✕</button>
      </div>
      <div class="space-y-3 text-xs">
        <div>
          <label class="text-slate-400 block mb-1">Nama Toko / Pelanggan:</label>
          <input type="text" id="inp-rec-cust-name" readonly class="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 font-bold text-white">
          <input type="hidden" id="inp-rec-cust-id">
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="text-slate-400 block mb-1">Sisa Piutang (Bon Saat Ini):</label>
            <input type="text" id="inp-rec-cust-sisa" readonly class="w-full bg-slate-950 border border-amber-500/50 rounded-lg p-2 font-mono font-bold text-amber-400">
          </div>
          <div>
            <label class="text-emerald-400 font-bold block mb-1">Nominal Disetor Pelanggan (Rp) <span class="text-rose-400">*</span>:</label>
            <input type="number" id="inp-rec-cust-amount" value="250000" min="1000" class="w-full bg-slate-950 border border-emerald-500 rounded-lg p-2 font-mono font-black text-emerald-400 text-sm focus:outline-none">
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="text-slate-400 block mb-1">Tanggal Penerimaan:</label>
            <input type="date" id="inp-rec-cust-date" class="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white">
          </div>
          <div>
            <label class="text-slate-400 block mb-1">Diterima Lewat:</label>
            <select id="inp-rec-cust-method" class="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-bold">
              <option value="CASH">💵 Kas Tunai Toko</option>
              <option value="TRANSFER">🏦 Transfer Bank BCA</option>
              <option value="QRIS">📱 QRIS Toko</option>
            </select>
          </div>
        </div>
        <div>
          <label class="text-slate-400 block mb-1">Catatan Kuitansi:</label>
          <input type="text" id="inp-rec-cust-notes" placeholder="Contoh: Setoran cicilan nota sembako..." class="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white">
        </div>
      </div>
      <div class="border-t border-slate-800 pt-3 flex justify-end gap-2 text-xs">
        <button onclick="tutupModalTerimaPiutang()" class="bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-lg font-bold">Batal</button>
        <button onclick="simpanTerimaCicilanPiutangAction()" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-5 py-2 rounded-lg shadow">💾 Simpan Penerimaan Bon</button>
      </div>
    </div>
  </div>
  <!-- ======================================================== -->
  <!-- MODAL PENGELOLA DATABASE & MIGRASI DATA (F-POS26) -->
  <!-- ======================================================== -->
  <div id="modal-pengelola-db" role="dialog" aria-modal="true" aria-labelledby="db-manager-heading" class="hidden fixed inset-0 bg-black/85 items-center justify-center p-3 z-50 overflow-y-auto" style="display: none;">
    <div class="bg-slate-900 border border-slate-700 rounded-xl max-w-2xl w-full p-6 space-y-5 shadow-2xl text-xs text-slate-200 my-8">
      
      <!-- HEADER MODAL -->
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center border border-sky-500/30 shrink-0" aria-hidden="true">
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/></svg>
          </div>
          <div>
            <h4 id="db-manager-heading" class="font-bold text-white text-base">Pengelola Database Toko Rina 2</h4>
            <p class="text-xs text-slate-400">Database SQLite lokal offline (pos_tokorina2.sqlite). Cadangkan atau pulihkan berkas dengan aman.</p>
          </div>
        </div>
        <button type="button" onclick="tutupModalPengelolaDatabase()" aria-label="Tutup Pengelola Database" class="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 font-bold text-base cursor-pointer transition">✕</button>
      </div>

      <!-- KARTU STATUS DATABASE AKTIF SAAT INI -->
      <div class="bg-slate-950 p-3.5 rounded-xl border border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
        <div class="p-2.5 bg-slate-900/60 rounded-lg border border-slate-800/80">
          <span class="text-slate-400 block text-[11px] uppercase font-semibold">Berkas Database</span>
          <span class="font-mono font-bold text-sky-400 text-xs" id="db-stat-name">pos_tokorina2.sqlite</span>
        </div>
        <div class="p-2.5 bg-slate-900/60 rounded-lg border border-slate-800/80">
          <span class="text-slate-400 block text-[11px] uppercase font-semibold">Ukuran File</span>
          <span class="font-mono font-bold text-emerald-400 text-xs" id="db-stat-size">Memuat...</span>
        </div>
        <div class="p-2.5 bg-slate-900/60 rounded-lg border border-slate-800/80">
          <span class="text-slate-400 block text-[11px] uppercase font-semibold">Total Produk</span>
          <span class="font-bold text-amber-400 text-xs" id="db-stat-items">- Item</span>
        </div>
        <div class="p-2.5 bg-slate-900/60 rounded-lg border border-slate-800/80">
          <span class="text-slate-400 block text-[11px] uppercase font-semibold">Relasi Kontak</span>
          <span class="font-bold text-purple-400 text-xs" id="db-stat-relations">- Pelanggan &amp; Supp</span>
        </div>
      </div>

      <!-- PILIHAN 3 AKSI UTAMA PENGELOLA DATABASE -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        <!-- OPSI 1: EKSPOR / BACKUP -->
        <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col justify-between space-y-3 transition">
          <div>
            <div class="flex items-center gap-2 text-emerald-400 font-bold text-sm mb-1.5">
              <svg class="tr-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              <span>1. Ekspor Database</span>
            </div>
            <p class="text-slate-400 text-xs leading-relaxed">
              Unduh salinan database utuh ke komputer atau Flashdisk agar siap dipindahkan ke perangkat lain.
            </p>
          </div>
          <button type="button" onclick="eksporDatabaseSQLite()" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer">
            <svg class="tr-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            <span>Ekspor (.sqlite)</span>
          </button>
        </div>

        <!-- OPSI 2: IMPOR / RESTORE DARI LAPTOP LAIN -->
        <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col justify-between space-y-3 transition">
          <div>
            <div class="flex items-center gap-2 text-sky-400 font-bold text-sm mb-1.5">
              <svg class="tr-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              <span>2. Pulihkan / Restore</span>
            </div>
            <p class="text-slate-400 text-xs leading-relaxed">
              Pilih berkas cadangan (<code class="font-mono text-sky-300">.sqlite</code> / <code class="font-mono text-sky-300">.db</code>) dari perangkat lama atau Flashdisk.
            </p>
          </div>
          <div>
            <input type="file" id="inp-restore-sqlite" accept="*/*" class="hidden" onchange="prosesRestoreDatabaseFile(this)">
            <button type="button" onclick="document.getElementById('inp-restore-sqlite').click()" class="w-full bg-sky-600 hover:bg-sky-500 text-white font-semibold py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer">
              <svg class="tr-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              <span>Pilih Berkas Backup</span>
            </button>
          </div>
        </div>

        <!-- OPSI 3: BUAT DATABASE BARU -->
        <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col justify-between space-y-3 transition">
          <div>
            <div class="flex items-center gap-2 text-amber-400 font-bold text-sm mb-1.5">
              <svg class="tr-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
              <span>3. Database Baru</span>
            </div>
            <p class="text-slate-400 text-xs leading-relaxed">
              Buat pembukuan toko baru atau reset bersih. Database saat ini akan otomatis diarsipkan dahulu.
            </p>
          </div>
          <button type="button" onclick="bukaFormDatabaseBaru()" class="w-full bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 font-semibold py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer">
            <svg class="tr-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
            <span>Buat Database Baru</span>
          </button>
        </div>

      </div>

      <!-- FOOTER INFO -->
      <div class="border-t border-slate-800 pt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>Seluruh data tersimpan 100% di perangkat Anda tanpa ketergantungan internet.</span>
        <button type="button" onclick="tutupModalPengelolaDatabase()" class="bg-slate-800 hover:bg-slate-700 text-slate-300 px-3.5 py-2 rounded-lg border border-slate-700 font-semibold cursor-pointer">
          Tutup
        </button>
      </div>

    </div>
  </div>

  <!-- ======================================================== -->
  <!-- MODAL: QR CODE PAIRING SERVER KASIR (UNTUK DISCAN HP SALES) -->
  <!-- ======================================================== -->
  <div id="modal-pairing-kasir" role="dialog" aria-modal="true" class="fixed inset-0 z-50 bg-black/80 hidden items-center justify-center p-4">
    <div class="bg-slate-900 border border-sky-500/50 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 text-center">
      <!-- HEADER -->
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <div class="flex items-center gap-2.5 text-left">
          <div class="w-10 h-10 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center text-xl font-bold border border-sky-500/30">
            📶
          </div>
          <div>
            <h3 class="text-base font-bold text-white flex items-center gap-1.5">
              QR Code Pairing Kasir
              <span class="bg-emerald-500/20 text-emerald-300 text-[10px] px-2 py-0.5 rounded-full font-bold">Offline</span>
            </h3>
            <p class="text-[11px] text-slate-400">Wi-Fi Direct / Hotspot Lokal Toko Rina 2</p>
          </div>
        </div>
        <button type="button" onclick="tutupModalPairingKasir()" class="text-slate-400 hover:text-white font-bold p-1 text-lg rounded-lg hover:bg-slate-800 cursor-pointer">
          ✕
        </button>
      </div>

      <!-- KONTEN QR CODE -->
      <div class="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex flex-col items-center justify-center space-y-3">
        <div id="qr-kasir-container" class="p-3 bg-white rounded-2xl shadow-xl flex items-center justify-center min-w-[220px] min-h-[220px]">
          <div class="text-xs text-slate-500">Menghasilkan QR Code Offline...</div>
        </div>
        <div class="space-y-1">
          <span class="text-[11px] text-slate-400 block">Alamat IP Server Kasir:</span>
          <span id="qr-kasir-ip-txt" class="font-mono font-black text-sky-400 text-sm bg-slate-900 px-3 py-1 rounded-lg border border-slate-700 inline-block">192.168.18.25:5001</span>
          <div id="qr-kasir-ip-pills" class="flex flex-wrap items-center justify-center gap-1 pt-1"></div>
        </div>
        <span class="inline-flex items-center gap-1.5 text-emerald-400 text-[11px] font-bold">
          <span class="w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true"></span>
          WebSocket Server Siap Menerima Sambungan
        </span>
      </div>

      <!-- PETUNJUK PAIRING -->
      <div class="bg-slate-950 p-3 rounded-xl border border-slate-800/80 text-left text-xs text-slate-300 space-y-1.5">
        <p class="font-bold text-sky-300 flex items-center gap-1.5">
          <span>💡</span> Cara Menghubungkan HP Pencatat:
        </p>
        <ol class="list-decimal list-inside text-[11px] text-slate-400 space-y-1">
          <li>Pastikan HP Pencatat terhubung ke <b>Wi-Fi / Hotspot yang sama</b> dengan laptop ini.</li>
          <li>Login di HP sebagai <b>Pencatat / Salesman</b>.</li>
          <li>Klik menu <b>"Hubungkan ke Kasir (Scan QR Code)"</b>.</li>
          <li>Arahkan kamera ke QR Code di atas ➔ Otomatis Terhubung 100% Offline!</li>
        </ol>
      </div>

      <!-- FOOTER -->
      <div class="pt-2 flex items-center justify-end">
        <button type="button" onclick="tutupModalPairingKasir()" class="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-2 rounded-xl border border-slate-700 text-xs cursor-pointer transition">
          Tutup Dialog (ESC)
        </button>
      </div>
    </div>
  </div>

  <!-- ======================================================== -->
  <!-- MODAL: KONEKSI SCAN QR PADA HP PENCATAT (SALESMAN)      -->
  <!-- ======================================================== -->
  <div id="modal-koneksi-qr-pencatat" role="dialog" aria-modal="true" class="fixed inset-0 z-50 bg-black/85 hidden items-center justify-center p-4">
    <div class="bg-slate-900 border border-sky-500/50 rounded-3xl max-w-md w-full p-5 shadow-2xl space-y-3.5 my-auto">
      <!-- HEADER -->
      <div class="flex items-center justify-between border-b border-slate-800 pb-2.5">
        <div class="flex items-center gap-2">
          <div class="w-9 h-9 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center text-lg font-bold border border-sky-500/30">
            📷
          </div>
          <div>
            <h3 class="text-sm font-bold text-white flex items-center gap-1.5">
              Hubungkan ke Kasir (QR Code)
              <span class="bg-sky-500/20 text-sky-300 text-[10px] px-1.5 py-0.5 rounded font-bold">P2P</span>
            </h3>
            <p class="text-[10px] text-slate-400">Sinkronisasi Offline Wi-Fi Direct Toko</p>
          </div>
        </div>
        <button type="button" onclick="tutupModalKoneksiQRPencatat()" class="text-slate-400 hover:text-white font-bold p-1 text-lg rounded-lg hover:bg-slate-800 cursor-pointer">
          ✕
        </button>
      </div>

      <!-- STATUS BANNER -->
      <div id="pencatat-modal-status-box" class="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
        <div class="flex items-center gap-2">
          <span id="pencatat-modal-dot" class="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
          <span id="pencatat-modal-status-txt" class="font-bold text-slate-300 text-[11px]">Belum Terhubung</span>
        </div>
        <span id="pencatat-modal-target-ip" class="font-mono text-slate-400 text-[11px]">192.168.18.25:5001</span>
      </div>

      <!-- TABS METODE: KAMERA vs PILIH FOTO vs INPUT MANUAL -->
      <div class="grid grid-cols-3 bg-slate-950 p-1 rounded-xl border border-slate-800 text-[11px] font-bold">
        <button type="button" onclick="switchKoneksiTab('camera')" id="ktab-btn-camera" class="py-1.5 rounded-lg bg-sky-600 text-white shadow text-center cursor-pointer transition">
          📹 Kamera
        </button>
        <button type="button" onclick="switchKoneksiTab('photo')" id="ktab-btn-photo" class="py-1.5 rounded-lg text-slate-400 hover:text-white text-center cursor-pointer transition">
          🖼️ Foto QR
        </button>
        <button type="button" onclick="switchKoneksiTab('manual')" id="ktab-btn-manual" class="py-1.5 rounded-lg text-slate-400 hover:text-white text-center cursor-pointer transition">
          ⚙️ IP Cepat
        </button>
      </div>

      <!-- 1. TAB KAMERA SCANNER -->
      <div id="koneksi-panel-camera" class="space-y-2.5">
        <div class="relative bg-black rounded-2xl overflow-hidden aspect-video border border-slate-800 flex items-center justify-center shadow-inner">
          <video id="pencatat-qr-video" autoplay muted playsinline class="w-full h-full object-cover hidden"></video>
          <!-- Frame Bidik Scanner (hanya tampil saat kamera aktif) -->
          <div id="scanner-frame-overlay" class="hidden absolute inset-0 flex items-center justify-center p-6 pointer-events-none z-20">
            <div class="w-40 h-40 border-2 border-dashed border-sky-400 rounded-2xl flex items-center justify-center bg-sky-500/10">
              <span class="text-[10px] text-sky-200 font-bold bg-slate-950/80 px-2 py-0.5 rounded shadow">Arahkan ke QR</span>
            </div>
          </div>
          <!-- Placeholder saat kamera belum menyala -->
          <div id="camera-placeholder" class="text-center p-4 space-y-2 z-10">
            <span class="text-3xl block">📷</span>
            <p class="text-xs text-slate-300 font-bold">Ketuk tombol di bawah untuk menyalakan kamera</p>
            <button type="button" onclick="mulaiKameraScannerPencatat()" class="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow cursor-pointer transition">
              📷 Aktifkan Kamera Scanner
            </button>
          </div>
        </div>

        <div class="flex items-center justify-between text-[11px] text-slate-400 px-1">
          <span id="pencatat-camera-log">Siap memindai QR Code Kasir...</span>
          <button type="button" onclick="stopKameraScannerPencatat()" id="btn-stop-kamera" class="hidden text-rose-400 hover:underline cursor-pointer">
            Matikan Kamera
          </button>
        </div>
      </div>

      <!-- 2. TAB PILIH FOTO DARI GALERI -->
      <div id="koneksi-panel-photo" class="hidden space-y-3 bg-slate-950 p-4 rounded-2xl border border-slate-800 text-center">
        <span class="text-3xl block">🖼️</span>
        <div>
          <h4 class="text-xs font-bold text-white">Unggah / Ambil Foto QR Code</h4>
          <p class="text-[10px] text-slate-400 mt-0.5">Pilih foto tangkapan layar atau foto QR Code tablet kasir.</p>
        </div>
        <input type="file" id="inp-foto-qr-pencatat" accept="image/*" class="hidden" onchange="prosesScanFotoQrPencatat(this)">
        <button type="button" onclick="document.getElementById('inp-foto-qr-pencatat').click()" class="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs py-2 px-4 rounded-xl shadow cursor-pointer transition inline-flex items-center gap-1.5">
          <span>📁</span> Pilih Berkas Gambar QR
        </button>
        <p id="foto-qr-status" class="text-[10px] text-slate-400 italic"></p>
      </div>

      <!-- 3. TAB INPUT CEPAT IP -->
      <div id="koneksi-panel-manual" class="hidden space-y-3 bg-slate-950 p-4 rounded-2xl border border-slate-800 text-xs">
        <div>
          <label class="text-[11px] text-slate-400 font-bold block mb-1">Sambung Cepat ke IP Terdeteksi:</label>
          <button type="button" onclick="sambungCepatKeIpTerdeteksi()" id="btn-auto-detect-connect" class="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold py-2 px-3 rounded-xl shadow flex items-center justify-center gap-2 cursor-pointer transition">
            <span>⚡</span> Sambungkan ke <span id="txt-detected-ip" class="font-mono">192.168.18.25:5001</span>
          </button>
        </div>

        <div class="pt-2 border-t border-slate-800 space-y-2">
          <label class="text-[11px] text-slate-400 font-bold block">Atau Masukkan IP Manual:</label>
          <div class="flex gap-2">
            <input type="text" id="inp-manual-ip" placeholder="Contoh: 192.168.18.25" class="flex-1 bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-mono text-xs focus:border-sky-500 focus:outline-none">
            <input type="number" id="inp-manual-port" value="5001" placeholder="5001" class="w-20 bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-mono text-xs focus:border-sky-500 focus:outline-none">
          </div>
          <button type="button" onclick="simpanDanSambungkanManualIp()" class="w-full bg-slate-800 hover:bg-slate-700 text-sky-400 font-bold py-2 rounded-xl border border-slate-700 cursor-pointer transition">
            Simpan &amp; Hubungkan
          </button>
          <button type="button" onclick="handlePairingPayload(JSON.stringify({ip:'127.0.0.1',port:5001}))" class="w-full bg-slate-900 hover:bg-slate-800 text-emerald-400 font-bold py-1.5 rounded-xl border border-emerald-500/30 text-[11px] cursor-pointer transition">
            🏠 Gunakan Database Tablet Ini Sendiri (127.0.0.1)
          </button>
        </div>
      </div>

      <!-- FOOTER -->
      <div class="pt-1 flex items-center justify-between text-[10px] text-slate-500 border-t border-slate-800">
        <span>Offline P2P Wi-Fi Socket</span>
        <button type="button" onclick="tutupModalKoneksiQRPencatat()" class="text-slate-400 hover:text-white font-bold cursor-pointer">
          Tutup
        </button>
      </div>
    </div>
  </div>
  `;
}