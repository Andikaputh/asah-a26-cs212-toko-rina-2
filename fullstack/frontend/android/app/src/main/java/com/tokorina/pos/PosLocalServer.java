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
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URLDecoder;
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
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * PosLocalServer.java
 * Server HTTP REST + WebSocket (RFC 6455) terintegrasi langsung di dalam APK Android.
 * Menyimpan database SQLite secara lokal di tablet dan melayani pairing HP Pencatat 100% offline.
 */
public class PosLocalServer {

    private static final String TAG = "PosLocalServer";
    public static final int PORT = 5001;
    private static final String WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";

    private static PosLocalServer instance;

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
        // Pastikan database & tabel siap saat aplikasi dibuka
        try {
            this.dbHelper.getWritableDatabase();
        } catch (Exception e) {
            Log.e(TAG, "Init DB warning: " + e.getMessage());
        }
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
                if (!inv.isEmpty()) pendingOrders.remove(inv);
            }
        } catch (Exception e) {
            Log.w(TAG, "WS JSON parse warn: " + e.getMessage());
        }
    }

    private void recordAndBroadcastOrder(JSONObject order) {
        String inv = order.optString("invoice", "");
        if (inv.isEmpty()) return;
        synchronized (pendingOrders) {
            pendingOrders.put(inv, order);
            if (pendingOrders.size() > 200) {
                String firstKey = pendingOrders.keySet().iterator().next();
                pendingOrders.remove(firstKey);
            }
        }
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
                boolean removed = pendingOrders.remove(inv) != null;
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
                handleReports(path, out);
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
            String role = body.optString("role", "kasir");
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
            db.execSQL("UPDATE users SET status = ? WHERE id = ?", new Object[]{status, id});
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
                        ContentValues cv = new ContentValues();
                        cv.put("initial_stock", s);
                        cv.put("stock", s);
                        cv.put("buy_price", bp);
                        cv.put("updated_at", nowSqlTime());
                        int ch = db.update("items", cv, "id = ? OR barcode = ?", new String[]{idOrBc, bc});
                        if (ch > 0) count++;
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
        } else if ("POST".equals(method) && "/api/items/break-box".equals(path)) {
            JSONObject body = parseJsonBody(bodyBytes);
            String boxId = body.optString("boxItemId", "");
            String pieceId = body.optString("pieceItemId", "");
            int boxQty = Math.max(1, body.optInt("boxQty", 1));
            int ratio = Math.max(1, body.optInt("conversionRatio", 1));

            synchronized (dbLock) {
                Cursor cb = db.rawQuery("SELECT * FROM items WHERE id = ? OR barcode = ? LIMIT 1", new String[]{boxId, boxId});
                JSONArray ba = PosDatabaseHelper.cursorToJsonArray(cb);
                if (ba.length() == 0) { sendError(out, 404, "Item kemasan asal (Dus) tidak ditemukan"); return; }
                JSONObject box = ba.getJSONObject(0);
                if (box.optInt("stock", 0) < boxQty) {
                    sendError(out, 400, "Stok kemasan asal (" + box.optString("name") + ") tidak mencukupi!");
                    return;
                }
                Cursor cp = db.rawQuery("SELECT * FROM items WHERE id = ? OR barcode = ? LIMIT 1", new String[]{pieceId, pieceId});
                JSONArray pa = PosDatabaseHelper.cursorToJsonArray(cp);
                if (pa.length() == 0) { sendError(out, 404, "Item pecahan tujuan tidak ditemukan"); return; }
                JSONObject piece = pa.getJSONObject(0);

                int added = boxQty * ratio;
                db.execSQL("UPDATE items SET stock = stock - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", new Object[]{boxQty, box.optString("id")});
                db.execSQL("UPDATE items SET stock = stock + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", new Object[]{added, piece.optString("id")});

                String convId = "CONV_" + System.currentTimeMillis();
                String ymd = new SimpleDateFormat("yyyyMMdd", Locale.US).format(new Date());
                String convNo = "KV-" + ymd + "-" + (100 + (int) (Math.random() * 900));
                try {
                    db.execSQL("INSERT INTO stock_conversions (id, conversion_no, box_item_id, box_item_name, box_uom, piece_item_id, piece_item_name, piece_uom, box_qty, conversion_ratio, piece_added) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                            new Object[]{
                                    convId, convNo,
                                    box.optString("id"), box.optString("name", "-"), box.optString("base_uom", "DUS"),
                                    piece.optString("id"), piece.optString("name", "-"), piece.optString("base_uom", "PCS"),
                                    boxQty, ratio, added
                            });
                } catch (Exception ignored) {}

                JSONObject res = new JSONObject();
                res.put("success", true);
                res.put("conversionNo", convNo);
                res.put("deductedBox", boxQty);
                res.put("addedPieces", added);
                res.put("newBoxStock", box.optInt("stock") - boxQty);
                res.put("newPieceStock", piece.optInt("stock") + added);
                sendJson(out, 200, res);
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
                db.execSQL("INSERT INTO items (id, barcode, name, category, base_uom, stock, buy_price, sell_price, min_stock, max_stock, warehouse_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                        new Object[]{id, bc, name, cat, uom, stock, bp, sp, minS, maxS, wh});
                JSONArray uomList = b.optJSONArray("uomList");
                if (uomList != null) {
                    for (int i = 0; i < uomList.length(); i++) {
                        JSONObject u = uomList.getJSONObject(i);
                        db.execSQL("INSERT INTO item_uoms (item_id, uom_code, conversion_rate, price) VALUES (?, ?, ?, ?)",
                                new Object[]{id, u.optString("code", uom), Math.max(1, u.optInt("conversion", 1)), u.optInt("price", 0)});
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
            ContentValues cv = new ContentValues();
            if (b.has("barcode") && !b.isNull("barcode")) cv.put("barcode", b.optString("barcode"));
            if (b.has("name") && !b.isNull("name")) cv.put("name", b.optString("name"));
            if (b.has("category") && !b.isNull("category")) cv.put("category", b.optString("category"));
            if (b.has("base_uom") && !b.isNull("base_uom")) cv.put("base_uom", b.optString("base_uom"));
            if (b.has("stock") && !b.isNull("stock")) cv.put("stock", b.optInt("stock"));
            if (b.has("buy_price") && !b.isNull("buy_price")) cv.put("buy_price", b.optInt("buy_price"));
            if (b.has("sell_price") && !b.isNull("sell_price")) cv.put("sell_price", b.optInt("sell_price"));
            if (b.has("min_stock") && !b.isNull("min_stock")) cv.put("min_stock", b.optInt("min_stock"));
            if (b.has("max_stock") && !b.isNull("max_stock")) cv.put("max_stock", b.optInt("max_stock"));
            if (b.has("warehouse_id") && !b.isNull("warehouse_id")) cv.put("warehouse_id", b.optString("warehouse_id"));
            cv.put("updated_at", nowSqlTime());
            int ch = db.update("items", cv, "id = ? OR barcode = ?", new String[]{key, key});
            if (ch == 0) { sendError(out, 404, "Item tidak ditemukan"); return; }

            if (b.has("uomList") && !b.isNull("uomList")) {
                Cursor cur = db.rawQuery("SELECT id FROM items WHERE id = ? OR barcode = ? LIMIT 1", new String[]{key, key});
                if (cur.moveToFirst()) {
                    String realId = cur.getString(0);
                    db.execSQL("DELETE FROM item_uoms WHERE item_id = ?", new Object[]{realId});
                    JSONArray uomList = b.optJSONArray("uomList");
                    if (uomList != null) {
                        for (int i = 0; i < uomList.length(); i++) {
                            JSONObject u = uomList.getJSONObject(i);
                            db.execSQL("INSERT INTO item_uoms (item_id, uom_code, conversion_rate, price) VALUES (?, ?, ?, ?)",
                                    new Object[]{realId, u.optString("code"), Math.max(1, u.optInt("conversion", 1)), u.optInt("price", 0)});
                        }
                    }
                }
                cur.close();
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
        Cursor uc = db.rawQuery("SELECT uom_code as code, conversion_rate as conversion, price FROM item_uoms WHERE item_id = ?", new String[]{itemId});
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
            db.execSQL("INSERT INTO stock_transfers (id, transfer_no, item_id, item_name, from_warehouse, to_warehouse, qty, uom, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    new Object[]{tid, no, b.optString("item_id", ""), b.optString("item_name", ""), fWh, tWh, b.optInt("qty", 1), b.optString("uom", "PCS"), b.optString("notes", "")});
            JSONObject tr = new JSONObject();
            tr.put("id", tid); tr.put("transfer_no", no);
            JSONObject r = new JSONObject(); r.put("success", true); r.put("transfer", tr);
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
    // TRANSACTIONS (PENJUALAN KASIR POS)
    // =========================================================================
    private void handleTransactions(String method, String path, byte[] bodyBytes, OutputStream out) throws Exception {
        SQLiteDatabase db = getDb();
        if ("GET".equals(method) && "/api/transactions".equals(path)) {
            Cursor c = db.rawQuery("SELECT t.*, COALESCE(NULLIF(t.cashier_name, ''), u.name) as cashier_name FROM transactions t LEFT JOIN users u ON t.cashier_id = u.id ORDER BY t.created_at DESC LIMIT 100", null);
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

            String rawPm = tx.optString("payment_method", "CASH").toUpperCase(Locale.US);
            String pm = "CASH";
            if ("TEMPO".equals(rawPm) || "BON".equals(rawPm) || "PIUTANG".equals(rawPm)) pm = "TEMPO";
            else if ("TRANSFER".equals(rawPm) || "BCA".equals(rawPm) || "BANK".equals(rawPm)) pm = "BCA";
            else if ("QRIS".equals(rawPm)) pm = "QRIS";

            String status = "TEMPO".equals(pm) ? "PENDING_TEMPO" : "PAID";
            int subtotal = tx.optInt("subtotal", tx.optInt("total_amount", 0));
            int discPct = tx.optInt("discount_percent", 0);
            int discAmt = tx.optInt("discount_amount", 0);
            int grandTotal = tx.optInt("grand_total", tx.optInt("total_amount", subtotal));
            int cashGiven = tx.optInt("cash_given", tx.optInt("paid_amount", "TEMPO".equals(pm) ? 0 : grandTotal));
            int changeAmt = tx.optInt("change_amount", 0);
            int paidAmt = tx.has("paid_amount") ? tx.optInt("paid_amount", cashGiven) : cashGiven;
            int sisaPiutang = tx.optInt("sisa_piutang", 0);
            String dueDate = tx.optString("due_date", "");
            JSONArray items = tx.optJSONArray("items");
            boolean allowNegative = tx.optBoolean("allow_negative_stock", false) || tx.optBoolean("allowNegativeStock", false);

            synchronized (dbLock) {
                if (!allowNegative && items != null) {
                    Map<String, Integer> reqByItemId = new HashMap<>();
                    Map<String, Integer> stockByItemId = new HashMap<>();
                    Map<String, String> nameByItemId = new HashMap<>();
                    for (int i = 0; i < items.length(); i++) {
                        JSONObject it = items.getJSONObject(i);
                        int q = Math.max(1, it.optInt("qty", 1));
                        String bc = it.optString("barcode", it.optString("item_id", it.optString("productId", it.optString("id", "")))).trim();
                        String nm = it.optString("item_name", it.optString("name", "")).trim();
                        String sat = it.optString("uom", "PCS").toUpperCase(Locale.US);
                        String firstWord = firstAlnumWord(nm);
                        Cursor sc = db.rawQuery(
                                "SELECT id, name, stock FROM items WHERE barcode = ? OR id = ? OR LOWER(name) = LOWER(?) OR (LOWER(name) LIKE ? AND UPPER(base_uom) = ?) LIMIT 1",
                                new String[]{bc, bc, nm, "%" + firstWord + "%", sat});
                        if (sc.moveToFirst()) {
                            String dbId = sc.getString(0);
                            String dbNm = sc.getString(1);
                            int dbStock = sc.getInt(2);
                            stockByItemId.put(dbId, dbStock);
                            nameByItemId.put(dbId, dbNm);
                            Integer prev = reqByItemId.get(dbId);
                            reqByItemId.put(dbId, (prev != null ? prev : 0) + q);
                        }
                        sc.close();
                    }
                    for (Map.Entry<String, Integer> entry : reqByItemId.entrySet()) {
                        String dbId = entry.getKey();
                        int reqQty = entry.getValue();
                        int availStock = stockByItemId.containsKey(dbId) ? stockByItemId.get(dbId) : 0;
                        if (availStock <= 0 || availStock < reqQty) {
                            String itemLabel = nameByItemId.get(dbId);
                            sendError(out, 400, "Stok barang \"" + itemLabel + "\" tidak mencukupi (tersedia: " + availStock + ", diminta: " + reqQty + ").");
                            return;
                        }
                    }
                }
                db.beginTransaction();
                try {
                    db.execSQL("INSERT INTO transactions (id, invoice_no, cashier_id, cashier_name, salesman_name, customer_id, payment_method, subtotal, discount_percent, discount_amount, grand_total, cash_given, change_amount, status, paid_amount, sisa_piutang, due_date) " +
                                    "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                            new Object[]{id, invoiceNo, cashierId, cashierName, salesmanName, customerId, pm, subtotal, discPct, discAmt, grandTotal, cashGiven, changeAmt, status, paidAmt, sisaPiutang, dueDate});

                    if (items != null) {
                        for (int i = 0; i < items.length(); i++) {
                            JSONObject it = items.getJSONObject(i);
                            int q = Math.max(1, it.optInt("qty", 1));
                            int p = it.optInt("price", 0);
                            String bc = it.optString("barcode", it.optString("item_id", it.optString("productId", it.optString("id", "")))).trim();
                            String nm = it.optString("item_name", it.optString("name", "")).trim();
                            String sat = it.optString("uom", "PCS").toUpperCase(Locale.US);
                            String firstWord = firstAlnumWord(nm);
                            int lineSub = it.has("subtotal") ? it.optInt("subtotal") : (q * p);
                            int hpp = it.optInt("modalPrice", it.optInt("buy_price_at_sale", 0));

                            db.execSQL("INSERT INTO transaction_items (transaction_id, item_id, item_name, uom, qty, price, subtotal, buy_price_at_sale) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                                    new Object[]{id, bc.isEmpty() ? id : bc, nm, sat, q, p, lineSub, hpp});

                            db.execSQL("UPDATE items SET stock = MAX(0, stock - ?), updated_at = CURRENT_TIMESTAMP " +
                                            "WHERE barcode = ? OR id = ? OR LOWER(name) = LOWER(?) OR (LOWER(name) LIKE ? AND UPPER(base_uom) = ?)",
                                    new Object[]{q, bc, bc, nm, "%" + firstWord + "%", sat});
                        }
                    }

                    if ("TEMPO".equals(pm) && !customerId.isEmpty() && !"Umum / Walk-in".equals(customerId)) {
                        db.execSQL("UPDATE customers SET current_debt = current_debt + ? WHERE name = ? OR id = ?",
                                new Object[]{grandTotal, customerId, customerId});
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
                JSONArray items = PosDatabaseHelper.cursorToJsonArray(db.rawQuery("SELECT * FROM transaction_items WHERE transaction_id = ?", new String[]{txId}));
                db.beginTransaction();
                try {
                    for (int i = 0; i < items.length(); i++) {
                        JSONObject it = items.getJSONObject(i);
                        int q = it.optInt("qty", 0);
                        String bc = it.optString("item_id", it.optString("barcode", "")).trim();
                        String nm = it.optString("item_name", it.optString("name", "")).trim();
                        String sat = it.optString("uom", "PCS").toUpperCase(Locale.US);
                        String firstWord = firstAlnumWord(nm);
                        db.execSQL("UPDATE items SET stock = stock + ?, updated_at = CURRENT_TIMESTAMP " +
                                        "WHERE barcode = ? OR id = ? OR LOWER(name) = LOWER(?) OR (LOWER(name) LIKE ? AND UPPER(base_uom) = ?)",
                                new Object[]{q, bc, bc, nm, "%" + firstWord + "%", sat});
                    }
                    String pm = tx.optString("payment_method");
                    String cust = tx.optString("customer_id");
                    if ("TEMPO".equals(pm) && !cust.isEmpty() && !"Umum / Walk-in".equals(cust)) {
                        db.execSQL("UPDATE customers SET current_debt = MAX(0, current_debt - ?) WHERE name = ? OR id = ?",
                                new Object[]{tx.optInt("grand_total", 0), cust, cust});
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
            int tot = b.optInt("total_amount", 0);
            int paid = b.optInt("paid_amount", 0);
            int debt = b.optInt("debt_amount", 0);
            JSONArray items = b.optJSONArray("items");
            if (items == null) items = new JSONArray();

            synchronized (dbLock) {
                db.beginTransaction();
                try {
                    String purId = "PUR_" + System.currentTimeMillis();
                    db.execSQL("INSERT OR REPLACE INTO purchases (id, invoice_no, supplier_name, payment_method, due_date, total_amount, paid_amount, debt_amount, items_json, created_at) " +
                                    "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)",
                            new Object[]{purId, inv, supp, pm, due, tot, paid, debt, items.toString()});

                    for (int i = 0; i < items.length(); i++) {
                        JSONObject it = items.getJSONObject(i);
                        int q = it.optInt("qty", 0);
                        int p = it.optInt("price", 0);
                        String bc = it.optString("barcode", it.optString("id", "")).trim();
                        String nm = it.optString("name", "").trim();
                        String sat = it.optString("uom", "DUS").toUpperCase(Locale.US);
                        String firstWord = firstAlnumWord(nm);

                        ContentValues cv = new ContentValues();
                        cv.put("updated_at", nowSqlTime());
                        db.execSQL("UPDATE items SET stock = stock + ?, buy_price = CASE WHEN ? > 0 THEN ? ELSE buy_price END, updated_at = CURRENT_TIMESTAMP " +
                                        "WHERE barcode = ? OR id = ? OR LOWER(name) = LOWER(?) OR (LOWER(name) LIKE ? AND UPPER(base_uom) = ?)",
                                new Object[]{q, p, p, bc, bc, nm, "%" + firstWord + "%", sat});
                        Cursor cnt = db.rawQuery("SELECT changes()", null);
                        int changes = cnt.moveToFirst() ? cnt.getInt(0) : 0;
                        cnt.close();
                        if (changes == 0 && !bc.isEmpty()) {
                            db.execSQL("INSERT OR IGNORE INTO items (id, barcode, name, base_uom, stock, initial_stock, buy_price, sell_price, category) VALUES (?, ?, ?, ?, ?, 0, ?, ?, 'Umum')",
                                    new Object[]{"ITM_" + System.currentTimeMillis() + "_" + i, bc, nm, sat, q, p, Math.round(p * 1.15f)});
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
                        String firstWord = firstAlnumWord(nm);
                        db.execSQL("UPDATE items SET stock = MAX(0, stock - ?), updated_at = CURRENT_TIMESTAMP " +
                                        "WHERE barcode = ? OR id = ? OR LOWER(name) = LOWER(?) OR (LOWER(name) LIKE ? AND UPPER(base_uom) = ?)",
                                new Object[]{q, bc, bc, nm, "%" + firstWord + "%", sat});
                    }
                    int debt = pur.optInt("debt_amount", 0);
                    String supp = pur.optString("supplier_name", "");
                    if (debt > 0 && !supp.isEmpty()) {
                        db.execSQL("UPDATE suppliers SET current_debt = MAX(0, current_debt - ?) WHERE name = ? OR id = ?", new Object[]{debt, supp, supp});
                    }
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
            synchronized (dbLock) {
                db.execSQL("INSERT INTO debt_payments (id, type, ref_no, party_name, ref_id, contact_name, amount, payment_method, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                        new Object[]{pId, type, refId, contact, refId, contact, amount, pm, notes});
                if ("HUTANG_SUPPLIER".equals(type) && !contact.isEmpty()) {
                    db.execSQL("UPDATE suppliers SET current_debt = MAX(0, current_debt - ?) WHERE name = ? OR id = ?", new Object[]{amount, contact, refId});
                } else if ("PIUTANG_PELANGGAN".equals(type) && !contact.isEmpty()) {
                    db.execSQL("UPDATE customers SET current_debt = MAX(0, current_debt - ?) WHERE name = ? OR id = ?", new Object[]{amount, contact, refId});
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
                db.beginTransaction();
                try {
                    db.execSQL("INSERT INTO returns (id, type, return_no, invoice_no, contact_name, total_amount, reason) VALUES (?, ?, ?, ?, ?, ?, ?)",
                            new Object[]{retId, type, retNo, invNo, contact, totalAmt, reason});
                    for (int i = 0; i < items.length(); i++) {
                        JSONObject it = items.getJSONObject(i);
                        int q = Math.max(1, it.optInt("qty", 1));
                        int p = it.optInt("price", 0);
                        String iid = it.optString("item_id", it.optString("id", ""));
                        String inm = it.optString("item_name", it.optString("name", ""));
                        String uom = it.optString("uom", "PCS");
                        db.execSQL("INSERT INTO return_items (return_id, item_id, item_name, qty, uom, price, subtotal) VALUES (?, ?, ?, ?, ?, ?, ?)",
                                new Object[]{retId, iid, inm, q, uom, p, q * p});
                        int delta = "RETUR_JUAL".equals(type) ? q : -q;
                        db.execSQL("UPDATE items SET stock = MAX(0, stock + ?) WHERE id = ? OR barcode = ?", new Object[]{delta, iid, iid});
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
        } else {
            sendError(out, 404, "Route operations tidak ditemukan");
        }
    }

    // =========================================================================
    // REPORTS SUMMARY
    // =========================================================================
    private void handleReports(String path, OutputStream out) throws Exception {
        SQLiteDatabase db = getDb();
        if ("/api/reports/financial-summary".equals(path)) {
            Cursor c = db.rawQuery("SELECT COALESCE(SUM(t.grand_total), 0) as total_omset, COALESCE(SUM(ti.buy_price_at_sale * ti.qty), 0) as total_hpp, COUNT(DISTINCT t.id) as total_transactions FROM transactions t LEFT JOIN transaction_items ti ON t.id = ti.transaction_id", null);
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
            JSONObject r = new JSONObject();
            r.put("success", true);
            r.put("storeProfile", storeProfile);
            r.put("posOptions", posOptions);
            r.put("matrixPerms", matrixPerms);
            r.put("adminSecurity", adminSecurity);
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
            db.execSQL("UPDATE users SET pin = ? WHERE LOWER(username) = 'admin' OR id = 'usr_admin_01'", new Object[]{current.optString("password")});
            JSONObject r = new JSONObject();
            r.put("success", true);
            r.put("adminSecurity", current);
            r.put("message", "Password & PIN Admin berhasil diperbarui!");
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
                    "SELECT t.*, COALESCE(NULLIF(t.cashier_name, ''), u.name, '') as resolved_cashier_name FROM transactions t LEFT JOIN users u ON t.cashier_id = u.id ORDER BY t.created_at DESC LIMIT 500",
                    null));
            for (int i = 0; i < shifts.length(); i++) {
                JSONObject s = shifts.getJSONObject(i);
                int txCount = 0;
                long totalSales = 0;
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
            String today = PosDatabaseHelper.todayIso();
            String loginTime = new SimpleDateFormat("HH:mm", Locale.US).format(new Date());
            Cursor c = db.rawQuery("SELECT id FROM work_shifts WHERE user_name = ? AND date = ? AND status = 'Aktif Bertugas' LIMIT 1", new String[]{userName, today});
            String existingId = c.moveToFirst() ? c.getString(0) : null;
            c.close();
            if (existingId != null) {
                db.execSQL("UPDATE work_shifts SET login_time = ?, created_at = CURRENT_TIMESTAMP WHERE id = ?", new Object[]{loginTime, existingId});
                JSONObject r = new JSONObject(); r.put("success", true); r.put("id", existingId); r.put("login_time", loginTime); r.put("reused", true);
                sendJson(out, 200, r);
            } else {
                String id = "SHF_" + System.currentTimeMillis();
                db.execSQL("INSERT INTO work_shifts (id, user_id, user_name, role, date, login_time, logout_time, status) VALUES (?, ?, ?, ?, ?, ?, '-', 'Aktif Bertugas')",
                        new Object[]{id, userId, userName, role, today, loginTime});
                JSONObject r = new JSONObject(); r.put("success", true); r.put("id", id); r.put("login_time", loginTime);
                sendJson(out, 200, r);
            }
        } else if ("POST".equals(method) && "/api/shifts/end".equals(path)) {
            JSONObject b = parseJsonBody(bodyBytes);
            String userName = b.optString("user_name", "");
            String userId = b.optString("user_id", "");
            String logoutTime = new SimpleDateFormat("HH:mm", Locale.US).format(new Date());
            db.execSQL("UPDATE work_shifts SET logout_time = ?, status = 'Selesai Shift' WHERE (user_name = ? OR user_id = ?) AND status = 'Aktif Bertugas'",
                    new Object[]{logoutTime, userName, userId});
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
    // DATABASE MANAGER (LOCAL TABLET SQLITE + BACKUPS + EXPORT + RESTORE)
    // =========================================================================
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
                JSONObject o = new JSONObject();
                o.put("fileName", f.getName());
                o.put("filePath", f.getAbsolutePath());
                o.put("storageLocation", "backups/ (Internal Tablet)");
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
            storage.put("otgDetected", false);
            storage.put("title", "Penyimpanan Internal Tablet");
            storage.put("device", "Folder Cadangan Lokal: backups/ (Internal Tablet)");
            storage.put("badgeColor", "sky");
            storage.put("type", "Penyimpanan Internal Tablet Android");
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
            String dlName = "pos_toko_backup_" + dateStr + "_" + timeStr + ".sqlite";
            File copy = new File(dbHelper.getBackupsDir(), dlName);
            byte[] data;
            synchronized (dbLock) {
                PosDatabaseHelper.copyFile(dbFile, copy);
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
                "stock_conversions", "debt_payments", "returns", "return_items", "work_shifts"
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
                    try {
                        db.execSQL("DELETE FROM " + t);
                        db.execSQL("INSERT INTO " + t + " SELECT * FROM backup_db." + t);
                    } catch (Exception ignored) {}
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

    private void wipeTablesInternal(SQLiteDatabase db) {
        String[] tables = new String[]{
                "transaction_items", "transactions", "purchases", "debt_payments",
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
