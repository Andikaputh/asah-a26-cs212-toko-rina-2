const express = require('express');
const Joi = require('joi');
const { randomUUID, randomBytes, createHash, timingSafeEqual } = require('node:crypto');
const { hashPassword } = require('./database.cjs');
const orders = require('./orders.cjs');
const tokenHash = token => createHash('sha256').update(token).digest('hex');
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
function fail(status, code, message) { return Object.assign(new Error(message), { status, code }); }
function validate(schema, value) {
  const result = schema.validate(value, { convert: false, abortEarly: true, allowUnknown: false });
  if (result.error) throw fail(422, 'validation_error', 'Request fields do not match the v1 contract');
  return result.value;
}
const encodeCursor = value => Buffer.from(JSON.stringify(value)).toString('base64url');
function pageInput(query) {
  const input = validate(Joi.object({ limit: Joi.string().pattern(/^(?:[1-9]|[1-9][0-9]|100)$/), cursor: Joi.string().max(1024) }), query);
  let cursor = null;
  if (input.cursor) {
    try {
      cursor = JSON.parse(Buffer.from(input.cursor, 'base64url').toString('utf8'));
      if (!Array.isArray(cursor) || cursor.length !== 2 || cursor.some(v => typeof v !== 'string' || !v || v.length > 128) || encodeCursor(cursor) !== input.cursor) throw new Error();
    } catch { throw fail(422, 'validation_error', 'Invalid pagination cursor'); }
  }
  return { limit: input.limit ? Number(input.limit) : 20, cursor };
}
function createApp(db) {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => { req.requestId = randomUUID(); res.set('Cache-Control', 'no-store'); res.set('X-Content-Type-Options', 'nosniff'); next(); });
  const allowedOrigins = new Set((process.env.V1_ALLOWED_ORIGINS ?? 'http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173').split(',').map(value => value.trim()).filter(Boolean));
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && !allowedOrigins.has(origin)) return next(fail(403, 'forbidden', 'Browser origin is not allowed'));
    if (origin) { res.set('Access-Control-Allow-Origin', origin); res.vary('Origin'); res.set('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS'); res.set('Access-Control-Allow-Headers', 'Authorization,Content-Type,Idempotency-Key'); }
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });
  app.use(express.json({ limit: '32kb', strict: true }));
  const loginWindows = new Map();
  app.use('/api/v1/auth/sessions', (req, res, next) => {
    if (req.method !== 'POST' || req.path !== '/') return next();
    const now = Date.now();
    for (const [key, bucket] of loginWindows) if (bucket.until <= now) loginWindows.delete(key);
    const key = req.socket.remoteAddress; // trust proxy is disabled: forwarded IP cannot bypass the limiter.
    let bucket = loginWindows.get(key);
    if (!bucket && loginWindows.size >= 1024) return next(fail(429, 'rate_limited', 'Too many login attempts'));
    if (!bucket) { bucket = { count: 0, until: now + 600000 }; loginWindows.set(key, bucket); }
    if (++bucket.count > 60) { res.set('Retry-After', String(Math.ceil((bucket.until - now) / 1000))); return next(fail(429, 'rate_limited', 'Too many login attempts')); }
    next();
  });
  const send = (req, res, data, status = 200) => res.status(status).json({ data, request_id: req.requestId });
  app.get('/api/v1/health', (req, res) => send(req, res, { status: 'ok', service: 'fs', version: '1.0.0' }));
  app.post('/api/v1/auth/sessions', wrap(async (req, res) => {
    const input = validate(Joi.object({ username: Joi.string().min(1).max(128).required(), password: Joi.string().min(1).max(1000).required() }).required(), req.body);
    const user = await db('v1_users').where({ username: input.username }).first();
    const digest = await hashPassword(input.password, user ? user.password_salt : 'invalid-user-fixed-dummy-salt');
    if (!user || !timingSafeEqual(Buffer.from(digest, 'hex'), Buffer.from(user.password_hash, 'hex'))) throw fail(401, 'unauthorized', 'Invalid username or password');
    const token = randomBytes(32).toString('base64url');
    await db('v1_sessions').insert({ token_hash: tokenHash(token), user_id: user.user_id, expires_at: Date.now() + 28800000 });
    send(req, res, { access_token: token, token_type: 'Bearer', expires_in: 28800, user: { user_id: user.user_id, role: user.role } }, 201);
  }));
  app.use('/api/v1', wrap(async (req, res, next) => {
    const match = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(req.headers.authorization || '');
    if (!match) throw fail(401, 'unauthorized', 'Authentication required');
    const user = await db('v1_sessions as s').join('v1_users as u', 'u.user_id', 's.user_id')
      .where('s.token_hash', tokenHash(match[1])).where('s.expires_at', '>', Date.now()).select('u.user_id', 'u.role').first();
    if (!user || !['petugas', 'kasir', 'admin'].includes(user.role)) throw fail(401, 'unauthorized', 'Session invalid or expired');
    req.user = user; req.tokenHash = tokenHash(match[1]); next();
  }));
  // Additive convenience endpoint; canonical logout remains DELETE on this path.
  app.get('/api/v1/auth/sessions/current', (req, res) => send(req, res, req.user));
  app.delete('/api/v1/auth/sessions/current', wrap(async (req, res) => {
    await db('v1_sessions').where({ token_hash: req.tokenHash }).delete();
    send(req, res, { revoked: true });
  }));
  app.get('/api/v1/products', wrap(async (req, res) => {
    const { limit, cursor } = pageInput(req.query);
    let query = db('v1_products').orderBy('product_id').orderBy('unit').limit(limit + 1);
    if (cursor) query = query.where(function () { this.where('product_id', '>', cursor[0]).orWhere(function () { this.where('product_id', cursor[0]).where('unit', '>', cursor[1]); }); });
    const rows = await query;
    const products = rows.slice(0, limit);
    send(req, res, { products, next_cursor: rows.length > limit ? encodeCursor([products.at(-1).product_id, products.at(-1).unit]) : null });
  }));
  app.post('/api/v1/orders', wrap(async (req, res) => {
    const body = validate(orders.schema, req.body);
    if (req.headers['idempotency-key'] !== undefined && req.headers['idempotency-key'] !== body.client_request_id) throw fail(400, 'invalid_request', 'Idempotency-Key must match client_request_id');
    const result = await orders.createOrder(db, body, req.user);
    send(req, res, result.order, result.created ? 201 : 200);
  }));
  app.get('/api/v1/orders', wrap(async (req, res) => {
    const { limit, cursor } = pageInput(req.query);
    const query = db('v1_orders').orderBy('created_at', 'desc').orderBy('order_id', 'desc').limit(limit + 1);
    if (req.user.role === 'petugas') query.where({ creator_user_id: req.user.user_id });
    if (cursor) query.where(function () { this.where('created_at', '<', cursor[0]).orWhere(function () { this.where('created_at', cursor[0]).where('order_id', '<', cursor[1]); }); });
    const rows = await query;
    const page = await Promise.all(rows.slice(0, limit).map(row => orders.readOrder(db, row.order_id, req.user)));
    send(req, res, { orders: page, next_cursor: rows.length > limit ? encodeCursor([page.at(-1).created_at, page.at(-1).order_id]) : null });
  }));
  app.get('/api/v1/orders/:order_id', wrap(async (req, res) => {
    send(req, res, await orders.readOrder(db, req.params.order_id, req.user));
  }));
  app.post('/api/v1/orders/:order_id/receipt', wrap(async (req, res) => {
    if (!['kasir', 'admin'].includes(req.user.role)) throw fail(403, 'forbidden', 'Cashier or admin role required');
    if (Number(req.headers['content-length'] || 0) > 0 || req.headers['transfer-encoding']) throw fail(422, 'validation_error', 'Receipt endpoint does not accept a body');
    send(req, res, await orders.issueReceipt(db, req.params.order_id, req.user));
  }));
  for (const route of ['/assistant/intent', '/assistant/draft']) app.post(`/api/v1${route}`, (req, res, next) => {
    try { validate(Joi.object({ text: Joi.string().min(1).max(1000).pattern(/\S/).required() }).required(), req.body); throw fail(503, 'service_unavailable', 'AI integration is not configured; manual order remains available'); } catch (error) { next(error); }
  });
  app.get('/api/v1/analytics/process', (req, res) => {
    if (req.user.role !== 'admin') throw fail(403, 'forbidden', 'Admin role required');
    throw fail(503, 'service_unavailable', 'Process measurements are not configured');
  });
  app.use((req, res) => { throw fail(404, 'not_found', 'Resource not found'); });
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    const status = error.type === 'entity.too.large' ? 413 : error.type === 'entity.parse.failed' ? 400 : error.status || 503;
    const code = error.type === 'entity.too.large' ? 'payload_too_large' : error.type === 'entity.parse.failed' ? 'invalid_request' : error.code && error.status ? error.code : 'service_unavailable';
    res.status(status).json({ request_id: req.requestId, error: { code, message: error.status && error.code ? error.message : status === 400 ? 'Malformed JSON body' : status === 413 ? 'Request body too large' : 'Service temporarily unavailable' } });
  });
  return app;
}
module.exports = { createApp };
