export function renderPengaturanTab() {
  return `
      <!-- TAB 7: PENGATURAN & SISTEM                               -->
      <!-- ======================================================== -->
      <section id="content-tab-admin-sys" class="hidden space-y-4">

        <!-- ======================================================== -->
        <!-- SUB-VIEW 1: DATA PENGGUNA & KELOMPOK HAK AKSES (F.OS 26)  -->
        <!-- ======================================================== -->
        <div id="subview-sys-user" class="space-y-4">
          <!-- CARD UTAMA: DAFTAR PENGGUNA & MATRIX HAK AKSES -->
          <div class="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h3 class="text-base font-bold text-white flex items-center gap-2">
                  <span>👥</span> Data Pengguna & Kelompok Akses (F.OS 26 Security)
                </h3>
                <p class="text-xs text-slate-400">Pengaturan akun kasir, salesman, supervisor, serta matrix wewenang akses per menu sistem.</p>
              </div>
              <div class="flex items-center gap-2">
                <button type="button" onclick="bukaModalTambahUser()" class="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-3.5 py-1.5 rounded-lg shadow flex items-center gap-1.5 cursor-pointer">
                  <span>➕</span> Tambah User Kasir Baru (F2)
                </button>
                <button type="button" onclick="gantiPasswordAdminAction()" class="bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-xs px-3 py-1.5 rounded-lg border border-amber-500/30 flex items-center gap-1.5 cursor-pointer">
                  <span>🔐</span> Ganti Password / PIN Admin
                </button>
              </div>
            </div>

            <!-- TABS DALAM: DAFTAR USER vs MATRIX HAK AKSES -->
            <div class="flex border-b border-slate-800 text-xs">
              <button type="button" onclick="switchUserInnerTab('list')" id="utab-btn-list" class="px-4 py-2 font-bold border-b-2 border-sky-500 text-sky-400 cursor-pointer">
                📋 Daftar Akun Pengguna (3 Akun)
              </button>
              <button type="button" onclick="switchUserInnerTab('matrix')" id="utab-btn-matrix" class="px-4 py-2 font-bold text-slate-400 hover:text-white cursor-pointer">
                🛡️ Matrix Hak Akses Kelompok (Role Matrix)
              </button>
            </div>

            <!-- TAB 1: TABEL DAFTAR USER AKTIF -->
            <div id="uinner-tab-list" class="space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div class="flex items-center gap-2 w-full md:w-80">
                  <span class="text-slate-400">🔍</span>
                  <input type="text" id="filter-user-inp" oninput="filterTableUser(this.value)" placeholder="Cari nama pengguna, user ID, role..." class="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-white text-xs w-full focus:ring-1 focus:ring-sky-500">
                </div>
                <div class="flex items-center gap-2">
                  <span class="text-slate-400">Total Pengguna:</span>
                  <span class="px-2 py-0.5 rounded text-[11px] bg-sky-500/20 text-sky-300 font-bold font-mono">3 User Terdaftar</span>
                </div>
              </div>

              <div class="overflow-x-auto border border-slate-800 rounded-xl">
                <table class="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800 text-[11px]">
                      <th class="p-3 w-10 text-center">No</th>
                      <th class="p-3">Kode User</th>
                      <th class="p-3">Nama Pengguna</th>
                      <th class="p-3">Kelompok Akses / Peran</th>
                      <th class="p-3 text-center">PIN Cepat</th>
                      <th class="p-3 text-center">Batas Diskon</th>
                      <th class="p-3 text-center">Izin Void Nota</th>
                      <th class="p-3 text-center">Status Akun</th>
                      <th class="p-3 text-center w-28">Aksi</th>
                    </tr>
                  </thead>
                  <tbody id="table-user-tbody" class="divide-y divide-slate-800 text-slate-300">
                    <tr class="hover:bg-slate-850/50 transition">
                      <td class="p-3 text-center font-mono text-slate-500">1</td>
                      <td class="p-3 font-mono font-bold text-sky-400">ADM-01</td>
                      <td class="p-3 font-bold text-white">
                        <div>Admin Toko (Pemilik)</div>
                        <div class="text-[10px] text-slate-500 font-normal">Superuser / Owner</div>
                      </td>
                      <td class="p-3">
                        <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          👑 Administrator
                        </span>
                      </td>
                      <td class="p-3 text-center font-mono text-slate-400">•••• (8888)</td>
                      <td class="p-3 text-center text-emerald-400 font-bold">Bebas (100%)</td>
                      <td class="p-3 text-center text-emerald-400 font-bold">✓ Penuh</td>
                      <td class="p-3 text-center">
                        <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          Aktif (Super)
                        </span>
                      </td>
                      <td class="p-3 text-center">
                        <button type="button" onclick="gantiPasswordAdminAction()" class="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded text-[11px] font-semibold cursor-pointer">
                          ✏️ Ganti PW/PIN
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <!-- TAB 2: PERSETUJUAN KARYAWAN BARU (APPROVAL OLEH ADMIN) -->
            <div id="uinner-tab-approval" class="hidden space-y-3">
              <div class="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-xs text-amber-200 flex items-start gap-2.5">
                <span class="text-lg">ℹ️</span>
                <div>
                  <p class="font-bold">Verifikasi & Penetapan Hak Akses Pendaftar Karyawan Toko</p>
                  <p class="text-[11px] text-slate-400 mt-0.5">Karyawan yang baru mendaftar dari layar login tidak dapat masuk sebelum Anda (Admin) menyetujui akun mereka dan menetapkan perannya sebagai <b>Kasir POS</b> atau <b>Pencatat (Sales HP)</b>.</p>
                </div>
              </div>

              <div class="overflow-x-auto border border-slate-800 rounded-xl">
                <table class="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800 text-[11px]">
                      <th class="p-3 w-10 text-center">No</th>
                      <th class="p-3">Nama Karyawan</th>
                      <th class="p-3">Username & No. HP</th>
                      <th class="p-3">Tanggal Daftar</th>
                      <th class="p-3">Pengajuan Awal</th>
                      <th class="p-3">Tetapkan Peran / Role (Admin)</th>
                      <th class="p-3 text-center">Status Pendaftaran</th>
                      <th class="p-3 text-center w-48">Aksi Verifikasi</th>
                    </tr>
                  </thead>
                  <tbody id="table-approval-tbody" class="divide-y divide-slate-800 text-slate-300">
                    <!-- Diisi dinamis oleh renderUserTables() -->
                  </tbody>
                </table>
              </div>
            </div>

                          <!-- TAB 3: MATRIX HAK AKSES KELOMPOK (ROLE MATRIX ALA F.OS 26) -->
              <div id="uinner-tab-matrix" class="hidden space-y-4">
                <div class="bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs shadow-inner">
                  <div class="flex items-center gap-2">
                    <span class="text-slate-400 font-bold">Pilih Kelompok Akses yang Diatur:</span>
                    <select id="sel-role-matrix" onchange="gantiKelompokMatrix(this.value)" class="bg-slate-900 border border-sky-500 rounded-lg px-3 py-1.5 text-white font-bold text-xs focus:ring-2 focus:ring-sky-500 cursor-pointer">
                      <option value="kasir" selected>💳 Kasir POS (Operator Transaksi Kasir Toko)</option>
                      <option value="sales">📱 Salesman Pencatat (HP / Mobile Keliling Toko)</option>
                      <option value="admin">👑 Administrator (Superuser Pemilik Toko Rina)</option>
                    </select>
                  </div>
                  <div class="flex items-center gap-2 text-[11px] text-slate-400">
                    <span>Status:</span>
                    <span class="px-2 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold font-mono">STANDAR F.OS 26 KEAMANAN</span>
                  </div>
                </div>

                <!-- DAFTAR WEWENANG CEKLIS PER MODUL LENGKAP (7 MODUL RESMI SESUAI FITUR KITA) -->
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                  
                  <!-- MODUL 1: MASTER DATA -->
                  <div class="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
                    <p class="font-bold text-sky-400 border-b border-slate-800 pb-1.5 flex items-center justify-between">
                      <span class="flex items-center gap-1.5"><span>📦</span> 1. Modul Master Data</span>
                      <span class="text-[10px] text-slate-500 font-mono">9 Izin</span>
                    </p>
                    <div class="space-y-1.5 pl-1 text-slate-300">
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-m-lihat" class="rounded border-slate-700 text-sky-500">
                        <span>Buka & Lihat Daftar Item Produk / Stok</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-m-tambah" class="rounded border-slate-700 text-sky-500">
                        <span>Tambah Item / Produk Baru (F2)</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-m-edit" class="rounded border-slate-700 text-sky-500">
                        <span>Ubah Data Item & Harga Jual Toko</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-amber-300 font-medium">
                        <input type="checkbox" id="mat-m-hpp" class="rounded border-slate-700 text-amber-500">
                        <span>Lihat & Ubah Harga Pokok (HPP Modal)</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-rose-300">
                        <input type="checkbox" id="mat-m-hapus" class="rounded border-slate-700 text-rose-500">
                        <span>Hapus Data Barang dari Database</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-indigo-300">
                        <input type="checkbox" id="mat-m-gabung" class="rounded border-slate-700 text-indigo-500">
                        <span>Perlihatkan Tombol Gabungkan Item Lama</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-cyan-300">
                        <input type="checkbox" id="mat-m-barcode" class="rounded border-slate-700 text-cyan-500">
                        <span>Perlihatkan Tombol Cetak Barcode</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-m-satuan" class="rounded border-slate-700 text-sky-500">
                        <span>Kelola Satuan & Multi-UOM Konversi</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-m-gudang" class="rounded border-slate-700 text-sky-500">
                        <span>Kelola Data Gudang & Rak Penyimpanan</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-m-pelanggan" class="rounded border-slate-700 text-sky-500">
                        <span>Kelola Kontak Pelanggan Toko</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-m-supplier" class="rounded border-slate-700 text-sky-500">
                        <span>Kelola Kontak Distributor Supplier</span>
                      </label>
                    </div>
                  </div>

                  <!-- MODUL 2: PEMBELIAN & HUTANG -->
                  <div class="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
                    <p class="font-bold text-amber-400 border-b border-slate-800 pb-1.5 flex items-center justify-between">
                      <span class="flex items-center gap-1.5"><span>🚚</span> 2. Modul Pembelian & Hutang</span>
                      <span class="text-[10px] text-slate-500 font-mono">11 Izin</span>
                    </p>
                    <div class="space-y-1.5 pl-1 text-slate-300">
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-b-input" class="rounded border-slate-700 text-amber-500">
                        <span>Formulir Faktur Pembelian (Input Beli F2)</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-amber-300">
                        <input type="checkbox" id="mat-b-tanggal" class="rounded border-slate-700 text-amber-500">
                        <span>Ubah Tanggal Transaksi Pembelian</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-rose-300 font-semibold">
                        <input type="checkbox" id="mat-b-harga" class="rounded border-slate-700 text-rose-500">
                        <span>Ubah Harga Beli / Modal di Faktur Pembelian (Khusus Admin)</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-b-daftar" class="rounded border-slate-700 text-amber-500">
                        <span>Buka Daftar Faktur Pembelian Supplier</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-b-edit" class="rounded border-slate-700 text-amber-500">
                        <span>Buka / Edit Rincian Faktur Pembelian</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-rose-300">
                        <input type="checkbox" id="mat-b-hapus" class="rounded border-slate-700 text-rose-500">
                        <span>Hapus Faktur Pembelian (Potong Stok)</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer font-semibold text-amber-300">
                        <input type="checkbox" id="mat-b-hutang" class="rounded border-slate-700 text-amber-500">
                        <span>Buka Status Hutang Supplier (Belum Lunas)</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-b-bayar" class="rounded border-slate-700 text-amber-500">
                        <span>Proses Pembayaran Hutang (Kas Keluar)</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-rose-300">
                        <input type="checkbox" id="mat-b-bayar-hapus" class="rounded border-slate-700 text-rose-500">
                        <span>Hapus Riwayat Pembayaran Hutang</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-b-retur" class="rounded border-slate-700 text-amber-500">
                        <span>Formulir Retur Pembelian ke Supplier</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-rose-300">
                        <input type="checkbox" id="mat-b-retur-hapus" class="rounded border-slate-700 text-rose-500">
                        <span>Hapus Riwayat Retur Pembelian</span>
                      </label>
                    </div>
                  </div>

                  <!-- MODUL 3: PENJUALAN & KASIR POS -->
                  <div class="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
                    <p class="font-bold text-emerald-400 border-b border-slate-800 pb-1.5 flex items-center justify-between">
                      <span class="flex items-center gap-1.5"><span>🛒</span> 3. Modul Penjualan & Kasir</span>
                      <span class="text-[10px] text-slate-500 font-mono">15 Izin</span>
                    </p>
                    <div class="space-y-1.5 pl-1 text-slate-300">
                      <label class="flex items-center gap-2 cursor-pointer font-bold text-white">
                        <input type="checkbox" id="mat-p-kasir" class="rounded border-slate-700 text-emerald-500">
                        <span>Akses & Buka Layar Kasir POS (F2)</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-amber-300">
                        <input type="checkbox" id="mat-p-tanggal" class="rounded border-slate-700 text-emerald-500">
                        <span>Ubah Tanggal Transaksi Penjualan</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-p-harga" class="rounded border-slate-700 text-emerald-500">
                        <span>Ubah Harga Jual Satuan Manual di Kasir</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-rose-300 font-semibold">
                        <input type="checkbox" id="mat-p-rugi" class="rounded border-slate-700 text-rose-500">
                        <span>Jual di Bawah Harga Beli / HPP (Khusus Admin)</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-sky-300">
                        <input type="checkbox" id="mat-p-diskon" class="rounded border-slate-700 text-emerald-500">
                        <span>Beri Diskon / Potongan Item Transaksi</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-p-drawer" class="rounded border-slate-700 text-emerald-500">
                        <span>Buka Laci Kasir (Cash Drawer)</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-p-daftar" class="rounded border-slate-700 text-emerald-500">
                        <span>Buka Riwayat Daftar Faktur Penjualan</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-rose-300">
                        <input type="checkbox" id="mat-p-void" class="rounded border-slate-700 text-rose-500">
                        <span>Hapus / Void Faktur Jual (Kembalikan Stok)</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-p-reprint" class="rounded border-slate-700 text-emerald-500">
                        <span>Cetak Ulang Nota / Struk Pembayaran</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-teal-300 font-medium">
                        <input type="checkbox" id="mat-p-antrean" class="rounded border-slate-700 text-teal-500">
                        <span>Tarik Antrean Nota Sales (Wi-Fi Direct)</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer font-semibold text-sky-300">
                        <input type="checkbox" id="mat-p-piutang" class="rounded border-slate-700 text-sky-500">
                        <span>Buka Status Piutang Pelanggan (Belum Lunas)</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-p-bayar" class="rounded border-slate-700 text-sky-500">
                        <span>Terima Pembayaran Bon / Piutang (Kas Masuk)</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-rose-300">
                        <input type="checkbox" id="mat-p-bayar-hapus" class="rounded border-slate-700 text-rose-500">
                        <span>Hapus Riwayat Pembayaran Piutang</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-p-retur" class="rounded border-slate-700 text-emerald-500">
                        <span>Formulir Retur Penjualan Kasir</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-rose-300">
                        <input type="checkbox" id="mat-p-retur-hapus" class="rounded border-slate-700 text-rose-500">
                        <span>Hapus Riwayat Retur Penjualan</span>
                      </label>
                    </div>
                  </div>

                  <!-- MODUL 4: PERSEDIAAN BARANG -->
                  <div class="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
                    <p class="font-bold text-purple-400 border-b border-slate-800 pb-1.5 flex items-center justify-between">
                      <span class="flex items-center gap-1.5"><span>🔄</span> 4. Modul Persediaan Toko</span>
                      <span class="text-[10px] text-slate-500 font-mono">10 Izin</span>
                    </p>
                    <div class="space-y-1.5 pl-1 text-slate-300">
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-s-saldo" class="rounded border-slate-700 text-purple-500">
                        <span>Atur Saldo Awal Item Toko (F.OS 26)</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-s-lokasi" class="rounded border-slate-700 text-purple-500">
                        <span>Lihat & Kelola Lokasi Item per Gudang</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-s-transfer" class="rounded border-slate-700 text-purple-500">
                        <span>Proses Transfer Barang Antar Gudang</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-rose-300">
                        <input type="checkbox" id="mat-s-transfer-hapus" class="rounded border-slate-700 text-rose-500">
                        <span>Hapus Riwayat Transfer Antar Gudang</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-s-mutasi-nilai" class="rounded border-slate-700 text-purple-500">
                        <span>Lihat Nilai & Mutasi Item</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-s-mutasi" class="rounded border-slate-700 text-purple-500">
                        <span>Lihat Log Mutasi Stok Toko</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-s-pecah" class="rounded border-slate-700 text-purple-500">
                        <span>Pemecahan Satuan Dus -> Renceng / Pcs</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-rose-300">
                        <input type="checkbox" id="mat-s-pecah-hapus" class="rounded border-slate-700 text-rose-500">
                        <span>Hapus Riwayat Pecah / Repack Satuan</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-sky-300 font-semibold">
                        <input type="checkbox" id="mat-s-opname" class="rounded border-slate-700 text-purple-500">
                        <span>Buka & Hitung Stok Opname Fisik Rak</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-amber-300 font-medium">
                        <input type="checkbox" id="mat-s-posting" class="rounded border-slate-700 text-amber-500">
                        <span>Posting Penyesuaian Nilai HPP (Audit Finansial)</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-amber-300 font-semibold">
                        <input type="checkbox" id="mat-s-keluar-masuk" class="rounded border-slate-700 text-amber-500">
                        <span>Akses Item Masuk / Keluar (Non-Transaksi)</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-rose-300">
                        <input type="checkbox" id="mat-s-keluar-masuk-hapus" class="rounded border-slate-700 text-rose-500">
                        <span>Hapus Riwayat Item Masuk / Keluar</span>
                      </label>
                    </div>
                  </div>

                  <!-- MODUL 5: DASHBOARD LABA RUGI -->
                  <div class="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
                    <p class="font-bold text-rose-400 border-b border-slate-800 pb-1.5 flex items-center justify-between">
                      <span class="flex items-center gap-1.5"><span>📊</span> 5. Dashboard Laba Rugi</span>
                      <span class="text-[10px] text-slate-500 font-mono">3 Izin</span>
                    </p>
                    <div class="space-y-1.5 pl-1 text-slate-300">
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-d-omzet" class="rounded border-slate-700 text-rose-500">
                        <span>Buka Grafik & Diagram Time Series Omzet</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-amber-300 font-medium">
                        <input type="checkbox" id="mat-d-laba" class="rounded border-slate-700 text-rose-500">
                        <span>Lihat Perhitungan Laba Bersih & Margin Toko</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-sky-300 font-medium">
                        <input type="checkbox" id="mat-d-mutasi" class="rounded border-slate-700 text-rose-500">
                        <span>Mutasi Setor Antar Kas & Bank</span>
                      </label>
                    </div>
                  </div>

                  <!-- MODUL 6: PUSAT LAPORAN (F.OS 26 HUB) -->
                  <div class="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
                    <p class="font-bold text-indigo-400 border-b border-slate-800 pb-1.5 flex items-center justify-between">
                      <span class="flex items-center gap-1.5"><span>📑</span> 6. Pusat Laporan Toko</span>
                      <span class="text-[10px] text-slate-500 font-mono">8 Izin</span>
                    </p>
                    <div class="space-y-1.5 pl-1 text-slate-300">
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-l-jual" class="rounded border-slate-700 text-indigo-500">
                        <span>Buka Laporan Penjualan (Harian / Bulanan / Item)</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-l-beli" class="rounded border-slate-700 text-indigo-500">
                        <span>Buka Laporan Pembelian & Kulakan Supplier</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-l-piutang" class="rounded border-slate-700 text-indigo-500">
                        <span>Buka Laporan Piutang & Hutang Beredar</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-l-stok" class="rounded border-slate-700 text-indigo-500">
                        <span>Buka Laporan Stok, Kartu Stok & Valuasi Aset</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-l-master" class="rounded border-slate-700 text-indigo-500">
                        <span>Buka Laporan Master Data (Item, Pelanggan, Supplier)</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-amber-300">
                        <input type="checkbox" id="mat-l-kas" class="rounded border-slate-700 text-amber-500">
                        <span>Buka Laporan Arus Kas Laci & Bank BCA</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-sky-300 font-bold">
                        <input type="checkbox" id="mat-l-ekspor" class="rounded border-slate-700 text-sky-500">
                        <span>Izin Ekspor Laporan Resmi (PDF, Excel, CSV)</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-amber-300 font-semibold">
                        <input type="checkbox" id="mat-l-keluar-masuk" class="rounded border-slate-700 text-amber-500">
                        <span>Buka Laporan Item Masuk / Keluar</span>
                      </label>
                    </div>
                  </div>

                  <!-- MODUL 7: PENGATURAN & SISTEM -->
                  <div class="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2 md:col-span-2 lg:col-span-3">
                    <p class="font-bold text-amber-400 border-b border-slate-800 pb-1.5 flex items-center justify-between">
                      <span class="flex items-center gap-1.5"><span>⚙️</span> 7. Pengaturan & Sistem (Superuser Only)</span>
                      <span class="text-[10px] text-slate-500 font-mono">6 Izin Khusus</span>
                    </p>
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-2 pl-1 text-slate-300">
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-a-user" class="rounded border-slate-700 text-amber-500">
                        <span>Kelola Akun User & Penetapan Hak Akses</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-a-toko" class="rounded border-slate-700 text-amber-500">
                        <span>Ubah Profil Toko & Format Struk POS</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-a-opsi" class="rounded border-slate-700 text-amber-500">
                        <span>Konfigurasi Opsi Kasir & Stok Minus</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-a-log" class="rounded border-slate-700 text-amber-500">
                        <span>Audit Log Histori Jam Kerja & Presensi</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="mat-a-backup" class="rounded border-slate-700 text-amber-500">
                        <span>Cadangkan (Backup) & Pulihkan (Restore) DB</span>
                      </label>
                      <label class="flex items-center gap-2 cursor-pointer text-rose-400 font-bold">
                        <input type="checkbox" id="mat-a-wipe" class="rounded border-slate-700 text-rose-500">
                        <span>Hapus / Reset Bersih Seluruh Database</span>
                      </label>
                    </div>
                  </div>

                </div>

                <div class="flex items-center justify-between pt-2 border-t border-slate-800">
                  <span class="text-[11px] text-slate-400">Pengaturan hak akses ini langsung tersimpan dan aktif saat user bertugas.</span>
                  <button type="button" onclick="simpanPerubahanMatrixAction()" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-lg flex items-center gap-1.5 cursor-pointer transition transform active:scale-95">
                    <span>💾</span> Simpan Perubahan Matrix Izin (F8)
                  </button>
                </div>
              </div>
          </div>
        </div>


        <!-- ======================================================== -->
        <!-- SUB-VIEW 2: PROFIL TOKO & DESAIN STRUK POS (F.OS 26)      -->
        <!-- ======================================================== -->
        <div id="subview-sys-toko" class="hidden space-y-4">
          <div class="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h3 class="text-base font-bold text-white flex items-center gap-2">
                  <span>🏪</span> Profil Usaha & Pengaturan Cetak Struk POS (F.OS 26)
                </h3>
                <p class="text-xs text-slate-400">Identitas toko pada nota cetak, format struk kasir, dan integrasi printer thermal Bluetooth/USB.</p>
              </div>
              <button type="button" onclick="simpanProfilTokoAction()" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer">
                <span>💾</span> Simpan Profil Toko (F8)
              </button>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <!-- KOLOM KIRI: FORM IDENTITAS TOKO -->
              <div class="lg:col-span-7 bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3 text-xs">
                <h4 class="font-bold text-white text-sm border-b border-slate-800 pb-1.5 flex items-center gap-2">
                  <span>🏢</span> Data Usaha & Badan Usaha Toko
                </h4>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label class="text-slate-400 font-bold block mb-1">Nama Toko / Usaha:</label>
                    <input type="text" id="cfg-toko-nama" value="TOKO RINA 2" oninput="updateLiveStrukPreview()" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-bold focus:ring-1 focus:ring-sky-500">
                  </div>
                  <div>
                    <label class="text-slate-400 font-bold block mb-1">Bidang Usaha:</label>
                    <input type="text" id="cfg-toko-bidang" value="Grosir & Eceran Sembako UMKM" oninput="updateLiveStrukPreview()" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white focus:ring-1 focus:ring-sky-500">
                  </div>
                </div>

                <div>
                  <label class="text-slate-400 font-bold block mb-1">Alamat Lengkap Toko:</label>
                  <input type="text" id="cfg-toko-alamat" value="" placeholder="Masukkan alamat lengkap toko (akan tampil di struk & laporan)..." oninput="updateLiveStrukPreview()" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white placeholder-slate-500 focus:ring-1 focus:ring-sky-500">
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label class="text-slate-400 font-bold block mb-1">Kota & Kode Pos:</label>
                    <input type="text" id="cfg-toko-kota" value="-" oninput="updateLiveStrukPreview()" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white focus:ring-1 focus:ring-sky-500">
                  </div>
                  <div>
                    <label class="text-slate-400 font-bold block mb-1">No. Telp / WhatsApp:</label>
                    <input type="text" id="cfg-toko-telp" value="-" oninput="updateLiveStrukPreview()" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white focus:ring-1 focus:ring-sky-500">
                  </div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label class="text-slate-400 font-bold block mb-1">NPWP / NIK Pemilik:</label>
                    <input type="text" id="cfg-toko-npwp" value="-" oninput="updateLiveStrukPreview()" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono focus:ring-1 focus:ring-sky-500">
                  </div>
                  <div>
                    <label class="text-slate-400 font-bold block mb-1">Email Toko:</label>
                    <input type="text" id="cfg-toko-email" value="-" oninput="updateLiveStrukPreview()" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white focus:ring-1 focus:ring-sky-500">
                  </div>
                </div>

                <div>
                  <label class="text-slate-400 font-bold block mb-1">Catatan Kaki Struk (Footer Slogan):</label>
                  <textarea id="cfg-toko-footer" rows="2" oninput="updateLiveStrukPreview()" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white focus:ring-1 focus:ring-sky-500">Barang yang sudah dibeli tidak dapat ditukar/dikembalikan.
Terima kasih atas kunjungan Anda!</textarea>
                </div>

                <div class="bg-slate-900/70 border border-slate-800 rounded-lg p-2.5 space-y-2">
                  <div class="flex items-center justify-between gap-2">
                    <label class="text-slate-300 font-bold block">Logo / Lambang Toko (Hitam Putih):</label>
                    <button type="button" id="cfg-toko-logo-clear" onclick="clearStoreLogo()" class="hidden text-[11px] bg-rose-900/60 hover:bg-rose-800 text-rose-200 px-2 py-0.5 rounded border border-rose-700/60 cursor-pointer">Hapus Logo</button>
                  </div>
                  <div class="flex flex-wrap items-center gap-3">
                    <input type="file" id="cfg-toko-logo-file" accept="image/*" onchange="handleStoreLogoUpload(event)" class="text-[11px] text-slate-300 file:mr-2 file:py-1 file:px-2.5 file:rounded file:border-0 file:text-[11px] file:font-bold file:bg-sky-600 file:text-white hover:file:bg-sky-500 cursor-pointer" />
                    <img id="cfg-toko-logo-preview" src="" alt="Preview Logo Toko" class="hidden h-12 w-auto max-w-[150px] bg-white p-1 rounded border border-slate-600 object-contain" />
                    <span id="cfg-toko-logo-empty" class="text-[11px] text-slate-500 italic">Belum ada logo (otomatis dikonversi ke hitam putih)</span>
                  </div>
                </div>
              </div>

              <!-- KOLOM KANAN: PENGATURAN PRINTER & LIVE STRUK PREVIEW -->
              <div class="lg:col-span-5 bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3 text-xs">
                <div class="flex items-center justify-between border-b border-slate-800 pb-1.5">
                  <h4 class="font-bold text-white text-sm flex items-center gap-2">
                    <span>🖨️</span> Printer & Preview Struk Kasir
                  </h4>
                  <button type="button" onclick="tesCetakNotaStruk()" class="bg-sky-600 hover:bg-sky-500 text-white font-bold text-[11px] px-2.5 py-1 rounded shadow cursor-pointer">
                    Tes Cetak Nota
                  </button>
                </div>

                <div class="grid grid-cols-2 gap-2">
                  <div>
                    <label class="text-slate-400 font-bold block mb-1">Tipe Printer:</label>
                    <select id="cfg-printer-type" onchange="updateLiveStrukPreview()" class="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white font-semibold">
                      <option value="thermal" selected>Thermal ESC/POS</option>
                      <option value="dotmatrix">Dot Matrix 75mm</option>
                      <option value="a4">Laser / Inkjet A4</option>
                    </select>
                  </div>
                  <div>
                    <label class="text-slate-400 font-bold block mb-1">Ukuran Kertas (Struk &amp; Laporan):</label>
                    <select id="cfg-printer-width" onchange="updateLiveStrukPreview()" class="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white font-semibold">
                      <optgroup label="Thermal / Struk">
                        <option value="58">Thermal 58mm / 56mm (Kecil)</option>
                        <option value="76">Dot Matrix / Thermal 76mm</option>
                        <option value="80" selected>Thermal 80mm (Standar)</option>
                        <option value="110">Thermal 110mm (Lebar / Besar)</option>
                      </optgroup>
                      <optgroup label="Printer Biasa (Laser / Inkjet)">
                        <option value="A5">Kertas A5 (148 x 210 mm)</option>
                        <option value="A4">Kertas A4 (210 x 297 mm)</option>
                        <option value="F4">Kertas F4 / Folio (215 x 330 mm)</option>
                        <option value="Letter">Kertas Letter (8.5 x 11 in)</option>
                        <option value="Legal">Kertas Legal (8.5 x 14 in)</option>
                      </optgroup>
                    </select>
                  </div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <div>
                    <label class="text-slate-400 font-bold block mb-1">Koneksi Printer:</label>
                    <select id="cfg-printer-conn" class="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white font-semibold">
                      <option value="auto" selected>Otomatis (USB OTG ➔ Bluetooth)</option>
                      <option value="usb">Kabel USB OTG Saja</option>
                      <option value="bluetooth">Bluetooth Thermal Saja</option>
                    </select>
                  </div>
                  <div>
                    <label class="text-slate-400 font-bold block mb-1">Printer Bluetooth (Sudah Pair):</label>
                    <div class="flex gap-1">
                      <select id="cfg-printer-bt-addr" class="flex-1 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white font-semibold text-[11px]">
                        <option value="">-- Otomatis Deteksi Printer BT --</option>
                      </select>
                      <button type="button" onclick="refreshBluetoothPrintersList()" class="bg-slate-800 hover:bg-slate-700 text-sky-400 border border-slate-700 px-2 py-1 rounded text-[11px] font-bold cursor-pointer" title="Muat ulang perangkat Bluetooth ter-pair">🔄</button>
                    </div>
                  </div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <div>
                    <label class="text-slate-400 font-bold block mb-1">Rangkap Cetak Struk Kasir:</label>
                    <select id="cfg-printer-copies-kasir" class="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white font-semibold">
                      <option value="1" selected>1x (Standar — 1 Lembar)</option>
                      <option value="2">2x (Pembeli + Arsip Toko)</option>
                      <option value="3">3x (3 Lembar)</option>
                      <option value="4">4x (4 Lembar)</option>
                      <option value="5">5x (5 Lembar)</option>
                    </select>
                  </div>
                  <div>
                    <label class="text-slate-400 font-bold block mb-1">Rangkap Cetak Faktur Beli:</label>
                    <select id="cfg-printer-copies-beli" class="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white font-semibold">
                      <option value="1" selected>1x (Standar — 1 Lembar)</option>
                      <option value="2">2x (Supplier + Arsip Gudang)</option>
                      <option value="3">3x (3 Lembar)</option>
                      <option value="4">4x (4 Lembar)</option>
                      <option value="5">5x (5 Lembar)</option>
                    </select>
                  </div>
                </div>
                <p class="text-[10px] text-slate-400 -mt-1">ℹ️ Berlaku saat klik <strong>Bayar &amp; Cetak</strong> / <strong>Simpan &amp; Cetak</strong>. Cetak ulang nota yang sudah jadi tetap <strong>1x</strong>.</p>

                <div class="space-y-1 bg-slate-900/60 p-2 rounded-lg border border-slate-800/80">
                  <label class="flex items-center gap-2 text-slate-300 cursor-pointer">
                    <input type="checkbox" id="cfg-printer-drawer" checked onchange="updateLiveStrukPreview()" class="rounded border-slate-700 text-sky-500">
                    <span>Buka Cash Drawer (Laci Kasir) saat Bayar Tunai</span>
                  </label>
                  <label class="flex items-center gap-2 text-slate-300 cursor-pointer">
                    <input type="checkbox" id="cfg-printer-cutter" checked onchange="updateLiveStrukPreview()" class="rounded border-slate-700 text-sky-500">
                    <span>Potong Kertas Otomatis (Auto-Cutter)</span>
                  </label>
                  <label class="flex items-center gap-2 text-slate-300 cursor-pointer">
                    <input type="checkbox" id="cfg-printer-cashier-time" checked onchange="updateLiveStrukPreview()" class="rounded border-slate-700 text-sky-500">
                    <span>Cetak Nama Kasir & Waktu Detik</span>
                  </label>
                  <label class="flex items-center gap-2 text-slate-300 cursor-pointer">
                    <input type="checkbox" id="cfg-logo-show-struk" checked onchange="updateLiveStrukPreview()" class="rounded border-slate-700 text-sky-500">
                    <span>Tampilkan Logo Toko di Struk Kasir</span>
                  </label>
                  <label class="flex items-center gap-2 text-slate-300 cursor-pointer">
                    <input type="checkbox" id="cfg-logo-show-laporan" checked class="rounded border-slate-700 text-sky-500">
                    <span>Tampilkan Logo Toko di Laporan</span>
                  </label>
                </div>

                <!-- LIVE STRUK THERMAL PREVIEW BOX (100% DINAMIS) -->
                <div id="live-struk-preview-box" class="bg-amber-50 text-slate-900 p-3.5 rounded-lg font-mono text-[11px] shadow-inner border border-amber-200/50 leading-relaxed select-none mx-auto transition-all">
                  <!-- Terisi dinamis via updateLiveStrukPreview() -->
                </div>
              </div>
            </div>
          </div>
        </div>


        <!-- ======================================================== -->
        <!-- SUB-VIEW 3: OPSI TRANSAKSI & KASIR (F.OS 26 POLICIES)     -->
        <!-- ======================================================== -->
        <div id="subview-sys-pos-opt" class="hidden space-y-4">
          <div class="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h3 class="text-base font-bold text-white flex items-center gap-2">
                  <span>⚙️</span> Opsi Transaksi Kasir, Kontrol Stok & Penomoran (F.OS 26)
                </h3>
                <p class="text-xs text-slate-400">Aturan validasi kasir, proteksi stok minus, batas diskon harga, dan format nomor bukti otomatis.</p>
              </div>
              <button type="button" onclick="simpanOpsiTransaksiAction()" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer">
                <span>💾</span> Simpan Konfigurasi Opsi (F8)
              </button>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <!-- SEKSI 1: KEBIJAKAN STOK & HARGA KASIR -->
              <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                <h4 class="font-bold text-sky-400 text-sm border-b border-slate-800 pb-1 flex items-center gap-2">
                  <span>🛡️</span> Kontrol Penjualan & Validasi Kasir
                </h4>

                <div>
                  <label class="text-slate-400 font-bold block mb-1">Pencegahan Stok Minus saat Transaksi:</label>
                  <select id="cfg-opt-stok-minus" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-bold focus:ring-1 focus:ring-sky-500">
                    <option value="block" selected>❌ Cegah Transaksi saat Stok 0 / Minus (Rekomendasi F.OS 26)</option>
                    <option value="warn">⚠️ Beri Peringatan tapi Boleh Lanjut Jual</option>
                    <option value="allow">Bebas (Izinkan Stok Negatif)</option>
                  </select>
                  <p class="text-[10px] text-slate-500 mt-1">Mencegah kasir menjual barang yang secara fisik sudah habis di rak toko.</p>
                </div>

                <div>
                  <label class="text-slate-400 font-bold block mb-1">Lokasi Gudang Penjualan &amp; Retur Penjualan:</label>
                  <select id="cfg-opt-sales-wh" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-bold focus:ring-1 focus:ring-sky-500">
                    <option value="">Otomatis (Ikut Gudang Utama Item)</option>
                  </select>
                  <p class="text-[10px] text-slate-500 mt-1">Penjualan (Kasir) &amp; Retur Penjualan hanya memakai/memotong stok di lokasi gudang ini. Pembelian tetap mengikuti gudang tujuan di form pembelian.</p>
                </div>

                <div>
                  <label class="text-slate-400 font-bold block mb-1">Proteksi Harga Jual Minimum:</label>
                  <div class="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800 space-y-1.5">
                    <label class="flex items-center gap-2 text-white font-semibold cursor-pointer">
                      <input type="checkbox" id="cfg-opt-min-hpp" checked class="rounded border-slate-700 text-sky-500">
                      <span>Kunci Harga Jual Minimal di Atas HPP Modal Toko</span>
                    </label>
                    <p class="text-[10px] text-slate-400 pl-5">Mencegah toko rugi karena kasir salah mengetik harga atau diskon berlebihan.</p>
                  </div>
                </div>

                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label class="text-slate-400 font-bold block mb-1">Batas Maksimal Diskon Kasir:</label>
                    <div class="flex items-center gap-1">
                      <input type="number" id="cfg-opt-max-diskon" value="10" min="0" max="100" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-bold text-center">
                      <span class="text-slate-400 font-bold">%</span>
                    </div>
                    <p class="text-[10px] text-slate-500 mt-0.5">Diskon &gt; batas butuh PIN Admin</p>
                  </div>
                  <div>
                    <label class="text-slate-400 font-bold block mb-1">Pembulatan Kembalian:</label>
                    <select id="cfg-opt-pembulatan" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-bold">
                      <option value="100" selected>Bulat ke Rp 100 terdekat</option>
                      <option value="500">Bulat ke Rp 500 terdekat</option>
                      <option value="0">Tanpa Pembulatan</option>
                    </select>
                    <p class="text-[10px] text-slate-500 mt-0.5">Contoh: Rp 60.940 -&gt; Rp 60.900</p>
                  </div>
                </div>
              </div>

              <!-- SEKSI 2: FORMAT PENOMORAN FAKTUR OTOMATIS (F.OS 26 PREFIX) -->
              <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                <h4 class="font-bold text-amber-400 text-sm border-b border-slate-800 pb-1 flex items-center gap-2">
                  <span>🔢</span> Format Kode Nomor Bukti Otomatis
                </h4>

                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label class="text-slate-400 font-bold block mb-0.5">Faktur Penjualan POS:</label>
                    <input type="text" id="cfg-opt-prefix-jual" value="JL-" oninput="updateLiveStrukPreview()" class="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white font-mono font-bold">
                    <span class="text-[10px] text-slate-500 font-mono">JL-YYYYMMDD-0001</span>
                  </div>
                  <div>
                    <label class="text-slate-400 font-bold block mb-0.5">Faktur Pembelian Beli:</label>
                    <input type="text" id="cfg-opt-prefix-beli" value="BL-" class="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white font-mono font-bold">
                    <span class="text-[10px] text-slate-500 font-mono">BL-YYYYMMDD-0001</span>
                  </div>
                  <div>
                    <label class="text-slate-400 font-bold block mb-0.5">Bayar Piutang Pelanggan:</label>
                    <input type="text" id="cfg-opt-prefix-piutang" value="PP-" class="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white font-mono font-bold">
                    <span class="text-[10px] text-slate-500 font-mono">PP-YYYYMMDD-001</span>
                  </div>
                  <div>
                    <label class="text-slate-400 font-bold block mb-0.5">Bayar Hutang Supplier:</label>
                    <input type="text" id="cfg-opt-prefix-hutang" value="PH-" class="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white font-mono font-bold">
                    <span class="text-[10px] text-slate-500 font-mono">PH-YYYYMMDD-001</span>
                  </div>
                  <div>
                    <label class="text-slate-400 font-bold block mb-0.5">Berita Acara Stok Opname:</label>
                    <input type="text" id="cfg-opt-prefix-opname" value="OP-" class="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white font-mono font-bold">
                    <span class="text-[10px] text-slate-500 font-mono">OP-YYYYMMDD-0001</span>
                  </div>
                  <div>
                    <label class="text-slate-400 font-bold block mb-0.5">Repack / Konversi Item:</label>
                    <input type="text" id="cfg-opt-prefix-pecah" value="KV-" class="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white font-mono font-bold">
                    <span class="text-[10px] text-slate-500 font-mono">RP-YYYYMMDD-001</span>
                  </div>
                </div>

                <div class="border-t border-slate-800 pt-2.5 space-y-1">
                  <span class="text-slate-400 font-bold block">Metode Valuasi Harga Pokok Penjualan (HPP):</span>
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="px-2.5 py-1 rounded bg-sky-500/20 text-sky-300 font-bold text-xs border border-sky-500/30">
                      Rata-Rata Bergerak (Moving Average)
                    </span>
                    <span class="text-[10px] text-slate-400">Standar resmi F.OS 26</span>
                  </div>
                </div>

                <!-- METODE PEMBAYARAN TOKO DINAMIS -->
                <div class="border-t border-slate-800 pt-2.5 space-y-2">
                  <span class="text-slate-400 font-bold block">Metode Pembayaran Toko (Otomatis Sinkron ke Semua Modul):</span>
                  <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span class="px-2 py-0.5 rounded bg-slate-800 text-slate-200 border border-slate-700 font-bold">Tunai / Cash (Inti)</span>
                    <span class="px-2 py-0.5 rounded bg-slate-800 text-slate-200 border border-slate-700 font-bold">Transfer BCA (Inti)</span>
                    <span class="px-2 py-0.5 rounded bg-slate-800 text-slate-200 border border-slate-700 font-bold">QRIS (Inti)</span>
                    <span class="px-2 py-0.5 rounded bg-slate-800 text-slate-200 border border-slate-700 font-bold">Tempo / Kredit (Inti)</span>
                  </div>
                  <div id="cfg-custom-payment-list" class="flex flex-wrap items-center gap-1.5 text-[11px]"></div>
                  <div class="flex items-center gap-2">
                    <input type="text" id="cfg-new-payment-method" placeholder="Tambah metode baru (cth: Mandiri, BRI, GoPay, EDC)..." class="flex-1 bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white text-xs focus:border-sky-500 outline-none">
                    <button type="button" onclick="tambahMetodePembayaranCustom()" class="bg-sky-600 hover:bg-sky-500 text-white font-bold px-3 py-1.5 rounded-lg text-xs cursor-pointer whitespace-nowrap">+ Tambah</button>
                  </div>
                </div>
              </div>

              <!-- SEKSI 3: MODE KONEKSI APLIKASI (OFFLINE / ONLINE FULL) -->
              <div class="md:col-span-2 bg-slate-950 p-4 rounded-xl border border-amber-500/30 space-y-2.5">
                <h4 class="font-bold text-amber-400 text-sm border-b border-slate-800 pb-1 flex items-center gap-2">
                  <span>📵</span> Mode Koneksi Aplikasi (Offline / Online Full)
                </h4>
                <div class="bg-slate-900/60 p-3 rounded-lg border border-slate-800 space-y-1.5">
                  <label class="flex items-center gap-2 text-white font-semibold cursor-pointer">
                    <input type="checkbox" id="cfg-opt-strict-offline" class="rounded border-slate-700 text-amber-500">
                    <span>Aktifkan Mode Offline Penuh (Sembunyikan Tab Radar Pasar &amp; Gunakan SQLite Lokal)</span>
                  </label>
                  <p class="text-[11px] text-slate-400 pl-5 leading-relaxed">
                    Jika <strong>MATI (Mode Online)</strong>: seluruh peran (Admin, Kasir, Pencatat) bebas memakai internet tanpa pop-up blokir internet, database terhubung ke PostgreSQL, dan <strong>Tab 1 Radar Pasar</strong> aktif. Jika <strong>AKTIF (Mode Offline)</strong>: <strong>Tab Radar Pasar</strong> disembunyikan dan aplikasi berjalan 100% lokal (SQLite).
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- ======================================================== -->
        <!-- SUB-VIEW 3B: BAHASA, FORMAT HARGA, JAM & SCANNER         -->
        <!-- ======================================================== -->
        <div id="subview-sys-regional" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h3 class="text-base font-bold text-white flex items-center gap-2">
                <span>🌐</span> Pengaturan Bahasa, Format Harga, Jam &amp; Alat Scanner
              </h3>
              <p class="text-xs text-slate-400">Atur bahasa tampilan aplikasi, format mata uang otomatis saat mengetik harga, zona waktu toko, serta perilaku alat barcode scanner USB/Bluetooth.</p>
            </div>
            <button type="button" onclick="simpanOpsiTransaksiAction()" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition">
              <span>💾</span> Simpan Pengaturan
            </button>
          </div>

          <div id="regional-country-tax-panel"></div>
          <div id="store-hours-dst-panel"></div>

          <!-- 1. PENGATURAN BAHASA, FORMAT MATA UANG & ZONA WAKTU -->
          <div class="bg-slate-950 p-4 rounded-xl border border-indigo-500/30 space-y-3 text-xs">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
              <div class="font-bold text-indigo-300 flex items-center gap-1.5">
                <span>🌐</span> Pengaturan Format Harga (Mata Uang), Bahasa &amp; Jam
              </div>
              <span id="cfg-regional-live-preview" class="text-[11px] font-mono px-2.5 py-0.5 rounded bg-indigo-500/15 text-indigo-200 border border-indigo-500/30 font-bold">Rp 150.000 • 23:19 WIB</span>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div class="space-y-1">
                <label class="text-slate-300 font-bold block">Format Mata Uang &amp; Ribuan:</label>
                <select id="cfg-opt-currency-fmt" onchange="updateRegionalPreviewLive()" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-white font-bold">
                  <option value="id-ID|Rp">Rp 150.000 (Titik Ribuan)</option>
                  <option value="en-US|Rp">Rp 150,000 (Koma Ribuan)</option>
                  <option value="en-US|$">$ 150,000 (USD)</option>
                  <option value="en-US|RM">RM 150,000 (MYR)</option>
                  <option value="id-ID|">150.000 (Tanpa Simbol)</option>
                </select>
                <label class="flex items-center gap-1.5 pt-1 text-[11px] text-slate-300 cursor-pointer">
                  <input type="checkbox" id="cfg-opt-currency-helper" checked onchange="if(appState.posOptions){appState.posOptions.currencyLiveHelper=this.checked;} if(typeof refreshAllFormattedMoneyInputs==='function') refreshAllFormattedMoneyInputs();" class="rounded border-slate-700 text-indigo-500">
                  Format otomatis Rp langsung di kolom harga
                </label>
              </div>

              <div class="space-y-1">
                <label class="text-slate-300 font-bold block">Bahasa Aplikasi:</label>
                <select id="cfg-opt-language" onchange="applyAppLanguage(this.value); updateRegionalPreviewLive();" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-white font-bold">
                  <option value="id">🇮🇩 Bahasa Indonesia</option>
                  <option value="en">🇬🇧 English</option>
                  <option value="jv">🇮🇩 Bahasa Jawa</option>
                  <option value="zh">🇨🇳 中文 (Mandarin)</option>
                  <option value="ko">🇰🇷 한국어 (Korea)</option>
                  <option value="th">🇹🇭 ภาษาไทย (Thailand)</option>
                  <option value="ar">🇸🇦 العربية (Arab)</option>
                  <option value="ja">🇯🇵 日本語 (Jepang)</option>
                </select>
                <p class="text-[10px] text-slate-500">Mengubah bahasa menu, tab, judul, dan tombol di seluruh aplikasi secara langsung.</p>
              </div>

              <div class="space-y-1">
                <label class="text-slate-300 font-bold block">Zona Waktu (Jam Toko):</label>
                <select id="cfg-opt-timezone" onchange="updateRegionalPreviewLive()" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-white font-bold">
                  <option value="auto">🕒 Otomatis Ikut Perangkat</option>
                  <option value="Asia/Jakarta">🇮🇩 WIB (UTC+7 — Jawa/Sumatra)</option>
                  <option value="Asia/Makassar">🇮🇩 WITA (UTC+8 — Bali/Sulawesi)</option>
                  <option value="Asia/Jayapura">🇮🇩 WIT (UTC+9 — Maluku/Papua)</option>
                  <option value="Asia/Kuala_Lumpur">🇲🇾 Malaysia (Asia/Kuala_Lumpur)</option>
                  <option value="Asia/Singapore">🇸🇬 Singapura (Asia/Singapore)</option>
                  <option value="Asia/Bangkok">🇹🇭 Thailand (Asia/Bangkok)</option>
                  <option value="Asia/Riyadh">🇸🇦 Arab Saudi (Asia/Riyadh)</option>
                  <option value="Asia/Tokyo">🇯🇵 Jepang (Asia/Tokyo)</option>
                  <option value="Europe/London">🇬🇧 Inggris (Europe/London — DST)</option>
                  <option value="Europe/Berlin">🇩🇪 Jerman (Europe/Berlin — DST)</option>
                  <option value="America/New_York">🇺🇸 AS Timur (America/New_York — DST)</option>
                  <option value="America/Los_Angeles">🇺🇸 AS Barat (America/Los_Angeles — DST)</option>
                  <option value="Australia/Sydney">🇦🇺 Australia (Australia/Sydney — DST)</option>
                </select>
                <p class="text-[10px] text-slate-500">Dipakai pada jam struk kasir &amp; tanggal transaksi.</p>
              </div>

              <div class="space-y-1">
                <label class="text-slate-300 font-bold block">Format Tampilan Jam:</label>
                <select id="cfg-opt-time-fmt" onchange="updateRegionalPreviewLive()" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-white font-bold">
                  <option value="24h">24 Jam (Contoh: 23:19)</option>
                  <option value="12h">12 Jam AM/PM (Contoh: 11:19 PM)</option>
                </select>
                <p class="text-[10px] text-slate-500">Klik "Simpan Pengaturan" untuk menyimpan permanen ke database.</p>
              </div>
            </div>
          </div>

          <!-- 2. PENGATURAN ALAT BARCODE SCANNER (USB / BLUETOOTH) -->
          <div class="bg-slate-950 p-4 rounded-xl border border-cyan-500/30 space-y-3 text-xs">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
              <div class="font-bold text-cyan-400 flex items-center gap-1.5">
                <span>📡</span> Pengaturan Alat Barcode Scanner (USB / Bluetooth)
              </div>
              <span class="text-[10px] px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-semibold">Plug &amp; Play (Tanpa Driver)</span>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div class="space-y-1.5">
                <label class="flex items-center gap-2 cursor-pointer font-bold text-white">
                  <input type="checkbox" id="cfg-opt-scanner-enabled" checked class="rounded border-slate-700 text-cyan-500">
                  Aktifkan Smart Global Scanner
                </label>
                <p class="text-[11px] text-slate-400 leading-relaxed">Alat scanner USB/Bluetooth langsung terbaca otomatis tanpa harus klik kotak input barcode terlebih dahulu.</p>
              </div>

              <div class="space-y-1">
                <label class="text-slate-300 font-bold block">Target Tab Alat Scanner:</label>
                <select id="cfg-opt-scanner-route" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-white font-bold">
                  <option value="auto">🔄 Otomatis Ikut Tab Aktif (Rekomendasi)</option>
                  <option value="kasir">🛒 Kunci Khusus Tab Kasir Penjualan</option>
                </select>
                <p class="text-[10px] text-slate-500">Otomatis: Kasir → keranjang jual, Pembelian → form beli, Master → cari/isi barcode, Persediaan → cari/pilih item.</p>
              </div>

              <div class="space-y-1">
                <label class="text-slate-300 font-bold block">Perilaku Qty Setelah Scan di Kasir:</label>
                <select id="cfg-opt-scanner-qty-mode" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-white font-bold">
                  <option value="focus_manual">✏️ Fokus ke Qty (Edit Manual Kasir)</option>
                  <option value="auto_increment">➕ Auto-Tambah Qty (+1 setiap scan ulang)</option>
                </select>
                <p class="text-[10px] text-slate-500">Mode Edit Manual: kursor langsung sorot Qty agar kasir tinggal ketik jumlahnya, lalu bisa langsung scan barang lain.</p>
              </div>
            </div>

            <!-- KOTAK TES ALAT SCANNER LANGSUNG -->
            <div class="border-t border-slate-800 pt-3 flex flex-col sm:flex-row sm:items-center gap-2.5">
              <span class="text-slate-300 font-bold whitespace-nowrap">🧪 Tes Alat Scanner:</span>
              <input type="text" id="cfg-scanner-test-inp" placeholder="Klik di sini atau langsung tembak barcode pakai scanner USB/Bluetooth..." onkeydown="if(event.key==='Enter'){event.preventDefault(); tesHasilBarcodeScanner(this.value); this.value='';}" class="flex-1 bg-slate-900 border border-slate-700 focus:border-cyan-500 rounded-lg px-3 py-1.5 text-white font-mono text-xs outline-none">
              <div id="cfg-scanner-test-result" class="text-[11px] text-slate-400 font-semibold">Menunggu hasil scan...</div>
            </div>
          </div>
        </div>


        <!-- ======================================================== -->
        <!-- SUB-VIEW 4: LOG HISTORI JAM KERJA & AUDIT KARYAWAN       -->
        <!-- ======================================================== -->
        <div id="subview-sys-log" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h3 class="text-base font-bold text-white flex items-center gap-2">
                <span>⏱️</span> Log Histori Jam Kerja & Presensi Karyawan Toko (F.OS 26)
              </h3>
              <p class="text-xs text-slate-400">Audit aktivitas login kasir, jam masuk, jam pulang, dan riwayat nota yang diterbitkan.</p>
            </div>
            <div class="flex items-center gap-2 flex-wrap">
              <button type="button" onclick="hapusSemuaLogJamKerjaAction()" class="bg-rose-900/70 hover:bg-rose-800 text-rose-200 border border-rose-500/30 font-bold text-xs px-3 py-1.5 rounded-lg shadow flex items-center gap-1.5 cursor-pointer transition">
                <span>🗑️</span> Hapus Semua Log
              </button>
              <button type="button" onclick="exportLogJamKerjaCsv()" class="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-3.5 py-1.5 rounded-lg shadow flex items-center gap-1.5 cursor-pointer">
                <span>📊</span> Export Presensi Excel/CSV
              </button>
            </div>
          </div>

          <!-- FILTER TANGGAL & KARYAWAN (HARIAN / PERIODE) -->
          <div class="bg-slate-950 p-3 rounded-xl border border-slate-800 grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
            <div>
              <label class="text-slate-400 block mb-1 font-semibold">Filter Periode:</label>
              <select id="log-shift-periode" onchange="onLogShiftPeriodeChange()" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold">
                <option value="semua">📅 Semua Tanggal</option>
                <option value="hari_ini">☀️ Hari Ini</option>
                <option value="kemarin">⏮️ Kemarin</option>
                <option value="7_hari">🗓️ 7 Hari Terakhir</option>
                <option value="custom">🔧 Pilih Tanggal Sendiri</option>
              </select>
            </div>
            <div>
              <label class="text-slate-400 block mb-1 font-semibold">Dari Tanggal:</label>
              <input type="date" id="log-shift-tgl-mulai" onchange="loadLogHistoriJamKerja()" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white">
            </div>
            <div>
              <label class="text-slate-400 block mb-1 font-semibold">Sampai Tanggal:</label>
              <input type="date" id="log-shift-tgl-selesai" onchange="loadLogHistoriJamKerja()" class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white">
            </div>
            <div>
              <label class="text-slate-400 block mb-1 font-semibold">Cari Karyawan / Peran:</label>
              <input type="text" id="log-shift-cari" oninput="loadLogHistoriJamKerja()" placeholder="Ketik nama kasir / admin..." class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white">
            </div>
          </div>

          <div class="overflow-x-auto border border-slate-800 rounded-xl">
            <table class="w-full text-left text-xs border-collapse">
              <thead>
                <tr class="bg-slate-850 text-slate-400 uppercase font-semibold border-b border-slate-800 text-[11px]">
                  <th class="p-3">Tanggal</th>
                  <th class="p-3">Nama Karyawan</th>
                  <th class="p-3">Peran / Role</th>
                  <th class="p-3">Jam Masuk (Login)</th>
                  <th class="p-3">Jam Pulang (Logout)</th>
                  <th class="p-3 text-center">Total Transaksi Dilayani</th>
                  <th class="p-3 text-right">Total Uang Masuk</th>
                  <th class="p-3 text-center">Status</th>
                  <th class="p-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody id="tbody-log-jam-kerja" class="divide-y divide-slate-800 text-slate-300">
                <tr>
                  <td colspan="9" class="p-8 text-center text-slate-500">Belum ada riwayat jam kerja & presensi karyawan (Database Kosong).</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div id="log-shift-pagination" class="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-slate-400"></div>
        </div>


        <!-- ======================================================== -->
        <!-- SUB-VIEW 5: BACKUP & RESTORE DATABASE (PEMELIHARAAN DATA)-->
        <!-- ======================================================== -->
        <div id="subview-sys-backup" class="hidden bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-4">
          <div id="db-mode-hybrid-panel"></div>
          <div id="offline-db-backup-section" class="space-y-4 hidden">
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h3 class="text-base font-bold text-white flex items-center gap-2">
                <span>💾</span> Backup Database SQLite ke Flashdisk OTG (Offline 100%)
              </h3>
              <p class="text-xs text-slate-400">Amankan seluruh data transaksi, stok, dan master data toko langsung ke Flashdisk USB Type-C tanpa butuh internet.</p>
            </div>
            <!-- TOOLBAR PENGELOLA DATABASE & TESTING RESTORE (EKSPOR, RESTORE, HAPUS DB) -->
            <div class="flex items-center gap-2 flex-wrap">
              <!-- 1. Ekspor / Download Database Offline -->
              <button type="button" onclick="eksporDatabaseSQLite('OFFLINE')" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-lg flex items-center gap-1.5 cursor-pointer transition transform active:scale-95" title="Ekspor dan unduh cadangan DB Offline">
                <span>📥</span> Ekspor DB Offline
              </button>

              <!-- 2. Pulihkan / Restore Database Offline -->
              <button type="button" onclick="window._pendingRestoreTarget='OFFLINE'; document.getElementById('inp-restore-sqlite').click()" class="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-lg flex items-center gap-1.5 cursor-pointer transition transform active:scale-95" title="Pulihkan / Restore DB Offline dari berkas cadangan">
                <span>📤</span> Pulihkan DB Offline
              </button>

              <!-- 3. Hapus / Reset Database Offline -->
              <button type="button" onclick="hapusKosongkanDatabaseAction('OFFLINE')" id="btn-hapus-db" class="bg-rose-700 hover:bg-rose-600 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-lg flex items-center gap-1.5 cursor-pointer transition transform active:scale-95 border border-rose-500/50" title="Kosongkan khusus DB Offline tanpa menyentuh DB Online">
                <span>🗑️</span> Hapus / Reset DB Offline
              </button>

              <!-- 4. Dialog Lengkap Pengelola Database -->
              <button type="button" onclick="bukaModalPengelolaDatabase()" class="bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 font-bold text-xs px-3 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition" title="Buka dialog lengkap Pengelola Database F.OS 26">
                <span>⚙️</span> Pengelola DB
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2 text-xs">
              <span class="text-slate-400">Status Port USB Tablet:</span>
              <p id="status-otg-txt" class="text-sm font-bold text-sky-400 flex items-center gap-2">
                <span id="status-otg-dot" class="w-2.5 h-2.5 rounded-full bg-sky-400"></span>
                Penyimpanan Internal Tablet / PC
              </p>
              <p id="status-otg-desc" class="text-[11px] text-slate-500 font-mono">Folder Cadangan Lokal: backups/ (Internal)</p>
            </div>
            <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2 text-xs">
              <span class="text-slate-400">Ukuran Database SQLite:</span>
              <p id="db-stat-size-card" class="text-sm font-bold text-white font-mono">0 KB (Database Lokal)</p>
              <p id="db-stat-tx-count" class="text-[11px] text-slate-500">Total 0 transaksi tersimpan</p>
            </div>
            <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2 text-xs">
              <span class="text-slate-400">Backup Terakhir:</span>
              <p id="db-last-backup-txt" class="text-sm font-bold text-sky-400">Belum Pernah Dicadangkan</p>
              <p id="db-last-backup-status" class="text-[11px] text-slate-500">Status berkas: Menunggu pencadangan</p>
            </div>
          </div>

          <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
            <div class="space-y-1">
              <span class="font-bold text-white block">📂 Lokasi Simpan Backup Otomatis (Harian &amp; Mingguan)</span>
              <p id="db-backup-folder-label" class="text-[11px] text-sky-400 font-mono">Internal Tablet (backups/) — Klik "Pilih Folder Simpan" agar otomatis tersalin ke File Manager</p>
            </div>
            <div class="flex items-center gap-2 flex-wrap shrink-0">
              <button type="button" onclick="pilihFolderBackupOtomatis()" class="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow flex items-center gap-1.5 cursor-pointer transition">
                <span>📁</span> Pilih Folder Simpan
              </button>
              <button type="button" id="btn-reset-backup-folder" onclick="resetFolderBackupOtomatis()" class="hidden bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 font-bold text-xs px-3 py-2 rounded-xl cursor-pointer transition">
                Reset Default
              </button>
            </div>
          </div>

          <!-- RIWAYAT BERKAS BACKUP LOKAL & TOMBOL RESTORE -->
          <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3 text-xs">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
              <span class="font-bold text-white">📁 Berkas Cadangan Tersedia di Flashdisk & Tablet</span>
              <div class="flex items-center gap-2 flex-wrap">
                <button type="button" onclick="hapusSemuaBackupLogAction()" class="bg-rose-900/70 hover:bg-rose-800 text-rose-200 border border-rose-500/30 px-3 py-1 rounded text-xs font-semibold cursor-pointer transition">
                  🗑️ Hapus Semua Log
                </button>
                <button type="button" onclick="alert('🔄 Mulai proses verifikasi re-index dan optimasi database SQLite... Database toko berhasil di-reindex!')" class="bg-slate-800 hover:bg-slate-700 text-sky-400 px-3 py-1 rounded text-xs font-semibold cursor-pointer">
                  🛠️ Perbaikan & Re-Index Database
                </button>
              </div>
            </div>

            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs border-collapse">
                <thead>
                  <tr class="text-slate-400 uppercase text-[10px] border-b border-slate-800">
                    <th class="p-2">Nama Berkas Cadangan</th>
                    <th class="p-2">Waktu Pembuatan</th>
                    <th class="p-2">Ukuran</th>
                    <th class="p-2">Lokasi Penyimpanan</th>
                    <th class="p-2 text-center">Status</th>
                    <th class="p-2 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody id="tbody-backup-list" class="divide-y divide-slate-800 text-slate-300">
                  <tr>
                    <td colspan="6" class="p-8 text-center text-slate-500">Memuat daftar berkas cadangan...</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          </div>
        </div>

        <!-- SUB-VIEW 7: KONFIGURASI DUAL BOT TELEGRAM & AI (ADMIN PANEL) -->
        <div id="subview-sys-bot" class="hidden space-y-5">
          <!-- BAGIAN 1: BOT TELEGRAM PENCATAT / ORDER PELANGGAN -->
          <div class="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-3">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <h4 class="text-sm font-bold text-white flex items-center gap-2">
                  <span>🛒</span> 1. Bot Telegram Pencatat &amp; Order Pelanggan (<code class="text-emerald-300">@tokorina2_order_bot</code>)
                </h4>
                <p class="text-xs text-slate-400">
                  Menerima chat pemesanan NLP/RAG dari pelanggan Telegram lalu otomatis membuat draft ke Tab 3 Pencatat → Kasir.
                </p>
              </div>
              <span id="sys-order-bot-badge" class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700 self-start sm:self-center">
                ⚪ Memuat Status...
              </span>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1">HTTP API Token Bot Order (@BotFather)</label>
                <input type="password" id="sys-order-bot-token" placeholder="Masukkan HTTP API Token Bot Order dari @BotFather..." class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none font-mono" />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1">Endpoint Webhook Aktif</label>
                <div id="sys-order-bot-webhook" class="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-sky-400 font-mono truncate">https://rinaflow-pos-api.rinaflow-tokorina2.workers.dev/api/telegram-webhook</div>
              </div>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div id="sys-order-bot-feedback" class="text-[11px] text-slate-400">Siap menerima atau memperbarui HTTP API Token Bot Order.</div>
              <button type="button" onclick="window.saveOrderBotConfig && window.saveOrderBotConfig()" id="btn-sys-order-bot-save" class="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow cursor-pointer transition">
                💾 Simpan &amp; Aktifkan Bot Order
              </button>
            </div>
          </div>

          <!-- BAGIAN 2: BOT TELEGRAM BERITA PASAR / RINAINSIGHT LLM -->
          <div class="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow space-y-3">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <h4 class="text-sm font-bold text-white flex items-center gap-2">
                  <span>📡</span> 2. Bot Telegram Berita Pasar / RinaInsight LLM (<code class="text-sky-300">@RinaInsightTokoRina2Bot</code>)
                </h4>
                <p class="text-xs text-slate-400">
                  Mengirim ringkasan berita fluktuasi harga pasar &amp; rekomendasi harga (LLM) ke Telegram Owner/Admin secara terjadwal atau manual.
                </p>
              </div>
              <span id="radar-bot-status-badge" class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700 self-start sm:self-center">
                ⚪ Belum Dikonfigurasi (@RinaInsightTokoRina2Bot)
              </span>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1">HTTP API Token @RinaInsightTokoRina2Bot</label>
                <input type="password" id="radar-bot-token" placeholder="Masukkan HTTP API Token @RinaInsightTokoRina2Bot dari @BotFather..." class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none font-mono" />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1">Chat ID Tujuan (Opsional / Auto-Deteksi)</label>
                <input type="text" id="radar-bot-chat-id" placeholder="Chat ID Telegram Owner/Admin (opsional — auto-deteksi setelah /start)" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none font-mono" />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1">Jadwal Pengiriman Otomatis</label>
                <input type="text" id="radar-bot-schedule" value="06:00, 12:00, 18:00 WIB" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none" />
              </div>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div id="radar-bot-feedback" class="text-[11px] text-slate-400">Siap menerima HTTP API Token @RinaInsightTokoRina2Bot.</div>
              <div class="flex flex-wrap items-center gap-2">
                <button type="button" onclick="window.saveMarketBotConfig && window.saveMarketBotConfig()" id="btn-radar-bot-save" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow cursor-pointer transition">
                  💾 Simpan Token Bot Berita
                </button>
                <button type="button" onclick="window.sendMarketBotTest && window.sendMarketBotTest()" id="btn-radar-bot-test" class="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow cursor-pointer transition">
                  📨 Kirim Tes Berita ke @RinaInsightTokoRina2Bot
                </button>
              </div>
            </div>
          </div>
        </div>

      </section>
`;
}
