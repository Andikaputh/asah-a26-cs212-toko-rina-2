// Approved Concept A SVG geometry. No third-party runtime or React dependency.
const glyphs={dashboard:'<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/>',box:'<path d="m3 7 9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7 4.8l9 5"/>',cart:'<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l3 14h12l3-10H6"/>',truck:'<path d="M1 3h13v13H1zM14 8h4l4 4v4h-8"/><circle cx="5" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',chart:'<path d="M3 3v18h18M7 14v3M12 9v8M17 5v12"/>',users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/><path d="M16 3a4 4 0 0 1 0 8"/>',settings:'<path d="m12 2 2 3 3-1 1 3 3 2-1 3 1 3-3 2-1 3-3-1-2 3-2-3-3 1-1-3-3-2 1-3-1-3 3-2 1-3 3 1z"/><circle cx="12" cy="12" r="3"/>',search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',back:'<path d="M20 12H4m6-6-6 6 6 6"/>',down:'<path d="m6 9 6 6 6-6"/>',check:'<path d="m5 12 4 4L19 6"/>',wifi:'<path d="M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0M8 16a6 6 0 0 1 8 0"/><circle cx="12" cy="20" r="1"/>',offline:'<path d="m2 2 20 20M2 8a16 16 0 0 1 3-2M10 5a16 16 0 0 1 12 3M5 12a11 11 0 0 1 4-2M8 16a6 6 0 0 1 8 0"/><circle cx="12" cy="20" r="1"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',file:'<path d="M14 2H4v20h16V8zM14 2v6h6M8 13h8M8 17h6"/>',filter:'<path d="M3 4h18l-7 8v7l-4 2v-9z"/>',scan:'<path d="M3 8V3h5M16 3h5v5M3 16v5h5M21 16v5h-5M7 7v10M10 7v10M14 7v10M17 7v10"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',alert:'<path d="m12 3 10 18H2zM12 9v5M12 17h.01"/>',send:'<path d="m22 2-7 20-4-9-9-4zM22 2 11 13"/>',store:'<path d="M3 9v12h18V9M2 9l2-7h16l2 7M2 9c0 4 5 4 5 0 0 4 5 4 5 0 0 4 5 4 5 0 0 4 5 4 5 0M9 21v-8h6v8"/>',bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',refresh:'<path d="M21 3v6h-6M3 21v-6h6M5 7a8 8 0 0 1 13-2l3 4M3 15l3 4a8 8 0 0 0 13-2"/>',card:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 10h20M6 15h3"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',lock:'<rect x="4" y="10" width="16" height="12" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5"/>'};
Object.assign(glyphs,{
 more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
 edit:'<path d="m16 3 5 5-12 12-6 1 1-6zM14 5l5 5"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',
 trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>',
 save:'<path d="M3 3h15l3 3v15H3zM7 3v6h10V3M7 21v-8h10v8"/>',
 print:'<path d="M6 8V2h12v6M6 17H3V8h18v9h-3M6 14h12v8H6zM17 11h1"/>',
 shield:'<path d="M12 2 3 6v6c0 6 9 10 9 10s9-4 9-10V6zM8 12l3 3 5-6"/>',
 warehouse:'<path d="m2 9 10-7 10 7v13H2zM6 22V12h12v10M6 16h12M6 19h12"/>',
 upload:'<path d="M12 16V3m-5 5 5-5 5 5M3 16v5h18v-5"/>'
});
export function actionIconName(label='',handler=''){
 const text=(label+' '+handler).toLocaleLowerCase('id-ID');
 if(/hapus|delete|remove|buang/.test(text))return 'trash';
 if(/duplik|duplicate|salin|copy/.test(text))return 'copy';
 if(/tutup|kembali|batal|keluar|close|cancel|logout/.test(text))return 'close';
 if(/cetak|print|struk/.test(text))return 'print';
 if(/ekspor|export|unduh|download|backup/.test(text))return 'download';
 if(/restore|pulihkan|unggah|upload|impor/.test(text))return 'upload';
 if(/edit|ubah|koreksi/.test(text))return 'edit';
 if(/simpan|save|submit/.test(text))return 'save';
 if(/tambah|baru|create|add/.test(text))return 'plus';
 if(/cari|search|filter/.test(text))return 'search';
 if(/refresh|muat ulang|segarkan|reload|loadmaster/.test(text))return 'refresh';
 if(/bayar|payment|tunai|qris|transfer bank/.test(text))return 'card';
 if(/izin|hak akses|matrix|persetujuan|approval|pin/.test(text))return 'shield';
 if(/user|pengguna|pelanggan|supplier|staf/.test(text))return 'users';
 if(/gudang|warehouse|rak/.test(text))return 'warehouse';
 if(/laporan|report|grafik/.test(text))return 'chart';
 if(/koneksi|pairing|wi-fi|wifi|hubung/.test(text))return 'wifi';
 if(/pengaturan|setting|opsi/.test(text))return 'settings';
 return null;
}
export function uiIcon(name){return `<svg class="tr-icon" data-tr-icon="${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[name]||glyphs.file}</svg>`;}
