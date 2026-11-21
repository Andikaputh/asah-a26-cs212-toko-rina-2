import axios from 'axios';
import { money } from './order.js';

export function explainError(error, online = globalThis.navigator?.onLine !== false) {
  if (error.status) return `${error.message} (${error.code || error.status})${error.requestId ? ` | ID permintaan: ${error.requestId}` : ''}`;
  if (!error.code && error.message) return error.message;
  if (!online) return 'Browser melaporkan koneksi internet terputus. Server LAN mungkin tetap dapat diakses. Coba ulang; jangan buat pesanan baru saat hasil belum pasti.';
  return 'Backend tidak dapat dijangkau atau permintaan melewati batas waktu. Periksa alamat server dan jaringan LAN. Status internet browser bukan bukti backend tersedia.';
}
function verifyMoney(data) {
  const orders = data?.orders || (data?.order ? [data.order] : data?.items && 'total' in data ? [data] : []);
  for (const order of orders) {
    money(order.total);
    for (const line of order.items) { money(line.unit_price); money(line.line_total); }
  }
  for (const product of data?.products || []) money(product.unit_price);
  return data;
}
export function createApi({ baseURL = '/api/v1', timeout = 10000 } = {}) {
  const client = axios.create({ baseURL, timeout, headers: { Accept: 'application/json' } });
  let token = null;
  async function request(method, url, data, extra = {}) {
    try {
      const result = await client.request({ method, url, ...(data === undefined ? {} : { data }), ...extra,
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...extra.headers } });
      if (!result.data || !result.data.data || typeof result.data.data !== 'object' || typeof result.data.request_id !== 'string') throw new Error('Respons backend tidak sesuai kontrak v1.');
      return verifyMoney(result.data.data);
    } catch (cause) {
      const body = cause.response?.data;
      const error = new Error(body?.error?.message || cause.message);
      error.code = body?.error?.code || cause.code;
      error.status = cause.response?.status;
      error.requestId = body?.request_id;
      throw error;
    }
  }
  const page = cursor => ({ params: { limit: 100, ...(cursor ? { cursor } : {}) } });
  return {
    setToken(value) { token = value; },
    login(credentials) { return request('POST', '/auth/sessions', credentials); },
    logout() { return request('DELETE', '/auth/sessions/current'); },
    products(cursor) { return request('GET', '/products', undefined, page(cursor)); },
    orders(cursor) { return request('GET', '/orders', undefined, page(cursor)); },
    order(id) { return request('GET', `/orders/${encodeURIComponent(id)}`); },
    createOrder(payload) { return request('POST', '/orders', payload, { headers: { 'Idempotency-Key': payload.client_request_id } }); },
    issueReceipt(id) { return request('POST', `/orders/${encodeURIComponent(id)}/receipt`); },
  };
}
