package com.tokorina.pos;

import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.util.Base64;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.DataInputStream;
import java.io.EOFException;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URL;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.Date;
import java.util.Enumeration;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CopyOnWriteArraySet;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * PosLocalServer.java
 * Server HTTP REST + WebSocket (RFC 6455) terintegrasi langsung di dalam APK Android.
 * Menyimpan database SQLite secara lokal di tablet dan melayani pairing HP Pencatat 100% offline.
 */
public class PosLocalServer {

    private static final String TAG = "PosLocalServer";
    public static final int PORT = 5002;
    private static final String WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";

    private static PosLocalServer instance;

    public static void triggerImmediateDailyBackupSync() {
        if (instance != null) {
            instance.runRollingDailyBackup(true);
        }
    }

    private final Context appContext;
    private final PosDatabaseHelper dbHelper;
    private final Object dbLock = new Object();
    private final ExecutorService executor = Executors.newCachedThreadPool();
    private final Set<WsClient> wsClients = new CopyOnWriteArraySet<>();
    private final Map<String, JSONObject> pendingOrders = Collections.synchronizedMap(new LinkedHashMap<>());

    private volatile boolean running = false;
    private ServerSocket serverSocket;

    private PosLocalServer(Context context) {
        this.appContext = context.getApplicationContext();
        this.dbHelper = new PosDatabaseHelper(this.appContext);
        // Jalankan inisialisasi DB & auto-backup di background thread agar tidak menahan Main UI Thread saat app dibuka
        executor.execute(() -> {
            try {
                synchronized (dbLock) {
                    this.dbHelper.getWritableDatabase();
                    loadPendingOrdersFromDb();
                }
                runRollingDailyBackup(false);
                runWeeklyAutoBackupIfNeeded();
            } catch (Exception e) {
                Log.e(TAG, "Init DB warning: " + e.getMessage());
            }
        });
    }

    public static synchronized void startIfNeeded(Context context) {
        if (instance == null) {
            instance = new PosLocalServer(context);
        }
        instance.start();
    }

    public synchronized void start() {
        if (running) return;
        running = true;
        executor.execute(() -> {
            try {
                serverSocket = new ServerSocket(PORT, 64, InetAddress.getByName("0.0.0.0"));
                Log.i(TAG, "Embedded POS HTTP + WebSocket Server aktif di port " + PORT);
                while (running) {
                    try {
                        final Socket client = serverSocket.accept();
                        executor.execute(() -> handleConnection(client));
                    } catch (IOException acceptErr) {
                        if (running) Log.w(TAG, "Accept error: " + acceptErr.getMessage());
                    }
                }
            } catch (IOException bindErr) {
                Log.e(TAG, "Gagal bind port " + PORT + ": " + bindErr.getMessage());
                running = false;
            }
        });
    }

    private SQLiteDatabase getDb() {
        return dbHelper.getWritableDatabase();
    }

    // =========================================================================
    // KONEKSI HTTP /1.1 + UPGRADE WEBSOCKET RFC 6455
    // =========================================================================
    private void handleConnection(Socket socket) {
        try {
            socket.setSoTimeout(0);
            BufferedInputStream in = new BufferedInputStream(socket.getInputStream(), 16384);
            OutputStream out = socket.getOutputStream();

            String requestLine = readLine(in);
            if (requestLine == null || requestLine.isEmpty()) {
                socket.close();
                return;
            }

            String[] parts = requestLine.split(" ");
            if (parts.length < 2) {
                socket.close();
                return;
            }
            String method = parts[0].trim().toUpperCase(Locale.US);
            String rawTarget = parts[1].trim();

            Map<String, String> headers = new HashMap<>();
            String hLine;
            while ((hLine = readLine(in)) != null && !hLine.isEmpty()) {
                int idx = hLine.indexOf(':');
                if (idx > 0) {
                    String k = hLine.substring(0, idx).trim().toLowerCase(Locale.US);
                    String v = hLine.substring(idx + 1).trim();
                    headers.put(k, v);
                }
            }

            // Cek WebSocket Upgrade
            String upgrade = headers.get("upgrade");
            String wsKey = headers.get("sec-websocket-key");
            if (upgrade != null && upgrade.equalsIgnoreCase("websocket") && wsKey != null) {
                handleWebSocket(socket, in, out, wsKey);
                return;
            }

            // Baca Request Body berdasarkan Content-Length
            int contentLength = 0;
            if (headers.containsKey("content-length")) {
                try {
                    contentLength = Integer.parseInt(headers.get("content-length"));
                } catch (NumberFormatException ignored) {}
            }
            byte[] bodyBytes = new byte[0];
            if (contentLength > 0 && contentLength <= 105 * 1024 * 1024) {
                bodyBytes = new byte[contentLength];
                DataInputStream dis = new DataInputStream(in);
                dis.readFully(bodyBytes);
            }

            // Parse Path & Query
            String path = rawTarget;
            Map<String, String> query = new HashMap<>();
            int qIdx = rawTarget.indexOf('?');
            if (qIdx >= 0) {
                path = rawTarget.substring(0, qIdx);
                String qs = rawTarget.substring(qIdx + 1);
                for (String pair : qs.split("&")) {
                    int eq = pair.indexOf('=');
                    if (eq > 0) {
                        query.put(urlDecode(pair.substring(0, eq)), urlDecode(pair.substring(eq + 1)));
                    }
                }
            }

            if ("OPTIONS".equals(method)) {
                sendResponse(out, 204, "text/plain", new byte[0], null);
                socket.close();
                return;
            }

            dispatchHttp(method, path, query, bodyBytes, out);
            out.flush();
            socket.close();
        } catch (Exception e) {
            try { socket.close(); } catch (Exception ignored) {}
        }
    }

    private String readLine(InputStream in) throws IOException {
        ByteArrayOutputStream buf = new ByteArrayOutputStream();
        int b;
        while ((b = in.read()) != -1) {
            if (b == '\n') break;
            if (b != '\r') buf.write(b);
        }
        if (b == -1 && buf.size() == 0) return null;
        return new String(buf.toByteArray(), StandardCharsets.UTF_8);
    }

    // =========================================================================
    // WEBSOCKET RFC 6455 SERVER
    // =========================================================================
    private static class WsClient {
        final Socket socket;
        final OutputStream out;
        WsClient(Socket s, OutputStream o) { this.socket = s; this.out = o; }
        synchronized void sendText(String msg) throws IOException {
            byte[] payload = msg.getBytes(StandardCharsets.UTF_8);
            ByteArrayOutputStream frame = new ByteArrayOutputStream();
            frame.write(0x81);
            if (payload.length <= 125) {
                frame.write(payload.length);
            } else if (payload.length <= 65535) {
                frame.write(126);
                frame.write((payload.length >> 8) & 0xFF);
                frame.write(payload.length & 0xFF);
            } else {
                frame.write(127);
                long len = payload.length;
                for (int i = 7; i >= 0; i--) frame.write((int) ((len >> (8 * i)) & 0xFF));
            }
            frame.write(payload);
            out.write(frame.toByteArray());
            out.flush();
        }
        synchronized void sendPong(byte[] pingPayload) throws IOException {
            ByteArrayOutputStream frame = new ByteArrayOutputStream();
            frame.write(0x8A);
            int len = Math.min(pingPayload.length, 125);
            frame.write(len);
            frame.write(pingPayload, 0, len);
            out.write(frame.toByteArray());
            out.flush();
        }
    }

    private void handleWebSocket(Socket socket, InputStream in, OutputStream out, String wsKey) {
        WsClient wsClient = new WsClient(socket, out);
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-1");
            byte[] digest = md.digest((wsKey + WS_GUID).getBytes(StandardCharsets.UTF_8));
            String accept = Base64.encodeToString(digest, Base64.NO_WRAP);

            String handshake = "HTTP/1.1 101 Switching Protocols\r\n" +
                    "Upgrade: websocket\r\n" +
                    "Connection: Upgrade\r\n" +
                    "Sec-WebSocket-Accept: " + accept + "\r\n\r\n";
            out.write(handshake.getBytes(StandardCharsets.UTF_8));
            out.flush();

            wsClients.add(wsClient);

            JSONObject welcome = new JSONObject();
            welcome.put("type", "SYNC_CONNECTED");
            welcome.put("message", "Terhubung ke Tablet Kasir Toko Rina 2 (Offline)");
            welcome.put("timestamp", nowIsoString());
            welcome.put("pendingCount", pendingOrders.size());
            wsClient.sendText(welcome.toString());

            // Kirim pesanan pending yang belum ditarik kasir
            synchronized (pendingOrders) {
                for (JSONObject ord : pendingOrders.values()) {
                    JSONObject push = new JSONObject();
                    push.put("type", "NEW_SALES_ORDER_ARRIVED");
                    push.put("order", ord);
                    wsClient.sendText(push.toString());
                }
            }

            DataInputStream dis = new DataInputStream(in);
            while (running && !socket.isClosed()) {
                int b0;
                try {
                    b0 = dis.readUnsignedByte();
                } catch (EOFException eof) {
                    break;
                }
                int b1 = dis.readUnsignedByte();
                int opcode = b0 & 0x0F;
                boolean masked = (b1 & 0x80) != 0;
                long len = b1 & 0x7F;
                if (len == 126) {
                    len = dis.readUnsignedShort();
                } else if (len == 127) {
                    len = dis.readLong();
                }

                byte[] maskKey = new byte[4];
                if (masked) dis.readFully(maskKey);

                if (len < 0 || len > 16 * 1024 * 1024) break;
                byte[] payload = new byte[(int) len];
                dis.readFully(payload);
                if (masked) {
                    for (int i = 0; i < payload.length; i++) {
                        payload[i] = (byte) (payload[i] ^ maskKey[i % 4]);
                    }
                }

                if (opcode == 0x8) {
                    break; // Close frame
                } else if (opcode == 0x9) {
                    wsClient.sendPong(payload);
                } else if (opcode == 0x1) {
                    String text = new String(payload, StandardCharsets.UTF_8);
                    handleWsTextMessage(text);
                }
            }
        } catch (Exception ignored) {
        } finally {
            wsClients.remove(wsClient);
            try { socket.close(); } catch (Exception ignored) {}
        }
    }

    private void handleWsTextMessage(String text) {
        try {
            JSONObject data = new JSONObject(text);
            String type = data.optString("type", "");
            if ("SALES_ORDER_SUBMIT".equals(type)) {
                JSONObject order = data.optJSONObject("payload");
                if (order != null) recordAndBroadcastOrder(order);
            } else if ("SALES_ORDER_PULLED".equals(type)) {
                String inv = data.optString("invoice", "");
                if (!inv.isEmpty()) removePendingOrder(inv);
            }
        } catch (Exception e) {
            Log.w(TAG, "WS JSON parse warn: " + e.getMessage());
        }
    }

    private void loadPendingOrdersFromDb() {
        try {
            synchronized (dbLock) {
                SQLiteDatabase db = getDb();
                Cursor c = db.rawQuery(
                        "SELECT id, payload_json FROM sync_queue WHERE status = 'pending_kasir' ORDER BY created_at ASC",
                        null);
                try {
                    synchronized (pendingOrders) {
                        while (c.moveToNext()) {
                            String id = c.getString(0);
                            String jsonStr = c.getString(1);
                            if (id != null && !id.isEmpty() && jsonStr != null && !jsonStr.isEmpty()) {
                                try {
                                    pendingOrders.put(id, new JSONObject(jsonStr));
                                } catch (Exception ignored) {}
                            }
                        }
                    }
                } finally {
                    c.close();
                }
            }
        } catch (Exception e) {
            Log.w(TAG, "Load sync_queue warn: " + e.getMessage());
        }
    }

    private boolean removePendingOrder(String inv) {
        if (inv == null || inv.isEmpty()) return false;
        boolean removed;
        synchronized (pendingOrders) {
            removed = pendingOrders.remove(inv) != null;
        }
        try {
            synchronized (dbLock) {
                SQLiteDatabase db = getDb();
                int del = db.delete("sync_queue", "id = ?", new String[]{inv});
                if (del > 0) removed = true;
            }
        } catch (Exception e) {
            Log.w(TAG, "Delete sync_queue warn: " + e.getMessage());
        }
        if (removed) {
            try {
                JSONObject evt = new JSONObject();
                evt.put("type", "SALES_ORDER_PULLED");
                evt.put("invoice", inv);
                String json = evt.toString();
                for (WsClient client : wsClients) {
                    try {
                        client.sendText(json);
                    } catch (Exception err) {
                        wsClients.remove(client);
                    }
                }
            } catch (Exception ignored) {}
        }
        return removed;
    }

    private void recordAndBroadcastOrder(JSONObject order) {
        String inv = order.optString("invoice", "");
        if (inv.isEmpty()) return;
        boolean isDuplicate;
        synchronized (pendingOrders) {
            isDuplicate = pendingOrders.containsKey(inv);
            pendingOrders.put(inv, order);
            if (pendingOrders.size() > 200) {
                String firstKey = pendingOrders.keySet().iterator().next();
                pendingOrders.remove(firstKey);
            }
        }
        try {
            synchronized (dbLock) {
                SQLiteDatabase db = getDb();
                db.execSQL(
                        "INSERT OR REPLACE INTO sync_queue (id, salesman_name, customer_name, payload_json, status) VALUES (?, ?, ?, ?, 'pending_kasir')",
                        new Object[]{inv, order.optString("salesman", "Sales"), order.optString("customer", "Pelanggan"), order.toString()});
            }
        } catch (Exception e) {
            Log.w(TAG, "Save sync_queue warn: " + e.getMessage());
        }
        if (isDuplicate) return;
        try {
            JSONObject msg = new JSONObject();
            msg.put("type", "NEW_SALES_ORDER_ARRIVED");
            msg.put("order", order);
            String json = msg.toString();
            for (WsClient client : wsClients) {
                try {
                    client.sendText(json);
                } catch (Exception err) {
                    wsClients.remove(client);
                }
            }
        } catch (Exception ignored) {}
    }

    private void broadcastStockUpdated() {
        try {
            String json = "{\"type\":\"STOCK_UPDATED\"}";
            for (WsClient client : wsClients) {
                try {
                    client.sendText(json);
                } catch (Exception err) {
                    wsClients.remove(client);
                }
            }
        } catch (Exception ignored) {}
    }

    // =========================================================================
    // HTTP DISPATCHER (SEMUA ROUTE EXPRESS REST API)
    // =========================================================================
    private void dispatchHttp(String method, String path, Map<String, String> query, byte[] bodyBytes, OutputStream out) {
        try {
            if ("GET".equals(method) && "/api/health".equals(path)) {
                JSONObject r = new JSONObject();
                r.put("status", "ONLINE_OFFLINE_READY");
                r.put("store", "Toko Rina 2 POS");
                r.put("runtime", "ANDROID_EMBEDDED_SQLITE");
                r.put("time", nowIsoString());
                sendJson(out, 200, r);
                return;
            }

            if ("POST".equals(method) && "/api/activity-log".equals(path)) {
                JSONObject r = new JSONObject();
                r.put("success", true);
                r.put("logged_at", nowIsoString());
                sendJson(out, 200, r);
                return;
            }

            if ("GET".equals(method) && "/api/network/pairing-info".equals(path)) {
                handlePairingInfo(out);
                return;
            }

            if ("GET".equals(method) && "/api/market-radar".equals(path)) {
                handleMarketRadar(query, out);
                return;
            }

            // SALES ORDERS QUEUE (OFFLINE SYNC)
            if ("GET".equals(method) && "/api/sales-orders/pending".equals(path)) {
                JSONArray list = new JSONArray();
                synchronized (pendingOrders) {
                    List<JSONObject> vals = new ArrayList<>(pendingOrders.values());
                    Collections.reverse(vals);
                    for (JSONObject o : vals) list.put(o);
                }
                JSONObject r = new JSONObject();
                r.put("success", true);
                r.put("orders", list);
                sendJson(out, 200, r);
                return;
            }
            if ("POST".equals(method) && "/api/sales-orders/submit".equals(path)) {
                JSONObject body = parseJsonBody(bodyBytes);
                JSONObject order = body.has("order") ? body.optJSONObject("order") : body;
                if (order == null || order.optString("invoice", "").isEmpty()) {
                    sendError(out, 400, "Data pesanan sales tidak lengkap");
                    return;
                }
                recordAndBroadcastOrder(order);
                JSONObject r = new JSONObject();
                r.put("success", true);
                r.put("order", order);
                sendJson(out, 200, r);
                return;
            }
            if ("DELETE".equals(method) && path.startsWith("/api/sales-orders/")) {
                String inv = urlDecode(path.substring("/api/sales-orders/".length()));
                boolean removed = removePendingOrder(inv);
                JSONObject r = new JSONObject();
                r.put("success", true);
                r.put("removed", removed);
                sendJson(out, 200, r);
                return;
            }

            // USERS
            if (path.startsWith("/api/users")) {
                handleUsers(method, path, bodyBytes, out);
                return;
            }

            // ITEMS
            if (path.startsWith("/api/items")) {
                handleItems(method, path, bodyBytes, out);
                return;
            }

            // CUSTOMERS
            if (path.startsWith("/api/customers")) {
                handleCustomers(method, path, bodyBytes, out);
                return;
            }

            // SUPPLIERS
            if (path.startsWith("/api/suppliers")) {
                handleSuppliers(method, path, bodyBytes, out);
                return;
            }

            // WAREHOUSES
            if (path.startsWith("/api/warehouses")) {
                handleWarehouses(method, path, bodyBytes, out);
                return;
            }

            // TRANSACTIONS (PENJUALAN KASIR)
            if (path.startsWith("/api/transactions")) {
                handleTransactions(method, path, bodyBytes, out);
                return;
            }

            // OPERATIONS (PEMBELIAN, STOK OPNAME, DEBT PAYMENTS, RETURNS)
            if (path.startsWith("/api/operations")) {
                handleOperations(method, path, query, bodyBytes, out);
                return;
            }

            // REPORTS
            if (path.startsWith("/api/reports")) {
                handleReports(method, path, bodyBytes, out);
                return;
            }

            // SETTINGS (PROFIL TOKO & OPSI KASIR)
            if (path.startsWith("/api/settings")) {
                handleSettings(method, path, bodyBytes, out);
                return;
            }

            // WORK SHIFTS (LOG HISTORI JAM KERJA)
            if (path.startsWith("/api/shifts")) {
                handleShifts(method, path, query, bodyBytes, out);
                return;
            }

            // DATABASE MANAGER (INFO, BACKUPS, EXPORT, RESTORE, CREATE NEW, WIPE)
            if (path.startsWith("/api/database")) {
                handleDatabase(method, path, bodyBytes, out);
                return;
            }

            sendError(out, 404, "Endpoint tidak ditemukan: " + path);
        } catch (Exception e) {
            Log.e(TAG, "HTTP error on " + method + " " + path, e);
            sendError(out, 500, e.getMessage() != null ? e.getMessage() : "Server internal error");
        }
    }

    // =========================================================================
    // NETWORK & QR PAIRING INFO (DETEKSI IP WI-FI / HOTSPOT TABLET)
    // =========================================================================
    private void handlePairingInfo(OutputStream out) throws Exception {
        String bestIp = "127.0.0.1";
        String bestIf = "Localhost";
        int bestScore = -999;
        JSONArray allIps = new JSONArray();

        try {
            Enumeration<NetworkInterface> ifaces = NetworkInterface.getNetworkInterfaces();
            while (ifaces != null && ifaces.hasMoreElements()) {
                NetworkInterface nif = ifaces.nextElement();
                if (nif.isLoopback() || !nif.isUp()) continue;
                String name = nif.getName().toLowerCase(Locale.US);
                Enumeration<InetAddress> addrs = nif.getInetAddresses();
                while (addrs.hasMoreElements()) {
                    InetAddress addr = addrs.nextElement();
                    if (addr instanceof Inet4Address && !addr.isLoopbackAddress()) {
                        String ip = addr.getHostAddress();
                        if (ip == null) continue;
                        allIps.put(ip);
                        int score = 10;
                        if (name.contains("wlan") || name.contains("ap") || name.contains("wifi")) score += 10;
                        if (ip.startsWith("192.168.")) score += 5;
                        if (ip.startsWith("10.0.2.")) score -= 5; // Emulator NAT
                        if (score > bestScore) {
                            bestScore = score;
                            bestIp = ip;
                            bestIf = nif.getName();
                        }
                    }
                }
            }
        } catch (Exception ignored) {}

        JSONObject qrPayload = new JSONObject();
        qrPayload.put("app", "TokoRina2POS");
        qrPayload.put("type", "PAIRING");
        qrPayload.put("ip", bestIp);
        qrPayload.put("port", PORT);

        JSONObject r = new JSONObject();
        r.put("success", true);
        r.put("serverName", "Tablet Kasir Toko Rina 2");
        r.put("localIp", bestIp);
        r.put("port", PORT);
        r.put("wsPort", PORT);
        r.put("networkInterface", bestIf);
        r.put("allIps", allIps);
        r.put("qrPayload", qrPayload.toString());
        r.put("pairingUrl", "http://" + bestIp + ":" + PORT);
        sendJson(out, 200, r);
    }

    // =========================================================================
    // USERS
    // =========================================================================
    private void handleUsers(String method, String path, byte[] bodyBytes, OutputStream out) throws Exception {
        SQLiteDatabase db = getDb();
        if ("POST".equals(method) && "/api/users/login".equals(path)) {
            JSONObject body = parseJsonBody(bodyBytes);
            String username = body.optString("username", "");
            String pin = body.optString("pin", "");
            Cursor c = db.rawQuery("SELECT * FROM users WHERE LOWER(username) = LOWER(?) LIMIT 1", new String[]{username});
            JSONArray arr = PosDatabaseHelper.cursorToJsonArray(c);
            if (arr.length() == 0) {
                sendJsonStatus(out, 401, false, "Username atau PIN salah!");
                return;
            }
            JSONObject user = arr.getJSONObject(0);
            if (!pin.equals(user.optString("pin", ""))) {
                sendJsonStatus(out, 401, false, "Username atau PIN salah!");
                return;
            }
            if ("pending".equalsIgnoreCase(user.optString("status"))) {
                sendJsonStatus(out, 403, false, "Akun masih menunggu persetujuan (approval) Admin.");
                return;
            }
            JSONObject r = new JSONObject();
            r.put("success", true);
            r.put("user", user);
            sendJson(out, 200, r);
        } else if ("POST".equals(method) && "/api/users/register".equals(path)) {
            JSONObject body = parseJsonBody(bodyBytes);
            String username = body.optString("username", "").trim();
            Cursor chk = db.rawQuery("SELECT id FROM users WHERE LOWER(username) = LOWER(?)", new String[]{username});
            boolean exists = chk.moveToFirst();
            chk.close();
            if (exists) {
                sendJsonStatus(out, 400, false, "Username sudah digunakan!");
                return;
            }
            String id = "usr_" + System.currentTimeMillis();
            String name = body.optString("name", username);
            String pin = body.optString("pin", "1234");
            String rawRole = body.optString("role", "kasir").trim().toLowerCase(Locale.US);
            if ("admin".equals(rawRole)) {
                sendJsonStatus(out, 400, false, "Pendaftaran sebagai Admin tidak diperbolehkan. Admin hanya boleh 1 akun utama!");
                return;
            }
            String role = "pencatat".equals(rawRole) || "sales".equals(rawRole) ? "pencatat" : "kasir";
            db.execSQL("INSERT INTO users (id, name, username, pin, role, status) VALUES (?, ?, ?, ?, ?, 'pending')",
                    new Object[]{id, name, username, pin, role});
            JSONObject user = new JSONObject();
            user.put("id", id); user.put("name", name); user.put("username", username);
            user.put("role", role); user.put("status", "pending");
            JSONObject r = new JSONObject();
            r.put("success", true);
            r.put("user", user);
            sendJson(out, 200, r);
        } else if ("GET".equals(method) && "/api/users".equals(path)) {
            Cursor c = db.rawQuery("SELECT id, name, username, role, status, created_at FROM users ORDER BY created_at DESC", null);
            sendJsonArray(out, 200, PosDatabaseHelper.cursorToJsonArray(c));
        } else if ("PUT".equals(method) && path.matches("^/api/users/[^/]+/status$")) {
            String[] segs = path.split("/");
            String id = urlDecode(segs[3]);
            JSONObject body = parseJsonBody(bodyBytes);
            String status = body.optString("status", "active");
            String role = body.optString("role", "").trim().toLowerCase(Locale.US);
            if ("admin".equals(role)) role = "kasir";
            if (!role.isEmpty()) {
                db.execSQL("UPDATE users SET status = ?, role = ? WHERE id = ?", new Object[]{status, role, id});
            } else {
                db.execSQL("UPDATE users SET status = ? WHERE id = ?", new Object[]{status, id});
            }
            JSONObject r = new JSONObject();
            r.put("success", true);
            r.put("message", "Status user diperbarui menjadi " + status);
            sendJson(out, 200, r);
        } else if ("PUT".equals(method) && path.matches("^/api/users/[^/]+/pin$")) {
            String[] segs = path.split("/");
            String userId = urlDecode(segs[3]);
            JSONObject body = parseJsonBody(bodyBytes);
            String newPin = body.optString("pin", "");
            if (newPin.isEmpty()) {
                sendJsonStatus(out, 400, false, "PIN baru wajib diisi");
                return;
            }
            db.execSQL("UPDATE users SET pin = ? WHERE id = ? OR username = ?", new Object[]{newPin, userId, userId});
            JSONObject r = new JSONObject();
            r.put("success", true);
            sendJson(out, 200, r);
        } else if ("DELETE".equals(method) && path.matches("^/api/users/[^/]+$")) {
            String[] segs = path.split("/");
            String userId = urlDecode(segs[3]);
            Cursor chk = db.rawQuery("SELECT id, role FROM users WHERE id = ? OR username = ?", new String[]{userId, userId});
            boolean found = false;
            boolean isAdmin = false;
            try {
                if (chk.moveToFirst()) {
                    found = true;
                    String rRole = chk.getString(1);
                    if ("admin".equalsIgnoreCase(rRole) || "usr_admin_01".equals(chk.getString(0))) {
                        isAdmin = true;
                    }
                }
            } finally {
                chk.close();
            }
            if (!found) {
                sendJsonStatus(out, 404, false, "Akun pengguna tidak ditemukan");
                return;
            }
            if (isAdmin) {
                sendJsonStatus(out, 403, false, "Akun Admin utama tidak boleh dihapus");
                return;
            }
            db.execSQL("DELETE FROM users WHERE id = ? OR username = ?", new Object[]{userId, userId});
            JSONObject r = new JSONObject();
            r.put("success", true);
            r.put("message", "Akun pengguna berhasil dihapus");
            sendJson(out, 200, r);
        } else {
            sendError(out, 404, "Route users tidak ditemukan");
        }
    }

    // =========================================================================
    // ITEMS (MASTER BARANG, MULTI-UOM, SALDO AWAL, BREAK-BOX)
    // =========================================================================
    private void handleItems(String method, String path, byte[] bodyBytes, OutputStream out) throws Exception {
        SQLiteDatabase db = getDb();
        if ("GET".equals(method) && "/api/items".equals(path)) {
            Cursor c = db.rawQuery("SELECT * FROM items ORDER BY name ASC", null);
            JSONArray items = PosDatabaseHelper.cursorToJsonArray(c);
            for (int i = 0; i < items.length(); i++) {
                JSONObject it = items.getJSONObject(i);
                it.put("uomList", getItemUoms(db, it.optString("id")));
            }
            sendJsonArray(out, 200, items);
        } else if ("POST".equals(method) && "/api/items/saldo-awal".equals(path)) {
            JSONObject body = parseJsonBody(bodyBytes);
            JSONArray arr = body.optJSONArray("items");
            if (arr == null) {
                sendError(out, 400, "Data items harus berupa array");
                return;
            }
            int count = 0;
            synchronized (dbLock) {
                db.beginTransaction();
                try {
                    for (int i = 0; i < arr.length(); i++) {
                        JSONObject it = arr.getJSONObject(i);
                        int s = it.has("initial_stock") ? it.optInt("initial_stock", 0) : it.optInt("stock", 0);
                        int bp = it.optInt("buy_price", 0);
                        String idOrBc = it.optString("id", it.optString("barcode", ""));
                        String bc = it.optString("barcode", idOrBc);

                        Cursor cur = db.rawQuery("SELECT id, stock, initial_stock FROM items WHERE id = ? OR barcode = ? LIMIT 1", new String[]{idOrBc, bc});
                        if (cur.moveToFirst()) {
                            String realId = cur.getString(0);
                            int oldStock = cur.getInt(1);
                            int oldInit = cur.isNull(2) ? 0 : cur.getInt(2);
                            cur.close();

                            int diff = s - oldInit;
                            int newStock = Math.max(0, oldStock + diff);

                            ContentValues cv = new ContentValues();
                            cv.put("initial_stock", s);
                            cv.put("stock", newStock);
                            if (bp > 0) cv.put("buy_price", bp);
                            cv.put("updated_at", nowSqlTime());
                            int ch;
            try {
                ch = db.update("items", cv, "id = ?", new String[]{realId});
            } catch (android.database.sqlite.SQLiteConstraintException ce) {
                sendError(out, 400, "Barcode sudah digunakan oleh item lain. Gunakan barcode berbeda.");
                return;
            }
                            if (ch > 0) count++;
                        } else {
                            cur.close();
                        }
                    }
                    db.setTransactionSuccessful();
                } finally {
                    db.endTransaction();
                }
            }
            JSONObject r = new JSONObject();
            r.put("success", true);
            r.put("count", count);
            sendJson(out, 200, r);
        } else if ("GET".equals(method) && "/api/items/conversions/history".equals(path)) {
            Cursor c = db.rawQuery("SELECT * FROM stock_conversions ORDER BY created_at DESC LIMIT 200", null);
            sendJsonArray(out, 200, PosDatabaseHelper.cursorToJsonArray(c));
        } else if ("DELETE".equals(method) && path.startsWith("/api/items/conversions/")) {
            String convKey = urlDecode(path.substring("/api/items/conversions/".length()));
            synchronized (dbLock) {
                Cursor cc = db.rawQuery("SELECT * FROM stock_conversions WHERE id = ? OR conversion_no = ? LIMIT 1", new String[]{convKey, convKey});
                JSONArray ca = PosDatabaseHelper.cursorToJsonArray(cc);
                if (ca.length() == 0) {
                    sendError(out, 404, "Riwayat pecah / repack tidak ditemukan");
                    return;
                }
                JSONObject row = ca.getJSONObject(0);
                String convId = row.optString("id", convKey);
                String boxId = row.optString("box_item_id", "");
                String pieceId = row.optString("piece_item_id", "");
                String boxUom = row.optString("box_uom", "");
                String pieceUom = row.optString("piece_uom", "");
                double boxQty = Math.abs(row.optDouble("box_qty", 0.0));
                double pieceAdded = Math.abs(row.optDouble("piece_added", 0.0));

                db.beginTransaction();
                try {
                    if (!boxId.isEmpty() && boxQty > 0) {
                        String boxBase = "PCS";
                        Cursor cBox = db.rawQuery("SELECT base_uom FROM items WHERE id = ? LIMIT 1", new String[]{boxId});
                        try { if (cBox.moveToFirst() && !cBox.isNull(0)) boxBase = cBox.getString(0); } finally { cBox.close(); }
                        double boxRate = resolveUomConversionRate(db, boxId, boxBase, boxUom);
                        int revertAdd = (int) Math.max(0, Math.round(boxQty * boxRate));
                        if (revertAdd > 0) {
                            db.execSQL("UPDATE items SET stock = stock + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", new Object[]{revertAdd, boxId});
                        }
                    }
                    if (!pieceId.isEmpty() && pieceAdded > 0) {
                        String pieceBase = "PCS";
                        Cursor cPiece = db.rawQuery("SELECT base_uom FROM items WHERE id = ? LIMIT 1", new String[]{pieceId});
                        try { if (cPiece.moveToFirst() && !cPiece.isNull(0)) pieceBase = cPiece.getString(0); } finally { cPiece.close(); }
                        double pieceRate = resolveUomConversionRate(db, pieceId, pieceBase, pieceUom);
                        int revertSub = (int) Math.max(0, Math.round(pieceAdded * pieceRate));
                        if (revertSub > 0) {
                            db.execSQL("UPDATE items SET stock = MAX(0, stock - ?), updated_at = CURRENT_TIMESTAMP WHERE id = ?", new Object[]{revertSub, pieceId});
                        }
                    }
                    db.execSQL("DELETE FROM stock_conversions WHERE id = ?", new Object[]{convId});
                    db.setTransactionSuccessful();
                } finally {
                    db.endTransaction();
                }
            }
            JSONObject r = new JSONObject();
            r.put("success", true);
            r.put("message", "Riwayat pecah / repack berhasil dihapus dan stok dikembalikan.");
            sendJson(out, 200, r);
        } else if ("POST".equals(method) && "/api/items/break-box".equals(path)) {
            JSONObject body = parseJsonBody(bodyBytes);
            String boxId = body.optString("boxItemId", "");
            String pieceId = body.optString("pieceItemId", "");
            int boxQty = Math.max(1, body.optInt("boxQty", 1));
            int ratio = Math.max(1, body.optInt("conversionRatio", 1));
            String modeStr = body.optString("mode", "pecah").trim().toLowerCase(Locale.US);
            boolean isGabung = "gabung".equals(modeStr);
            boolean isRepack = "repack".equals(modeStr);
            String sourceUom = body.optString("sourceUom", "").trim().toUpperCase(Locale.US);
            String targetUom = body.optString("targetUom", "").trim().toUpperCase(Locale.US);
            int sourceUomRate = Math.max(1, body.optInt("sourceUomRate", 1));

            synchronized (dbLock) {
                Cursor cb = db.rawQuery("SELECT * FROM items WHERE id = ? OR barcode = ? LIMIT 1", new String[]{boxId, boxId});
                JSONArray ba = PosDatabaseHelper.cursorToJsonArray(cb);
                if (ba.length() == 0) { sendError(out, 404, "Item sumber tidak ditemukan"); return; }
                JSONObject box = ba.getJSONObject(0);
                Cursor cp = db.rawQuery("SELECT * FROM items WHERE id = ? OR barcode = ? LIMIT 1", new String[]{pieceId, pieceId});
                JSONArray pa = PosDatabaseHelper.cursorToJsonArray(cp);
                if (pa.length() == 0) { sendError(out, 404, "Item tujuan tidak ditemukan"); return; }
                JSONObject piece = pa.getJSONObject(0);

                if (isRepack && box.optString("id").equals(piece.optString("id"))) {
                    sendError(out, 400, "Mode Repack Antar Item harus memilih 2 item yang berbeda!");
                    return;
                }

                int pieceAmount = boxQty * ratio;
                int added;
                int newBoxStock;
                int newPieceStock;
                double totalModalTransfer = 0.0;
                double unitModalMasuk = 0.0;
                double newTargetBuyPrice = piece.optDouble("buy_price", 0.0);
                db.beginTransaction();
                try {
                    if (isRepack) {
                        int srcDeductBase = boxQty * sourceUomRate;
                        int curSrcStock = box.optInt("stock", 0);
                        if (curSrcStock < srcDeductBase) {
                            sendError(out, 400, "Stok sumber (" + box.optString("name") + ") tidak mencukupi! Tersedia: " + curSrcStock + ", dibutuhkan: " + srcDeductBase);
                            return;
                        }
                        double srcBaseHpp = Math.max(0.0, box.optDouble("buy_price", 0.0));
                        totalModalTransfer = srcDeductBase * srcBaseHpp;
                        unitModalMasuk = pieceAmount > 0 ? (totalModalTransfer / pieceAmount) : 0.0;
                        int oldDstStock = Math.max(0, piece.optInt("stock", 0));
                        double oldDstHpp = Math.max(0.0, piece.optDouble("buy_price", 0.0));
                        newPieceStock = oldDstStock + pieceAmount;
                        if (newPieceStock > 0 && totalModalTransfer > 0) {
                            newTargetBuyPrice = ((oldDstStock * oldDstHpp) + totalModalTransfer) / newPieceStock;
                        } else if (unitModalMasuk > 0) {
                            newTargetBuyPrice = unitModalMasuk;
                        }
                        newBoxStock = curSrcStock - srcDeductBase;
                        added = pieceAmount;
                        db.execSQL("UPDATE items SET stock = stock - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", new Object[]{srcDeductBase, box.optString("id")});
                        db.execSQL("UPDATE items SET stock = stock + ?, buy_price = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", new Object[]{pieceAmount, newTargetBuyPrice, piece.optString("id")});
                    } else if (isGabung) {
                        if (piece.optInt("stock", 0) < pieceAmount) {
                            sendError(out, 400, "Stok " + piece.optString("name") + " tidak mencukupi untuk digabung!");
                            return;
                        }
                        db.execSQL("UPDATE items SET stock = stock - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", new Object[]{pieceAmount, piece.optString("id")});
                        db.execSQL("UPDATE items SET stock = stock + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", new Object[]{boxQty, box.optString("id")});
                        added = boxQty;
                        newBoxStock = box.optInt("stock") + boxQty;
                        newPieceStock = piece.optInt("stock") - pieceAmount;
                    } else {
                        if (box.optInt("stock", 0) < boxQty) {
                            sendError(out, 400, "Stok kemasan asal (" + box.optString("name") + ") tidak mencukupi!");
                            return;
                        }
                        db.execSQL("UPDATE items SET stock = stock - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", new Object[]{boxQty, box.optString("id")});
                        db.execSQL("UPDATE items SET stock = stock + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", new Object[]{pieceAmount, piece.optString("id")});
                        added = pieceAmount;
                        newBoxStock = box.optInt("stock") - boxQty;
                        newPieceStock = piece.optInt("stock") + pieceAmount;
                    }

                    String convId = "CONV_" + System.currentTimeMillis();
                    String convDate = body.optString("date", body.optString("conversion_date", "")).trim();
                    String convCreatedAtUtc = resolveCreatedAtUtcSql(convDate);
                    String ymd = convDate.matches("^\\d{4}-\\d{2}-\\d{2}$")
                            ? convDate.replace("-", "")
                            : new SimpleDateFormat("yyyyMMdd", Locale.US).format(new Date());
                    String prefixNo = isRepack ? "RP-" : (isGabung ? "GB-" : "KV-");
                    String convNo = prefixNo + ymd + "-" + (100 + (int) (Math.random() * 900));
                    JSONObject srcItem = isGabung ? piece : box;
                    JSONObject dstItem = isGabung ? box : piece;
                    int srcQty = isGabung ? pieceAmount : boxQty;
                    int dstQty = isGabung ? boxQty : added;
                    String srcUomSave = isRepack && !sourceUom.isEmpty() ? sourceUom : srcItem.optString("base_uom", isGabung ? "PCS" : "DUS");
                    String dstUomSave = isRepack && !targetUom.isEmpty() ? targetUom : dstItem.optString("base_uom", isGabung ? "DUS" : "PCS");
                    try {
                        if (convCreatedAtUtc != null) {
                            db.execSQL("INSERT INTO stock_conversions (id, conversion_no, box_item_id, box_item_name, box_uom, piece_item_id, piece_item_name, piece_uom, box_qty, conversion_ratio, piece_added, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                                    new Object[]{
                                            convId, convNo,
                                            srcItem.optString("id"), srcItem.optString("name", "-"), srcUomSave,
                                            dstItem.optString("id"), dstItem.optString("name", "-"), dstUomSave,
                                            srcQty, ratio, dstQty, convCreatedAtUtc
                                    });
                        } else {
                            db.execSQL("INSERT INTO stock_conversions (id, conversion_no, box_item_id, box_item_name, box_uom, piece_item_id, piece_item_name, piece_uom, box_qty, conversion_ratio, piece_added) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                                    new Object[]{
                                            convId, convNo,
                                            srcItem.optString("id"), srcItem.optString("name", "-"), srcUomSave,
                                            dstItem.optString("id"), dstItem.optString("name", "-"), dstUomSave,
                                            srcQty, ratio, dstQty
                                    });
                        }
                    } catch (Exception ignored) {}
                    db.setTransactionSuccessful();

                    JSONObject res = new JSONObject();
                    res.put("success", true);
                    res.put("conversionNo", convNo);
                    res.put("deductedBox", isRepack ? (boxQty * sourceUomRate) : boxQty);
                    res.put("addedPieces", added);
                    res.put("newBoxStock", newBoxStock);
                    res.put("newPieceStock", newPieceStock);
                    res.put("totalModalTransfer", Math.round(totalModalTransfer));
                    res.put("unitModalMasuk", Math.round(unitModalMasuk * 100.0) / 100.0);
                    res.put("newTargetBuyPrice", Math.round(newTargetBuyPrice * 100.0) / 100.0);
                    sendJson(out, 200, res);
                    broadcastStockUpdated();
                } finally {
                    db.endTransaction();
                }
            }
        } else if ("GET".equals(method) && path.startsWith("/api/items/")) {
            String key = urlDecode(path.substring("/api/items/".length()));
            Cursor c = db.rawQuery("SELECT * FROM items WHERE barcode = ? OR id = ? LIMIT 1", new String[]{key, key});
            JSONArray arr = PosDatabaseHelper.cursorToJsonArray(c);
            if (arr.length() == 0) {
                sendError(out, 404, "Item tidak ditemukan");
                return;
            }
            JSONObject it = arr.getJSONObject(0);
            it.put("uomList", getItemUoms(db, it.optString("id")));
            sendJson(out, 200, it);
        } else if ("POST".equals(method) && "/api/items".equals(path)) {
            JSONObject b = parseJsonBody(bodyBytes);
            String id = b.optString("id", "").isEmpty() ? ("ITM_" + System.currentTimeMillis()) : b.optString("id");
            String bc = b.optString("barcode", "").isEmpty() ? ("899" + (100000000L + (long) (Math.random() * 899999999L))) : b.optString("barcode");
            String name = b.optString("name", "Barang Baru");
            String cat = b.optString("category", "SEMBAKO");
            String uom = b.optString("base_uom", "PCS");
            int stock = b.optInt("stock", 0);
            int bp = b.optInt("buy_price", 0);
            int sp = b.optInt("sell_price", 0);
            int minS = b.has("min_stock") ? b.optInt("min_stock", 2) : 2;
            int maxS = b.has("max_stock") ? b.optInt("max_stock", 100) : 100;
            String wh = b.optString("warehouse_id", "WH_01");

            synchronized (dbLock) {
                try {
                    db.execSQL("INSERT INTO items (id, barcode, name, category, base_uom, stock, buy_price, sell_price, min_stock, max_stock, warehouse_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                            new Object[]{id, bc, name, cat, uom, stock, bp, sp, minS, maxS, wh});
                } catch (android.database.sqlite.SQLiteConstraintException ce) {
                    sendError(out, 400, "Barcode sudah digunakan oleh item lain. Gunakan barcode berbeda atau kosongkan untuk auto-generate.");
                    return;
                }
                JSONArray uomList = b.optJSONArray("uomList");
                if (uomList != null) {
                    for (int i = 0; i < uomList.length(); i++) {
                        JSONObject u = uomList.getJSONObject(i);
                        double convVal = u.optDouble("conversion", 1.0);
                        if (Double.isNaN(convVal) || convVal <= 0) convVal = 1.0;
                        db.execSQL("INSERT INTO item_uoms (item_id, uom_code, conversion_rate, price, barcode, buy_price) VALUES (?, ?, ?, ?, ?, ?)",
                                new Object[]{id, u.optString("code", uom), sqlNum(convVal), u.optInt("price", 0), u.optString("barcode", bc), u.optInt("buy_price", 0)});
                    }
                }
            }
            JSONObject item = new JSONObject();
            item.put("id", id); item.put("barcode", bc); item.put("name", name);
            item.put("stock", stock); item.put("buy_price", bp); item.put("sell_price", sp);
            item.put("min_stock", minS); item.put("max_stock", maxS); item.put("warehouse_id", wh);
            JSONObject r = new JSONObject();
            r.put("success", true);
            r.put("item", item);
            sendJson(out, 200, r);
        } else if ("POST".equals(method) && path.matches("^/api/items/[^/]+/duplicate$")) {
            String[] segs = path.split("/");
            String key = urlDecode(segs[3]);
            JSONObject body = parseJsonBody(bodyBytes);
            Cursor c = db.rawQuery("SELECT * FROM items WHERE id = ? OR barcode = ? LIMIT 1", new String[]{key, key});
            JSONArray arr = PosDatabaseHelper.cursorToJsonArray(c);
            if (arr.length() == 0) { sendError(out, 404, "Item asal tidak ditemukan"); return; }
            JSONObject src = arr.getJSONObject(0);
            String newId = "ITM_" + System.currentTimeMillis();
            String newBc = body.optString("newBarcode", "").isEmpty() ? ("899" + (100000000L + (long) (Math.random() * 899999999L))) : body.optString("newBarcode");
            String newNm = body.optString("newName", "").isEmpty() ? (src.optString("name") + " (Copy)") : body.optString("newName");
            db.execSQL("INSERT INTO items (id, barcode, name, category, base_uom, stock, buy_price, sell_price) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                    new Object[]{newId, newBc, newNm, src.optString("category"), src.optString("base_uom"), src.optInt("stock"), src.optInt("buy_price"), src.optInt("sell_price")});
            JSONObject item = new JSONObject();
            item.put("id", newId); item.put("barcode", newBc); item.put("name", newNm);
            JSONObject r = new JSONObject();
            r.put("success", true);
            r.put("item", item);
            sendJson(out, 200, r);
        } else if ("PUT".equals(method) && path.startsWith("/api/items/")) {
            String key = urlDecode(path.substring("/api/items/".length()));
            JSONObject b = parseJsonBody(bodyBytes);

            String realId = null;
            String oldBarcode = "";
            String oldName = "";
            String oldBaseUom = "";
            double oldStock = 0.0;
            double oldInitStock = 0.0;
            boolean shouldRemapOldBaseUomToNew = false;
            String remapNewBaseUom = "";
            Cursor preCur = db.rawQuery(
                    "SELECT id, barcode, name, base_uom, stock, COALESCE(initial_stock, 0) FROM items WHERE id = ? OR barcode = ? LIMIT 1",
                    new String[]{key, key});
            try {
                if (preCur.moveToFirst()) {
                    realId = preCur.getString(0);
                    oldBarcode = preCur.getString(1) != null ? preCur.getString(1).trim() : "";
                    oldName = preCur.getString(2) != null ? preCur.getString(2).trim() : "";
                    oldBaseUom = preCur.getString(3) != null ? preCur.getString(3).trim() : "";
                    oldStock = preCur.getDouble(4);
                    oldInitStock = preCur.getDouble(5);
                }
            } finally {
                preCur.close();
            }
            if (realId == null) { sendError(out, 404, "Item tidak ditemukan"); return; }

            ContentValues cv = new ContentValues();
            if (b.has("barcode") && !b.isNull("barcode")) cv.put("barcode", b.optString("barcode"));
            if (b.has("name") && !b.isNull("name")) cv.put("name", b.optString("name"));
            if (b.has("category") && !b.isNull("category")) cv.put("category", b.optString("category"));
            if (b.has("base_uom") && !b.isNull("base_uom")) cv.put("base_uom", b.optString("base_uom"));
            if (b.has("stock") && !b.isNull("stock")) {
                double stVal = roundQty3(b.optDouble("stock", 0));
                if (Math.abs(stVal - Math.rint(stVal)) < 1e-6) cv.put("stock", Math.round(stVal));
                else cv.put("stock", stVal);
            } else if (b.has("base_uom") && !b.isNull("base_uom")) {
                String newBaseUom = b.optString("base_uom", "").trim();
                String oldTopUomCode = oldBaseUom;
                double oldTopConv = 1.0;
                double newBaseConvInOld = 1.0;
                int oldUomCount = 0;
                Cursor uCur = db.rawQuery(
                        "SELECT uom_code, conversion_rate FROM item_uoms WHERE item_id = ?",
                        new String[]{realId});
                try {
                    while (uCur.moveToNext()) {
                        oldUomCount++;
                        String uCode = uCur.getString(0) != null ? uCur.getString(0).trim() : "";
                        double uConv = uCur.getDouble(1);
                        if (uConv <= 0) uConv = 1.0;
                        if (uConv > oldTopConv) {
                            oldTopConv = uConv;
                            oldTopUomCode = uCode;
                        }
                        if (!newBaseUom.isEmpty() && newBaseUom.equalsIgnoreCase(uCode)) {
                            newBaseConvInOld = Math.max(1.0, uConv);
                        }
                    }
                } finally {
                    uCur.close();
                }

                String newTopUomCode = newBaseUom;
                double newTopConv = 1.0;
                double oldBaseConvInNew = 1.0;
                JSONArray reqUoms = b.optJSONArray("uomList");
                if (reqUoms != null) {
                    for (int i = 0; i < reqUoms.length(); i++) {
                        JSONObject u = reqUoms.optJSONObject(i);
                        if (u == null) continue;
                        String uCode = u.optString("code", "").trim();
                        double uConv = u.optDouble("conversion", 1.0);
                        if (Double.isNaN(uConv) || uConv <= 0) uConv = 1.0;
                        if (uConv > newTopConv) {
                            newTopConv = uConv;
                            newTopUomCode = uCode;
                        }
                        if (!oldBaseUom.isEmpty() && oldBaseUom.equalsIgnoreCase(uCode)) {
                            oldBaseConvInNew = Math.max(1.0, uConv);
                        }
                    }
                }

                double scaleFactor = 1.0;
                if (!oldTopUomCode.isEmpty() && oldTopUomCode.equalsIgnoreCase(newTopUomCode)
                        && oldTopConv > 0 && newTopConv > 0) {
                    scaleFactor = newTopConv / oldTopConv;
                    if (!oldBaseUom.isEmpty() && !newBaseUom.isEmpty() && !oldBaseUom.equalsIgnoreCase(newBaseUom)
                            && Math.abs(newTopConv - oldTopConv) < 1e-4 && oldBaseConvInNew > 1.0) {
                        shouldRemapOldBaseUomToNew = true;
                        remapNewBaseUom = newBaseUom.toUpperCase(Locale.US);
                    }
                } else if (!oldBaseUom.isEmpty() && !newBaseUom.isEmpty() && !oldBaseUom.equalsIgnoreCase(newBaseUom)) {
                    if (oldBaseConvInNew <= 1.0 && oldUomCount == 0 && newTopConv > 1.0) {
                        oldBaseConvInNew = newTopConv;
                    }
                    if (oldBaseConvInNew > 1.0) {
                        scaleFactor = oldBaseConvInNew;
                    } else if (newBaseConvInOld > 1.0) {
                        scaleFactor = 1.0 / newBaseConvInOld;
                    }
                }

                if (Math.abs(scaleFactor - 1.0) > 1e-4) {
                    double scaledStock = roundQty3(oldStock * scaleFactor);
                    double scaledInit = roundQty3(oldInitStock * scaleFactor);
                    if (Math.abs(scaledStock - Math.rint(scaledStock)) < 1e-6) cv.put("stock", Math.round(scaledStock));
                    else cv.put("stock", scaledStock);
                    if (Math.abs(scaledInit - Math.rint(scaledInit)) < 1e-6) cv.put("initial_stock", Math.round(scaledInit));
                    else cv.put("initial_stock", scaledInit);
                }
            }
            if (b.has("buy_price") && !b.isNull("buy_price")) cv.put("buy_price", b.optInt("buy_price"));
            if (b.has("sell_price") && !b.isNull("sell_price")) cv.put("sell_price", b.optInt("sell_price"));
            if (b.has("min_stock") && !b.isNull("min_stock")) cv.put("min_stock", b.optInt("min_stock"));
            if (b.has("max_stock") && !b.isNull("max_stock")) cv.put("max_stock", b.optInt("max_stock"));
            if (b.has("warehouse_id") && !b.isNull("warehouse_id")) cv.put("warehouse_id", b.optString("warehouse_id"));
            cv.put("updated_at", nowSqlTime());
            int ch;
            try {
                ch = db.update("items", cv, "id = ?", new String[]{realId});
            } catch (android.database.sqlite.SQLiteConstraintException ce) {
                sendError(out, 400, "Barcode sudah digunakan oleh item lain. Gunakan barcode berbeda.");
                return;
            }
            if (ch == 0) { sendError(out, 404, "Item tidak ditemukan"); return; }

            if (b.has("uomList") && !b.isNull("uomList")) {
                db.execSQL("DELETE FROM item_uoms WHERE item_id = ?", new Object[]{realId});
                JSONArray uomList = b.optJSONArray("uomList");
                if (uomList != null) {
                    for (int i = 0; i < uomList.length(); i++) {
                        JSONObject u = uomList.getJSONObject(i);
                        double convVal = u.optDouble("conversion", 1.0);
                        if (Double.isNaN(convVal) || convVal <= 0) convVal = 1.0;
                        db.execSQL("INSERT INTO item_uoms (item_id, uom_code, conversion_rate, price, barcode, buy_price) VALUES (?, ?, ?, ?, ?, ?)",
                                new Object[]{realId, u.optString("code"), sqlNum(convVal), u.optInt("price", 0), u.optString("barcode", ""), u.optInt("buy_price", 0)});
                    }
                }
            }

            if (shouldRemapOldBaseUomToNew && !remapNewBaseUom.isEmpty()) {
                try {
                    db.execSQL("UPDATE transaction_items SET uom = ? WHERE UPPER(uom) = UPPER(?) AND (item_id = ? OR item_id = ? OR LOWER(item_name) = LOWER(?))",
                            new Object[]{remapNewBaseUom, oldBaseUom, realId, oldBarcode, oldName});
                    db.execSQL("UPDATE return_items SET uom = ? WHERE UPPER(uom) = UPPER(?) AND (item_id = ? OR item_id = ? OR LOWER(item_name) = LOWER(?))",
                            new Object[]{remapNewBaseUom, oldBaseUom, realId, oldBarcode, oldName});
                    db.execSQL("UPDATE stock_adjustments SET uom = ? WHERE UPPER(uom) = UPPER(?) AND (item_id = ? OR item_barcode = ? OR LOWER(item_name) = LOWER(?))",
                            new Object[]{remapNewBaseUom, oldBaseUom, realId, oldBarcode, oldName});
                    Cursor purCur = db.rawQuery("SELECT id, items_json FROM purchases", null);
                    try {
                        while (purCur.moveToNext()) {
                            String pId = purCur.getString(0);
                            String rawJson = purCur.isNull(1) ? "" : purCur.getString(1).trim();
                            if (rawJson.isEmpty()) continue;
                            try {
                                JSONArray pArr = new JSONArray(rawJson);
                                boolean changed = false;
                                for (int i = 0; i < pArr.length(); i++) {
                                    JSONObject pit = pArr.optJSONObject(i);
                                    if (pit == null) continue;
                                    String pBc = pit.optString("barcode", pit.optString("id", "")).trim();
                                    String pItemId = pit.optString("id", pit.optString("item_id", "")).trim();
                                    String pNm = pit.optString("name", pit.optString("item_name", "")).trim();
                                    boolean matched = (!pBc.isEmpty() && (pBc.equals(realId) || pBc.equals(oldBarcode)))
                                            || (!pItemId.isEmpty() && (pItemId.equals(realId) || pItemId.equals(oldBarcode)))
                                            || (!pNm.isEmpty() && !oldName.isEmpty() && pNm.equalsIgnoreCase(oldName));
                                    if (matched && oldBaseUom.equalsIgnoreCase(pit.optString("uom", "").trim())) {
                                        pit.put("uom", remapNewBaseUom);
                                        changed = true;
                                    }
                                }
                                if (changed) {
                                    db.execSQL("UPDATE purchases SET items_json = ? WHERE id = ?", new Object[]{pArr.toString(), pId});
                                }
                            } catch (Exception ignored) {}
                        }
                    } finally {
                        purCur.close();
                    }
                } catch (Exception ignored) {}
            }
            JSONObject r = new JSONObject();
            r.put("success", true);
            r.put("updated", ch);
            r.put("idOrBarcode", key);
            sendJson(out, 200, r);
        } else if ("DELETE".equals(method) && path.startsWith("/api/items/")) {
            String key = urlDecode(path.substring("/api/items/".length()));
            int del = db.delete("items", "id = ? OR barcode = ?", new String[]{key, key});
            if (del == 0) { sendError(out, 404, "Item tidak ditemukan"); return; }
            JSONObject r = new JSONObject();
            r.put("success", true);
            r.put("deleted", del);
            r.put("idOrBarcode", key);
            sendJson(out, 200, r);
        } else {
            sendError(out, 404, "Route items tidak ditemukan");
        }
    }

    private JSONArray getItemUoms(SQLiteDatabase db, String itemId) {
        Cursor uc = db.rawQuery("SELECT uom_code as code, conversion_rate as conversion, price, barcode, buy_price FROM item_uoms WHERE item_id = ?", new String[]{itemId});
        return PosDatabaseHelper.cursorToJsonArray(uc);
    }

    // =========================================================================
    // CUSTOMERS & SUPPLIERS
    // =========================================================================
    private void handleCustomers(String method, String path, byte[] bodyBytes, OutputStream out) throws Exception {
        SQLiteDatabase db = getDb();
        if ("GET".equals(method) && "/api/customers".equals(path)) {
            sendJsonArray(out, 200, PosDatabaseHelper.cursorToJsonArray(db.rawQuery("SELECT * FROM customers ORDER BY name ASC", null)));
        } else if ("POST".equals(method) && "/api/customers".equals(path)) {
            JSONObject b = parseJsonBody(bodyBytes);
            String id = b.optString("id", "").isEmpty() ? ("CUST_" + System.currentTimeMillis()) : b.optString("id");
            String name = b.optString("name", "Pelanggan");
            String type = b.optString("type", "ECERAN");
            String phone = b.optString("phone", "-");
            int cl = b.optInt("credit_limit", 0);
            int cd = b.optInt("current_debt", 0);
            db.execSQL("INSERT INTO customers (id, name, type, phone, credit_limit, current_debt) VALUES (?, ?, ?, ?, ?, ?)",
                    new Object[]{id, name, type, phone, cl, cd});
            JSONObject cust = new JSONObject();
            cust.put("id", id); cust.put("name", name); cust.put("type", type); cust.put("phone", phone);
            cust.put("credit_limit", cl); cust.put("current_debt", cd);
            JSONObject r = new JSONObject(); r.put("success", true); r.put("customer", cust);
            sendJson(out, 200, r);
        } else if ("POST".equals(method) && path.matches("^/api/customers/[^/]+/duplicate$")) {
            String id = urlDecode(path.split("/")[3]);
            JSONObject b = parseJsonBody(bodyBytes);
            JSONArray a = PosDatabaseHelper.cursorToJsonArray(db.rawQuery("SELECT * FROM customers WHERE id = ? LIMIT 1", new String[]{id}));
            if (a.length() == 0) { sendError(out, 404, "Pelanggan asal tidak ditemukan"); return; }
            JSONObject src = a.getJSONObject(0);
            String nid = b.optString("newId", "").isEmpty() ? ("CUST_" + System.currentTimeMillis()) : b.optString("newId");
            String nnm = b.optString("newName", "").isEmpty() ? (src.optString("name") + " (Copy)") : b.optString("newName");
            db.execSQL("INSERT INTO customers (id, name, type, phone, credit_limit, current_debt) VALUES (?, ?, ?, ?, ?, 0)",
                    new Object[]{nid, nnm, src.optString("type"), src.optString("phone"), src.optInt("credit_limit")});
            JSONObject cust = new JSONObject();
            cust.put("id", nid); cust.put("name", nnm); cust.put("type", src.optString("type"));
            JSONObject r = new JSONObject(); r.put("success", true); r.put("customer", cust);
            sendJson(out, 200, r);
        } else if ("PUT".equals(method) && path.startsWith("/api/customers/")) {
            String id = urlDecode(path.substring("/api/customers/".length()));
            JSONObject b = parseJsonBody(bodyBytes);
            ContentValues cv = new ContentValues();
            if (b.has("name") && !b.isNull("name")) cv.put("name", b.optString("name"));
            if (b.has("type") && !b.isNull("type")) cv.put("type", b.optString("type"));
            if (b.has("phone") && !b.isNull("phone")) cv.put("phone", b.optString("phone"));
            if (b.has("credit_limit") && !b.isNull("credit_limit")) cv.put("credit_limit", b.optInt("credit_limit"));
            if (b.has("current_debt") && !b.isNull("current_debt")) cv.put("current_debt", b.optInt("current_debt"));
            int ch = db.update("customers", cv, "id = ?", new String[]{id});
            if (ch == 0) { sendError(out, 404, "Pelanggan tidak ditemukan"); return; }
            JSONObject r = new JSONObject(); r.put("success", true); r.put("updated", ch); r.put("id", id);
            sendJson(out, 200, r);
        } else if ("DELETE".equals(method) && path.startsWith("/api/customers/")) {
            String id = urlDecode(path.substring("/api/customers/".length()));
            int del = db.delete("customers", "id = ?", new String[]{id});
            if (del == 0) { sendError(out, 404, "Pelanggan tidak ditemukan"); return; }
            JSONObject r = new JSONObject(); r.put("success", true); r.put("deleted", del); r.put("id", id);
            sendJson(out, 200, r);
        } else {
            sendError(out, 404, "Route customers tidak ditemukan");
        }
    }

    private void handleSuppliers(String method, String path, byte[] bodyBytes, OutputStream out) throws Exception {
        SQLiteDatabase db = getDb();
        if ("GET".equals(method) && "/api/suppliers".equals(path)) {
            sendJsonArray(out, 200, PosDatabaseHelper.cursorToJsonArray(db.rawQuery("SELECT * FROM suppliers ORDER BY name ASC", null)));
        } else if ("POST".equals(method) && "/api/suppliers".equals(path)) {
            JSONObject b = parseJsonBody(bodyBytes);
            String id = b.optString("id", "").isEmpty() ? ("SUP_" + System.currentTimeMillis()) : b.optString("id");
            String name = b.optString("name", "Supplier");
            String cp = b.optString("contact_person", "-");
            String phone = b.optString("phone", "-");
            int td = b.optInt("term_days", 0);
            int cd = b.optInt("current_debt", 0);
            db.execSQL("INSERT INTO suppliers (id, name, contact_person, phone, term_days, current_debt) VALUES (?, ?, ?, ?, ?, ?)",
                    new Object[]{id, name, cp, phone, td, cd});
            JSONObject sup = new JSONObject();
            sup.put("id", id); sup.put("name", name); sup.put("contact_person", cp);
            sup.put("phone", phone); sup.put("term_days", td); sup.put("current_debt", cd);
            JSONObject r = new JSONObject(); r.put("success", true); r.put("supplier", sup);
            sendJson(out, 200, r);
        } else if ("POST".equals(method) && path.matches("^/api/suppliers/[^/]+/duplicate$")) {
            String id = urlDecode(path.split("/")[3]);
            JSONObject b = parseJsonBody(bodyBytes);
            JSONArray a = PosDatabaseHelper.cursorToJsonArray(db.rawQuery("SELECT * FROM suppliers WHERE id = ? LIMIT 1", new String[]{id}));
            if (a.length() == 0) { sendError(out, 404, "Supplier asal tidak ditemukan"); return; }
            JSONObject src = a.getJSONObject(0);
            String nid = b.optString("newId", "").isEmpty() ? ("SUP_" + System.currentTimeMillis()) : b.optString("newId");
            String nnm = b.optString("newName", "").isEmpty() ? (src.optString("name") + " (Copy)") : b.optString("newName");
            db.execSQL("INSERT INTO suppliers (id, name, contact_person, phone, term_days, current_debt) VALUES (?, ?, ?, ?, ?, 0)",
                    new Object[]{nid, nnm, src.optString("contact_person"), src.optString("phone"), src.optInt("term_days")});
            JSONObject sup = new JSONObject(); sup.put("id", nid); sup.put("name", nnm);
            JSONObject r = new JSONObject(); r.put("success", true); r.put("supplier", sup);
            sendJson(out, 200, r);
        } else if ("PUT".equals(method) && path.startsWith("/api/suppliers/")) {
            String id = urlDecode(path.substring("/api/suppliers/".length()));
            JSONObject b = parseJsonBody(bodyBytes);
            ContentValues cv = new ContentValues();
            if (b.has("name") && !b.isNull("name")) cv.put("name", b.optString("name"));
            if (b.has("contact_person") && !b.isNull("contact_person")) cv.put("contact_person", b.optString("contact_person"));
            if (b.has("phone") && !b.isNull("phone")) cv.put("phone", b.optString("phone"));
            if (b.has("term_days") && !b.isNull("term_days")) cv.put("term_days", b.optInt("term_days"));
            if (b.has("current_debt") && !b.isNull("current_debt")) cv.put("current_debt", b.optInt("current_debt"));
            int ch = db.update("suppliers", cv, "id = ?", new String[]{id});
            if (ch == 0) { sendError(out, 404, "Supplier tidak ditemukan"); return; }
            JSONObject r = new JSONObject(); r.put("success", true); r.put("updated", ch); r.put("id", id);
            sendJson(out, 200, r);
        } else if ("DELETE".equals(method) && path.startsWith("/api/suppliers/")) {
            String id = urlDecode(path.substring("/api/suppliers/".length()));
            int del = db.delete("suppliers", "id = ?", new String[]{id});
            if (del == 0) { sendError(out, 404, "Supplier tidak ditemukan"); return; }
            JSONObject r = new JSONObject(); r.put("success", true); r.put("deleted", del); r.put("id", id);
            sendJson(out, 200, r);
        } else {
            sendError(out, 404, "Route suppliers tidak ditemukan");
        }
    }

    // =========================================================================
    // WAREHOUSES & STOCK TRANSFERS
    // =========================================================================
    private void handleWarehouses(String method, String path, byte[] bodyBytes, OutputStream out) throws Exception {
        SQLiteDatabase db = getDb();
        if ("GET".equals(method) && "/api/warehouses".equals(path)) {
            sendJsonArray(out, 200, PosDatabaseHelper.cursorToJsonArray(db.rawQuery("SELECT * FROM warehouses ORDER BY is_default DESC, name ASC", null)));
        } else if ("GET".equals(method) && "/api/warehouses/transfers/history".equals(path)) {
            String sql = "SELECT t.*, COALESCE(w1.name, t.from_warehouse) as from_warehouse_name, " +
                    "COALESCE(w2.name, t.to_warehouse) as to_warehouse_name " +
                    "FROM stock_transfers t " +
                    "LEFT JOIN warehouses w1 ON t.from_warehouse = w1.id OR t.from_warehouse = w1.code " +
                    "LEFT JOIN warehouses w2 ON t.to_warehouse = w2.id OR t.to_warehouse = w2.code " +
                    "ORDER BY t.created_at DESC";
            sendJsonArray(out, 200, PosDatabaseHelper.cursorToJsonArray(db.rawQuery(sql, null)));
        } else if ("POST".equals(method) && "/api/warehouses/transfer".equals(path)) {
            JSONObject b = parseJsonBody(bodyBytes);
            String tid = "TRF_" + System.currentTimeMillis();
            String no = b.optString("transfer_no", "").isEmpty()
                    ? ("TRF-" + new SimpleDateFormat("yyyyMMdd", Locale.US).format(new Date()) + "-" + (100 + (int) (Math.random() * 900)))
                    : b.optString("transfer_no");
            String fWh = b.optString("from_warehouse_id", b.optString("from_warehouse", ""));
            String tWh = b.optString("to_warehouse_id", b.optString("to_warehouse", ""));
            String trfDate = b.optString("date", b.optString("transfer_date", "")).trim();
            String trfCreatedAtUtc = resolveCreatedAtUtcSql(trfDate);
            if (trfCreatedAtUtc != null) {
                db.execSQL("INSERT INTO stock_transfers (id, transfer_no, item_id, item_name, from_warehouse, to_warehouse, qty, uom, notes, date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                        new Object[]{tid, no, b.optString("item_id", ""), b.optString("item_name", ""), fWh, tWh, b.optInt("qty", 1), b.optString("uom", "PCS"), b.optString("notes", ""), trfCreatedAtUtc, trfCreatedAtUtc});
            } else {
                db.execSQL("INSERT INTO stock_transfers (id, transfer_no, item_id, item_name, from_warehouse, to_warehouse, qty, uom, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                        new Object[]{tid, no, b.optString("item_id", ""), b.optString("item_name", ""), fWh, tWh, b.optInt("qty", 1), b.optString("uom", "PCS"), b.optString("notes", "")});
            }
            JSONObject tr = new JSONObject();
            tr.put("id", tid); tr.put("transfer_no", no);
            JSONObject r = new JSONObject(); r.put("success", true); r.put("transfer", tr);
            sendJson(out, 200, r);
        } else if ("DELETE".equals(method) && path.startsWith("/api/warehouses/transfers/")) {
            String trfKey = urlDecode(path.substring("/api/warehouses/transfers/".length()));
            synchronized (dbLock) {
                db.execSQL("DELETE FROM stock_transfers WHERE id = ? OR transfer_no = ?", new Object[]{trfKey, trfKey});
            }
            JSONObject r = new JSONObject();
            r.put("success", true);
            r.put("message", "Riwayat transfer antar gudang berhasil dihapus.");
            sendJson(out, 200, r);
        } else if ("POST".equals(method) && "/api/warehouses".equals(path)) {
            JSONObject b = parseJsonBody(bodyBytes);
            String whId = b.optString("id", "").isEmpty() ? ("WH_" + System.currentTimeMillis()) : b.optString("id");
            String code = b.optString("code", "").isEmpty() ? ("GD-" + (100 + (int) (Math.random() * 900))) : b.optString("code");
            String name = b.optString("name", "Gudang Baru");
            db.execSQL("INSERT INTO warehouses (id, code, name, address, description, is_default) VALUES (?, ?, ?, ?, ?, ?)",
                    new Object[]{whId, code, name, b.optString("address", ""), b.optString("description", ""), b.optBoolean("is_default", false) ? 1 : 0});
            JSONObject wh = new JSONObject(); wh.put("id", whId); wh.put("code", code); wh.put("name", name);
            JSONObject r = new JSONObject(); r.put("success", true); r.put("warehouse", wh);
            sendJson(out, 200, r);
        } else if ("PUT".equals(method) && path.startsWith("/api/warehouses/")) {
            String id = urlDecode(path.substring("/api/warehouses/".length()));
            JSONObject b = parseJsonBody(bodyBytes);
            ContentValues cv = new ContentValues();
            if (b.has("code")) cv.put("code", b.optString("code"));
            if (b.has("name")) cv.put("name", b.optString("name"));
            if (b.has("address")) cv.put("address", b.optString("address"));
            if (b.has("description")) cv.put("description", b.optString("description"));
            if (b.has("is_default")) cv.put("is_default", b.optInt("is_default"));
            int ch = db.update("warehouses", cv, "id = ? OR code = ?", new String[]{id, id});
            JSONObject r = new JSONObject(); r.put("success", true); r.put("updated", ch); r.put("id", id);
            sendJson(out, 200, r);
        } else if ("DELETE".equals(method) && path.startsWith("/api/warehouses/")) {
            String id = urlDecode(path.substring("/api/warehouses/".length()));
            int del = db.delete("warehouses", "id = ? OR code = ?", new String[]{id, id});
            JSONObject r = new JSONObject(); r.put("success", true); r.put("deleted", del); r.put("id", id);
            sendJson(out, 200, r);
        } else {
            sendError(out, 404, "Route warehouses tidak ditemukan");
        }
    }

    // =========================================================================
    // HELPERS: EXACT ITEM RESOLUTION & MULTI-UOM CONVERSION
    // =========================================================================
    private static double roundQty3(double v) {
        return Math.round(v * 1000.0) / 1000.0;
    }

    private static Object sqlNum(double v) {
        double r = roundQty3(v);
        return (Math.abs(r - Math.rint(r)) < 1e-6) ? (Object) Math.round(r) : (Object) r;
    }

    private static final class ResolvedItem {
        final String id;
        final String name;
        final String baseUom;
        final double stock;
        final String warehouseId;

        ResolvedItem(String id, String name, String baseUom, double stock, String warehouseId) {
            this.id = id;
            this.name = name;
            this.baseUom = baseUom;
            this.stock = stock;
            this.warehouseId = warehouseId;
        }
    }

    private ResolvedItem resolveItemExact(SQLiteDatabase db, String bcOrId, String name) {
        String bc = bcOrId != null ? bcOrId.trim() : "";
        String nm = name != null ? name.trim() : "";
        if (!bc.isEmpty()) {
            Cursor c = db.rawQuery(
                    "SELECT id, name, base_uom, stock, warehouse_id FROM items WHERE barcode = ? OR id = ? LIMIT 1",
                    new String[]{bc, bc});
            try {
                if (c.moveToFirst()) {
                    String wh = c.isNull(4) || c.getString(4).trim().isEmpty() ? "WH_01" : c.getString(4);
                    return new ResolvedItem(c.getString(0), c.getString(1), c.isNull(2) ? "PCS" : c.getString(2), c.getDouble(3), wh);
                }
            } finally {
                c.close();
            }
        }
        if (!nm.isEmpty()) {
            Cursor c = db.rawQuery(
                    "SELECT id, name, base_uom, stock, warehouse_id FROM items WHERE LOWER(name) = LOWER(?) LIMIT 1",
                    new String[]{nm});
            try {
                if (c.moveToFirst()) {
                    String wh = c.isNull(4) || c.getString(4).trim().isEmpty() ? "WH_01" : c.getString(4);
                    return new ResolvedItem(c.getString(0), c.getString(1), c.isNull(2) ? "PCS" : c.getString(2), c.getDouble(3), wh);
                }
            } finally {
                c.close();
            }
        }
        return null;
    }

    private double resolveUomConversionRate(SQLiteDatabase db, String itemId, String baseUom, String uomCode) {
        if (itemId == null || itemId.isEmpty() || uomCode == null || uomCode.trim().isEmpty()) return 1.0;
        if (baseUom != null && uomCode.trim().equalsIgnoreCase(baseUom.trim())) return 1.0;
        Cursor uc = db.rawQuery(
                "SELECT conversion_rate FROM item_uoms WHERE item_id = ? AND UPPER(uom_code) = UPPER(?) LIMIT 1",
                new String[]{itemId, uomCode.trim()});
        try {
            if (uc.moveToFirst()) {
                double r = uc.getDouble(0);
                return (r > 0) ? roundQty3(r) : 1.0;
            }
        } finally {
            uc.close();
        }
        return 1.0;
    }

    private String resolveCreatedAtUtcSql(String invoiceDate) {
        if (invoiceDate == null) return null;
        String d = invoiceDate.trim();
        if (!d.matches("^\\d{4}-\\d{2}-\\d{2}$")) return null;
        try {
            String nowTime = new SimpleDateFormat("HH:mm:ss", Locale.US).format(new Date());
            SimpleDateFormat localFmt = new SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US);
            Date parsed = localFmt.parse(d + " " + nowTime);
            if (parsed == null) return null;
            SimpleDateFormat utcFmt = new SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US);
            utcFmt.setTimeZone(java.util.TimeZone.getTimeZone("UTC"));
            return utcFmt.format(parsed);
        } catch (Exception ignored) {
            return null;
        }
    }

    // =========================================================================
    // TRANSACTIONS (PENJUALAN KASIR POS)
    // =========================================================================
    private void handleTransactions(String method, String path, byte[] bodyBytes, OutputStream out) throws Exception {
        SQLiteDatabase db = getDb();
        if ("GET".equals(method) && "/api/transactions".equals(path)) {
            Cursor c = db.rawQuery("SELECT t.*, COALESCE(NULLIF(t.cashier_name, ''), u.name) as cashier_name FROM transactions t LEFT JOIN users u ON t.cashier_id = u.id ORDER BY t.created_at DESC", null);
            JSONArray txArr = PosDatabaseHelper.cursorToJsonArray(c);
            for (int i = 0; i < txArr.length(); i++) {
                JSONObject txObj = txArr.getJSONObject(i);
                String txId = txObj.optString("id", "");
                if (!txId.isEmpty()) {
                    Cursor ic = db.rawQuery("SELECT item_id, item_name, uom, qty, price, subtotal, buy_price_at_sale FROM transaction_items WHERE transaction_id = ?", new String[]{txId});
                    txObj.put("items", PosDatabaseHelper.cursorToJsonArray(ic));
                } else {
                    txObj.put("items", new JSONArray());
                }
            }
            sendJsonArray(out, 200, txArr);
        } else if ("POST".equals(method) && "/api/transactions".equals(path)) {
            JSONObject tx = parseJsonBody(bodyBytes);
            String id = tx.optString("id", "").isEmpty() ? ("TX_" + System.currentTimeMillis()) : tx.optString("id");
            String invoiceNo = tx.optString("invoice_no", "").isEmpty() ? ("PJ-" + System.currentTimeMillis()) : tx.optString("invoice_no");
            String cashierId = tx.optString("cashier_id", "").trim();
            if (cashierId.isEmpty()) cashierId = "usr_admin_01";
            if (cashierId.length() > 60) cashierId = cashierId.substring(0, 60);
            String cashierName = tx.optString("cashier_name", "").trim();
            String salesmanName = tx.optString("salesman_name", "").trim();
            String customerId = tx.optString("customer_id", tx.optString("customer_name", "CUST_UMUM"));

            String rawPm = tx.optString("payment_method", "CASH").trim().toUpperCase(Locale.US);
            String pm = "CASH";
            if ("TEMPO".equals(rawPm) || "BON".equals(rawPm) || "PIUTANG".equals(rawPm)) pm = "TEMPO";
            else if ("TRANSFER".equals(rawPm) || "BCA".equals(rawPm) || "BANK".equals(rawPm)) pm = "BCA";
            else if ("QRIS".equals(rawPm)) pm = "QRIS";
            else if (!rawPm.isEmpty() && !"TUNAI".equals(rawPm) && !"CASH".equals(rawPm)) pm = rawPm;

            int subtotal = tx.optInt("subtotal", tx.optInt("total_amount", 0));
            int discPct = tx.optInt("discount_percent", 0);
            int discAmt = tx.optInt("discount_amount", 0);
            int grandTotal = tx.optInt("grand_total", tx.optInt("total_amount", subtotal));
            int cashGiven = tx.optInt("cash_given", tx.optInt("paid_amount", "TEMPO".equals(pm) ? 0 : grandTotal));
            int changeAmt = tx.optInt("change_amount", 0);
            int paidAmt = tx.has("paid_amount") ? tx.optInt("paid_amount", cashGiven) : cashGiven;
            int sisaPiutang = tx.optInt("sisa_piutang", "TEMPO".equals(pm) ? Math.max(0, grandTotal - paidAmt) : 0);
            if (sisaPiutang > 0 && !"TEMPO".equals(pm)) pm = "TEMPO";
            String status = ("TEMPO".equals(pm) || sisaPiutang > 0) ? "PENDING_TEMPO" : "PAID";
            String dueDate = tx.optString("due_date", "");
            JSONArray items = tx.optJSONArray("items");
            boolean allowNegative = tx.optBoolean("allow_negative_stock", false) || tx.optBoolean("allowNegativeStock", false);

            synchronized (dbLock) {
                List<String> resolvedItemIds = new ArrayList<>();
                List<Double> effectiveQtys = new ArrayList<>();
                if (items != null) {
                    Map<String, Double> reqByItemId = new HashMap<>();
                    Map<String, Double> stockByItemId = new HashMap<>();
                    Map<String, String> nameByItemId = new HashMap<>();
                    for (int i = 0; i < items.length(); i++) {
                        JSONObject it = items.getJSONObject(i);
                        int q = Math.max(1, it.optInt("qty", 1));
                        String bc = it.optString("barcode", it.optString("item_id", it.optString("productId", it.optString("id", "")))).trim();
                        String nm = it.optString("item_name", it.optString("name", "")).trim();
                        String sat = it.optString("uom", "PCS").toUpperCase(Locale.US);
                        ResolvedItem resolved = resolveItemExact(db, bc, nm);
                        if (resolved == null) {
                            String label = !nm.isEmpty() ? nm : (!bc.isEmpty() ? bc : "-");
                            String codeInfo = !bc.isEmpty() ? bc : "-";
                            sendError(out, 400, "Item \"" + label + "\" (kode: " + codeInfo + ") tidak ditemukan secara eksak di Master Barang. Cek barcode atau nama item.");
                            return;
                        }
                        double rate = resolveUomConversionRate(db, resolved.id, resolved.baseUom, sat);
                        double effectiveQty = roundQty3(q * rate);
                        resolvedItemIds.add(resolved.id);
                        effectiveQtys.add(effectiveQty);
                        stockByItemId.put(resolved.id, resolved.stock);
                        nameByItemId.put(resolved.id, resolved.name);
                        Double prev = reqByItemId.get(resolved.id);
                        reqByItemId.put(resolved.id, roundQty3((prev != null ? prev : 0.0) + effectiveQty));
                    }
                    if (!allowNegative) {
                        for (Map.Entry<String, Double> entry : reqByItemId.entrySet()) {
                            String dbId = entry.getKey();
                            double reqQty = entry.getValue();
                            double availStock = stockByItemId.containsKey(dbId) ? stockByItemId.get(dbId) : 0.0;
                            if (availStock <= 0 || availStock + 1e-6 < reqQty) {
                                String itemLabel = nameByItemId.get(dbId);
                                sendError(out, 400, "Stok barang \"" + itemLabel + "\" tidak mencukupi (tersedia: " + sqlNum(availStock) + ", diminta: " + sqlNum(reqQty) + ").");
                                return;
                            }
                        }
                    }
                }
                db.beginTransaction();
                try {
                    // Pastikan invoice_no belum dipakai agar tidak kena SQLITE_CONSTRAINT_UNIQUE
                    String basePrefix = invoiceNo;
                    int seq = 1;
                    int dashIdx = invoiceNo.lastIndexOf('-');
                    if (dashIdx > 0) {
                        basePrefix = invoiceNo.substring(0, dashIdx + 1);
                        try { seq = Integer.parseInt(invoiceNo.substring(dashIdx + 1)); } catch (Exception ignored) {}
                    } else {
                        basePrefix = invoiceNo + "-";
                    }
                    for (int attempt = 0; attempt < 100; attempt++) {
                        Cursor chkInv = db.rawQuery("SELECT COUNT(*) FROM transactions WHERE invoice_no = ?", new String[]{invoiceNo});
                        int existsCnt = chkInv.moveToFirst() ? chkInv.getInt(0) : 0;
                        chkInv.close();
                        if (existsCnt == 0) break;
                        seq++;
                        invoiceNo = basePrefix + String.format(Locale.US, "%04d", seq);
                    }

                    String createdAtUtc = resolveCreatedAtUtcSql(tx.optString("invoice_date", tx.optString("created_at", "")));
                    if (createdAtUtc != null) {
                        db.execSQL("INSERT INTO transactions (id, invoice_no, cashier_id, cashier_name, salesman_name, customer_id, payment_method, subtotal, discount_percent, discount_amount, grand_total, cash_given, change_amount, status, paid_amount, sisa_piutang, due_date, created_at) " +
                                        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                                new Object[]{id, invoiceNo, cashierId, cashierName, salesmanName, customerId, pm, subtotal, discPct, discAmt, grandTotal, cashGiven, changeAmt, status, paidAmt, sisaPiutang, dueDate, createdAtUtc});
                    } else {
                        db.execSQL("INSERT INTO transactions (id, invoice_no, cashier_id, cashier_name, salesman_name, customer_id, payment_method, subtotal, discount_percent, discount_amount, grand_total, cash_given, change_amount, status, paid_amount, sisa_piutang, due_date) " +
                                        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                                new Object[]{id, invoiceNo, cashierId, cashierName, salesmanName, customerId, pm, subtotal, discPct, discAmt, grandTotal, cashGiven, changeAmt, status, paidAmt, sisaPiutang, dueDate});
                    }

                    if (items != null) {
                        for (int i = 0; i < items.length(); i++) {
                            JSONObject it = items.getJSONObject(i);
                            int q = Math.max(1, it.optInt("qty", 1));
                            int p = it.optInt("price", 0);
                            String bc = it.optString("barcode", it.optString("item_id", it.optString("productId", it.optString("id", "")))).trim();
                            String nm = it.optString("item_name", it.optString("name", "")).trim();
                            String sat = it.optString("uom", "PCS").toUpperCase(Locale.US);
                            String targetItemId = resolvedItemIds.get(i);
                            double effectiveQty = effectiveQtys.get(i);
                            int lineSub = it.has("subtotal") ? it.optInt("subtotal") : (q * p);
                            int hpp = it.optInt("modalPrice", it.optInt("buy_price_at_sale", 0));

                            db.execSQL("INSERT INTO transaction_items (transaction_id, item_id, item_name, uom, qty, price, subtotal, buy_price_at_sale) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                                    new Object[]{id, bc.isEmpty() ? targetItemId : bc, nm, sat, q, p, lineSub, hpp});

                            db.execSQL("UPDATE items SET stock = MAX(0, stock - ?), updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                                    new Object[]{sqlNum(effectiveQty), targetItemId});
                        }
                    }

                    if (("TEMPO".equals(pm) || sisaPiutang > 0) && !customerId.isEmpty() && !"Umum / Walk-in".equals(customerId)) {
                        int debtAdd = (sisaPiutang > 0) ? sisaPiutang : grandTotal;
                        db.execSQL("UPDATE customers SET current_debt = current_debt + ? WHERE name = ? OR id = ?",
                                new Object[]{debtAdd, customerId, customerId});
                    }
                    db.setTransactionSuccessful();
                } finally {
                    db.endTransaction();
                }
            }
            JSONObject txRes = new JSONObject();
            txRes.put("id", id); txRes.put("invoice_no", invoiceNo); txRes.put("grand_total", grandTotal);
            JSONObject r = new JSONObject(); r.put("success", true); r.put("transaction", txRes);
            sendJson(out, 200, r);
            broadcastStockUpdated();
        } else if ("GET".equals(method) && path.startsWith("/api/transactions/")) {
            String inv = urlDecode(path.substring("/api/transactions/".length()));
            JSONArray a = PosDatabaseHelper.cursorToJsonArray(db.rawQuery("SELECT * FROM transactions WHERE invoice_no = ? OR id = ? LIMIT 1", new String[]{inv, inv}));
            if (a.length() == 0) { sendError(out, 404, "Transaksi tidak ditemukan"); return; }
            JSONObject tx = a.getJSONObject(0);
            JSONArray items = PosDatabaseHelper.cursorToJsonArray(db.rawQuery("SELECT * FROM transaction_items WHERE transaction_id = ?", new String[]{tx.optString("id")}));
            tx.put("items", items);
            sendJson(out, 200, tx);
        } else if ("DELETE".equals(method) && path.startsWith("/api/transactions/")) {
            String inv = urlDecode(path.substring("/api/transactions/".length()));
            synchronized (dbLock) {
                JSONArray a = PosDatabaseHelper.cursorToJsonArray(db.rawQuery("SELECT * FROM transactions WHERE invoice_no = ? OR id = ? LIMIT 1", new String[]{inv, inv}));
                if (a.length() == 0) {
                    sendJsonStatus(out, 200, false, "Transaksi tidak ditemukan");
                    return;
                }
                JSONObject tx = a.getJSONObject(0);
                String txId = tx.optString("id");
                String txInvNo = tx.optString("invoice_no", inv);
                JSONArray items = PosDatabaseHelper.cursorToJsonArray(db.rawQuery("SELECT * FROM transaction_items WHERE transaction_id = ?", new String[]{txId}));
                db.beginTransaction();
                try {
                    for (int i = 0; i < items.length(); i++) {
                        JSONObject it = items.getJSONObject(i);
                        int q = it.optInt("qty", 0);
                        String bc = it.optString("item_id", it.optString("barcode", "")).trim();
                        String nm = it.optString("item_name", it.optString("name", "")).trim();
                        String sat = it.optString("uom", "PCS").toUpperCase(Locale.US);
                        ResolvedItem resolved = resolveItemExact(db, bc, nm);
                        if (resolved != null) {
                            double rate = resolveUomConversionRate(db, resolved.id, resolved.baseUom, sat);
                            double effectiveQty = roundQty3(q * rate);
                            db.execSQL("UPDATE items SET stock = stock + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                                    new Object[]{sqlNum(effectiveQty), resolved.id});
                        }
                    }
                    String pm = tx.optString("payment_method");
                    String cust = tx.optString("customer_id");
                    int sisaTx = tx.optInt("sisa_piutang", 0);
                    if (("TEMPO".equals(pm) || sisaTx > 0) && !cust.isEmpty() && !"Umum / Walk-in".equals(cust)) {
                        int debtSub = (sisaTx > 0) ? sisaTx : tx.optInt("grand_total", 0);
                        db.execSQL("UPDATE customers SET current_debt = MAX(0, current_debt - ?) WHERE name = ? OR id = ?",
                                new Object[]{debtSub, cust, cust});
                    }
                    if (!txInvNo.isEmpty()) {
                        JSONArray linkedRetItems = PosDatabaseHelper.cursorToJsonArray(db.rawQuery(
                                "SELECT ri.item_name, ri.qty, ri.uom FROM return_items ri JOIN returns r ON r.id = ri.return_id WHERE r.type = 'RETUR_JUAL' AND r.invoice_no = ?",
                                new String[]{txInvNo}));
                        for (int ri = 0; ri < linkedRetItems.length(); ri++) {
                            JSONObject rit = linkedRetItems.getJSONObject(ri);
                            int rq = rit.optInt("qty", 0);
                            ResolvedItem rRes = resolveItemExact(db, "", rit.optString("item_name", "").trim());
                            if (rRes != null && rq > 0) {
                                double rRate = resolveUomConversionRate(db, rRes.id, rRes.baseUom, rit.optString("uom", "PCS").toUpperCase(Locale.US));
                                db.execSQL("UPDATE items SET stock = MAX(0, stock - ?), updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                                        new Object[]{sqlNum(rq * rRate), rRes.id});
                            }
                        }
                        db.execSQL("DELETE FROM return_items WHERE return_id IN (SELECT id FROM returns WHERE type = 'RETUR_JUAL' AND invoice_no = ?)", new Object[]{txInvNo});
                        db.execSQL("DELETE FROM returns WHERE type = 'RETUR_JUAL' AND invoice_no = ?", new Object[]{txInvNo});
                        db.execSQL("DELETE FROM debt_payments WHERE type = 'PIUTANG_PELANGGAN' AND ref_id = ?", new Object[]{txInvNo});
                    }
                    db.execSQL("DELETE FROM transaction_items WHERE transaction_id = ?", new Object[]{txId});
                    db.execSQL("DELETE FROM transactions WHERE id = ?", new Object[]{txId});
                    db.setTransactionSuccessful();
                } finally {
                    db.endTransaction();
                }
                JSONObject r = new JSONObject();
                r.put("success", true);
                r.put("restoredItems", items);
                r.put("invoice_no", tx.optString("invoice_no"));
                sendJson(out, 200, r);
            }
        } else {
            sendError(out, 404, "Route transactions tidak ditemukan");
        }
    }

    // =========================================================================
    // OPERATIONS: PEMBELIAN, STOK OPNAME, DEBT PAYMENTS, RETURNS
    // =========================================================================
    private void handleOperations(String method, String path, Map<String, String> query, byte[] bodyBytes, OutputStream out) throws Exception {
        SQLiteDatabase db = getDb();
        if ("GET".equals(method) && "/api/operations/purchases".equals(path)) {
            JSONArray rows = PosDatabaseHelper.cursorToJsonArray(db.rawQuery("SELECT * FROM purchases ORDER BY created_at DESC", null));
            for (int i = 0; i < rows.length(); i++) {
                JSONObject r = rows.getJSONObject(i);
                try { r.put("items", new JSONArray(r.optString("items_json", "[]"))); }
                catch (Exception e) { r.put("items", new JSONArray()); }
            }
            sendJsonArray(out, 200, rows);
        } else if ("POST".equals(method) && "/api/operations/purchases".equals(path)) {
            JSONObject b = parseJsonBody(bodyBytes);
            String inv = b.optString("invoice_no", "").isEmpty()
                    ? ("FB-" + new SimpleDateFormat("yyyyMMdd", Locale.US).format(new Date()) + "-" + (100 + (int) (Math.random() * 900)))
                    : b.optString("invoice_no");
            String supp = b.optString("supplier_name", "");
            String pm = b.optString("payment_method", "CASH").toUpperCase(Locale.US);
            String due = b.optString("due_date", "-");
            String whId = b.optString("warehouse_id", "WH_01").trim();
            if (whId.isEmpty()) whId = "WH_01";
            int tot = b.optInt("total_amount", 0);
            int paid = b.optInt("paid_amount", 0);
            int debt = b.optInt("debt_amount", 0);
            JSONArray items = b.optJSONArray("items");
            if (items == null) items = new JSONArray();

            synchronized (dbLock) {
                for (int i = 0; i < items.length(); i++) {
                    JSONObject it = items.getJSONObject(i);
                    String bc = it.optString("barcode", it.optString("id", "")).trim();
                    String nm = it.optString("name", "").trim();
                    if (resolveItemExact(db, bc, nm) == null && bc.isEmpty()) {
                        String label = !nm.isEmpty() ? nm : "-";
                        sendError(out, 400, "Item pembelian \"" + label + "\" tidak ditemukan secara eksak di Master Barang dan tidak memiliki barcode untuk dibuat sebagai item baru.");
                        return;
                    }
                }
                db.beginTransaction();
                try {
                    // Pastikan invoice_no pembelian belum dipakai agar tidak pernah menimpa faktur lama
                    String basePrefix = inv;
                    int seq = 1;
                    int dashIdx = inv.lastIndexOf('-');
                    if (dashIdx > 0) {
                        basePrefix = inv.substring(0, dashIdx + 1);
                        try { seq = Integer.parseInt(inv.substring(dashIdx + 1)); } catch (Exception ignored) {}
                    } else {
                        basePrefix = inv + "-";
                    }
                    for (int attempt = 0; attempt < 100; attempt++) {
                        Cursor chkInv = db.rawQuery("SELECT COUNT(*) FROM purchases WHERE invoice_no = ?", new String[]{inv});
                        int existsCnt = chkInv.moveToFirst() ? chkInv.getInt(0) : 0;
                        chkInv.close();
                        if (existsCnt == 0) break;
                        seq++;
                        inv = basePrefix + String.format(Locale.US, "%04d", seq);
                    }

                    String purId = "PUR_" + System.currentTimeMillis();
                    String purCreatedAtUtc = resolveCreatedAtUtcSql(b.optString("invoice_date", b.optString("created_at", "")));
                    if (purCreatedAtUtc != null) {
                        db.execSQL("INSERT INTO purchases (id, invoice_no, supplier_name, payment_method, due_date, warehouse_id, total_amount, paid_amount, debt_amount, items_json, created_at) " +
                                        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                                new Object[]{purId, inv, supp, pm, due, whId, tot, paid, debt, items.toString(), purCreatedAtUtc});
                    } else {
                        db.execSQL("INSERT INTO purchases (id, invoice_no, supplier_name, payment_method, due_date, warehouse_id, total_amount, paid_amount, debt_amount, items_json, created_at) " +
                                        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)",
                                new Object[]{purId, inv, supp, pm, due, whId, tot, paid, debt, items.toString()});
                    }

                    for (int i = 0; i < items.length(); i++) {
                        JSONObject it = items.getJSONObject(i);
                        int q = it.optInt("qty", 0);
                        int p = it.optInt("price", 0);
                        String bc = it.optString("barcode", it.optString("id", "")).trim();
                        String nm = it.optString("name", "").trim();
                        String sat = it.optString("uom", "DUS").toUpperCase(Locale.US);

                        ResolvedItem resolved = resolveItemExact(db, bc, nm);
                        if (resolved != null) {
                            String matchedId = resolved.id;
                            double prevStock = resolved.stock;
                            String curWh = resolved.warehouseId;
                            String matchedName = (resolved.name == null || resolved.name.isEmpty()) ? nm : resolved.name;
                            double rate = resolveUomConversionRate(db, matchedId, resolved.baseUom, sat);
                            double effectiveQty = roundQty3(q * rate);
                            int effectiveBuyPrice = (rate > 1.0 && p > 0) ? (int) Math.round(p / rate) : p;

                            if (prevStock <= 0 || curWh.equalsIgnoreCase(whId)) {
                                db.execSQL("UPDATE items SET stock = stock + ?, buy_price = CASE WHEN ? > 0 THEN ? ELSE buy_price END, warehouse_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                                        new Object[]{sqlNum(effectiveQty), effectiveBuyPrice, effectiveBuyPrice, whId, matchedId});
                            } else {
                                db.execSQL("UPDATE items SET stock = stock + ?, buy_price = CASE WHEN ? > 0 THEN ? ELSE buy_price END, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                                        new Object[]{sqlNum(effectiveQty), effectiveBuyPrice, effectiveBuyPrice, matchedId});
                                if (q > 0) {
                                    String trfId = "TRF_BELI_" + System.currentTimeMillis() + "_" + i;
                                    String trfNo = "TRF-BELI-" + inv + "-" + (i + 1);
                                    db.execSQL("INSERT OR REPLACE INTO stock_transfers (id, transfer_no, item_id, item_name, from_warehouse_id, to_warehouse_id, from_warehouse, to_warehouse, qty, uom, notes, date) " +
                                                    "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)",
                                            new Object[]{trfId, trfNo, matchedId, matchedName, curWh, whId, curWh, whId, q, sat, "Pembelian Masuk " + inv});
                                }
                            }
                        } else if (!bc.isEmpty()) {
                            db.execSQL("INSERT OR IGNORE INTO items (id, barcode, name, base_uom, stock, initial_stock, buy_price, sell_price, category, warehouse_id) VALUES (?, ?, ?, ?, ?, 0, ?, ?, 'Umum', ?)",
                                    new Object[]{"ITM_" + System.currentTimeMillis() + "_" + i, bc, nm, sat, q, p, Math.round(p * 1.15f), whId});
                        }
                    }

                    if (debt > 0 && !supp.isEmpty()) {
                        db.execSQL("UPDATE suppliers SET current_debt = current_debt + ? WHERE name = ? OR id = ?", new Object[]{debt, supp, supp});
                        Cursor cnt = db.rawQuery("SELECT changes()", null);
                        int changes = cnt.moveToFirst() ? cnt.getInt(0) : 0;
                        cnt.close();
                        if (changes == 0) {
                            db.execSQL("INSERT OR IGNORE INTO suppliers (id, name, current_debt) VALUES (?, ?, ?)",
                                    new Object[]{"SUP_" + System.currentTimeMillis(), supp, debt});
                        }
                    }
                    db.setTransactionSuccessful();
                } finally {
                    db.endTransaction();
                }
            }
            JSONObject r = new JSONObject();
            r.put("success", true);
            r.put("message", "Faktur pembelian berhasil diproses dan stok telah ditambahkan.");
            r.put("invoice_no", inv);
            sendJson(out, 200, r);
        } else if ("DELETE".equals(method) && path.startsWith("/api/operations/purchases/")) {
            String inv = urlDecode(path.substring("/api/operations/purchases/".length()));
            synchronized (dbLock) {
                JSONArray a = PosDatabaseHelper.cursorToJsonArray(db.rawQuery("SELECT * FROM purchases WHERE invoice_no = ? OR id = ? LIMIT 1", new String[]{inv, inv}));
                if (a.length() == 0) { sendError(out, 404, "Faktur pembelian tidak ditemukan"); return; }
                JSONObject pur = a.getJSONObject(0);
                JSONArray items = new JSONArray();
                try { items = new JSONArray(pur.optString("items_json", "[]")); } catch (Exception ignored) {}
                db.beginTransaction();
                try {
                    for (int i = 0; i < items.length(); i++) {
                        JSONObject it = items.getJSONObject(i);
                        int q = it.optInt("qty", 0);
                        String bc = it.optString("barcode", it.optString("id", "")).trim();
                        String nm = it.optString("name", "").trim();
                        String sat = it.optString("uom", "DUS").toUpperCase(Locale.US);
                        ResolvedItem resolved = resolveItemExact(db, bc, nm);
                        if (resolved != null) {
                            double rate = resolveUomConversionRate(db, resolved.id, resolved.baseUom, sat);
                            double effectiveQty = roundQty3(q * rate);
                            db.execSQL("UPDATE items SET stock = MAX(0, stock - ?), updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                                    new Object[]{sqlNum(effectiveQty), resolved.id});
                        }
                    }
                    int debt = pur.optInt("debt_amount", 0);
                    String supp = pur.optString("supplier_name", "");
                    if (debt > 0 && !supp.isEmpty()) {
                        db.execSQL("UPDATE suppliers SET current_debt = MAX(0, current_debt - ?) WHERE name = ? OR id = ?", new Object[]{debt, supp, supp});
                    }
                    String purInvNo = pur.optString("invoice_no", "");
                    if (!purInvNo.isEmpty()) {
                        JSONArray linkedRetItems = PosDatabaseHelper.cursorToJsonArray(db.rawQuery(
                                "SELECT ri.item_name, ri.qty, ri.uom FROM return_items ri JOIN returns r ON r.id = ri.return_id WHERE r.type = 'RETUR_BELI' AND r.invoice_no = ?",
                                new String[]{purInvNo}));
                        for (int ri = 0; ri < linkedRetItems.length(); ri++) {
                            JSONObject rit = linkedRetItems.getJSONObject(ri);
                            int rq = rit.optInt("qty", 0);
                            ResolvedItem rRes = resolveItemExact(db, "", rit.optString("item_name", "").trim());
                            if (rRes != null && rq > 0) {
                                double rRate = resolveUomConversionRate(db, rRes.id, rRes.baseUom, rit.optString("uom", "PCS").toUpperCase(Locale.US));
                                db.execSQL("UPDATE items SET stock = stock + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                                        new Object[]{sqlNum(rq * rRate), rRes.id});
                            }
                        }
                        db.execSQL("DELETE FROM return_items WHERE return_id IN (SELECT id FROM returns WHERE type = 'RETUR_BELI' AND invoice_no = ?)", new Object[]{purInvNo});
                        db.execSQL("DELETE FROM returns WHERE type = 'RETUR_BELI' AND invoice_no = ?", new Object[]{purInvNo});
                        db.execSQL("DELETE FROM debt_payments WHERE type = 'HUTANG_SUPPLIER' AND ref_id = ?", new Object[]{purInvNo});
                    }
                    db.execSQL("DELETE FROM stock_transfers WHERE transfer_no LIKE ?", new Object[]{"TRF-BELI-" + pur.optString("invoice_no") + "-%"});
                    db.execSQL("DELETE FROM purchases WHERE id = ? OR invoice_no = ?", new Object[]{pur.optString("id"), pur.optString("invoice_no")});
                    db.setTransactionSuccessful();
                } finally {
                    db.endTransaction();
                }
                JSONObject r = new JSONObject();
                r.put("success", true);
                r.put("message", "Faktur pembelian " + pur.optString("invoice_no") + " berhasil dihapus dan stok dikembalikan.");
                sendJson(out, 200, r);
            }
        } else if ("GET".equals(method) && "/api/operations/stock-opnames".equals(path)) {
            JSONArray rows = PosDatabaseHelper.cursorToJsonArray(db.rawQuery("SELECT * FROM stock_opnames ORDER BY created_at DESC", null));
            for (int i = 0; i < rows.length(); i++) {
                JSONObject r = rows.getJSONObject(i);
                try { r.put("items", new JSONArray(r.optString("items_json", "[]"))); }
                catch (Exception e) { r.put("items", new JSONArray()); }
            }
            sendJsonArray(out, 200, rows);
        } else if ("POST".equals(method) && "/api/operations/stock-opnames".equals(path)) {
            JSONObject b = parseJsonBody(bodyBytes);
            String opNo = b.optString("opname_no", "").isEmpty()
                    ? ("OPN-" + new SimpleDateFormat("yyyyMMdd", Locale.US).format(new Date()) + "-" + (100 + (int) (Math.random() * 900)))
                    : b.optString("opname_no");
            String date = b.optString("date", PosDatabaseHelper.todayIso());
            String whId = b.optString("warehouse_id", "WH_01");
            String acc = b.optString("account_code", "5-2200");
            String notes = b.optString("notes", "Penyesuaian Fisik Stok Opname Toko");
            int totItems = b.optInt("total_items", 0);
            int diffQty = b.optInt("total_diff_qty", 0);
            int diffRp = b.optInt("total_diff_rp", 0);
            String status = b.optString("status", "SELESAI");
            JSONArray items = b.optJSONArray("items");
            if (items == null) items = new JSONArray();

            synchronized (dbLock) {
                db.beginTransaction();
                try {
                    db.execSQL("INSERT OR REPLACE INTO stock_opnames (id, opname_no, date, warehouse_id, account_code, notes, total_items, total_diff_qty, total_diff_rp, status, items_json, created_at) " +
                                    "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)",
                            new Object[]{"OPN_" + System.currentTimeMillis(), opNo, date, whId, acc, notes, totItems, diffQty, diffRp, status, items.toString()});
                    for (int i = 0; i < items.length(); i++) {
                        JSONObject it = items.getJSONObject(i);
                        int fisik = it.has("stok_fisik") ? it.optInt("stok_fisik", 0) : it.optInt("qty_fisik", 0);
                        String itemId = it.optString("id", it.optString("barcode", ""));
                        db.execSQL("UPDATE items SET stock = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? OR barcode = ?",
                                new Object[]{fisik, itemId, itemId});
                    }
                    db.setTransactionSuccessful();
                } finally {
                    db.endTransaction();
                }
            }
            JSONObject r = new JSONObject();
            r.put("success", true);
            r.put("message", "Stok Opname " + opNo + " berhasil diproses dan stok fisik SQLite disinkronkan.");
            r.put("opname_no", opNo);
            sendJson(out, 200, r);
        } else if ("POST".equals(method) && "/api/operations/debt-payments".equals(path)) {
            JSONObject b = parseJsonBody(bodyBytes);
            String pId = "PAY_" + System.currentTimeMillis();
            String type = b.optString("type", "HUTANG_SUPPLIER");
            String refId = b.optString("ref_id", "");
            String contact = b.optString("contact_name", "");
            int amount = b.optInt("amount", 0);
            String pm = b.optString("payment_method", "CASH");
            String notes = b.optString("notes", "");
            String payDate = b.optString("payment_date", b.optString("date", "")).trim();
            String payCreatedAtUtc = resolveCreatedAtUtcSql(payDate);
            synchronized (dbLock) {
                if (payCreatedAtUtc != null) {
                    db.execSQL("INSERT INTO debt_payments (id, type, ref_no, party_name, ref_id, contact_name, amount, payment_method, notes, payment_date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                            new Object[]{pId, type, refId, contact, refId, contact, amount, pm, notes, payCreatedAtUtc, payCreatedAtUtc});
                } else {
                    db.execSQL("INSERT INTO debt_payments (id, type, ref_no, party_name, ref_id, contact_name, amount, payment_method, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                            new Object[]{pId, type, refId, contact, refId, contact, amount, pm, notes});
                }
                if ("HUTANG_SUPPLIER".equals(type)) {
                    if (!contact.isEmpty()) {
                        db.execSQL("UPDATE suppliers SET current_debt = MAX(0, current_debt - ?) WHERE name = ? OR id = ?", new Object[]{amount, contact, refId});
                    }
                    if (!refId.isEmpty()) {
                        db.execSQL("UPDATE purchases SET paid_amount = paid_amount + ?, debt_amount = MAX(0, debt_amount - ?) WHERE invoice_no = ? OR id = ?",
                                new Object[]{amount, amount, refId, refId});
                    }
                } else if ("PIUTANG_PELANGGAN".equals(type)) {
                    if (!contact.isEmpty()) {
                        db.execSQL("UPDATE customers SET current_debt = MAX(0, current_debt - ?) WHERE name = ? OR id = ?", new Object[]{amount, contact, refId});
                    }
                    if (!refId.isEmpty()) {
                        db.execSQL("UPDATE transactions SET paid_amount = paid_amount + ?, sisa_piutang = MAX(0, sisa_piutang - ?), status = CASE WHEN MAX(0, sisa_piutang - ?) <= 0 THEN 'PAID' ELSE status END WHERE invoice_no = ? OR id = ?",
                                new Object[]{amount, amount, amount, refId, refId});
                    }
                }
            }
            JSONObject p = new JSONObject();
            p.put("id", pId); p.put("type", type); p.put("ref_id", refId);
            p.put("contact_name", contact); p.put("amount", amount); p.put("payment_method", pm); p.put("notes", notes);
            JSONObject r = new JSONObject(); r.put("success", true); r.put("payment", p);
            sendJson(out, 200, r);
        } else if ("GET".equals(method) && "/api/operations/debt-payments".equals(path)) {
            String type = query.get("type");
            String sql = "SELECT id, type, COALESCE(ref_id, ref_no) as ref_id, COALESCE(contact_name, party_name) as contact_name, COALESCE(payment_date, created_at) as payment_date, amount, payment_method, notes, created_at FROM debt_payments";
            Cursor c = (type != null && !type.isEmpty())
                    ? db.rawQuery(sql + " WHERE type = ? ORDER BY created_at DESC", new String[]{type})
                    : db.rawQuery(sql + " ORDER BY created_at DESC", null);
            sendJsonArray(out, 200, PosDatabaseHelper.cursorToJsonArray(c));
        } else if ("DELETE".equals(method) && path.startsWith("/api/operations/debt-payments/")) {
            String payId = urlDecode(path.substring("/api/operations/debt-payments/".length()));
            synchronized (dbLock) {
                JSONArray found = PosDatabaseHelper.cursorToJsonArray(
                        db.rawQuery("SELECT id, type, COALESCE(ref_id, ref_no) as ref_id, COALESCE(contact_name, party_name) as contact_name, amount FROM debt_payments WHERE id = ? OR ref_no = ? LIMIT 1", new String[]{payId, payId}));
                if (found.length() == 0) { sendError(out, 404, "Bukti pembayaran tidak ditemukan"); return; }
                JSONObject dp = found.getJSONObject(0);
                String type = dp.optString("type", "").toUpperCase(Locale.US);
                String refId = dp.optString("ref_id", "");
                String contact = dp.optString("contact_name", "");
                int amount = dp.optInt("amount", 0);
                db.beginTransaction();
                try {
                    if ("HUTANG_SUPPLIER".equals(type) && amount > 0) {
                        if (!contact.isEmpty()) {
                            db.execSQL("UPDATE suppliers SET current_debt = current_debt + ? WHERE name = ? OR id = ?", new Object[]{amount, contact, refId});
                        }
                        if (!refId.isEmpty()) {
                            db.execSQL("UPDATE purchases SET paid_amount = MAX(0, paid_amount - ?), debt_amount = debt_amount + ? WHERE invoice_no = ? OR id = ?",
                                    new Object[]{amount, amount, refId, refId});
                        }
                    } else if ("PIUTANG_PELANGGAN".equals(type) && amount > 0) {
                        if (!contact.isEmpty()) {
                            db.execSQL("UPDATE customers SET current_debt = current_debt + ? WHERE name = ? OR id = ?", new Object[]{amount, contact, refId});
                        }
                        if (!refId.isEmpty()) {
                            db.execSQL("UPDATE transactions SET paid_amount = MAX(0, paid_amount - ?), sisa_piutang = sisa_piutang + ?, status = 'PENDING_TEMPO' WHERE invoice_no = ? OR id = ?",
                                    new Object[]{amount, amount, refId, refId});
                        }
                    }
                    db.execSQL("DELETE FROM debt_payments WHERE id = ?", new Object[]{dp.optString("id", payId)});
                    db.setTransactionSuccessful();
                } finally {
                    db.endTransaction();
                }
                JSONObject r = new JSONObject();
                r.put("success", true);
                r.put("message", "Bukti pembayaran " + payId + " berhasil dihapus dan saldo dikembalikan.");
                sendJson(out, 200, r);
            }
        } else if ("GET".equals(method) && "/api/operations/cash-transfers".equals(path)) {
            Cursor c = db.rawQuery("SELECT * FROM cash_transfers ORDER BY created_at DESC LIMIT 200", null);
            sendJsonArray(out, 200, PosDatabaseHelper.cursorToJsonArray(c));
        } else if ("POST".equals(method) && "/api/operations/cash-transfers".equals(path)) {
            JSONObject b = parseJsonBody(bodyBytes);
            String id = "TRF_KAS_" + System.currentTimeMillis();
            String trfNo = b.optString("transfer_no", "").isEmpty()
                    ? ("MK-" + new SimpleDateFormat("yyyyMMdd", Locale.US).format(new Date()) + "-" + (100 + (int) (Math.random() * 900)))
                    : b.optString("transfer_no");
            String dt = b.optString("date", PosDatabaseHelper.todayIso());
            String fromAcc = b.optString("from_account", "CASH");
            String toAcc = b.optString("to_account", "BCA");
            int amt = b.optInt("amount", 0);
            String notes = b.optString("notes", "");
            if (amt <= 0 || fromAcc.equalsIgnoreCase(toAcc)) {
                sendError(out, 400, "Akun asal/tujuan tidak boleh sama dan nominal harus > 0");
                return;
            }
            synchronized (dbLock) {
                db.execSQL("INSERT INTO cash_transfers (id, transfer_no, date, from_account, to_account, amount, notes) VALUES (?, ?, ?, ?, ?, ?, ?)",
                        new Object[]{id, trfNo, dt, fromAcc, toAcc, amt, notes});
            }
            JSONObject r = new JSONObject();
            r.put("success", true);
            r.put("id", id);
            r.put("transfer_no", trfNo);
            sendJson(out, 200, r);
        } else if ("DELETE".equals(method) && path.startsWith("/api/operations/cash-transfers/")) {
            String key = urlDecode(path.substring("/api/operations/cash-transfers/".length()));
            int del = db.delete("cash_transfers", "id = ? OR transfer_no = ?", new String[]{key, key});
            JSONObject r = new JSONObject(); r.put("success", del > 0);
            sendJson(out, 200, r);
        } else if ("POST".equals(method) && "/api/operations/returns".equals(path)) {
            JSONObject b = parseJsonBody(bodyBytes);
            String retId = "RET_" + System.currentTimeMillis();
            String type = b.optString("type", "RETUR_JUAL");
            String retNo = b.optString("return_no", "").isEmpty()
                    ? ("RET-" + new SimpleDateFormat("yyyyMMdd", Locale.US).format(new Date()) + "-" + (100 + (int) (Math.random() * 900)))
                    : b.optString("return_no");
            String invNo = b.optString("invoice_no", "");
            String contact = b.optString("contact_name", "");
            int totalAmt = b.optInt("total_amount", 0);
            String reason = b.optString("reason", "");
            JSONArray items = b.optJSONArray("items");
            if (items == null) items = new JSONArray();

            synchronized (dbLock) {
                int prevReturnedTotalAmt = 0;
                int prevReturnedTotalQty = 0;
                Map<String, Integer> prevRetByItem = new HashMap<>();
                int origTotalQty = 0;
                int origGrandTotal = 0;
                int origRemainingDebt = 0;
                String origPm = "";
                Map<String, Integer> origQtyByItem = new HashMap<>();

                if (!invNo.isEmpty()) {
                    // Hitung qty & nominal yang sudah pernah diretur sebelumnya pada faktur ini
                    Cursor prevRc = db.rawQuery(
                            "SELECT r.total_amount, ri.item_id, ri.item_name, ri.qty FROM returns r " +
                                    "LEFT JOIN return_items ri ON ri.return_id = r.id WHERE r.type = ? AND r.invoice_no = ?",
                            new String[]{type, invNo});
                    Set<String> seenRetIds = new java.util.HashSet<>();
                    try {
                        while (prevRc.moveToNext()) {
                            int rAmt = prevRc.getInt(0);
                            String rItemId = prevRc.isNull(1) ? "" : prevRc.getString(1).trim().toLowerCase(Locale.US);
                            String rItemNm = prevRc.isNull(2) ? "" : prevRc.getString(2).trim().toLowerCase(Locale.US);
                            int rQty = prevRc.getInt(3);
                            String keyPair = rItemId + "|" + rItemNm + "|" + rAmt;
                            if (!seenRetIds.contains(invNo + "_" + rAmt + "_" + prevReturnedTotalQty)) {
                                // Akumulasi total nominal retur per header dengan query terpisah agar akurat
                            }
                            if (rQty > 0) {
                                prevReturnedTotalQty += rQty;
                                if (!rItemId.isEmpty()) {
                                    prevRetByItem.put(rItemId, (prevRetByItem.containsKey(rItemId) ? prevRetByItem.get(rItemId) : 0) + rQty);
                                }
                                if (!rItemNm.isEmpty()) {
                                    prevRetByItem.put("nm:" + rItemNm, (prevRetByItem.containsKey("nm:" + rItemNm) ? prevRetByItem.get("nm:" + rItemNm) : 0) + rQty);
                                }
                            }
                        }
                    } finally {
                        prevRc.close();
                    }
                    Cursor sumRc = db.rawQuery("SELECT COALESCE(SUM(total_amount), 0) FROM returns WHERE type = ? AND invoice_no = ?", new String[]{type, invNo});
                    try {
                        if (sumRc.moveToFirst()) prevReturnedTotalAmt = sumRc.getInt(0);
                    } finally {
                        sumRc.close();
                    }

                    if ("RETUR_JUAL".equals(type)) {
                        Cursor tc = db.rawQuery("SELECT id, grand_total, payment_method, sisa_piutang FROM transactions WHERE invoice_no = ? OR id = ? LIMIT 1", new String[]{invNo, invNo});
                        String origTxId = "";
                        try {
                            if (tc.moveToFirst()) {
                                origTxId = tc.getString(0);
                                origGrandTotal = tc.getInt(1);
                                origPm = tc.isNull(2) ? "CASH" : tc.getString(2).toUpperCase(Locale.US);
                                origRemainingDebt = tc.getInt(3);
                            }
                        } finally {
                            tc.close();
                        }
                        if (!origTxId.isEmpty()) {
                            Cursor tic = db.rawQuery("SELECT item_id, item_name, qty FROM transaction_items WHERE transaction_id = ?", new String[]{origTxId});
                            try {
                                while (tic.moveToNext()) {
                                    String oid = tic.isNull(0) ? "" : tic.getString(0).trim().toLowerCase(Locale.US);
                                    String onm = tic.isNull(1) ? "" : tic.getString(1).trim().toLowerCase(Locale.US);
                                    int oq = tic.getInt(2);
                                    origTotalQty += oq;
                                    if (!oid.isEmpty()) origQtyByItem.put(oid, (origQtyByItem.containsKey(oid) ? origQtyByItem.get(oid) : 0) + oq);
                                    if (!onm.isEmpty()) origQtyByItem.put("nm:" + onm, (origQtyByItem.containsKey("nm:" + onm) ? origQtyByItem.get("nm:" + onm) : 0) + oq);
                                }
                            } finally {
                                tic.close();
                            }
                        }
                    } else if ("RETUR_BELI".equals(type)) {
                        Cursor pc = db.rawQuery("SELECT total_amount, payment_method, debt_amount, items_json FROM purchases WHERE invoice_no = ? OR id = ? LIMIT 1", new String[]{invNo, invNo});
                        try {
                            if (pc.moveToFirst()) {
                                origGrandTotal = pc.getInt(0);
                                origPm = pc.isNull(1) ? "CASH" : pc.getString(1).toUpperCase(Locale.US);
                                origRemainingDebt = pc.getInt(2);
                                String itemsJson = pc.isNull(3) ? "[]" : pc.getString(3);
                                try {
                                    JSONArray pArr = new JSONArray(itemsJson);
                                    for (int pi = 0; pi < pArr.length(); pi++) {
                                        JSONObject pit = pArr.getJSONObject(pi);
                                        String oid = pit.optString("barcode", pit.optString("item_id", pit.optString("id", ""))).trim().toLowerCase(Locale.US);
                                        String onm = pit.optString("name", pit.optString("item_name", "")).trim().toLowerCase(Locale.US);
                                        int oq = pit.optInt("qty", 0);
                                        origTotalQty += oq;
                                        if (!oid.isEmpty()) origQtyByItem.put(oid, (origQtyByItem.containsKey(oid) ? origQtyByItem.get(oid) : 0) + oq);
                                        if (!onm.isEmpty()) origQtyByItem.put("nm:" + onm, (origQtyByItem.containsKey("nm:" + onm) ? origQtyByItem.get("nm:" + onm) : 0) + oq);
                                    }
                                } catch (Exception ignored) {}
                            }
                        } finally {
                            pc.close();
                        }
                    }
                }

                int currentRetTotalQty = 0;
                List<String> resolvedReturnIds = new ArrayList<>();
                List<Double> effectiveReturnQtys = new ArrayList<>();
                for (int i = 0; i < items.length(); i++) {
                    JSONObject it = items.getJSONObject(i);
                    int q = Math.max(1, it.optInt("qty", 1));
                    currentRetTotalQty += q;
                    String iid = it.optString("item_id", it.optString("id", it.optString("barcode", ""))).trim();
                    String inm = it.optString("item_name", it.optString("name", "")).trim();
                    String uom = it.optString("uom", "PCS");
                    ResolvedItem resolved = resolveItemExact(db, iid, inm);
                    if (resolved == null) {
                        String label = !inm.isEmpty() ? inm : (!iid.isEmpty() ? iid : "-");
                        String codeInfo = !iid.isEmpty() ? iid : "-";
                        sendError(out, 400, "Item retur \"" + label + "\" (kode: " + codeInfo + ") tidak ditemukan secara eksak di Master Barang.");
                        return;
                    }
                    if (!origQtyByItem.isEmpty()) {
                        String keyId = iid.toLowerCase(Locale.US);
                        String keyNm = "nm:" + inm.toLowerCase(Locale.US);
                        int maxOrig = origQtyByItem.containsKey(keyId) ? origQtyByItem.get(keyId) : (origQtyByItem.containsKey(keyNm) ? origQtyByItem.get(keyNm) : 0);
                        int prevRet = prevRetByItem.containsKey(keyId) ? prevRetByItem.get(keyId) : (prevRetByItem.containsKey(keyNm) ? prevRetByItem.get(keyNm) : 0);
                        if (maxOrig > 0 && (prevRet + q) > maxOrig) {
                            sendError(out, 400, "Jumlah retur \"" + (inm.isEmpty() ? iid : inm) + "\" (" + q + ") melebihi sisa qty yang belum diretur (sisa: " + Math.max(0, maxOrig - prevRet) + ").");
                            return;
                        }
                    }
                    double rate = resolveUomConversionRate(db, resolved.id, resolved.baseUom, uom);
                    resolvedReturnIds.add(resolved.id);
                    effectiveReturnQtys.add(roundQty3(q * rate));
                }

                boolean isFullReturn = true;
                if (origTotalQty > 0) {
                    isFullReturn = (prevReturnedTotalQty + currentRetTotalQty) >= origTotalQty;
                } else if (origGrandTotal > 0) {
                    isFullReturn = (prevReturnedTotalAmt + totalAmt) >= origGrandTotal;
                }
                String newTxStatus = isFullReturn ? "RETURNED" : "PARTIAL_RETURN";

                db.beginTransaction();
                try {
                    String retCreatedAtUtc = resolveCreatedAtUtcSql(b.optString("return_date", b.optString("date", b.optString("created_at", ""))));
                    if (retCreatedAtUtc != null) {
                        db.execSQL("INSERT INTO returns (id, type, return_no, invoice_no, contact_name, total_amount, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                                new Object[]{retId, type, retNo, invNo, contact, totalAmt, reason, retCreatedAtUtc});
                    } else {
                        db.execSQL("INSERT INTO returns (id, type, return_no, invoice_no, contact_name, total_amount, reason) VALUES (?, ?, ?, ?, ?, ?, ?)",
                                new Object[]{retId, type, retNo, invNo, contact, totalAmt, reason});
                    }
                    for (int i = 0; i < items.length(); i++) {
                        JSONObject it = items.getJSONObject(i);
                        int q = Math.max(1, it.optInt("qty", 1));
                        int p = it.optInt("price", 0);
                        String iid = it.optString("item_id", it.optString("id", ""));
                        String inm = it.optString("item_name", it.optString("name", ""));
                        String uom = it.optString("uom", "PCS");
                        String targetItemId = resolvedReturnIds.get(i);
                        double effectiveQty = effectiveReturnQtys.get(i);
                        db.execSQL("INSERT INTO return_items (return_id, item_id, item_name, qty, uom, price, subtotal) VALUES (?, ?, ?, ?, ?, ?, ?)",
                                new Object[]{retId, iid.isEmpty() ? targetItemId : iid, inm, q, uom, p, q * p});
                        double delta = "RETUR_JUAL".equals(type) ? effectiveQty : -effectiveQty;
                        db.execSQL("UPDATE items SET stock = MAX(0, stock + ?) WHERE id = ?", new Object[]{sqlNum(delta), targetItemId});
                    }
                    if (!invNo.isEmpty() && "RETUR_JUAL".equals(type)) {
                        db.execSQL("UPDATE transactions SET status = ? WHERE invoice_no = ? OR id = ?", new Object[]{newTxStatus, invNo, invNo});
                    }
                    // Hanya kurangi hutang/piutang jika faktur asal memang masih memiliki sisa hutang/piutang (TEMPO), maksimal sebesar sisa hutang faktur tersebut
                    if (totalAmt > 0 && origRemainingDebt > 0) {
                        int debtDeduct = Math.min(totalAmt, origRemainingDebt);
                        if ("RETUR_JUAL".equals(type)) {
                            if (!contact.isEmpty()) {
                                db.execSQL("UPDATE customers SET current_debt = MAX(0, current_debt - ?) WHERE name = ? OR id = ?", new Object[]{debtDeduct, contact, contact});
                            }
                            if (!invNo.isEmpty()) {
                                db.execSQL("UPDATE transactions SET sisa_piutang = MAX(0, sisa_piutang - ?) WHERE invoice_no = ? OR id = ?", new Object[]{debtDeduct, invNo, invNo});
                            }
                        } else if ("RETUR_BELI".equals(type)) {
                            if (!contact.isEmpty()) {
                                db.execSQL("UPDATE suppliers SET current_debt = MAX(0, current_debt - ?) WHERE name = ? OR id = ?", new Object[]{debtDeduct, contact, contact});
                            }
                            if (!invNo.isEmpty()) {
                                db.execSQL("UPDATE purchases SET debt_amount = MAX(0, debt_amount - ?) WHERE invoice_no = ? OR id = ?", new Object[]{debtDeduct, invNo, invNo});
                            }
                        }
                    }
                    db.setTransactionSuccessful();
                } finally {
                    db.endTransaction();
                }
            }
            JSONObject ret = new JSONObject();
            ret.put("id", retId); ret.put("type", type); ret.put("return_no", retNo);
            ret.put("invoice_no", invNo); ret.put("contact_name", contact); ret.put("total_amount", totalAmt); ret.put("items", items);
            JSONObject r = new JSONObject(); r.put("success", true); r.put("return", ret);
            sendJson(out, 200, r);
        } else if ("GET".equals(method) && "/api/operations/returns".equals(path)) {
            String type = query.get("type");
            Cursor c = (type != null && !type.isEmpty())
                    ? db.rawQuery("SELECT * FROM returns WHERE type = ? ORDER BY created_at DESC", new String[]{type})
                    : db.rawQuery("SELECT * FROM returns ORDER BY created_at DESC", null);
            JSONArray rows = PosDatabaseHelper.cursorToJsonArray(c);
            for (int i = 0; i < rows.length(); i++) {
                JSONObject r = rows.getJSONObject(i);
                Cursor ic = db.rawQuery("SELECT item_name, qty, uom, price, subtotal FROM return_items WHERE return_id = ?", new String[]{r.optString("id")});
                r.put("items", PosDatabaseHelper.cursorToJsonArray(ic));
            }
            sendJsonArray(out, 200, rows);
        } else if ("DELETE".equals(method) && path.startsWith("/api/operations/returns/")) {
            String retKey = urlDecode(path.substring("/api/operations/returns/".length()));
            synchronized (dbLock) {
                JSONArray found = PosDatabaseHelper.cursorToJsonArray(
                        db.rawQuery("SELECT * FROM returns WHERE return_no = ? OR id = ? LIMIT 1", new String[]{retKey, retKey}));
                if (found.length() == 0) { sendError(out, 404, "Data retur tidak ditemukan"); return; }
                JSONObject retObj = found.getJSONObject(0);
                String retId = retObj.optString("id");
                String rType = retObj.optString("type", "").toUpperCase(Locale.US);
                JSONArray rItems = PosDatabaseHelper.cursorToJsonArray(
                        db.rawQuery("SELECT * FROM return_items WHERE return_id = ?", new String[]{retId}));
                db.beginTransaction();
                try {
                    for (int i = 0; i < rItems.length(); i++) {
                        JSONObject it = rItems.getJSONObject(i);
                        int q = it.optInt("qty", 0);
                        String nm = it.optString("item_name", "").trim();
                        String bc = it.optString("item_id", "").trim();
                        String sat = it.optString("uom", "PCS").toUpperCase(Locale.US);
                        ResolvedItem resolved = resolveItemExact(db, bc, nm);
                        if (resolved != null && q > 0) {
                            double rate = resolveUomConversionRate(db, resolved.id, resolved.baseUom, sat);
                            double effectiveQty = roundQty3(q * rate);
                            if ("RETUR_JUAL".equals(rType)) {
                                db.execSQL("UPDATE items SET stock = MAX(0, stock - ?), updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                                        new Object[]{sqlNum(effectiveQty), resolved.id});
                            } else if ("RETUR_BELI".equals(rType)) {
                                db.execSQL("UPDATE items SET stock = stock + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                                        new Object[]{sqlNum(effectiveQty), resolved.id});
                            }
                        }
                    }
                    db.execSQL("DELETE FROM return_items WHERE return_id = ?", new Object[]{retId});
                    db.execSQL("DELETE FROM returns WHERE id = ?", new Object[]{retId});
                    db.setTransactionSuccessful();
                } finally {
                    db.endTransaction();
                }
                JSONObject r = new JSONObject();
                r.put("success", true);
                r.put("message", "Retur " + retObj.optString("return_no", retId) + " berhasil dihapus.");
                sendJson(out, 200, r);
            }
        } else if ("GET".equals(method) && "/api/operations/stock-adjustments".equals(path)) {
            db.execSQL("CREATE TABLE IF NOT EXISTS stock_adjustments (" +
                    "id TEXT PRIMARY KEY, adj_no TEXT UNIQUE NOT NULL, date TEXT NOT NULL, " +
                    "type TEXT NOT NULL, item_id TEXT NOT NULL, item_barcode TEXT, " +
                    "item_name TEXT NOT NULL, uom TEXT NOT NULL, qty INTEGER NOT NULL DEFAULT 0, " +
                    "effective_qty INTEGER NOT NULL DEFAULT 0, warehouse_id TEXT DEFAULT 'WH_01', " +
                    "reason TEXT, user_name TEXT DEFAULT 'Admin', created_at DATETIME DEFAULT CURRENT_TIMESTAMP)");
            JSONArray rows = PosDatabaseHelper.cursorToJsonArray(
                    db.rawQuery("SELECT * FROM stock_adjustments ORDER BY date DESC, created_at DESC", null));
            sendJsonArray(out, 200, rows);
        } else if ("POST".equals(method) && "/api/operations/stock-adjustments".equals(path)) {
            db.execSQL("CREATE TABLE IF NOT EXISTS stock_adjustments (" +
                    "id TEXT PRIMARY KEY, adj_no TEXT UNIQUE NOT NULL, date TEXT NOT NULL, " +
                    "type TEXT NOT NULL, item_id TEXT NOT NULL, item_barcode TEXT, " +
                    "item_name TEXT NOT NULL, uom TEXT NOT NULL, qty INTEGER NOT NULL DEFAULT 0, " +
                    "effective_qty INTEGER NOT NULL DEFAULT 0, warehouse_id TEXT DEFAULT 'WH_01', " +
                    "reason TEXT, user_name TEXT DEFAULT 'Admin', created_at DATETIME DEFAULT CURRENT_TIMESTAMP)");
            JSONObject b = parseJsonBody(bodyBytes);
            String type = b.optString("type", "MASUK").trim().toUpperCase(Locale.US);
            if (!"MASUK".equals(type) && !"KELUAR".equals(type)) type = "MASUK";
            String adjNo = b.optString("adj_no", "").trim();
            if (adjNo.isEmpty()) {
                adjNo = ("MASUK".equals(type) ? "IM-" : "IK-") + new SimpleDateFormat("yyyyMMdd", Locale.US).format(new Date()) + "-" + (100 + (int) (Math.random() * 900));
            }
            String date = b.optString("date", PosDatabaseHelper.todayIso()).trim();
            if (date.isEmpty()) date = PosDatabaseHelper.todayIso();
            String itemIdIn = b.optString("item_id", "").trim();
            String itemBcIn = b.optString("item_barcode", "").trim();
            String itemNmIn = b.optString("item_name", "").trim();
            String uom = b.optString("uom", "PCS").trim().toUpperCase(Locale.US);
            int qty = b.optInt("qty", 0);
            String whId = b.optString("warehouse_id", "WH_01").trim();
            String reason = b.optString("reason", "").trim();
            String userName = b.optString("user_name", "Admin").trim();
            if (qty <= 0) {
                sendError(out, 400, "Qty harus lebih dari 0.");
                return;
            }
            synchronized (dbLock) {
                ResolvedItem resolved = resolveItemExact(db, itemIdIn.isEmpty() ? itemBcIn : itemIdIn, itemNmIn);
                if (resolved == null) {
                    sendError(out, 400, "Item produk tidak ditemukan di Master Barang.");
                    return;
                }
                double rate = resolveUomConversionRate(db, resolved.id, resolved.baseUom, uom);
                double effectiveQty = roundQty3(qty * rate);
                String adjId = "ADJ_" + System.currentTimeMillis();
                db.beginTransaction();
                try {
                    if ("MASUK".equals(type)) {
                        db.execSQL("UPDATE items SET stock = stock + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                                new Object[]{sqlNum(effectiveQty), resolved.id});
                    } else {
                        db.execSQL("UPDATE items SET stock = MAX(0, stock - ?), updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                                new Object[]{sqlNum(effectiveQty), resolved.id});
                    }
                    db.execSQL("INSERT INTO stock_adjustments (id, adj_no, date, type, item_id, item_barcode, item_name, uom, qty, effective_qty, warehouse_id, reason, user_name) " +
                                    "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                            new Object[]{adjId, adjNo, date, type, resolved.id, itemBcIn.isEmpty() ? resolved.id : itemBcIn, itemNmIn.isEmpty() ? resolved.id : itemNmIn, uom, qty, sqlNum(effectiveQty), whId, reason, userName});
                    db.setTransactionSuccessful();
                } finally {
                    db.endTransaction();
                }
                JSONObject resObj = new JSONObject();
                resObj.put("id", adjId);
                resObj.put("adj_no", adjNo);
                resObj.put("date", date);
                resObj.put("type", type);
                resObj.put("item_id", resolved.id);
                resObj.put("item_barcode", itemBcIn.isEmpty() ? resolved.id : itemBcIn);
                resObj.put("item_name", itemNmIn);
                resObj.put("uom", uom);
                resObj.put("qty", qty);
                resObj.put("effective_qty", effectiveQty);
                resObj.put("warehouse_id", whId);
                resObj.put("reason", reason);
                resObj.put("user_name", userName);
                JSONObject r = new JSONObject();
                r.put("success", true);
                r.put("adjustment", resObj);
                sendJson(out, 200, r);
            }
        } else if ("DELETE".equals(method) && path.startsWith("/api/operations/stock-adjustments/")) {
            db.execSQL("CREATE TABLE IF NOT EXISTS stock_adjustments (" +
                    "id TEXT PRIMARY KEY, adj_no TEXT UNIQUE NOT NULL, date TEXT NOT NULL, " +
                    "type TEXT NOT NULL, item_id TEXT NOT NULL, item_barcode TEXT, " +
                    "item_name TEXT NOT NULL, uom TEXT NOT NULL, qty INTEGER NOT NULL DEFAULT 0, " +
                    "effective_qty INTEGER NOT NULL DEFAULT 0, warehouse_id TEXT DEFAULT 'WH_01', " +
                    "reason TEXT, user_name TEXT DEFAULT 'Admin', created_at DATETIME DEFAULT CURRENT_TIMESTAMP)");
            String adjKey = urlDecode(path.substring("/api/operations/stock-adjustments/".length()));
            synchronized (dbLock) {
                JSONArray found = PosDatabaseHelper.cursorToJsonArray(
                        db.rawQuery("SELECT * FROM stock_adjustments WHERE adj_no = ? OR id = ? LIMIT 1", new String[]{adjKey, adjKey}));
                if (found.length() == 0) { sendError(out, 404, "Data item masuk/keluar tidak ditemukan"); return; }
                JSONObject adj = found.getJSONObject(0);
                String adjId = adj.optString("id");
                String type = adj.optString("type", "MASUK").toUpperCase(Locale.US);
                String itemId = adj.optString("item_id", "");
                double effQty = adj.optDouble("effective_qty", adj.optDouble("qty", 0));
                db.beginTransaction();
                try {
                    if (!itemId.isEmpty() && effQty > 0) {
                        if ("MASUK".equals(type)) {
                            db.execSQL("UPDATE items SET stock = MAX(0, stock - ?), updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                                    new Object[]{sqlNum(effQty), itemId});
                        } else {
                            db.execSQL("UPDATE items SET stock = stock + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                                    new Object[]{sqlNum(effQty), itemId});
                        }
                    }
                    db.execSQL("DELETE FROM stock_adjustments WHERE id = ?", new Object[]{adjId});
                    db.setTransactionSuccessful();
                } finally {
                    db.endTransaction();
                }
                JSONObject r = new JSONObject();
                r.put("success", true);
                r.put("message", "Data " + adj.optString("adj_no", adjId) + " berhasil dihapus.");
                sendJson(out, 200, r);
            }
        } else {
            sendError(out, 404, "Route operations tidak ditemukan");
        }
    }

    // =========================================================================
    // REPORTS SUMMARY
    // =========================================================================
    private void handleReports(String method, String path, byte[] bodyBytes, OutputStream out) throws Exception {
        SQLiteDatabase db = getDb();
        if ("POST".equals(method) && "/api/reports/export-save".equals(path)) {
            JSONObject body = parseJsonBody(bodyBytes);
            String rawName = body.optString("filename", "Laporan_" + System.currentTimeMillis() + ".csv");
            String safeName = rawName.replaceAll("[^a-zA-Z0-9._-]", "_");
            String content = body.optString("content", "");
            java.io.File outDir = android.os.Environment.getExternalStoragePublicDirectory(android.os.Environment.DIRECTORY_DOWNLOADS);
            java.io.File outFile = new java.io.File(outDir, safeName);
            try {
                if (!outDir.exists()) outDir.mkdirs();
                java.io.FileOutputStream fos = new java.io.FileOutputStream(outFile);
                fos.write(content.getBytes("UTF-8"));
                fos.close();
            } catch (Exception e) {
                java.io.File fallbackDir = appContext.getExternalFilesDir(android.os.Environment.DIRECTORY_DOWNLOADS);
                if (fallbackDir == null) fallbackDir = appContext.getFilesDir();
                if (!fallbackDir.exists()) fallbackDir.mkdirs();
                outFile = new java.io.File(fallbackDir, safeName);
                java.io.FileOutputStream fos = new java.io.FileOutputStream(outFile);
                fos.write(content.getBytes("UTF-8"));
                fos.close();
            }
            JSONObject r = new JSONObject();
            r.put("success", true);
            r.put("filename", safeName);
            r.put("path", outFile.getAbsolutePath());
            sendJson(out, 200, r);
            return;
        }
        if ("/api/reports/financial-summary".equals(path)) {
            Cursor c = db.rawQuery("SELECT MAX(0, COALESCE((SELECT SUM(grand_total) FROM transactions), 0) - COALESCE((SELECT SUM(total_amount) FROM returns WHERE type = 'RETUR_JUAL'), 0)) as total_omset, COALESCE((SELECT SUM(buy_price_at_sale * qty) FROM transaction_items), 0) as total_hpp, (SELECT COUNT(id) FROM transactions) as total_transactions", null);
            JSONArray a = PosDatabaseHelper.cursorToJsonArray(c);
            JSONObject row = a.length() > 0 ? a.getJSONObject(0) : new JSONObject();
            long omset = row.optLong("total_omset", 0);
            long hpp = row.optLong("total_hpp", 0);
            long profit = omset - hpp;
            double margin = omset > 0 ? Math.round(((profit * 1000.0) / omset)) / 10.0 : 0.0;
            JSONObject r = new JSONObject();
            r.put("total_omset", omset);
            r.put("total_hpp", hpp);
            r.put("gross_profit", profit);
            r.put("margin_percent", margin);
            r.put("total_transactions", row.optInt("total_transactions", 0));
            sendJson(out, 200, r);
        } else if ("/api/reports/daily-sales".equals(path)) {
            Cursor c = db.rawQuery("SELECT DATE(created_at) as sale_date, COUNT(id) as count, SUM(grand_total) as daily_total FROM transactions GROUP BY DATE(created_at) ORDER BY sale_date DESC LIMIT 30", null);
            sendJsonArray(out, 200, PosDatabaseHelper.cursorToJsonArray(c));
        } else if ("/api/reports/inventory-valuation".equals(path)) {
            Cursor c = db.rawQuery("SELECT COALESCE(SUM(stock * buy_price), 0) as total_asset_value, COUNT(id) as total_sku, COALESCE(SUM(stock), 0) as total_units FROM items", null);
            JSONArray a = PosDatabaseHelper.cursorToJsonArray(c);
            sendJson(out, 200, a.length() > 0 ? a.getJSONObject(0) : new JSONObject());
        } else {
            sendError(out, 404, "Route reports tidak ditemukan");
        }
    }

    // =========================================================================
    // SETTINGS (PROFIL TOKO & OPSI POS)
    // =========================================================================
    private JSONObject defaultStoreProfile() throws Exception {
        JSONObject p = new JSONObject();
        p.put("nama", "TOKO RINA 2");
        p.put("bidang", "Grosir & Eceran Sembako UMKM");
        p.put("alamat", "");
        p.put("kota", "-");
        p.put("telp", "-");
        p.put("npwp", "-");
        p.put("email", "-");
        p.put("footer", "Barang yang sudah dibeli tidak dapat ditukar/dikembalikan.\nTerima kasih atas kunjungan Anda!");
        p.put("printerType", "thermal");
        p.put("printerWidth", "80");
        p.put("openDrawer", true);
        p.put("autoCutter", true);
        p.put("printCashierTime", true);
        return p;
    }

    private JSONObject defaultPosOptions() throws Exception {
        JSONObject o = new JSONObject();
        o.put("stokMinus", "block");
        o.put("minHpp", true);
        o.put("maxDiskon", 10);
        o.put("pembulatan", 100);
        o.put("prefixJual", "JL-");
        o.put("prefixBeli", "BL-");
        o.put("prefixPiutang", "PP-");
        o.put("prefixHutang", "PH-");
        o.put("prefixOpname", "OP-");
        o.put("prefixPecah", "KV-");
        return o;
    }

    private void handleSettings(String method, String path, byte[] bodyBytes, OutputStream out) throws Exception {
        SQLiteDatabase db = getDb();
        if ("GET".equals(method) && "/api/settings".equals(path)) {
            JSONObject storeProfile = defaultStoreProfile();
            JSONObject posOptions = defaultPosOptions();
            JSONObject matrixPerms = new JSONObject();
            JSONObject adminSecurity = new JSONObject();
            adminSecurity.put("username", "admin");
            adminSecurity.put("password", "admin");
            adminSecurity.put("pin", "8888");
            Cursor c = db.rawQuery("SELECT key, value FROM app_metadata WHERE key IN ('store_profile_json', 'pos_options_json', 'matrix_perms_json', 'admin_security_json')", null);
            try {
                while (c.moveToNext()) {
                    String k = c.getString(0);
                    String v = c.getString(1);
                    if ("store_profile_json".equals(k) && v != null && !v.isEmpty()) {
                        JSONObject saved = new JSONObject(v);
                        for (java.util.Iterator<String> it = saved.keys(); it.hasNext(); ) {
                            String fk = it.next();
                            storeProfile.put(fk, saved.get(fk));
                        }
                    } else if ("pos_options_json".equals(k) && v != null && !v.isEmpty()) {
                        JSONObject saved = new JSONObject(v);
                        for (java.util.Iterator<String> it = saved.keys(); it.hasNext(); ) {
                            String fk = it.next();
                            posOptions.put(fk, saved.get(fk));
                        }
                    } else if ("matrix_perms_json".equals(k) && v != null && !v.isEmpty()) {
                        matrixPerms = new JSONObject(v);
                    } else if ("admin_security_json".equals(k) && v != null && !v.isEmpty()) {
                        JSONObject saved = new JSONObject(v);
                        for (java.util.Iterator<String> it = saved.keys(); it.hasNext(); ) {
                            String fk = it.next();
                            adminSecurity.put(fk, saved.get(fk));
                        }
                    }
                }
            } finally {
                c.close();
            }
            if ("Alamat Toko Belum Diatur".equals(storeProfile.optString("alamat"))) {
                storeProfile.put("alamat", "");
            }
            JSONObject safeAdminSec = new JSONObject();
            safeAdminSec.put("username", adminSecurity.optString("username", "admin"));
            safeAdminSec.put("configured", true);
            JSONObject r = new JSONObject();
            r.put("success", true);
            r.put("storeProfile", storeProfile);
            r.put("posOptions", posOptions);
            r.put("matrixPerms", matrixPerms);
            r.put("adminSecurity", safeAdminSec);
            sendJson(out, 200, r);
        } else if ("POST".equals(method) && "/api/settings/profile".equals(path)) {
            JSONObject body = parseJsonBody(bodyBytes);
            JSONObject merged = defaultStoreProfile();
            for (java.util.Iterator<String> it = body.keys(); it.hasNext(); ) {
                String k = it.next();
                merged.put(k, body.get(k));
            }
            db.execSQL("INSERT OR REPLACE INTO app_metadata (key, value) VALUES ('store_profile_json', ?)", new Object[]{merged.toString()});
            JSONObject r = new JSONObject(); r.put("success", true); r.put("storeProfile", merged);
            sendJson(out, 200, r);
        } else if ("POST".equals(method) && "/api/settings/pos-options".equals(path)) {
            JSONObject body = parseJsonBody(bodyBytes);
            JSONObject merged = defaultPosOptions();
            for (java.util.Iterator<String> it = body.keys(); it.hasNext(); ) {
                String k = it.next();
                merged.put(k, body.get(k));
            }
            db.execSQL("INSERT OR REPLACE INTO app_metadata (key, value) VALUES ('pos_options_json', ?)", new Object[]{merged.toString()});
            JSONObject r = new JSONObject(); r.put("success", true); r.put("posOptions", merged);
            sendJson(out, 200, r);
        } else if ("POST".equals(method) && "/api/settings/matrix-perms".equals(path)) {
            JSONObject body = parseJsonBody(bodyBytes);
            JSONObject current = new JSONObject();
            Cursor mc = db.rawQuery("SELECT value FROM app_metadata WHERE key = 'matrix_perms_json' LIMIT 1", null);
            try {
                if (mc.moveToFirst()) {
                    String mv = mc.getString(0);
                    if (mv != null && !mv.isEmpty()) current = new JSONObject(mv);
                }
            } finally {
                mc.close();
            }
            JSONObject fullMap = body.optJSONObject("matrixPerms");
            if (fullMap != null) {
                for (java.util.Iterator<String> it = fullMap.keys(); it.hasNext(); ) {
                    String rk = it.next();
                    current.put(rk, fullMap.get(rk));
                }
            }
            String roleKey = body.optString("roleKey", "");
            JSONArray permsArr = body.optJSONArray("perms");
            if (!roleKey.isEmpty() && permsArr != null) {
                current.put(roleKey, permsArr);
            }
            db.execSQL("INSERT OR REPLACE INTO app_metadata (key, value) VALUES ('matrix_perms_json', ?)", new Object[]{current.toString()});
            JSONObject r = new JSONObject();
            r.put("success", true);
            r.put("matrixPerms", current);
            r.put("message", "Matrix hak akses berhasil disimpan ke SQLite.");
            sendJson(out, 200, r);
        } else if ("POST".equals(method) && "/api/settings/admin-security".equals(path)) {
            JSONObject body = parseJsonBody(bodyBytes);
            String curSecret = body.optString("currentSecret", "").trim();
            String newPassword = body.optString("newPassword", "").trim();
            String newPin = body.optString("newPin", "").trim();
            JSONObject current = new JSONObject();
            current.put("username", "admin");
            current.put("password", "admin");
            current.put("pin", "8888");
            Cursor ac = db.rawQuery("SELECT value FROM app_metadata WHERE key = 'admin_security_json' LIMIT 1", null);
            try {
                if (ac.moveToFirst()) {
                    String av = ac.getString(0);
                    if (av != null && !av.isEmpty()) {
                        JSONObject saved = new JSONObject(av);
                        for (java.util.Iterator<String> it = saved.keys(); it.hasNext(); ) {
                            String fk = it.next();
                            current.put(fk, saved.get(fk));
                        }
                    }
                }
            } finally {
                ac.close();
            }
            if (curSecret.isEmpty() || (!curSecret.equals(current.optString("password")) && !curSecret.equals(current.optString("pin")))) {
                sendJsonStatus(out, 401, false, "Password atau PIN Admin saat ini tidak sesuai!");
                return;
            }
            if (!newPassword.isEmpty()) current.put("password", newPassword);
            if (!newPin.isEmpty()) current.put("pin", newPin);
            db.execSQL("INSERT OR REPLACE INTO app_metadata (key, value) VALUES ('admin_security_json', ?)", new Object[]{current.toString()});
            db.execSQL("UPDATE users SET pin = ? WHERE LOWER(username) = 'admin' OR id = 'usr_admin_01'", new Object[]{current.optString("pin")});
            JSONObject safeSec = new JSONObject();
            safeSec.put("username", "admin");
            safeSec.put("configured", true);
            JSONObject r = new JSONObject();
            r.put("success", true);
            r.put("adminSecurity", safeSec);
            r.put("message", "Password & PIN Admin berhasil diperbarui!");
            sendJson(out, 200, r);
        } else if ("POST".equals(method) && "/api/settings/verify-admin".equals(path)) {
            JSONObject body = parseJsonBody(bodyBytes);
            String secret = body.optString("secret", "").trim();
            JSONObject current = new JSONObject();
            current.put("password", "admin");
            current.put("pin", "8888");
            Cursor ac = db.rawQuery("SELECT value FROM app_metadata WHERE key = 'admin_security_json' LIMIT 1", null);
            try {
                if (ac.moveToFirst()) {
                    String av = ac.getString(0);
                    if (av != null && !av.isEmpty()) {
                        JSONObject saved = new JSONObject(av);
                        if (saved.has("password")) current.put("password", saved.getString("password"));
                        if (saved.has("pin")) current.put("pin", saved.getString("pin"));
                    }
                }
            } finally {
                ac.close();
            }
            if (secret.isEmpty() || (!secret.equals(current.optString("password")) && !secret.equals(current.optString("pin")))) {
                sendJsonStatus(out, 401, false, "Password atau PIN Admin salah!");
                return;
            }
            JSONObject r = new JSONObject();
            r.put("success", true);
            sendJson(out, 200, r);
        } else {
            sendError(out, 404, "Route settings tidak ditemukan");
        }
    }

    // =========================================================================
    // WORK SHIFTS (LOG HISTORI JAM KERJA)
    // =========================================================================
    private void handleShifts(String method, String path, Map<String, String> query, byte[] bodyBytes, OutputStream out) throws Exception {
        SQLiteDatabase db = getDb();
        if ("GET".equals(method) && "/api/shifts".equals(path)) {
            String search = query.get("search");
            String date = query.get("date");
            StringBuilder sql = new StringBuilder("SELECT * FROM work_shifts WHERE 1=1");
            List<String> args = new ArrayList<>();
            if (search != null && !search.trim().isEmpty()) {
                sql.append(" AND (LOWER(user_name) LIKE LOWER(?) OR LOWER(role) LIKE LOWER(?))");
                args.add("%" + search.trim() + "%");
                args.add("%" + search.trim() + "%");
            }
            if (date != null && !date.trim().isEmpty()) {
                sql.append(" AND date = ?");
                args.add(date.trim());
            }
            sql.append(" ORDER BY created_at DESC LIMIT 200");
            JSONArray shifts = PosDatabaseHelper.cursorToJsonArray(db.rawQuery(sql.toString(), args.toArray(new String[0])));
            JSONArray allTxs = PosDatabaseHelper.cursorToJsonArray(db.rawQuery(
                    "SELECT t.id, t.invoice_no, t.created_at, t.cashier_id, t.cashier_name, t.salesman_name, t.payment_method, t.status, t.paid_amount, t.grand_total, COALESCE(NULLIF(t.cashier_name, ''), u.name, '') as resolved_cashier_name FROM transactions t LEFT JOIN users u ON t.cashier_id = u.id ORDER BY t.created_at DESC LIMIT 500",
                    null));
            Map<String, List<JSONObject>> txsByDate = new HashMap<>();
            List<JSONObject> undatedTxs = new ArrayList<>();
            for (int j = 0; j < allTxs.length(); j++) {
                JSONObject tx = allTxs.getJSONObject(j);
                String txYmd = normalizeToYmdLocal(tx.optString("created_at", ""));
                if (txYmd.isEmpty()) {
                    undatedTxs.add(tx);
                } else {
                    List<JSONObject> bucket = txsByDate.get(txYmd);
                    if (bucket == null) {
                        bucket = new ArrayList<>();
                        txsByDate.put(txYmd, bucket);
                    }
                    bucket.add(tx);
                }
            }
            for (int i = 0; i < shifts.length(); i++) {
                JSONObject s = shifts.getJSONObject(i);
                String shiftYmd = normalizeToYmdLocal(s.optString("date", ""));
                List<JSONObject> candidates = shiftYmd.isEmpty() ? null : txsByDate.get(shiftYmd);
                int txCount = 0;
                long totalSales = 0;
                if (shiftYmd.isEmpty()) {
                    for (int j = 0; j < allTxs.length(); j++) {
                        JSONObject tx = allTxs.getJSONObject(j);
                        if (txMatchesShift(tx, s)) {
                            txCount++;
                            String pm = tx.optString("payment_method", "").toUpperCase(Locale.US);
                            String st = tx.optString("status", "").toUpperCase(Locale.US);
                            boolean isUnpaidTempo = "TEMPO".equals(pm) && !"PAID".equals(st) && !"PAID_SETTLED".equals(st);
                            totalSales += isUnpaidTempo
                                    ? tx.optLong("paid_amount", 0)
                                    : tx.optLong("grand_total", tx.optLong("total_amount", 0));
                        }
                    }
                } else {
                    if (candidates != null) {
                        for (int j = 0; j < candidates.size(); j++) {
                            JSONObject tx = candidates.get(j);
                            if (txMatchesShift(tx, s)) {
                                txCount++;
                                String pm = tx.optString("payment_method", "").toUpperCase(Locale.US);
                                String st = tx.optString("status", "").toUpperCase(Locale.US);
                                boolean isUnpaidTempo = "TEMPO".equals(pm) && !"PAID".equals(st) && !"PAID_SETTLED".equals(st);
                                totalSales += isUnpaidTempo
                                        ? tx.optLong("paid_amount", 0)
                                        : tx.optLong("grand_total", tx.optLong("total_amount", 0));
                            }
                        }
                    }
                    for (int j = 0; j < undatedTxs.size(); j++) {
                        JSONObject tx = undatedTxs.get(j);
                        if (txMatchesShift(tx, s)) {
                            txCount++;
                            String pm = tx.optString("payment_method", "").toUpperCase(Locale.US);
                            String st = tx.optString("status", "").toUpperCase(Locale.US);
                            boolean isUnpaidTempo = "TEMPO".equals(pm) && !"PAID".equals(st) && !"PAID_SETTLED".equals(st);
                            totalSales += isUnpaidTempo
                                    ? tx.optLong("paid_amount", 0)
                                    : tx.optLong("grand_total", tx.optLong("total_amount", 0));
                        }
                    }
                }
                s.put("total_transactions", txCount);
                s.put("total_sales_rp", totalSales);
            }
            sendJsonArray(out, 200, shifts);
        } else if ("POST".equals(method) && "/api/shifts/start".equals(path)) {
            JSONObject b = parseJsonBody(bodyBytes);
            String userId = b.optString("user_id", "");
            String userName = b.optString("user_name", "");
            String role = b.optString("role", "");
            if (userName.isEmpty() || role.isEmpty()) {
                sendError(out, 400, "Data user tidak lengkap");
                return;
            }
            String today = b.optString("date", "").trim();
            if (today.isEmpty()) today = PosDatabaseHelper.todayIso();
            SimpleDateFormat timeFmt = new SimpleDateFormat("HH:mm", Locale.US);
            timeFmt.setTimeZone(java.util.TimeZone.getDefault());
            String loginTime = b.optString("login_time", "").trim();
            if (loginTime.isEmpty()) loginTime = timeFmt.format(new Date());

            // Tutup semua shift aktif sebelumnya untuk user ini (baik beda hari maupun sesi lama yang belum sempat logout)
            db.execSQL("UPDATE work_shifts SET logout_time = CASE WHEN logout_time IS NULL OR logout_time = '' OR logout_time = '-' THEN ? ELSE logout_time END, status = 'Selesai Shift' WHERE (user_name = ? OR (user_id <> '' AND user_id = ?)) AND status = 'Aktif Bertugas'",
                    new Object[]{loginTime, userName, userId});

            // Selalu INSERT baris baru setiap kali login agar histori login/logout bertambah (tidak menimpa log lama)
            String id = "SHF_" + System.currentTimeMillis();
            db.execSQL("INSERT INTO work_shifts (id, user_id, user_name, role, date, login_time, logout_time, status) VALUES (?, ?, ?, ?, ?, ?, '-', 'Aktif Bertugas')",
                    new Object[]{id, userId, userName, role, today, loginTime});
            JSONObject r = new JSONObject(); r.put("success", true); r.put("id", id); r.put("login_time", loginTime);
            sendJson(out, 200, r);
        } else if ("POST".equals(method) && "/api/shifts/end".equals(path)) {
            JSONObject b = parseJsonBody(bodyBytes);
            String userName = b.optString("user_name", "");
            String userId = b.optString("user_id", "");
            SimpleDateFormat timeFmt = new SimpleDateFormat("HH:mm", Locale.US);
            timeFmt.setTimeZone(java.util.TimeZone.getDefault());
            String logoutTime = b.optString("logout_time", "").trim();
            if (logoutTime.isEmpty()) logoutTime = timeFmt.format(new Date());
            db.execSQL("UPDATE work_shifts SET logout_time = ?, status = 'Selesai Shift' WHERE (user_name = ? OR (user_id <> '' AND user_id = ?)) AND status = 'Aktif Bertugas'",
                    new Object[]{logoutTime, userName, userId});
            // Rolling Daily Backup otomatis setiap kali kasir Tutup Shift / Logout
            runRollingDailyBackup(true);
            JSONObject r = new JSONObject(); r.put("success", true); r.put("logout_time", logoutTime);
            sendJson(out, 200, r);
        } else if ("DELETE".equals(method) && "/api/shifts".equals(path)) {
            db.execSQL("DELETE FROM work_shifts");
            JSONObject r = new JSONObject(); r.put("success", true); r.put("message", "Seluruh riwayat log histori jam kerja berhasil dibersihkan.");
            sendJson(out, 200, r);
        } else if ("DELETE".equals(method) && path.startsWith("/api/shifts/")) {
            String id = urlDecode(path.substring("/api/shifts/".length()));
            db.execSQL("DELETE FROM work_shifts WHERE id = ?", new Object[]{id});
            JSONObject r = new JSONObject(); r.put("success", true); r.put("message", "Log jam kerja berhasil dihapus.");
            sendJson(out, 200, r);
        } else {
            sendError(out, 404, "Route shifts tidak ditemukan");
        }
    }

    // =========================================================================
    // DATABASE MANAGER (LOCAL TABLET SQLITE + ROLLING DAILY + WEEKLY BACKUPS)
    // =========================================================================
    private void runRollingDailyBackup(boolean forceNow) {
        try {
            File dbFile = dbHelper.getDatabaseFile();
            if (dbFile == null || !dbFile.exists() || dbFile.length() == 0) return;
            File dir = dbHelper.getBackupsDir();
            java.util.Calendar cal = java.util.Calendar.getInstance();
            String[] dayNames = {"", "minggu", "senin", "selasa", "rabu", "kamis", "jumat", "sabtu"};
            int dow = cal.get(java.util.Calendar.DAY_OF_WEEK);
            String daySlug = (dow >= 1 && dow <= 7) ? dayNames[dow] : "harian";
            String name = "backup_" + daySlug + ".sqlite";
            File target = new File(dir, name);
            if (!forceNow && target.exists()) {
                SimpleDateFormat ymdFmt = new SimpleDateFormat("yyyyMMdd", Locale.US);
                if (ymdFmt.format(new Date(target.lastModified())).equals(ymdFmt.format(new Date()))) {
                    return; // Sudah di-backup hari ini
                }
            }
            synchronized (dbLock) {
                PosDatabaseHelper.copyFile(dbFile, target);
            }
            PosDatabaseHelper.mirrorFileToCustomBackupFolder(appContext, target, name);
            Log.i(TAG, "Rolling Daily Backup berhasil dibuat: " + name);
        } catch (Exception e) {
            Log.w(TAG, "Rolling Daily Backup warning: " + e.getMessage());
        }
    }

    private void runWeeklyAutoBackupIfNeeded() {
        try {
            File dbFile = dbHelper.getDatabaseFile();
            if (dbFile == null || !dbFile.exists() || dbFile.length() == 0) return;
            File dir = dbHelper.getBackupsDir();
            File[] autoFiles = dir.listFiles((d, name) -> name.startsWith("pos_toko_auto_weekly_") && name.endsWith(".sqlite"));
            long now = System.currentTimeMillis();
            long sevenDaysMs = 7L * 24L * 60L * 60L * 1000L;
            if (autoFiles != null && autoFiles.length > 0) {
                Arrays.sort(autoFiles, (a, b) -> Long.compare(b.lastModified(), a.lastModified()));
                if ((now - autoFiles[0].lastModified()) < sevenDaysMs) {
                    return;
                }
                // Sisakan maksimal 7 berkas auto-backup lama (+1 baru = 8 berkas)
                for (int i = 7; i < autoFiles.length; i++) {
                    try { autoFiles[i].delete(); } catch (Exception ignored) {}
                }
            }
            SimpleDateFormat df = new SimpleDateFormat("yyyyMMdd_HHmm", Locale.US);
            df.setTimeZone(java.util.TimeZone.getDefault());
            String name = "pos_toko_auto_weekly_" + df.format(new Date(now)) + ".sqlite";
            File target = new File(dir, name);
            synchronized (dbLock) {
                PosDatabaseHelper.copyFile(dbFile, target);
            }
            PosDatabaseHelper.mirrorFileToCustomBackupFolder(appContext, target, name);
            Log.i(TAG, "Auto-backup mingguan berhasil dibuat: " + name);
        } catch (Exception e) {
            Log.w(TAG, "Auto-backup mingguan warning: " + e.getMessage());
        }
    }

    private JSONArray listBackupFiles() {
        File dir = dbHelper.getBackupsDir();
        File[] files = dir.listFiles((d, name) -> (name.endsWith(".sqlite") || name.endsWith(".db")) && !name.startsWith("temp_"));
        JSONArray arr = new JSONArray();
        if (files == null) return arr;
        Arrays.sort(files, new Comparator<File>() {
            @Override public int compare(File a, File b) { return Long.compare(b.lastModified(), a.lastModified()); }
        });
        SimpleDateFormat df = new SimpleDateFormat("dd/MM/yyyy HH.mm", Locale.getDefault());
        for (File f : files) {
            try {
                long kb = Math.max(1, Math.round(f.length() / 1024.0));
                String sizeFmt = kb >= 1024 ? String.format(Locale.US, "%.1f MB", kb / 1024.0) : (kb + " KB");
                boolean isAutoWeekly = f.getName().startsWith("pos_toko_auto_weekly_");
                boolean isAutoDaily = f.getName().startsWith("backup_") && f.getName().endsWith(".sqlite");
                JSONObject o = new JSONObject();
                o.put("fileName", f.getName());
                o.put("filePath", f.getAbsolutePath());
                o.put("storageLocation", isAutoDaily ? "backups/ (Rolling Harian 7 Hari)" : (isAutoWeekly ? "backups/ (Arsip Mingguan Otomatis)" : "backups/ (Internal Tablet)"));
                o.put("valid", f.length() > 0);
                o.put("sizeBytes", f.length());
                o.put("sizeFormatted", sizeFmt);
                o.put("mtimeMs", f.lastModified());
                o.put("timeFormatted", df.format(new Date(f.lastModified())));
                arr.put(o);
            } catch (Exception ignored) {}
        }
        return arr;
    }

    private int queryCount(SQLiteDatabase db, String table) {
        Cursor c = null;
        try {
            c = db.rawQuery("SELECT COUNT(*) FROM " + table, null);
            return c.moveToFirst() ? c.getInt(0) : 0;
        } catch (Exception e) {
            return 0;
        } finally {
            if (c != null) c.close();
        }
    }

    private void handleDatabase(String method, String path, byte[] bodyBytes, OutputStream out) throws Exception {
        SQLiteDatabase db = getDb();
        File dbFile = dbHelper.getDatabaseFile();

        if ("GET".equals(method) && "/api/database/info".equals(path)) {
            runRollingDailyBackup(false);
            runWeeklyAutoBackupIfNeeded();
            long bytes = dbFile.exists() ? dbFile.length() : 0;
            long kb = Math.round(bytes / 1024.0);
            String sizeFmt = kb >= 1024 ? String.format(Locale.US, "%.1f MB", kb / 1024.0) : (kb + " KB");
            String modTime = dbFile.exists() ? new SimpleDateFormat("dd/MM/yyyy HH:mm", Locale.getDefault()).format(new Date(dbFile.lastModified())) : null;

            JSONArray backups = listBackupFiles();
            JSONObject latestBackup = new JSONObject();
            if (backups.length() > 0) {
                JSONObject b0 = backups.getJSONObject(0);
                latestBackup.put("hasBackup", true);
                latestBackup.put("fileName", b0.optString("fileName"));
                latestBackup.put("timeFormatted", b0.optString("timeFormatted"));
                latestBackup.put("sizeFormatted", b0.optString("sizeFormatted"));
                latestBackup.put("status", "Aman & Terverifikasi");
            } else {
                latestBackup.put("hasBackup", false);
                latestBackup.put("fileName", "-");
                latestBackup.put("timeFormatted", "Belum Pernah Dicadangkan");
                latestBackup.put("sizeFormatted", "-");
                latestBackup.put("status", "Menunggu pencadangan");
            }

            JSONObject storage = new JSONObject();
            boolean usbFound = false;
            String usbTitle = "Penyimpanan Internal Tablet";
            String usbDesc = "Folder Cadangan Lokal: backups/ (Internal Tablet)";
            String usbType = "Penyimpanan Internal Tablet Android";
            String badgeClr = "sky";

            try {
                if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.N) {
                    android.os.storage.StorageManager sm = (android.os.storage.StorageManager) appContext.getSystemService(Context.STORAGE_SERVICE);
                    if (sm != null) {
                        for (android.os.storage.StorageVolume vol : sm.getStorageVolumes()) {
                            if (vol.isRemovable() && android.os.Environment.MEDIA_MOUNTED.equals(vol.getState())) {
                                usbFound = true;
                                String desc = vol.getDescription(appContext);
                                usbTitle = "USB Flashdisk / OTG Terdeteksi";
                                usbDesc = (desc != null && !desc.isEmpty()) ? ("Siap Simpan ke: " + desc) : "Penyimpanan Eksternal USB / SD Terpasang";
                                usbType = "Penyimpanan Eksternal / USB OTG";
                                badgeClr = "emerald";
                                break;
                            }
                        }
                    }
                }
                if (!usbFound) {
                    android.hardware.usb.UsbManager um = (android.hardware.usb.UsbManager) appContext.getSystemService(Context.USB_SERVICE);
                    if (um != null && !um.getDeviceList().isEmpty()) {
                        for (android.hardware.usb.UsbDevice dev : um.getDeviceList().values()) {
                            for (int i = 0; i < dev.getInterfaceCount(); i++) {
                                if (dev.getInterface(i).getInterfaceClass() == android.hardware.usb.UsbConstants.USB_CLASS_MASS_STORAGE) {
                                    usbFound = true;
                                    usbTitle = "Flashdisk USB OTG Terdeteksi";
                                    usbDesc = "Perangkat USB Mass Storage tersambung ke port OTG";
                                    usbType = "USB OTG Mass Storage";
                                    badgeClr = "emerald";
                                    break;
                                }
                            }
                            if (usbFound) break;
                        }
                    }
                }
            } catch (Exception ignored) {}

            storage.put("otgDetected", usbFound);
            storage.put("title", usbTitle);
            storage.put("device", usbDesc);
            storage.put("badgeColor", badgeClr);
            storage.put("type", usbType);
            storage.put("path", dbFile.getAbsolutePath());
            storage.put("isUsb", false);
            storage.put("statusText", "Penyimpanan Lokal Tablet (Offline)");

            JSONObject stats = new JSONObject();
            stats.put("items", queryCount(db, "items"));
            stats.put("customers", queryCount(db, "customers"));
            stats.put("suppliers", queryCount(db, "suppliers"));
            stats.put("transactions", queryCount(db, "transactions"));

            JSONObject r = new JSONObject();
            r.put("success", true);
            r.put("fileName", PosDatabaseHelper.DB_NAME);
            r.put("fileSizeBytes", bytes);
            r.put("fileSizeFormatted", sizeFmt);
            r.put("lastModified", modTime);
            r.put("storageInfo", storage);
            r.put("latestBackup", latestBackup);
            r.put("stats", stats);
            r.put("backupFolderLabel", PosDatabaseHelper.getCustomBackupFolderLabel(appContext));
            sendJson(out, 200, r);
        } else if ("GET".equals(method) && "/api/database/backups".equals(path)) {
            JSONObject r = new JSONObject(); r.put("success", true); r.put("backups", listBackupFiles());
            sendJson(out, 200, r);
        } else if ("DELETE".equals(method) && "/api/database/backups".equals(path)) {
            File dir = dbHelper.getBackupsDir();
            File[] files = dir.listFiles((d, name) -> (name.endsWith(".sqlite") || name.endsWith(".db")) && !name.startsWith("temp_"));
            int deleted = 0;
            if (files != null) {
                for (File f : files) { if (f.delete()) deleted++; }
            }
            JSONObject r = new JSONObject(); r.put("success", true); r.put("deletedCount", deleted);
            r.put("message", deleted + " berkas cadangan & log backup berhasil dihapus.");
            sendJson(out, 200, r);
        } else if ("DELETE".equals(method) && path.startsWith("/api/database/backups/")) {
            String name = new File(urlDecode(path.substring("/api/database/backups/".length()))).getName();
            File target = new File(dbHelper.getBackupsDir(), name);
            if (!target.exists()) { sendJsonStatus(out, 404, false, "Berkas \"" + name + "\" tidak ditemukan."); return; }
            target.delete();
            JSONObject r = new JSONObject(); r.put("success", true); r.put("message", "Berkas cadangan \"" + name + "\" berhasil dihapus.");
            sendJson(out, 200, r);
        } else if ("GET".equals(method) && "/api/database/export".equals(path)) {
            if (!dbFile.exists()) { sendError(out, 404, "Berkas database SQLite belum dibuat."); return; }
            String dateStr = new SimpleDateFormat("yyyyMMdd", Locale.US).format(new Date());
            String timeStr = new SimpleDateFormat("HHmm", Locale.US).format(new Date());
            String dlName = "fos26_backup_" + dateStr + "_" + timeStr + ".sqlite";
            File copy = new File(dbHelper.getBackupsDir(), dlName);
            byte[] data;
            synchronized (dbLock) {
                PosDatabaseHelper.copyFile(dbFile, copy);
                PosDatabaseHelper.mirrorFileToCustomBackupFolder(appContext, copy, dlName);
                ByteArrayOutputStream bos = new ByteArrayOutputStream();
                try (FileInputStream fis = new FileInputStream(dbFile)) {
                    byte[] buf = new byte[8192];
                    int n;
                    while ((n = fis.read(buf)) > 0) bos.write(buf, 0, n);
                }
                data = bos.toByteArray();
            }
            Map<String, String> extra = new HashMap<>();
            extra.put("Content-Disposition", "attachment; filename=\"" + dlName + "\"");
            sendResponse(out, 200, "application/x-sqlite3", data, extra);
        } else if ("POST".equals(method) && "/api/database/restore".equals(path)) {
            if (bodyBytes == null || bodyBytes.length == 0) {
                sendJsonStatus(out, 400, false, "Tidak ada berkas database yang diunggah.");
                return;
            }
            File temp = new File(dbHelper.getBackupsDir(), "temp_restore_" + System.currentTimeMillis() + ".sqlite");
            try (FileOutputStream fos = new FileOutputStream(temp)) {
                fos.write(bodyBytes);
            }
            restoreFromSqliteFile(db, dbFile, temp, out);
            temp.delete();
        } else if ("POST".equals(method) && "/api/database/restore-file".equals(path)) {
            JSONObject b = parseJsonBody(bodyBytes);
            String fileName = new File(b.optString("fileName", "")).getName();
            File backup = new File(dbHelper.getBackupsDir(), fileName);
            if (fileName.isEmpty() || !backup.exists()) {
                sendJsonStatus(out, 404, false, "Berkas cadangan \"" + fileName + "\" tidak ditemukan.");
                return;
            }
            restoreFromSqliteFile(db, dbFile, backup, out);
        } else if ("POST".equals(method) && "/api/database/create-new".equals(path)) {
            JSONObject b = parseJsonBody(bodyBytes);
            String storeName = b.optString("storeName", "").trim();
            String storeAddress = b.optString("storeAddress", "").trim();
            synchronized (dbLock) {
                if (dbFile.exists()) {
                    PosDatabaseHelper.copyFile(dbFile, new File(dbHelper.getBackupsDir(), "pos_tokorina2_backup_old_" + System.currentTimeMillis() + ".sqlite"));
                }
                wipeTablesInternal(db);
                if (!storeName.isEmpty()) {
                    db.execSQL("UPDATE users SET name = ? WHERE role = 'admin'", new Object[]{storeName});
                    JSONObject prof = defaultStoreProfile();
                    prof.put("nama", storeName);
                    prof.put("alamat", storeAddress);
                    db.execSQL("INSERT OR REPLACE INTO app_metadata (key, value) VALUES ('store_profile_json', ?)", new Object[]{prof.toString()});
                }
            }
            JSONObject r = new JSONObject();
            r.put("success", true);
            r.put("message", "Database baru berhasil disiapkan bersih!");
            sendJson(out, 200, r);
        } else if ("POST".equals(method) && "/api/database/wipe".equals(path)) {
            synchronized (dbLock) {
                int total = queryCount(db, "items") + queryCount(db, "transactions") + queryCount(db, "purchases");
                if (total > 0 && dbFile.exists()) {
                    PosDatabaseHelper.copyFile(dbFile, new File(dbHelper.getBackupsDir(), "pos_tokorina2_safety_before_wipe.sqlite"));
                }
                wipeTablesInternal(db);
            }
            JSONObject r = new JSONObject();
            r.put("success", true);
            r.put("message", "Seluruh isi data barang, pelanggan, supplier, dan transaksi telah berhasil dikosongkan!");
            sendJson(out, 200, r);
        } else {
            sendError(out, 404, "Route database tidak ditemukan");
        }
    }

    private void restoreFromSqliteFile(SQLiteDatabase db, File dbFile, File sourceFile, OutputStream out) throws Exception {
        String[] tables = new String[]{
                "items", "item_uoms", "customers", "suppliers", "transactions",
                "transaction_items", "purchases", "stock_opnames", "stock_transfers",
                "stock_conversions", "debt_payments", "cash_transfers", "returns", "return_items", "work_shifts"
        };
        int itemCount;
        synchronized (dbLock) {
            if (dbFile.exists()) {
                PosDatabaseHelper.copyFile(dbFile, new File(dbHelper.getBackupsDir(), "pos_tokorina2_safety_before_restore.sqlite"));
            }
            String escaped = sourceFile.getAbsolutePath().replace("'", "''");
            db.execSQL("ATTACH DATABASE '" + escaped + "' AS backup_db");
            try {
                for (String t : tables) {
                    copyTableCommonColumns(db, t, false);
                }
                String[] metaTables = new String[]{"warehouses", "users", "app_metadata"};
                for (String mt : metaTables) {
                    copyTableCommonColumns(db, mt, true);
                }
            } finally {
                try { db.execSQL("DETACH DATABASE backup_db"); } catch (Exception ignored) {}
            }
            db.execSQL("INSERT OR REPLACE INTO app_metadata (key, value) VALUES ('seeded', '1')");
            itemCount = queryCount(db, "items");
        }
        JSONObject r = new JSONObject();
        r.put("success", true);
        r.put("message", "Database berhasil dipulihkan! " + itemCount + " produk toko siap digunakan.");
        r.put("itemCount", itemCount);
        r.put("sizeBytes", sourceFile.length());
        sendJson(out, 200, r);
    }

    private void copyTableCommonColumns(SQLiteDatabase db, String tableName, boolean onlyIfNonEmpty) {
        try {
            if (onlyIfNonEmpty) {
                Cursor cntCur = db.rawQuery("SELECT COUNT(*) FROM backup_db." + tableName, null);
                int cnt = cntCur.moveToFirst() ? cntCur.getInt(0) : 0;
                cntCur.close();
                if (cnt <= 0) return;
            }
            java.util.LinkedHashSet<String> targetCols = new java.util.LinkedHashSet<>();
            Cursor tc = db.rawQuery("PRAGMA main.table_info(" + tableName + ")", null);
            while (tc.moveToNext()) {
                String col = tc.getString(1);
                if (col != null && !col.isEmpty()) targetCols.add(col);
            }
            tc.close();

            java.util.HashSet<String> backupCols = new java.util.HashSet<>();
            Cursor bc = db.rawQuery("PRAGMA backup_db.table_info(" + tableName + ")", null);
            while (bc.moveToNext()) {
                String col = bc.getString(1);
                if (col != null && !col.isEmpty()) backupCols.add(col);
            }
            bc.close();

            java.util.List<String> common = new java.util.ArrayList<>();
            for (String col : targetCols) {
                if (backupCols.contains(col)) common.add(col);
            }
            if (common.isEmpty()) return;

            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < common.size(); i++) {
                if (i > 0) sb.append(", ");
                sb.append('"').append(common.get(i).replace("\"", "\"\"")).append('"');
            }
            String colList = sb.toString();
            db.execSQL("DELETE FROM " + tableName);
            db.execSQL("INSERT INTO " + tableName + " (" + colList + ") SELECT " + colList + " FROM backup_db." + tableName);
        } catch (Exception ignored) {}
    }

    private void wipeTablesInternal(SQLiteDatabase db) {
        String[] tables = new String[]{
                "transaction_items", "transactions", "purchases", "debt_payments", "cash_transfers",
                "stock_transfers", "stock_opnames", "stock_conversions", "return_items", "returns",
                "item_uoms", "items", "customers", "suppliers", "work_shifts", "sync_queue"
        };
        for (String t : tables) {
            try { db.execSQL("DELETE FROM " + t); } catch (Exception ignored) {}
        }
        db.execSQL("INSERT OR REPLACE INTO app_metadata (key, value) VALUES ('seeded', '1')");
    }

    // =========================================================================
    // HELPERS
    // =========================================================================
    private static String firstAlnumWord(String nm) {
        if (nm == null || nm.isEmpty()) return "__nomatch__";
        String first = nm.split("\\s+")[0].toLowerCase(Locale.US);
        String cleaned = first.replaceAll("[^a-z0-9]", "");
        return cleaned.isEmpty() ? "__nomatch__" : cleaned;
    }

    private static String urlDecode(String s) {
        try {
            return URLDecoder.decode(s, "UTF-8");
        } catch (Exception e) {
            return s;
        }
    }

    private static String normalizeToYmdLocal(String raw) {
        if (raw == null || raw.trim().isEmpty()) return "";
        String s = raw.trim();
        if (s.matches("^\\d{1,2}/\\d{1,2}/\\d{4}.*$")) {
            String[] parts = s.split("[/\\s]+");
            String dd = parts[0].length() == 1 ? ("0" + parts[0]) : parts[0];
            String mm = parts[1].length() == 1 ? ("0" + parts[1]) : parts[1];
            return parts[2] + "-" + mm + "-" + dd;
        }
        if (s.matches("^\\d{4}-\\d{2}-\\d{2}$")) return s;
        try {
            if (s.matches("^\\d{4}-\\d{2}-\\d{2} \\d{2}:\\d{2}:\\d{2}.*")) {
                SimpleDateFormat utcFmt = new SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US);
                utcFmt.setTimeZone(java.util.TimeZone.getTimeZone("UTC"));
                Date d = utcFmt.parse(s.substring(0, 19));
                return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(d);
            }
            if (s.length() >= 10) return s.substring(0, 10);
        } catch (Exception ignored) {}
        return s.length() >= 10 ? s.substring(0, 10) : s;
    }

    private static boolean txMatchesShift(JSONObject tx, JSONObject shift) {
        String shiftYmd = normalizeToYmdLocal(shift.optString("date", ""));
        String txYmd = normalizeToYmdLocal(tx.optString("created_at", ""));
        if (!shiftYmd.isEmpty() && !txYmd.isEmpty() && !shiftYmd.equals(txYmd)) return false;

        String uId = shift.optString("user_id", "").trim().toLowerCase(Locale.US);
        String uName = shift.optString("user_name", "").trim().toLowerCase(Locale.US);
        String role = shift.optString("role", "").trim().toLowerCase(Locale.US);
        String cId = tx.optString("cashier_id", "").trim().toLowerCase(Locale.US);
        String cName = tx.optString("resolved_cashier_name", tx.optString("cashier_name", "")).trim().toLowerCase(Locale.US);
        String sName = tx.optString("salesman_name", "").trim().toLowerCase(Locale.US);

        if (!uId.isEmpty() && (cId.equals(uId) || sName.equals(uId))) return true;
        if (!uName.isEmpty() && (cName.equals(uName) || cId.equals(uName) || sName.equals(uName)
                || (uName.length() > 3 && (cName.contains(uName) || sName.contains(uName))))) {
            return true;
        }
        if (role.contains("admin") || "adm-01".equals(uId) || "usr_admin_01".equals(uId)) {
            if ("usr_admin_01".equals(cId) || "adm-01".equals(cId) || "admin".equals(cId)
                    || cName.contains("admin") || cName.contains("rina")) {
                return true;
            }
        }
        if (role.contains("kasir") || "kasir-01".equals(uId) || "usr_kasir_01".equals(uId)) {
            if ("usr_kasir_01".equals(cId) || "kasir-01".equals(cId) || cName.contains("budi")) {
                return true;
            }
        }
        if (role.contains("pencatat") || role.contains("sales") || "pencatat-01".equals(uId) || "usr_pencatat_01".equals(uId)) {
            if (!sName.isEmpty() && (sName.equals(uName) || sName.contains("andi") || sName.equals(uId))) {
                return true;
            }
        }
        return false;
    }

    private static String nowIsoString() {
        return new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US).format(new Date());
    }

    private static String nowSqlTime() {
        return new SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US).format(new Date());
    }

    private static JSONObject parseJsonBody(byte[] bodyBytes) {
        if (bodyBytes == null || bodyBytes.length == 0) return new JSONObject();
        try {
            return new JSONObject(new String(bodyBytes, StandardCharsets.UTF_8));
        } catch (Exception e) {
            return new JSONObject();
        }
    }

    private static void sendJson(OutputStream out, int status, JSONObject obj) throws IOException {
        sendResponse(out, status, "application/json; charset=utf-8", obj.toString().getBytes(StandardCharsets.UTF_8), null);
    }

    private static void sendJsonArray(OutputStream out, int status, JSONArray arr) throws IOException {
        sendResponse(out, status, "application/json; charset=utf-8", arr.toString().getBytes(StandardCharsets.UTF_8), null);
    }

    private static volatile JSONObject cachedRadarPayload = null;
    private static volatile long cachedRadarAt = 0L;

    private static String mapItemToCommodityKey(String name) {
        String lower = name == null ? "" : name.toLowerCase(Locale.US);
        if (lower.contains("kopi") || lower.contains("godday") || lower.contains("good day") || lower.contains("indocafe") || lower.contains("kapal api") || lower.contains("nescafe")) return "kopi";
        if (lower.contains("beras")) return "beras";
        if (lower.contains("minyak") || lower.contains("sania") || lower.contains("bimoli") || lower.contains("tropical")) return "minyak goreng";
        if (lower.contains("gula")) return "gula pasir";
        if (lower.contains("tepung") || lower.contains("terigu")) return "tepung terigu";
        if (lower.contains("susu")) return "susu";
        if (lower.contains("telur")) return "telur";
        if (lower.contains("indomie") || lower.contains("mie")) return "mie instan";
        if (lower.contains("teh")) return "teh";
        if (lower.contains("deterjen") || lower.contains("sabun") || lower.contains("rinso")) return "deterjen";
        if (lower.contains("aqua") || lower.contains("mineral")) return "air mineral";
        String cleaned = name == null ? "" : name.replaceAll("\\([^)]*\\)", "").trim();
        String[] words = cleaned.split("\\s+");
        if (words.length >= 2) return (words[0] + " " + words[1]).toLowerCase(Locale.US);
        return cleaned.toLowerCase(Locale.US);
    }

    private static String fetchHttpText(String urlStr) {
        HttpURLConnection conn = null;
        try {
            URL url = new URL(urlStr);
            conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("GET");
            conn.setConnectTimeout(6000);
            conn.setReadTimeout(6000);
            conn.setRequestProperty("User-Agent", "TokoRina2POS-MarketRadar/1.0");
            if (conn.getResponseCode() != 200) return "";
            try (InputStream is = conn.getInputStream();
                 ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
                byte[] buf = new byte[4096];
                int n;
                while ((n = is.read(buf)) > 0) baos.write(buf, 0, n);
                return baos.toString("UTF-8");
            }
        } catch (Exception ignored) {
            return "";
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    private static String extractXmlTag(String block, String tag) {
        Pattern p = Pattern.compile("<" + tag + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + tag + ">", Pattern.CASE_INSENSITIVE);
        Matcher m = p.matcher(block);
        if (!m.find()) return "";
        String val = m.group(1);
        val = val.replaceAll("<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>", "$1");
        val = val.replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">").replace("&quot;", "\"").replace("&#39;", "'");
        return val.replaceAll("<[^>]+>", " ").replaceAll("\\s+", " ").trim();
    }

    private void handleMarketRadar(Map<String, String> query, OutputStream out) {
        try {
            boolean forceRefresh = "1".equals(query.get("refresh")) || "true".equalsIgnoreCase(query.get("refresh"));
            long now = System.currentTimeMillis();
            if (!forceRefresh && cachedRadarPayload != null && (now - cachedRadarAt) < 15 * 60 * 1000L) {
                sendJson(out, 200, cachedRadarPayload);
                return;
            }

            SQLiteDatabase db = dbHelper.getReadableDatabase();
            Map<String, JSONArray> uomsByItem = new HashMap<>();
            Cursor uc = null;
            try {
                uc = db.rawQuery("SELECT item_id, uom_code, conversion_rate, price, barcode, buy_price FROM item_uoms ORDER BY conversion_rate DESC", null);
                while (uc.moveToNext()) {
                    String itemId = uc.getString(0);
                    JSONObject u = new JSONObject();
                    u.put("code", uc.getString(1));
                    u.put("conversion", uc.getInt(2));
                    u.put("price", uc.getInt(3));
                    u.put("barcode", uc.isNull(4) ? "" : uc.getString(4));
                    u.put("buy_price", uc.isNull(5) ? 0 : uc.getInt(5));
                    JSONArray arr = uomsByItem.get(itemId);
                    if (arr == null) { arr = new JSONArray(); uomsByItem.put(itemId, arr); }
                    arr.put(u);
                }
            } finally {
                if (uc != null) uc.close();
            }

            List<JSONObject> allItems = new ArrayList<>();
            Map<String, JSONObject> commodityToItem = new LinkedHashMap<>();
            Cursor ic = null;
            try {
                ic = db.rawQuery("SELECT id, name, category, base_uom, stock, min_stock, buy_price, sell_price FROM items", null);
                while (ic.moveToNext()) {
                    JSONObject it = new JSONObject();
                    String id = ic.getString(0);
                    String name = ic.getString(1);
                    it.put("id", id);
                    it.put("name", name);
                    it.put("category", ic.getString(2));
                    it.put("base_uom", ic.getString(3));
                    int stock = ic.getInt(4);
                    int minStock = ic.isNull(5) ? 2 : ic.getInt(5);
                    it.put("stock", stock);
                    it.put("min_stock", minStock);
                    it.put("isLowStock", stock <= minStock);
                    it.put("buy_price", ic.getInt(6));
                    it.put("sell_price", ic.getInt(7));
                    it.put("uoms", uomsByItem.containsKey(id) ? uomsByItem.get(id) : new JSONArray());
                    allItems.add(it);

                    String key = mapItemToCommodityKey(name);
                    if (!key.isEmpty() && !commodityToItem.containsKey(key)) {
                        commodityToItem.put(key, it);
                    }
                }
            } finally {
                if (ic != null) ic.close();
            }

            JSONArray newsArr = new JSONArray();
            Set<String> seenTitles = new java.util.HashSet<>();
            int naikCount = 0, turunCount = 0, stabilCount = 0;
            int queried = 0;

            for (Map.Entry<String, JSONObject> entry : commodityToItem.entrySet()) {
                if (queried >= 5) break;
                queried++;
                String commKey = entry.getKey();
                JSONObject matched = entry.getValue();
                String qEnc = URLEncoder.encode("harga " + commKey + " naik OR turun pasar", "UTF-8");
                String xml = fetchHttpText("https://news.google.com/rss/search?q=" + qEnc + "&hl=id&gl=ID&ceid=ID:id");
                if (xml.isEmpty()) continue;

                Matcher itemM = Pattern.compile("<item>([\\s\\S]*?)</item>", Pattern.CASE_INSENSITIVE).matcher(xml);
                int perComm = 0;
                while (itemM.find() && perComm < 2) {
                    String blk = itemM.group(1);
                    String fullTitle = extractXmlTag(blk, "title");
                    if (fullTitle.isEmpty()) continue;
                    String[] parts = fullTitle.split(" - ");
                    String mediaFromTitle = parts.length > 1 ? parts[parts.length - 1].trim() : "";
                    String cleanTitle = parts.length > 1 ? fullTitle.substring(0, fullTitle.lastIndexOf(" - ")).trim() : fullTitle;
                    if (!seenTitles.add(cleanTitle.toLowerCase(Locale.US))) continue;

                    String link = extractXmlTag(blk, "link");
                    String source = extractXmlTag(blk, "source");
                    if (source.isEmpty()) source = mediaFromTitle.isEmpty() ? "Berita Pasar ID" : mediaFromTitle;

                    String tl = cleanTitle.toLowerCase(Locale.US);
                    int naikScore = 0, turunScore = 0;
                    for (String kw : new String[]{"naik", "melonjak", "merangkak", "mahal", "lonjakan", "meningkat", "terdongkrak"}) if (tl.contains(kw)) naikScore++;
                    for (String kw : new String[]{"turun", "melandai", "anjlok", "murah", "merosot", "koreksi", "promo", "melemah"}) if (tl.contains(kw)) turunScore++;

                    String trend = naikScore > turunScore ? "NAIK" : (turunScore > naikScore ? "TURUN" : "STABIL");
                    String badge = "NAIK".equals(trend) ? "Sinyal Harga Naik" : ("TURUN".equals(trend) ? "Sinyal Harga Turun" : "Info Pasar");
                    if ("NAIK".equals(trend)) naikCount++; else if ("TURUN".equals(trend)) turunCount++; else stabilCount++;

                    String advice = "NAIK".equals(trend)
                            ? "Pantau faktur pembelian berikutnya dan siapkan restok sebelum HPP modal ikut naik."
                            : ("TURUN".equals(trend)
                                ? "Manfaatkan potensi diskon grosir supplier untuk memperbesar margin penjualan."
                                : "Kondisi pasokan stabil. Pertahankan ritme restok normal toko.");

                    JSONObject nObj = new JSONObject();
                    nObj.put("id", commKey.replace(" ", "_") + "_" + perComm + "_" + now);
                    nObj.put("commodityLabel", commKey);
                    nObj.put("trend", trend);
                    nObj.put("badge", badge);
                    nObj.put("title", cleanTitle);
                    nObj.put("link", link);
                    nObj.put("source", source);
                    nObj.put("time", "Terbaru");
                    nObj.put("matchedItem", matched);
                    nObj.put("advice", advice);
                    newsArr.put(nObj);
                    perComm++;
                }
            }

            // Rekomendasi item baru yang belum ada di DB Android
            JSONArray oppArr = new JSONArray();
            String[][] catalog = {
                {"REC-01", "Indomie Goreng Original (DUS / 40 Pcs)", "Sembako", "DUS", "112000", "128000", "Rp 3.200 / pcs", "Sangat Tinggi", "95", "indomie,mie"},
                {"REC-02", "Telur Ayam Ras Curah (Kg)", "Sembako", "KG", "26500", "29500", "Rp 29.500 / kg", "Sangat Tinggi", "93", "telur"},
                {"REC-03", "Minyak Goreng Sania 2 Liter (POUCH)", "Sembako", "POUCH", "31000", "34500", "Rp 34.500 / pouch", "Sangat Tinggi", "91", "minyak,sania"},
                {"REC-04", "Air Mineral Botol 600ml (DUS / 24 Btl)", "Minuman", "DUS", "42000", "72000", "Rp 3.000 / btl", "Tinggi", "88", "aqua,mineral"},
                {"REC-05", "Deterjen Cair Sachet (Renceng / 12 Pcs)", "Kebutuhan Harian", "RENCENG", "10000", "12000", "Rp 1.000 / sachet", "Tinggi", "85", "deterjen,rinso,soklin"},
                {"REC-06", "Biskuit / Wafer Kemasan 2000-an (Pak)", "Snack Cepat Laku", "PAK", "16500", "20000", "Rp 2.000 / pcs", "Sedang - Tinggi", "82", "biskuit,wafer"}
            };
            for (String[] c : catalog) {
                boolean exists = false;
                String[] kws = c[9].split(",");
                for (JSONObject it : allItems) {
                    String nm = it.optString("name", "").toLowerCase(Locale.US);
                    for (String k : kws) if (nm.contains(k)) { exists = true; break; }
                    if (exists) break;
                }
                if (exists) continue;
                int buy = Integer.parseInt(c[4]), sell = Integer.parseInt(c[5]);
                int marginPct = sell > 0 ? Math.round(((sell - buy) * 100f) / sell) : 0;
                JSONObject o = new JSONObject();
                o.put("id", c[0]); o.put("name", c[1]); o.put("category", c[2]); o.put("base_uom", c[3]);
                o.put("estBuy", buy); o.put("estSell", sell); o.put("marginPct", marginPct);
                o.put("unitSell", c[6]); o.put("demandLevel", c[7]); o.put("opportunityScore", Integer.parseInt(c[8]));
                o.put("reason", "Produk cepat laku (" + c[7].toLowerCase(Locale.US) + ") yang belum tersedia di antara " + allItems.size() + " item toko Anda.");
                oppArr.put(o);
            }

            JSONObject summary = new JSONObject();
            summary.put("totalDbItems", allItems.size());
            summary.put("monitoredCommodities", commodityToItem.size());
            summary.put("naikCount", naikCount);
            summary.put("turunCount", turunCount);
            summary.put("stabilCount", stabilCount);
            summary.put("opportunityCount", oppArr.length());

            JSONObject resp = new JSONObject();
            resp.put("success", true);
            resp.put("enabled", true);
            resp.put("mode", "ONLINE");
            resp.put("sourceStatus", newsArr.length() > 0 ? "live_rss" : "rss_unavailable");
            resp.put("summary", summary);
            resp.put("news", newsArr);
            resp.put("opportunities", oppArr);

            if (newsArr.length() > 0) {
                cachedRadarPayload = resp;
                cachedRadarAt = now;
            }
            sendJson(out, 200, resp);
        } catch (Exception e) {
            sendError(out, 500, "Radar Pasar error: " + e.getMessage());
        }
    }

    private static void sendJsonStatus(OutputStream out, int status, boolean ok, String msg) throws IOException {
        JSONObject obj = new JSONObject();
        try { obj.put("success", ok); obj.put("message", msg); } catch (Exception ignored) {}
        sendJson(out, status, obj);
    }

    private static void sendError(OutputStream out, int status, String msg) {
        try {
            JSONObject obj = new JSONObject();
            obj.put("success", false);
            obj.put("error", msg);
            obj.put("message", msg);
            sendJson(out, status, obj);
        } catch (Exception ignored) {}
    }

    private static void sendResponse(OutputStream out, int status, String contentType, byte[] data, Map<String, String> extraHeaders) throws IOException {
        String reason = status == 200 ? "OK" : status == 204 ? "No Content" : status == 400 ? "Bad Request" : status == 401 ? "Unauthorized" : status == 403 ? "Forbidden" : status == 404 ? "Not Found" : "Internal Server Error";
        StringBuilder sb = new StringBuilder();
        sb.append("HTTP/1.1 ").append(status).append(" ").append(reason).append("\r\n");
        sb.append("Access-Control-Allow-Origin: *\r\n");
        sb.append("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS\r\n");
        sb.append("Access-Control-Allow-Headers: Content-Type, Authorization, Cache-Control, Pragma\r\n");
        sb.append("Cache-Control: no-store, no-cache, must-revalidate\r\n");
        sb.append("Content-Type: ").append(contentType).append("\r\n");
        sb.append("Content-Length: ").append(data.length).append("\r\n");
        sb.append("Connection: close\r\n");
        if (extraHeaders != null) {
            for (Map.Entry<String, String> e : extraHeaders.entrySet()) {
                sb.append(e.getKey()).append(": ").append(e.getValue()).append("\r\n");
            }
        }
        sb.append("\r\n");
        out.write(sb.toString().getBytes(StandardCharsets.UTF_8));
        if (data.length > 0) out.write(data);
        out.flush();
    }
}
