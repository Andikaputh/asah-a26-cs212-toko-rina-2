/**
 * server.js
 * Entry point server backend Express + SQLite + WebSocket Toko Rina 2 POS.
 */

const fs = require('fs');
const path = require('path');

// Tangkap unhandled error agar server backend TIDAK PERNAH mati / crash mendadak
process.on('uncaughtException', (err) => {
  console.error('⚠️ [Server Guard] Uncaught Exception terdeteksi (Server tetap aktif):', err.message);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('⚠️ [Server Guard] Unhandled Rejection terdeteksi (Server tetap aktif):', reason);
});

const envPath = fs.existsSync(path.resolve(__dirname, '../.env'))
  ? path.resolve(__dirname, '../.env')
  : path.resolve(__dirname, '../../.env');
require('dotenv').config({ path: envPath });

const express = require('express');
const http = require('http');
const cors = require('cors');
const db = require('./database/dbConnection');
const {
  initWebSocket,
  recordAndBroadcastOrder,
  getPendingOrders,
  removePendingOrder,
} = require('./services/localSocketSync');
const {
  listApprovedTelegramOrdersForKasir,
  markTelegramOrderPulledByInvoice,
  startTelegramBotPolling,
} = require('../../integration-fs-bridge/telegramOrderBridge');

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 5002;

// Middleware
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Cache-Control', 'Pragma']
}));
app.options('*', cors());
app.use(express.json({ limit: '50mb' }));
if(process.env.RINA_UNIFIED_DEVELOPMENT==='true')require('./integrations/rinainsight/mainApplication.cjs').mount(app,db);

// Anti-Cache Middleware agar browser TIDAK PERNAH meng-cache respons API
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  next();
});

// Real-Time Activity Logger Middleware untuk Terminal Backend
const { activityLoggerMiddleware } = require('./middleware/activityLogger');
app.use(activityLoggerMiddleware);

// Endpoint Khusus Event Aktivitas UI dari Frontend
app.post('/api/activity-log', (req, res) => {
  res.json({ success: true, logged_at: new Date().toISOString() });
});

// Reverse-Proxy ringan ke FastAPI AI Service (/ai/docs, /ai/openapi.json, /ai/api/v1/*)
app.use('/ai', async (req, res) => {
  const aiBase = (process.env.AI_FASTAPI_URL || 'http://127.0.0.1:8000').trim().replace(/\/$/, '');
  const targetUrl = `${aiBase}${req.url || '/'}`;
  try {
    const headers = { 'content-type': req.headers['content-type'] || 'application/json' };
    const init = { method: req.method, headers, signal: AbortSignal.timeout(15000) };
    if (req.method !== 'GET' && req.method !== 'HEAD' && req.body !== undefined) {
      init.body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    }
    const upstream = await fetch(targetUrl, init);
    res.status(upstream.status);
    const ct = upstream.headers.get('content-type');
    if (ct) res.setHeader('content-type', ct);
    const buf = Buffer.from(await upstream.arrayBuffer());
    res.send(buf);
  } catch (err) {
    res.status(502).json({ success: false, message: `FastAPI AI service tidak terjangkau: ${err.message}` });
  }
});

// Inisialisasi WebSocket Sync Server (Port 8080 bersamaan dengan HTTP)
if(process.env.RINA_UNIFIED_DEVELOPMENT!=='true')initWebSocket(server);

// Health Check & Info Sistem (tersedia di /api/health & /api/v1/health)
const healthHandler = (req, res) => {
  res.json({
    status: 'ONLINE_OFFLINE_READY',
    store: 'Toko Rina 2 POS',
    team: 'A26-CS212',
    apiVersion: 'v1',
    mode: process.env.VITE_APP_MODE || 'OFFLINE',
    time: new Date().toISOString(),
  });
};
app.get('/api/health', healthHandler);
app.get('/api/v1/health', healthHandler);

// Endpoint Info Jaringan & QR Code Pairing Wi-Fi Direct Kasir (Offline)
const os = require('os');
app.get('/api/network/pairing-info', (req, res) => {
  const nets = os.networkInterfaces();
  const candidates = [];

  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        const lowerName = name.toLowerCase();
        const isVirtual =
          lowerName.includes('vethernet') ||
          lowerName.includes('vmware') ||
          lowerName.includes('virtualbox') ||
          lowerName.includes('wsl') ||
          lowerName.includes('docker') ||
          net.address.startsWith('192.168.56.');
        const isWifiOrHotspot =
          lowerName.includes('wi-fi') ||
          lowerName.includes('wifi') ||
          lowerName.includes('wlan') ||
          lowerName.includes('local area connection*');
        const score = (isVirtual ? -10 : 10) + (isWifiOrHotspot ? 5 : 0) + (net.address.startsWith('192.168.') ? 3 : 0);
        candidates.push({ address: net.address, name, score });
      }
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  const picked = candidates[0] || { address: '127.0.0.1', name: 'Localhost' };
  const localIp = picked.address;
  const ifName = picked.name;

  // Payload ringkas agar QR lebih mudah dibaca kamera HP offline
  const payload = {
    app: 'TokoRina2POS',
    type: 'PAIRING',
    ip: localIp,
    port: Number(PORT),
  };

  res.json({
    success: true,
    serverName: 'Tablet Kasir Toko Rina 2',
    localIp,
    port: PORT,
    wsPort: PORT,
    networkInterface: ifName,
    allIps: candidates.map(c => c.address),
    qrPayload: JSON.stringify(payload),
    pairingUrl: `http://${localIp}:${PORT}`,
  });
});

// Fallback & Sync HTTP Antrean Nota Salesman Pencatat <-> Tablet Kasir (Offline LAN + Online Telegram)
app.get('/api/sales-orders/pending', async (req, res) => {
  try {
    const inMemory = getPendingOrders() || [];
    const seen = new Set(inMemory.map((o) => String(o.invoice || '').replace(/^#/, '')));
    const tgOrders = await listApprovedTelegramOrdersForKasir(db).catch(() => []);
    const merged = [...inMemory];
    for (const tg of tgOrders) {
      const cleanInv = String(tg.invoice || '').replace(/^#/, '');
      if (!seen.has(cleanInv)) {
        seen.add(cleanInv);
        merged.push(tg);
      }
    }
    res.json({ success: true, orders: merged });
  } catch (err) {
    res.json({ success: true, orders: getPendingOrders() });
  }
});

app.post('/api/sales-orders/submit', (req, res) => {
  const order = req.body && (req.body.order || req.body);
  if (!order || !order.invoice) {
    return res.status(400).json({ success: false, message: 'Data pesanan sales tidak lengkap' });
  }
  recordAndBroadcastOrder(order);
  res.json({ success: true, order });
});

app.delete('/api/sales-orders/:invoice', async (req, res) => {
  const removed = removePendingOrder(req.params.invoice);
  try {
    await markTelegramOrderPulledByInvoice(db, req.params.invoice);
  } catch (_) {}
  res.json({ success: true, removed });
});

// Endpoint untuk download file APK fisik langsung dari browser HP
app.get('/download-apk', (req, res) => {
  const apkPath = path.resolve(__dirname, '../frontend/android/app/build/outputs/apk/debug/app-debug.apk');
  const customApkPath = path.resolve(__dirname, '../frontend/TokoRina2-Pencatat.apk');
  
  if (fs.existsSync(customApkPath)) {
    return res.download(customApkPath, 'TokoRina2-Pencatat.apk');
  }
  if (fs.existsSync(apkPath)) {
    return res.download(apkPath, 'TokoRina2-Pencatat.apk');
  }
  res.status(404).send('File APK belum di-generate. Gunakan fitur Install Web-APK dari Chrome HP atau jalankan build APK Android.');
});

// Mount REST API Routes (/api/* dan konvensi standar /api/v1/*)
const routeMounts = [
  ['/users', require('./routes/userRoutes')],
  ['/items', require('./routes/itemRoutes')],
  ['/customers', require('./routes/customerRoutes')],
  ['/suppliers', require('./routes/supplierRoutes')],
  ['/transactions', require('./routes/transactionRoutes')],
  ['/reports', require('./routes/reportRoutes')],
  ['/database', require('./routes/databaseRoutes')],
  ['/warehouses', require('./routes/warehouseRoutes')],
  ['/operations', require('./routes/operationRoutes')],
  ['/shifts', require('./routes/shiftRoutes')],
  ['/settings', require('./routes/settingsRoutes')],
  ['/mode', require('./routes/modeRoutes')],
  ['/market-radar', require('./routes/marketRadarRoutes')],
  ['/telegram-orders', require('./routes/telegramOrderRoutes')],
  ['/ai-logs', require('./routes/aiLogRoutes')],
  ['/analytics', require('./routes/analyticsRoutes')],
];

for (const [subPath, router] of routeMounts) {
  app.use(`/api${subPath}`, router);
  app.use(`/api/v1${subPath}`, router);
}

// Start Server
server.listen(PORT, process.env.RINA_UNIFIED_DEVELOPMENT==='true'?'127.0.0.1':'0.0.0.0', () => {
  console.log(`======================================================`);
  console.log(`🚀 Toko Rina 2 POS Server berjalan aktif!`);
  console.log(`📍 HTTP REST API : http://localhost:${PORT}`);
  console.log(`📍 Wi-Fi Sync   : ws://localhost:${PORT}`);
  console.log(`💾 Database      : SQLite3 Offline (pos_tokorina2.sqlite)`);
  console.log(`======================================================`);

  const tryStartTelegramBot = async (attempt = 1) => {
    const token = String(process.env.TELEGRAM_BOT_TOKEN || '').trim();
    if (!token) return;
    const modeStatus = typeof db.getModeStatus === 'function' ? db.getModeStatus() : { mode: 'OFFLINE' };
    if (modeStatus.mode !== 'ONLINE') {
      if (attempt < 4) setTimeout(() => tryStartTelegramBot(attempt + 1), 3500);
      return;
    }
    try {
      const res = await startTelegramBotPolling(db, token);
      if (res?.success) {
        console.log(`🤖 [Telegram Bot] Aktif otomatis (@${res.status?.username || 'telegram'})`);
      } else {
        console.warn(`⚠️ [Telegram Bot] Gagal auto-start: ${res?.message || 'Unknown error'}`);
      }
    } catch (err) {
      console.warn(`⚠️ [Telegram Bot] Error auto-start: ${err.message}`);
    }
  };
  if(process.env.RINA_UNIFIED_DEVELOPMENT!=='true')setTimeout(() => tryStartTelegramBot(1), 3500);
});
