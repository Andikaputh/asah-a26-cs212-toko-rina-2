/**
 * localSocketSync.js
 * Service WebSocket lokal untuk sinkronisasi pesanan Salesman HP ke Tablet Kasir via Wi-Fi Direct.
 * Beroperasi offline tanpa butuh koneksi internet publik.
 */

const { WebSocketServer } = require('ws');

let wss = null;
const clients = new Set();

/**
 * Inisialisasi WebSocket Server di server Express
 * @param {import('http').Server} httpServer
 */
function initWebSocket(httpServer) {
  wss = new WebSocketServer({ server: httpServer });

  wss.on('connection', (ws, req) => {
    clients.add(ws);
    const clientIp = (req.socket.remoteAddress || '127.0.0.1').replace('::ffff:', '');
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    console.log(`\x1b[90m[${timeStr}]\x1b[0m \x1b[32m[SOCKET CONNECT]\x1b[0m 📶 \x1b[36m\x1b[1m[WI-FI DIRECT]\x1b[0m Perangkat Kasir/Salesman terhubung • IP: ${clientIp}`);

    // Kirim konfirmasi koneksi ke klien
    ws.send(JSON.stringify({
      type: 'SYNC_CONNECTED',
      message: 'Terhubung ke Socket Wi-Fi Direct Toko Rina 2',
      timestamp: new Date().toISOString(),
    }));

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message);
        handleIncomingSocketMessage(ws, data);
      } catch (err) {
        console.error('Error parsing socket message:', err);
      }
    });

    ws.on('close', () => {
      clients.delete(ws);
      const closeTime = new Date();
      const closeTimeStr = `${String(closeTime.getHours()).padStart(2, '0')}:${String(closeTime.getMinutes()).padStart(2, '0')}:${String(closeTime.getSeconds()).padStart(2, '0')}`;
      console.log(`\x1b[90m[${closeTimeStr}]\x1b[0m \x1b[33m[SOCKET DISCONNECT]\x1b[0m 📴 \x1b[33m\x1b[1m[WI-FI DIRECT]\x1b[0m Perangkat terputus dari Wi-Fi • IP: ${clientIp}`);
    });
  });

  console.log('✅ WebSocket Server Wi-Fi Direct siap melayani sinkronisasi lokal.');
}

/**
 * Proses pesan yang masuk melalui socket
 */
function handleIncomingSocketMessage(senderWs, data) {
  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
  switch (data.type) {
    case 'SALES_ORDER_SUBMIT':
      console.log(`\x1b[90m[${timeStr}]\x1b[0m \x1b[32m[200 OK]\x1b[0m 📥 \x1b[32m\x1b[1m[PESANAN SALES]\x1b[0m Dari: "${data.payload.salesman}" untuk Pelanggan: "${data.payload.customer}"`);
      // Broadcast nota pesanan salesman ke seluruh tablet kasir yang sedang aktif
      broadcastToRole('kasir', {
        type: 'NEW_SALES_ORDER_ARRIVED',
        order: data.payload,
      });
      break;

    default:
      console.log(`\x1b[90m[${timeStr}]\x1b[0m 💬 \x1b[36m[SOCKET MESSAGE]\x1b[0m Tipe: ${data.type}`);
  }
}

/**
 * Broadcast pesan ke semua perangkat yang terhubung
 */
function broadcast(payload) {
  const json = JSON.stringify(payload);
  clients.forEach((client) => {
    if (client.readyState === 1) { // OPEN
      client.send(json);
    }
  });
}

/**
 * Broadcast khusus (bisa dikembangkan sesuai role target)
 */
function broadcastToRole(targetRole, payload) {
  broadcast(payload);
}

module.exports = {
  initWebSocket,
  broadcast,
};
