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
const { initWebSocket } = require('./services/localSocketSync');

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Cache-Control', 'Pragma']
}));
app.options('*', cors());
app.use(express.json());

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

// Inisialisasi WebSocket Sync Server (Port 8080 bersamaan dengan HTTP)
initWebSocket(server);

// Health Check & Info Sistem
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ONLINE_OFFLINE_READY',
    store: 'Toko Rina 2 POS',
    team: 'A26-CS212',
    mode: process.env.VITE_APP_MODE || 'OFFLINE',
    time: new Date().toISOString(),
  });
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

// Mount REST API Routes
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/items', require('./routes/itemRoutes'));
app.use('/api/customers', require('./routes/customerRoutes'));
app.use('/api/suppliers', require('./routes/supplierRoutes'));
app.use('/api/transactions', require('./routes/transactionRoutes'));
app.use('/api/reports', require('./routes/reportRoutes'));
app.use('/api/database', require('./routes/databaseRoutes'));
app.use('/api/warehouses', require('./routes/warehouseRoutes'));
app.use('/api/operations', require('./routes/operationRoutes'));

// Start Server
server.listen(PORT, '0.0.0.0', () => {
  console.log(`======================================================`);
  console.log(`🚀 Toko Rina 2 POS Server berjalan aktif!`);
  console.log(`📍 HTTP REST API : http://localhost:${PORT}`);
  console.log(`📍 Wi-Fi Sync   : ws://localhost:${PORT}`);
  console.log(`💾 Database      : SQLite3 Offline (pos_tokorina2.sqlite)`);
  console.log(`======================================================`);
});
