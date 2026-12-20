/**
 * apiClient.js [PERAN: FULLSTACK FRONTEND]
 * Instance terpusat Axios untuk seluruh networking call ke Backend Express (`/api/v1` & `/api`),
 * dilengkapi timeout, header anti-cache, dan error interceptor terstandar.
 */

import axios from 'axios';

export function resolveFrontendApiBase() {
  if (typeof window !== 'undefined' && typeof window.getApiBase === 'function') {
    return window.getApiBase();
  }
  const pairedIp = typeof localStorage !== 'undefined' ? localStorage.getItem('tokorina_server_ip') : '';
  const pairedPort = (typeof localStorage !== 'undefined' && localStorage.getItem('tokorina_server_port')) || '5002';
  if (pairedIp && pairedIp.trim() !== '') return `http://${pairedIp.trim()}:${pairedPort}`;
  if (typeof window !== 'undefined' && window.location) {
    const { protocol, port } = window.location;
    if (protocol.startsWith('http') && (port === '5173' || port === '5002' || port === '5000')) return '';
  }
  return 'http://localhost:5002';
}

export const apiClient = axios.create({
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    Pragma: 'no-cache',
  },
});

apiClient.interceptors.request.use((config) => {
  config.baseURL = resolveFrontendApiBase();
  const activeStore = (typeof localStorage !== 'undefined' && localStorage.getItem('tokorina_active_store_id')) || 'TOKO-RINA-2';
  config.headers = config.headers || {};
  config.headers['X-Store-Id'] = activeStore;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const serverMsg = error?.response?.data?.message || error?.response?.data?.error;
    const normalized = new Error(serverMsg || error.message || (status ? `HTTP ${status}` : 'Network Error'));
    normalized.status = status || 0;
    normalized.data = error?.response?.data;
    return Promise.reject(normalized);
  }
);

export async function axiosJsonRequest(endpoint, options = {}) {
  const method = String(options.method || 'GET').toUpperCase();
  const sep = endpoint.includes('?') ? '&' : '?';
  const url = method === 'GET' ? `${endpoint}${sep}_t=${Date.now()}` : endpoint;
  let data;
  if (options.body !== undefined) {
    if (typeof options.body === 'string') {
      try {
        data = JSON.parse(options.body);
      } catch (_) {
        data = options.body;
      }
    } else {
      data = options.body;
    }
  }
  const resp = await apiClient.request({
    url,
    method,
    headers: options.headers || {},
    data,
  });
  return resp.data;
}

export default apiClient;
