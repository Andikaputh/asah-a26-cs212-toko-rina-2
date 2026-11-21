import { formatRupiah } from '../utils/currencyFormatter.js';

export function createRequestId(source = globalThis.crypto) {
  if (source?.randomUUID) return source.randomUUID();
  if (!source?.getRandomValues) throw new Error('Sumber acak aman browser tidak tersedia. Pengiriman diblokir.');
  const bytes = source.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
export const emptyDraft = () => ({ customer_alias: '', delivery_required: false, address: '', items: [] });
export function validQuantity(value) {
  const text = String(value);
  return /^\d+(?:\.\d{1,3})?$/.test(text) && Number(text) > 0 && Number(text) <= 1000000;
}
export function validateDraft(draft, catalog) {
  const errors = {};
  const text = (value) => typeof value === 'string' && value.trim().length > 0 && value.length <= 1000;
  if (!text(draft.customer_alias)) errors.customer_alias = 'Isi alias pelanggan, maksimum 1000 karakter.';
  if (typeof draft.delivery_required !== 'boolean') errors.delivery_required = 'Pilih cara penerimaan.';
  if ((draft.delivery_required || draft.address) && !text(draft.address)) errors.address = 'Isi alamat pengiriman, maksimum 1000 karakter.';
  if (!Array.isArray(draft.items) || !draft.items.length || draft.items.length > 20) errors.items = 'Tambahkan 1 sampai 20 baris barang.';
  for (const [i, item] of (draft.items || []).entries()) {
    if (!catalog.some(p => p.product_id === item.product_id)) errors[`items.${i}.product_id`] = 'Pilih barang dari katalog server.';
    if (!catalog.some(p => p.product_id === item.product_id && p.unit === item.unit)) errors[`items.${i}.unit`] = 'Pilih pasangan barang dan satuan yang tersedia.';
    if (!validQuantity(item.quantity)) errors[`items.${i}.quantity`] = 'Jumlah harus positif, maksimum 1.000.000 dan 3 angka desimal. Gunakan titik.';
  }
  return errors;
}
export function toPayload(draft, id) {
  return { client_request_id: id, customer_alias: draft.customer_alias, delivery_required: draft.delivery_required,
    ...(draft.address ? { address: draft.address } : {}),
    items: draft.items.map(({ product_id, unit, quantity }) => ({ product_id, unit, quantity: Number(quantity) })) };
}
export function money(value) {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error('Nominal server bukan integer rupiah aman.');
  return formatRupiah(value);
}
