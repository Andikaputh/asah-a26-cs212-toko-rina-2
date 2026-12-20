/**
 * sanitize.js
 * Penyaring data: field modal/HPP untuk akun tanpa izin, dan penolakan markup aktif
 * pada input teks (banyak tabel lama dirender lewat innerHTML).
 */
const COST_FIELDS = new Set(['buy_price', 'buy_price_at_sale', 'cost_basis', 'unit_cost', 'modalPrice', 'modal', 'hpp', 'total_hpp',
  'gross_profit', 'margin_percent', 'total_asset_value', 'total_diff_rp', 'selisih_rp', 'diff_rp', 'nilai_selisih', 'harga_beli', 'hargaBeli']);
const JSON_TEXT_FIELDS = new Set(['items_json', 'uoms_json', 'lines_json']);

function withoutCost(value) {
  if (Array.isArray(value)) return value.map(withoutCost);
  if (!value || typeof value !== 'object' || value instanceof Date) return value;
  const result = {};
  for (const [key, item] of Object.entries(value)) {
    if (COST_FIELDS.has(key)) continue;
    if (JSON_TEXT_FIELDS.has(key) && typeof item === 'string') {
      try { result[key] = JSON.stringify(withoutCost(JSON.parse(item))); } catch { /* teks rusak tidak diteruskan */ }
    } else result[key] = withoutCost(item);
  }
  return result;
}

const IMAGE_DATA = /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i;
const ACTIVE_MARKUP = [
  /<\s*[a-z!/?]/i, // tag HTML
  /["'`][^<]*\bon[a-z]{3,}\s*=/i, // keluar dari atribut lalu menambah event handler
  /["'`]\s*\)\s*;/, // keluar dari argumen onclick="fn('...')"
  /["'`]\s*[-+*]\s*[a-z_$][\w$.]*[(`]/i,
  /javascript\s*:/i, /&#|&(quot|apos|lt);/i,
];
// Identitas yang disisipkan ke dalam handler onclick, jadi tanda kutip tidak diizinkan.
const IDENTIFIER_KEYS = new Set(['id', 'code', 'kode', 'barcode', 'newId', 'newBarcode', 'username', 'invoice', 'invoice_no', 'replace_invoice',
  'return_no', 'adj_no', 'opname_no', 'transfer_no', 'ref_id', 'item_id', 'productId', 'warehouse_id', 'uom', 'base_uom', 'satuan', 'fileName']);
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

/** Mengembalikan nama field pertama yang tidak aman, atau null. */
function findUnsafeText(value, key = '', depth = 0) {
  if (depth > 12) return key || 'struktur';
  if (typeof value === 'string') {
    if (IMAGE_DATA.test(value)) return null;
    if (value.length > 4000 || CONTROL.test(value) || ACTIVE_MARKUP.some(pattern => pattern.test(value))) return key || 'teks';
    if (IDENTIFIER_KEYS.has(key) && /["'`\\<>]/.test(value)) return key;
    return null;
  }
  if (!value || typeof value !== 'object') return null;
  for (const [name, item] of Object.entries(value)) {
    if (['__proto__', 'constructor', 'prototype'].includes(name)) return name;
    const unsafe = findUnsafeText(item, Array.isArray(value) ? key : name, depth + 1);
    if (unsafe) return unsafe;
  }
  return null;
}

module.exports = { withoutCost, findUnsafeText, COST_FIELDS };
