/**
 * security.js
 * Satu-satunya lapisan sesi & otorisasi backend, dipakai mode toko maupun mode
 * development RinaInsight.
 *
 *  - Browser same-origin memakai cookie HttpOnly; JavaScript tidak pernah melihat token.
 *  - Aplikasi Android / HP yang dipasangkan berada di origin lain, sehingga meminta token
 *    bearer (hanya disimpan di memori aplikasi) lewat header X-Rina-Client: native.
 *  - Peran & status akun dibaca ulang dari database pada setiap permintaan.
 */
const crypto = require('node:crypto');
const os = require('node:os');
const { findRoute, permissionsFor, isAdministrator } = require('./policy');
const { withoutCost, findUnsafeText } = require('./sanitize');
const { hashSecret, verifySecret, isHashed, isFactorySecret } = require('./credentials');

const COOKIE = 'trina_session';
const NATIVE_ORIGINS = ['http://localhost', 'https://localhost', 'capacitor://localhost'];
const CAPABILITIES = ['atomic-replace'];
const MINUTE = 60000;
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function createLimiter({ max, windowMs, now }) {
  const entries = new Map();
  const current = key => {
    const entry = entries.get(key);
    if (entry && entry.until > now()) return entry;
    if (entries.size > 5000) for (const [name, value] of entries) if (value.until <= now()) entries.delete(name);
    const fresh = { count: 0, until: now() + windowMs };
    entries.set(key, fresh);
    return fresh;
  };
  return {
    blocked: key => current(key).count >= max,
    hit: key => { current(key).count++; },
    clear: key => entries.delete(key),
  };
}

function lanOrigins(ports) {
  const hosts = ['localhost', '127.0.0.1'];
  for (const list of Object.values(os.networkInterfaces())) for (const net of list || []) if (net.family === 'IPv4' && !net.internal) hosts.push(net.address);
  return hosts.flatMap(host => ports.map(port => `http://${host}:${port}`));
}

function createSecurity({ db, now = () => Date.now(), ttlMs = 12 * 60 * MINUTE, origins, env = process.env } = {}) {
  if (!db) throw Error('SECURITY_DATABASE_REQUIRED');
  const sessions = new Map(), revokedListeners = new Set();
  const loginByIp = createLimiter({ max: 10, windowMs: MINUTE, now });
  const loginByUser = createLimiter({ max: 20, windowMs: 15 * MINUTE, now });
  const registerByIp = createLimiter({ max: 5, windowMs: 10 * MINUTE, now });
  const verifyByUser = createLimiter({ max: 5, windowMs: 5 * MINUTE, now });
  const row = (sql, args = []) => new Promise((resolve, reject) => db.get(sql, args, (err, value) => err ? reject(err) : resolve(value)));
  const exec = (sql, args = []) => new Promise((resolve, reject) => db.run(sql, args, err => err ? reject(err) : resolve()));
  const metadata = async key => {
    // Tabel belum ada / JSON rusak diperlakukan kosong: berlaku izin bawaan yang ketat.
    try { return JSON.parse((await row('SELECT value FROM app_metadata WHERE key = ?', [key]))?.value || '{}') || {}; } catch { return {}; }
  };

  const configured = origins || String(env.APP_ALLOWED_ORIGINS || '').split(',').map(v => v.trim().replace(/\/$/, '')).filter(Boolean);
  const isAllowedOrigin = origin => {
    if (!origin) return false;
    if (configured.includes(origin)) return true;
    if (origins || (env.NODE_ENV === 'production' && configured.length)) return false;
    // Toko offline: halaman yang disajikan perangkat ini sendiri di jaringan lokal.
    return NATIVE_ORIGINS.includes(origin) || lanOrigins([env.PORT || 5001, 5000, 5001, 5173]).includes(origin);
  };

  const cookieToken = req => (req.headers.cookie || '').split(';').map(v => v.trim()).find(v => v.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
  const bearerToken = req => /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization || '')?.[1];
  const publicUser = u => ({ id: u.id, name: u.name, username: u.username, role: u.role, status: u.status });
  const setCookie = (req, res, value, maxAge) => {
    const secure = req.secure || env.COOKIE_SECURE === 'true' ? '; Secure' : '';
    res.setHeader('Set-Cookie', `${COOKIE}=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure}`);
  };

  function destroy(token) {
    if (!token || !sessions.delete(token)) return;
    for (const listener of revokedListeners) listener(token);
  }
  function revokeUser(userId, exceptToken) {
    for (const [token, record] of sessions) if (record.id === userId && token !== exceptToken) destroy(token);
  }

  async function principalFor(token) {
    const record = sessions.get(token);
    if (!record) return null;
    if (record.expires <= now()) { destroy(token); return null; }
    const user = await row('SELECT id,name,username,role,status FROM users WHERE id=?', [record.id]);
    if (!user || user.status !== 'active') { destroy(token); return null; }
    const admin = isAdministrator(user.role), granted = permissionsFor(user.role, admin ? {} : await metadata('matrix_perms_json'));
    const principal = { ...publicUser(user), identity: user.id + ':' + user.role, authenticated: true, display_name: user.name, permissions: admin ? ['market:read', 'market:analyze'] : [] };
    // Tidak ikut terserialisasi ke respons.
    Object.defineProperties(principal, {
      isAdmin: { value: admin }, token: { value: token }, record: { value: record },
      can: { value: (...names) => admin || names.some(name => granted.has(name)) },
      granted: { value: granted ? [...granted] : null },
    });
    return principal;
  }
  const authenticate = async req => req.principal || principalFor(bearerToken(req) || cookieToken(req));
  // Input pembelian dan laporan laba memang memuat modal, jadi izin itu juga membukanya.
  const canSeeCost = principal => Boolean(principal?.can('mat-m-hpp', 'mat-b-input', 'mat-d-laba', 'mat-s-mutasi-nilai'));

  function adaptResponse(req, res) {
    const json = res.json.bind(res);
    res.json = body => {
      let value = body;
      if (res.statusCode === 500) {
        const reference = crypto.randomBytes(4).toString('hex');
        console.error(`❌ [${reference}] ${req.method} ${req.baseUrl}${req.path}:`, body?.error || body?.message || 'kesalahan tak dikenal');
        value = { success: false, code: 'INTERNAL_ERROR', error: `Terjadi kesalahan pada server (kode ${reference}). Coba lagi atau hubungi Admin.` };
      } else if (req.principal && !canSeeCost(req.principal)) value = withoutCost(body);
      return json(value);
    };
  }

  /** Middleware untuk app.use('/api', gate): tolak semua yang tidak terdaftar. */
  async function gate(req, res, next) {
    if (req.method === 'OPTIONS') return next();
    res.set('Cache-Control', 'no-store');
    const deny = (status, code, message) => res.status(status).json({ success: false, code, message });
    try {
      const route = findRoute(req.method, req.path);
      if (route?.access === 'self') return next();
      const isPublic = route?.access === 'public';
      const principal = await authenticate(req);
      if (principal) req.principal = principal;
      if (!isPublic && !principal) return deny(401, 'UNAUTHENTICATED', 'Sesi tidak ada atau sudah berakhir. Silakan login kembali.');
      if (!route) return deny(404, 'ROUTE_NOT_FOUND', 'Alamat API tidak dikenal.');
      if (!SAFE_METHODS.has(req.method)) {
        const origin = req.headers.origin;
        if (origin ? !isAllowedOrigin(origin) : !bearerToken(req)) return deny(403, 'ORIGIN_REJECTED', 'Permintaan dari alamat ini tidak diizinkan.');
      }
      if (route.path === '/users/register' && !principal?.isAdmin && !['kasir', 'pencatat'].includes(req.body?.role || 'kasir')) return deny(403, 'FORBIDDEN', 'Peran akun tidak diizinkan.');
      if ((route.access === 'admin' && !principal.isAdmin) || (Array.isArray(route.access) && !principal.can(...route.access))) return deny(403, 'FORBIDDEN', 'Akun Anda tidak memiliki hak akses untuk tindakan ini.');
      if (route.elevated && !(principal.record.adminVerifiedUntil > now())) return deny(403, 'ADMIN_VERIFICATION_REQUIRED', 'Verifikasi ulang PIN Admin diperlukan sebelum tindakan ini.');
      if (!SAFE_METHODS.has(req.method) && route.path !== '/reports/export-save' && !Buffer.isBuffer(req.body)) {
        const unsafe = findUnsafeText(req.body);
        if (unsafe !== null) return deny(400, 'INVALID_TEXT', `Isian "${String(unsafe).slice(0, 40)}" mengandung karakter atau kode yang tidak diizinkan.`);
      }
      adaptResponse(req, res);
      next();
    } catch (error) {
      console.error('❌ [Keamanan] Pemeriksaan sesi gagal:', error.message);
      res.status(503).json({ success: false, code: 'SESSION_BACKEND_UNAVAILABLE', message: 'Layanan sesi belum tersedia.' });
    }
  }

  const isMainAdmin = user => user.username?.toLowerCase() === 'admin' || user.id === 'usr_admin_01';
  async function matchesUser(user, secret) {
    if (await verifySecret(secret, user?.pin)) return true;
    if (!user || !isAdministrator(user.role) || !isMainAdmin(user)) return false;
    // Admin utama juga boleh memakai password login / PIN otorisasi dari menu keamanan.
    const stored = await metadata('admin_security_json');
    return Boolean((stored.password && await verifySecret(secret, stored.password)) || (stored.pin && await verifySecret(secret, stored.pin)));
  }
  /** PIN/password salah satu administrator aktif. Kredensial bawaan pabrik selalu ditolak. */
  async function verifyAdminSecret(secret) {
    if (typeof secret !== 'string' || !secret.trim() || secret.length > 100 || isFactorySecret(secret)) return false;
    const admins = await new Promise((resolve, reject) => db.all("SELECT id,username,pin,role FROM users WHERE role='admin' AND status='active'", [], (err, rows) => err ? reject(err) : resolve(rows)));
    for (const user of admins) if (await matchesUser(user, secret.trim())) return true;
    return false;
  }

  async function login(req, res) {
    res.set('Cache-Control', 'no-store');
    const deny = (status, code, message) => res.status(status).json({ success: false, code, message });
    if (!isAllowedOrigin(req.headers.origin)) return deny(403, 'ORIGIN_REJECTED', 'Login dari alamat ini tidak diizinkan.');
    const { username, pin } = req.body || {};
    if (typeof username !== 'string' || typeof pin !== 'string' || !username || !pin || username.length > 80 || pin.length > 100 || Object.keys(req.body).some(key => !['username', 'pin'].includes(key))) return deny(400, 'INVALID_LOGIN', 'Isi username dan password / PIN.');
    const ip = req.ip || req.socket.remoteAddress, account = username.toLowerCase();
    if (loginByIp.blocked(ip) || loginByUser.blocked(account)) return deny(429, 'LOGIN_RATE_LIMIT', 'Terlalu banyak percobaan login. Tunggu beberapa menit lalu coba lagi.');
    loginByIp.hit(ip);
    try {
      const user = await row('SELECT id,name,username,pin,role,status FROM users WHERE LOWER(username)=LOWER(?)', [username]);
      if (!user && !(await row('SELECT id FROM users LIMIT 1'))) return deny(409, 'SETUP_REQUIRED', 'Belum ada akun. Jalankan "npm run admin:setup" di folder fullstack/backend untuk membuat Admin pertama.');
      if (!await matchesUser(user, pin)) { loginByUser.hit(account); return deny(401, 'UNAUTHENTICATED', 'Username atau password / PIN salah.'); }
      if (user.status !== 'active') return deny(403, 'ACCOUNT_INACTIVE', user.status === 'pending' ? 'Akun masih menunggu persetujuan Admin.' : 'Akun dinonaktifkan. Hubungi Admin.');
      if (isFactorySecret(pin)) return deny(403, 'FACTORY_CREDENTIAL', user.role === 'admin'
        ? 'PIN bawaan pabrik tidak lagi diizinkan. Jalankan "npm run admin:setup" di folder fullstack/backend untuk membuat PIN Admin baru.'
        : 'PIN bawaan / terlalu mudah tidak diizinkan. Minta Admin mengganti PIN akun ini.');
      if (!isHashed(user.pin) && await verifySecret(pin, user.pin)) await exec('UPDATE users SET pin=? WHERE id=?', [await hashSecret(pin), user.id]);
      destroy(cookieToken(req)); destroy(bearerToken(req));
      for (const [token, record] of sessions) if (record.expires <= now()) destroy(token);
      const token = crypto.randomBytes(32).toString('hex');
      sessions.set(token, { id: user.id, expires: now() + ttlMs, adminVerifiedUntil: 0 });
      loginByIp.clear(ip); loginByUser.clear(account);
      const principal = await principalFor(token);
      const body = { success: true, user: publicUser(user), granted: principal.granted, capabilities: CAPABILITIES, expires_in: Math.floor(ttlMs / 1000) };
      if (req.headers['x-rina-client'] === 'native') body.token = token;
      else setCookie(req, res, token, Math.ceil(ttlMs / 1000));
      res.json(body);
    } catch (error) {
      console.error('❌ [Login] Gagal:', error.message);
      deny(503, 'SESSION_BACKEND_UNAVAILABLE', 'Layanan login belum tersedia.');
    }
  }

  async function session(req, res) {
    res.set('Cache-Control', 'no-store');
    try {
      const principal = await authenticate(req);
      if (!principal) return res.status(401).json({ code: 'UNAUTHENTICATED' });
      res.json({ ...principal, granted: principal.granted, capabilities: CAPABILITIES });
    } catch { res.status(503).json({ code: 'SESSION_BACKEND_UNAVAILABLE' }); }
  }
  function logout(req, res) {
    res.set('Cache-Control', 'no-store');
    const origin = req.headers.origin;
    if (origin ? !isAllowedOrigin(origin) : !bearerToken(req)) return res.status(403).json({ code: 'ORIGIN_REJECTED' });
    destroy(bearerToken(req)); destroy(cookieToken(req));
    setCookie(req, res, '', 0);
    res.json({ logged_out: true });
  }
  function limitRegistration(req, res, next) {
    const ip = req.ip || req.socket.remoteAddress;
    if (registerByIp.blocked(ip)) return res.status(429).json({ success: false, code: 'REGISTER_RATE_LIMIT', message: 'Terlalu banyak pendaftaran. Coba lagi beberapa menit.' });
    registerByIp.hit(ip); next();
  }
  /** Verifikasi PIN Admin dari sesi mana pun; hasilnya hanya berlaku untuk sesi itu. */
  async function verifyAdmin(req, res) {
    const key = req.principal.id;
    if (verifyByUser.blocked(key)) return res.status(429).json({ success: false, code: 'VERIFY_RATE_LIMIT', message: 'Terlalu banyak percobaan PIN Admin. Tunggu 5 menit.' });
    try {
      if (!await verifyAdminSecret(req.body?.secret)) {
        verifyByUser.hit(key);
        // 403, bukan 401: sesi pengguna masih sah, hanya PIN Admin yang salah.
        return res.status(403).json({ success: false, code: 'ADMIN_SECRET_REJECTED', message: 'Password atau PIN Admin salah!' });
      }
      verifyByUser.clear(key);
      req.principal.record.adminVerifiedUntil = now() + 5 * MINUTE;
      res.json({ success: true });
    } catch (error) { res.status(500).json({ success: false, error: error.message }); }
  }
  /** Persetujuan Admin sekali pakai, mis. diskon di atas batas kasir. */
  function consumeAdminApproval(principal) {
    if (!(principal?.record.adminVerifiedUntil > now())) return false;
    principal.record.adminVerifiedUntil = 0;
    return true;
  }

  const corsOptions = {
    origin: (origin, done) => done(null, isAllowedOrigin(origin)),
    credentials: true, methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'], maxAge: 600,
    allowedHeaders: ['Content-Type', 'Authorization', 'Cache-Control', 'Pragma', 'X-Rina-Client'],
  };
  function headers(req, res, next) {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin', 'Permissions-Policy': 'camera=(self), microphone=(), geolocation=()' });
    if (req.secure) res.set('Strict-Transport-Security', 'max-age=15552000');
    next();
  }

  return { gate, login, session, logout, headers, corsOptions, limitRegistration, verifyAdmin, verifyAdminSecret, consumeAdminApproval,
    authenticate, principalFor, cookieToken, isAllowedOrigin, canSeeCost, revokeUser, onRevoke: listener => revokedListeners.add(listener) };
}

module.exports = { createSecurity, COOKIE };
