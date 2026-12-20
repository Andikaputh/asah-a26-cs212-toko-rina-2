import { canWarmupRead } from './warmupPolicy.js';
/**
 * session.js
 * Sesi login tunggal aplikasi. Server yang menentukan identitas, peran dan izin.
 *
 *  - Satu origin dengan server: cookie HttpOnly, token tidak pernah terlihat JavaScript.
 *  - APK / HP yang dipasangkan ke IP kasir (beda origin): token bearer, hanya di memori dan
 *    hanya dikirim ke alamat server yang menerbitkannya.
 */
const PUBLIC = [/^\/api\/health$/, /^\/api\/settings$/, /^\/api\/users\/(login|register)$/];
/** Data toko milik pengguna sebelumnya tidak boleh terbaca akun berikutnya di perangkat sama. */
const SHARED_CACHE = /^pos_(cached_|user_list$|work_shifts$|matrix_perms_)/;

export class SessionError extends Error {
  constructor(message, status, code) { super(message); Object.assign(this, { status, code, isHttpError: true }); }
}

export function createSession({ getBase, onExpired = () => {}, fetchImpl = (...args) => fetch(...args), storage = globalThis.localStorage }) {
  let token = null, base = null, user = null, capabilities = [], granted = [], generation = 0, ending = Promise.resolve();
  const path = endpoint => endpoint.split('?')[0];

  function clear() { token = null; base = null; user = null; capabilities = []; granted = []; generation++; }
  function clearSharedCache() {
    for (const key of Object.keys(storage || {})) if (SHARED_CACHE.test(key)) storage.removeItem(key);
  }

  /** fetch ke server toko. Melempar bila jaringan gagal; respons dikembalikan apa adanya. */
  async function request(endpoint, options = {}) {
    const target = getBase(), current = generation;
    const headers = { ...(options.headers || {}) };
    if (token && target === base) headers.Authorization = `Bearer ${token}`;
    const response = await fetchImpl(target + endpoint, { cache: 'no-store', credentials: target ? 'omit' : 'same-origin', ...options, headers });
    if (response.status === 401 && user && current === generation && !PUBLIC.some(p => p.test(path(endpoint)))) { clear(); onExpired(); }
    return response;
  }

  async function login(username, pin) {
    await ending; // logout lama tidak boleh menghapus cookie sesi yang baru
    const target = getBase();
    let response, value = {};
    try {
      response = await fetchImpl(`${target}/api/users/login`, {
        method: 'POST', cache: 'no-store', credentials: target ? 'omit' : 'same-origin',
        headers: { 'Content-Type': 'application/json', ...(target ? { 'X-Rina-Client': 'native' } : {}) },
        body: JSON.stringify({ username, pin }),
      });
    } catch { throw new SessionError('Server toko tidak dapat dihubungi. Pastikan server menyala dan perangkat berada di Wi-Fi yang sama.', 0, 'OFFLINE'); }
    try { value = await response.json(); } catch { /* respons bukan JSON ditangani di bawah */ }
    if (!response.ok || !value.success || !value.user) throw new SessionError(value.message || value.error || `Login gagal (HTTP ${response.status}).`, response.status, value.code);
    if (target && !value.token) throw new SessionError('Aplikasi server kasir belum diperbarui ke versi dengan login aman. Perbarui aplikasi di tablet/laptop kasir.', 426, 'SERVER_OUTDATED');
    generation++;
    token = target ? value.token : null; base = target; user = value.user; capabilities = value.capabilities || []; granted = Array.isArray(value.granted) ? value.granted : [];
    if (storage?.getItem('pos_cache_owner') !== user.id) { clearSharedCache(); storage?.setItem('pos_cache_owner', user.id); }
    return value;
  }

  function logout() {
    if (!user) return ending;
    const target = base, bearer = token;
    clear();
    ending = fetchImpl(`${target}/api/session/logout`, { method: 'POST', credentials: target ? 'omit' : 'same-origin', headers: { 'Content-Type': 'application/json', ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}) }, body: '{}', signal: AbortSignal.timeout(5000) })
      .catch(() => { /* sesi di server berakhir sendiri */ });
    return ending;
  }

  return {
    request, login, logout, clear, clearSharedCache,
    isPublic: endpoint => PUBLIC.some(p => p.test(path(endpoint))),
    supports: name => capabilities.includes(name),
    canWarmupRead: endpoint => canWarmupRead(user, granted, endpoint),
    get generation() { return generation; },
    get active() { return Boolean(user); },
    get user() { return user; },
    /** Token untuk pesan AUTH WebSocket; null bila sesi memakai cookie. */
    get socketToken() { return token; },
  };
}
