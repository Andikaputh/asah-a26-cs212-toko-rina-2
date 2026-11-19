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
    const clientIp = req.socket.remoteAddress;
    console.log(`📶 Klien baru terhubung via Wi-Fi lokal: ${clientIp}`);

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
      console.log(`📴 Klien terputus dari Wi-Fi: ${clientIp}`);
    });
  });

  console.log('✅ WebSocket Server Wi-Fi Direct siap melayani sinkronisasi lokal.');
}

/**
 * Proses pesan yang masuk melalui socket
 */
function handleIncomingSocketMessage(senderWs, data) {
  switch (data.type) {
    case 'SALES_ORDER_SUBMIT':
      console.log(`📥 Pesanan masuk dari Salesman: ${data.payload.salesman} untuk ${data.payload.customer}`);
      // Broadcast nota pesanan salesman ke seluruh tablet kasir yang sedang aktif
      broadcastToRole('kasir', {
        type: 'NEW_SALES_ORDER_ARRIVED',
        order: data.payload,
      });
      break;

    default:
      console.log('Pesan socket tidak dikenal:', data.type);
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
