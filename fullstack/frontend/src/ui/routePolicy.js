// Presentation routes use the existing matrix flags, never inferred role grants.
export const routeGroups = {
 master: {label:'Master Data',prefix:'m',panel:'master',controller:'switchMasterSubView',views:[['item','Produk','mat-m-lihat'],['form','Tambah barang','mat-m-tambah'],['satuan','Satuan & konversi','mat-m-satuan'],['gudang','Gudang & rak','mat-m-gudang'],['pelanggan','Pelanggan','mat-m-pelanggan'],['supplier','Supplier','mat-m-supplier']]},
 penjualan: {label:'Penjualan & Kasir',prefix:'p',panel:'pj',controller:'switchPenjualanSubView',views:[['kasir','Kasir','mat-p-kasir'],['daftar','Riwayat penjualan','mat-p-daftar'],['antrean','Pesanan masuk','mat-p-antrean'],['bayar','Terima pembayaran piutang','mat-p-bayar'],['piutang','Piutang pelanggan','mat-p-piutang'],['retur','Retur penjualan','mat-p-retur']]},
 pembelian: {label:'Pembelian',prefix:'b',panel:'beli',controller:'switchPembelianSubView',views:[['daftar','Riwayat pembelian','mat-b-daftar'],['form','Pembelian baru','mat-b-input'],['bayar','Bayar utang supplier','mat-b-bayar'],['hutang','Utang supplier','mat-b-hutang'],['retur','Retur pembelian','mat-b-retur']]},
 persediaan: {label:'Persediaan',prefix:'s',panel:'stok',controller:'switchPersediaanSubView',views:[['saldo-awal','Saldo awal','mat-s-saldo'],['lokasi','Posisi barang','mat-s-lokasi'],['transfer','Transfer gudang','mat-s-transfer'],['mutasi-nilai','Nilai persediaan','mat-s-mutasi-nilai'],['pecah','Konversi satuan','mat-s-pecah'],['opname','Stok opname','mat-s-opname'],['mutasi','Riwayat mutasi','mat-s-mutasi'],['keluar-masuk','Barang masuk / keluar','mat-s-keluar-masuk']]},
 dashboard: {label:'Ringkasan toko',prefix:'d',panel:'dash',controller:'switchDashboardSubView',views:[['overview','Ringkasan operasional','mat-d-omzet'],['kas-mutasi','Transfer kas & bank','mat-d-mutasi']]},
 'admin-sys': {label:'Pengaturan',prefix:'a',panel:'sys',controller:'switchAdminSysSubView',views:[['user','Pengguna & izin','mat-a-user'],['toko','Profil toko & struk','mat-a-toko'],['pos-opt','Transaksi & kasir','mat-a-opsi'],['log','Aktivitas staf','mat-a-log'],['backup','Backup & pemulihan','mat-a-backup'],['bot','Bot Telegram & AI','mat-a-opsi']]},
 laporan: {label:'Laporan',prefix:'l',panel:null,controller:null,views:[['main','Pusat laporan',['mat-l-jual','mat-l-beli','mat-l-piutang','mat-l-stok','mat-l-master','mat-l-kas','mat-l-keluar-masuk']]]}
};
export function authorizedRoutes(role, hasPermission){
 if(!['admin','kasir','pencatat','sales'].includes(role))return [];
 return Object.entries(routeGroups).flatMap(([module,group])=>group.views.filter(([, ,permission])=>role==='admin'||(Array.isArray(permission)?permission.some(hasPermission):hasPermission(permission))).map(([sub,label,permission])=>({key:module+':'+sub,module,sub,label,permission,button:'sbtn-'+group.prefix+'-'+sub,panel:group.panel?'subview-'+group.panel+'-'+sub:'content-tab-laporan'})));
}
export function resolveRoute(routes,module,sub,role){
 const exact=routes.find(r=>r.module===module&&r.sub===sub);if(exact)return exact;
 const candidates=routes.filter(r=>r.module===module);if(candidates.length)return candidates.find(r=>r.sub===(module==='penjualan'&&role!=='kasir'?'daftar':''))||candidates[0];
 return routes.find(r=>r.key===(role==='kasir'?'penjualan:kasir':'master:item'))||routes[0]||null;
}
