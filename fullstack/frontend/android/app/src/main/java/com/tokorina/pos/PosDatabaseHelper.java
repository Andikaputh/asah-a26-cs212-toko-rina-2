package com.tokorina.pos;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import android.net.Uri;
import android.provider.DocumentsContract;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TimeZone;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * PosDatabaseHelper.java
 * Database SQLite native di dalam perangkat Tablet Android (tanpa perlu Node.js / terminal).
 * Menggunakan skema 100% kompatibel dengan backend desktop pos_tokorina2.sqlite.
 */
public class PosDatabaseHelper extends SQLiteOpenHelper {

    public static final String DB_NAME = "pos_tokorina2.sqlite";
    private static final int DB_VERSION = 2;
    private static final String PREF_BACKUP_NAME = "fpos_backup_prefs";
    private static final String KEY_BACKUP_TREE_URI = "backup_tree_uri";
    private static final String KEY_BACKUP_FOLDER_LABEL = "backup_folder_label";
    private final Context appContext;

    public PosDatabaseHelper(Context context) {
        super(context.getApplicationContext(), DB_NAME, null, DB_VERSION);
        this.appContext = context.getApplicationContext();
    }

    @Override
    public void onConfigure(SQLiteDatabase db) {
        super.onConfigure(db);
        // Nonaktifkan WAL agar seluruh DB selalu berada dalam 1 berkas .sqlite tunggal untuk Ekspor/Restore
        db.disableWriteAheadLogging();
    }

    @Override
    public void onCreate(SQLiteDatabase db) {
        ensureAllTables(db);
        seedInitialIfNeeded(db);
    }

    @Override
    public void onUpgrade(SQLiteDatabase db, int oldVersion, int newVersion) {
        ensureAllTables(db);
    }

    @Override
    public void onOpen(SQLiteDatabase db) {
        super.onOpen(db);
        ensureAllTables(db);
        seedInitialIfNeeded(db);
    }

    public void ensureAllTables(SQLiteDatabase db) {
        db.execSQL("CREATE TABLE IF NOT EXISTS users (" +
                "id TEXT PRIMARY KEY, name TEXT NOT NULL, username TEXT UNIQUE NOT NULL, " +
                "pin TEXT NOT NULL, role TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', " +
                "created_at DATETIME DEFAULT CURRENT_TIMESTAMP)");

        db.execSQL("CREATE TABLE IF NOT EXISTS items (" +
                "id TEXT PRIMARY KEY, barcode TEXT UNIQUE NOT NULL, name TEXT NOT NULL, " +
                "category TEXT NOT NULL DEFAULT 'SEMBAKO', base_uom TEXT NOT NULL DEFAULT 'PCS', " +
                "stock INTEGER NOT NULL DEFAULT 0, initial_stock INTEGER DEFAULT 0, " +
                "buy_price INTEGER NOT NULL DEFAULT 0, sell_price INTEGER NOT NULL DEFAULT 0, " +
                "min_stock INTEGER DEFAULT 2, max_stock INTEGER DEFAULT 100, " +
                "warehouse_id TEXT DEFAULT 'WH_01', " +
                "created_at DATETIME DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP)");

        db.execSQL("CREATE TABLE IF NOT EXISTS item_uoms (" +
                "id INTEGER PRIMARY KEY AUTOINCREMENT, item_id TEXT NOT NULL, uom_code TEXT NOT NULL, " +
                "conversion_rate INTEGER NOT NULL DEFAULT 1, price INTEGER NOT NULL DEFAULT 0, " +
                "barcode TEXT, buy_price INTEGER DEFAULT 0)");
        try { db.execSQL("ALTER TABLE item_uoms ADD COLUMN barcode TEXT"); } catch (Exception ignored) {}
        try { db.execSQL("ALTER TABLE item_uoms ADD COLUMN buy_price INTEGER DEFAULT 0"); } catch (Exception ignored) {}

        db.execSQL("CREATE TABLE IF NOT EXISTS customers (" +
                "id TEXT PRIMARY KEY, name TEXT NOT NULL, type TEXT NOT NULL DEFAULT 'ECERAN', " +
                "phone TEXT, credit_limit INTEGER DEFAULT 0, current_debt INTEGER DEFAULT 0)");

        db.execSQL("CREATE TABLE IF NOT EXISTS suppliers (" +
                "id TEXT PRIMARY KEY, name TEXT NOT NULL, contact_person TEXT, phone TEXT, " +
                "term_days INTEGER DEFAULT 0, current_debt INTEGER DEFAULT 0)");

        db.execSQL("CREATE TABLE IF NOT EXISTS transactions (" +
                "id TEXT PRIMARY KEY, invoice_no TEXT UNIQUE NOT NULL, cashier_id TEXT NOT NULL, " +
                "cashier_name TEXT, salesman_name TEXT, " +
                "customer_id TEXT NOT NULL DEFAULT 'CUST_UMUM', payment_method TEXT NOT NULL, " +
                "subtotal INTEGER NOT NULL DEFAULT 0, discount_percent INTEGER DEFAULT 0, " +
                "discount_amount INTEGER DEFAULT 0, grand_total INTEGER NOT NULL DEFAULT 0, " +
                "cash_given INTEGER NOT NULL DEFAULT 0, change_amount INTEGER NOT NULL DEFAULT 0, " +
                "status TEXT NOT NULL DEFAULT 'PAID', paid_amount INTEGER DEFAULT 0, " +
                "sisa_piutang INTEGER DEFAULT 0, due_date TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)");
        try { db.execSQL("ALTER TABLE transactions ADD COLUMN cashier_name TEXT"); } catch (Exception ignored) {}
        try { db.execSQL("ALTER TABLE transactions ADD COLUMN salesman_name TEXT"); } catch (Exception ignored) {}

        db.execSQL("CREATE TABLE IF NOT EXISTS transaction_items (" +
                "id INTEGER PRIMARY KEY AUTOINCREMENT, transaction_id TEXT NOT NULL, item_id TEXT NOT NULL, " +
                "item_name TEXT NOT NULL, uom TEXT NOT NULL, qty INTEGER NOT NULL, " +
                "price INTEGER NOT NULL, subtotal INTEGER NOT NULL, buy_price_at_sale INTEGER NOT NULL DEFAULT 0)");

        db.execSQL("CREATE TABLE IF NOT EXISTS sync_queue (" +
                "id TEXT PRIMARY KEY, salesman_name TEXT NOT NULL, customer_name TEXT NOT NULL, " +
                "payload_json TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending_kasir', " +
                "created_at DATETIME DEFAULT CURRENT_TIMESTAMP)");

        db.execSQL("CREATE TABLE IF NOT EXISTS warehouses (" +
                "id TEXT PRIMARY KEY, code TEXT UNIQUE NOT NULL, name TEXT NOT NULL, " +
                "address TEXT, description TEXT, is_default INTEGER DEFAULT 0, " +
                "created_at DATETIME DEFAULT CURRENT_TIMESTAMP)");

        db.execSQL("CREATE TABLE IF NOT EXISTS stock_transfers (" +
                "id TEXT PRIMARY KEY, transfer_no TEXT UNIQUE NOT NULL, item_id TEXT NOT NULL, " +
                "item_name TEXT, from_warehouse_id TEXT, to_warehouse_id TEXT, " +
                "from_warehouse TEXT, to_warehouse TEXT, qty INTEGER NOT NULL, uom TEXT, notes TEXT, " +
                "date DATETIME DEFAULT CURRENT_TIMESTAMP, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)");

        db.execSQL("CREATE TABLE IF NOT EXISTS debt_payments (" +
                "id TEXT PRIMARY KEY, type TEXT NOT NULL, ref_no TEXT, party_name TEXT, " +
                "ref_id TEXT, contact_name TEXT, payment_date DATETIME DEFAULT CURRENT_TIMESTAMP, " +
                "amount INTEGER NOT NULL DEFAULT 0, payment_method TEXT NOT NULL DEFAULT 'CASH', " +
                "notes TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)");

        db.execSQL("CREATE TABLE IF NOT EXISTS returns (" +
                "id TEXT PRIMARY KEY, type TEXT NOT NULL, return_no TEXT UNIQUE NOT NULL, " +
                "invoice_no TEXT, contact_name TEXT, total_amount INTEGER NOT NULL DEFAULT 0, " +
                "reason TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)");

        db.execSQL("CREATE TABLE IF NOT EXISTS return_items (" +
                "id INTEGER PRIMARY KEY AUTOINCREMENT, return_id TEXT NOT NULL, item_id TEXT NOT NULL, " +
                "item_name TEXT, qty INTEGER NOT NULL, uom TEXT, price INTEGER NOT NULL, subtotal INTEGER NOT NULL)");

        db.execSQL("CREATE TABLE IF NOT EXISTS purchases (" +
                "id TEXT PRIMARY KEY, invoice_no TEXT UNIQUE NOT NULL, supplier_name TEXT NOT NULL, " +
                "payment_method TEXT NOT NULL DEFAULT 'CASH', due_date TEXT, warehouse_id TEXT DEFAULT 'WH_01', " +
                "total_amount INTEGER NOT NULL DEFAULT 0, paid_amount INTEGER NOT NULL DEFAULT 0, " +
                "debt_amount INTEGER NOT NULL DEFAULT 0, items_json TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)");
        try { db.execSQL("ALTER TABLE purchases ADD COLUMN warehouse_id TEXT DEFAULT 'WH_01'"); } catch (Exception ignored) {}

        db.execSQL("CREATE TABLE IF NOT EXISTS stock_opnames (" +
                "id TEXT PRIMARY KEY, opname_no TEXT UNIQUE NOT NULL, date TEXT NOT NULL, " +
                "warehouse_id TEXT NOT NULL, account_code TEXT DEFAULT '5-2200', notes TEXT, " +
                "total_items INTEGER DEFAULT 0, total_diff_qty INTEGER DEFAULT 0, total_diff_rp INTEGER DEFAULT 0, " +
                "status TEXT DEFAULT 'SELESAI', items_json TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)");

        db.execSQL("CREATE TABLE IF NOT EXISTS work_shifts (" +
                "id TEXT PRIMARY KEY, user_id TEXT, user_name TEXT NOT NULL, role TEXT NOT NULL, " +
                "date TEXT NOT NULL, login_time TEXT NOT NULL, logout_time TEXT DEFAULT '-', " +
                "status TEXT DEFAULT 'Aktif Bertugas', created_at DATETIME DEFAULT CURRENT_TIMESTAMP)");

        db.execSQL("CREATE TABLE IF NOT EXISTS stock_conversions (" +
                "id TEXT PRIMARY KEY, conversion_no TEXT UNIQUE NOT NULL, " +
                "box_item_id TEXT NOT NULL, box_item_name TEXT, box_uom TEXT, " +
                "piece_item_id TEXT NOT NULL, piece_item_name TEXT, piece_uom TEXT, " +
                "box_qty INTEGER NOT NULL, conversion_ratio INTEGER NOT NULL, piece_added INTEGER NOT NULL, " +
                "created_at DATETIME DEFAULT CURRENT_TIMESTAMP)");

        db.execSQL("CREATE TABLE IF NOT EXISTS cash_transfers (" +
                "id TEXT PRIMARY KEY, transfer_no TEXT UNIQUE NOT NULL, date TEXT NOT NULL, " +
                "from_account TEXT NOT NULL, to_account TEXT NOT NULL, amount INTEGER NOT NULL DEFAULT 0, " +
                "notes TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)");

        db.execSQL("CREATE TABLE IF NOT EXISTS stock_adjustments (" +
                "id TEXT PRIMARY KEY, adj_no TEXT UNIQUE NOT NULL, date TEXT NOT NULL, " +
                "type TEXT NOT NULL, item_id TEXT NOT NULL, item_barcode TEXT, " +
                "item_name TEXT NOT NULL, uom TEXT NOT NULL, qty INTEGER NOT NULL DEFAULT 0, " +
                "effective_qty INTEGER NOT NULL DEFAULT 0, warehouse_id TEXT DEFAULT 'WH_01', " +
                "reason TEXT, user_name TEXT DEFAULT 'Admin', created_at DATETIME DEFAULT CURRENT_TIMESTAMP)");

        db.execSQL("CREATE TABLE IF NOT EXISTS app_metadata (key TEXT PRIMARY KEY, value TEXT)");
        repairRoundedWeightUomConversions(db);
        repairCorruptedMultiUomStocks(db);
        applySchemaFoundation(db);
    }

    private void applySchemaFoundation(SQLiteDatabase db) {
        try {
            String storeId = "";
            Cursor mc = null;
            try {
                mc = db.rawQuery("SELECT value FROM app_metadata WHERE key = 'store_id'", null);
                if (mc.moveToFirst()) storeId = mc.getString(0);
            } finally {
                if (mc != null) mc.close();
            }
            if (storeId == null || storeId.trim().isEmpty()) {
                storeId = UUID.randomUUID().toString();
                db.execSQL("INSERT OR REPLACE INTO app_metadata (key, value) VALUES ('store_id', ?)", new Object[]{storeId});
            }

            SimpleDateFormat utcFmt = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US);
            utcFmt.setTimeZone(TimeZone.getTimeZone("UTC"));
            String nowUtc = utcFmt.format(new Date());

            String[] tables = {
                "users", "items", "item_uoms", "customers", "suppliers",
                "transactions", "transaction_items", "warehouses", "stock_transfers",
                "debt_payments", "returns", "return_items", "purchases",
                "stock_opnames", "work_shifts", "stock_conversions",
                "cash_transfers", "stock_adjustments", "sync_queue"
            };

            for (String tbl : tables) {
                try { db.execSQL("ALTER TABLE " + tbl + " ADD COLUMN uuid TEXT"); } catch (Exception ignored) {}
                try { db.execSQL("ALTER TABLE " + tbl + " ADD COLUMN created_at TEXT"); } catch (Exception ignored) {}
                try { db.execSQL("ALTER TABLE " + tbl + " ADD COLUMN updated_at TEXT"); } catch (Exception ignored) {}
                try { db.execSQL("ALTER TABLE " + tbl + " ADD COLUMN deleted_at TEXT"); } catch (Exception ignored) {}
                try { db.execSQL("ALTER TABLE " + tbl + " ADD COLUMN store_id TEXT"); } catch (Exception ignored) {}
                try { db.execSQL("ALTER TABLE " + tbl + " ADD COLUMN row_version INTEGER DEFAULT 1"); } catch (Exception ignored) {}
                if ("transactions".equals(tbl) || "purchases".equals(tbl)) {
                    try { db.execSQL("ALTER TABLE " + tbl + " ADD COLUMN tax_name TEXT"); } catch (Exception ignored) {}
                    try { db.execSQL("ALTER TABLE " + tbl + " ADD COLUMN tax_rate REAL DEFAULT 0"); } catch (Exception ignored) {}
                    try { db.execSQL("ALTER TABLE " + tbl + " ADD COLUMN tax_amount INTEGER DEFAULT 0"); } catch (Exception ignored) {}
                }
                if ("customers".equals(tbl) || "suppliers".equals(tbl)) {
                    try { db.execSQL("ALTER TABLE " + tbl + " ADD COLUMN tax_id TEXT"); } catch (Exception ignored) {}
                }

                Cursor uc = null;
                try {
                    uc = db.rawQuery("SELECT rowid FROM " + tbl + " WHERE uuid IS NULL OR uuid = ''", null);
                    while (uc.moveToNext()) {
                        long rid = uc.getLong(0);
                        db.execSQL("UPDATE " + tbl + " SET uuid = ? WHERE rowid = ?", new Object[]{UUID.randomUUID().toString(), rid});
                    }
                } catch (Exception ignored) {
                } finally {
                    if (uc != null) uc.close();
                }

                try { db.execSQL("CREATE UNIQUE INDEX IF NOT EXISTS idx_" + tbl + "_uuid ON " + tbl + "(uuid)"); } catch (Exception ignored) {}
                try { db.execSQL("UPDATE " + tbl + " SET store_id = ? WHERE store_id IS NULL OR store_id = ''", new Object[]{storeId}); } catch (Exception ignored) {}
                try { db.execSQL("UPDATE " + tbl + " SET created_at = ? WHERE created_at IS NULL OR created_at = ''", new Object[]{nowUtc}); } catch (Exception ignored) {}
                try { db.execSQL("UPDATE " + tbl + " SET updated_at = COALESCE(NULLIF(updated_at, ''), NULLIF(created_at, ''), ?) WHERE updated_at IS NULL OR updated_at = ''", new Object[]{nowUtc}); } catch (Exception ignored) {}
                try { db.execSQL("UPDATE " + tbl + " SET row_version = 1 WHERE row_version IS NULL OR row_version < 1", new Object[]{}); } catch (Exception ignored) {}
                try {
                    db.execSQL("CREATE TRIGGER IF NOT EXISTS trg_" + tbl + "_ver_upd " +
                            "AFTER UPDATE ON " + tbl + " FOR EACH ROW WHEN NEW.row_version = OLD.row_version " +
                            "BEGIN UPDATE " + tbl + " SET row_version = COALESCE(OLD.row_version, 1) + 1, " +
                            "updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now') WHERE rowid = NEW.rowid; END;");
                } catch (Exception ignored) {}
            }
        } catch (Exception ignored) {}
    }

    private static final Pattern WEIGHT_UOM_PATTERN = Pattern.compile("^(\\d+(?:\\.\\d+)?)\\s*(KG|KILO|KILOGRAM|ONS|GRM|GRAM|GR|G)$");

    private static double parseWeightUomGrams(String uomCode) {
        if (uomCode == null) return -1.0;
        String s = uomCode.trim().toUpperCase(Locale.US).replace(',', '.');
        if (s.isEmpty()) return -1.0;
        if ("KG".equals(s) || "KILO".equals(s) || "KILOGRAM".equals(s)) return 1000.0;
        if ("ONS".equals(s)) return 100.0;
        if ("GR".equals(s) || "G".equals(s) || "GRM".equals(s) || "GRAM".equals(s)) return 1.0;
        if ("1/2 KG".equals(s) || "1/2KG".equals(s) || "SETENGAH KG".equals(s)) return 500.0;
        if ("1/4 KG".equals(s) || "1/4KG".equals(s) || "SEPEREMPAT KG".equals(s)) return 250.0;
        if ("3/4 KG".equals(s) || "3/4KG".equals(s)) return 750.0;
        Matcher m = WEIGHT_UOM_PATTERN.matcher(s);
        if (!m.matches()) return -1.0;
        try {
            double num = Double.parseDouble(m.group(1));
            String unit = m.group(2);
            double factor = (unit.startsWith("KG") || unit.startsWith("KILO")) ? 1000.0 : ("ONS".equals(unit) ? 100.0 : 1.0);
            return num * factor;
        } catch (Exception ignored) {
            return -1.0;
        }
    }

    private void repairRoundedWeightUomConversions(SQLiteDatabase db) {
        Cursor c = null;
        try {
            c = db.rawQuery(
                    "SELECT u.id, u.uom_code, u.conversion_rate, i.base_uom FROM item_uoms u JOIN items i ON i.id = u.item_id",
                    null);
            while (c.moveToNext()) {
                long rowId = c.getLong(0);
                String uomCode = c.getString(1);
                double curConv = c.getDouble(2);
                String baseUom = c.getString(3);
                double baseGr = parseWeightUomGrams(baseUom);
                double uomGr = parseWeightUomGrams(uomCode);
                if (baseGr > 0 && uomGr >= baseGr) {
                    double exact = Math.round((uomGr / baseGr) * 1000.0) / 1000.0;
                    if (Math.abs(curConv - exact) > 1e-4 && Math.abs(curConv - exact) <= 1.0) {
                        Object val = (Math.abs(exact - Math.rint(exact)) < 1e-6) ? (Object) Math.round(exact) : (Object) exact;
                        db.execSQL("UPDATE item_uoms SET conversion_rate = ? WHERE id = ?", new Object[]{val, rowId});
                    }
                }
            }
        } catch (Exception ignored) {
        } finally {
            if (c != null) c.close();
        }
    }

    private void repairCorruptedMultiUomStocks(SQLiteDatabase db) {
        try {
            // 1. Load semua item_uoms agar konversi setiap satuan akurat
            Map<String, Map<String, Double>> uomMap = new HashMap<>();
            Cursor uc = null;
            try {
                uc = db.rawQuery("SELECT item_id, uom_code, conversion_rate FROM item_uoms", null);
                while (uc.moveToNext()) {
                    String itemId = uc.isNull(0) ? "" : uc.getString(0).trim();
                    String uomCode = uc.isNull(1) ? "" : uc.getString(1).trim().toUpperCase(Locale.US);
                    double rate = uc.getDouble(2);
                    if (itemId.isEmpty() || uomCode.isEmpty() || "__TIMBANGAN__".equals(uomCode) || rate <= 0) continue;
                    Map<String, Double> m = uomMap.get(itemId);
                    if (m == null) {
                        m = new HashMap<>();
                        uomMap.put(itemId, m);
                    }
                    m.put(uomCode, rate);
                }
            } finally {
                if (uc != null) uc.close();
            }

            // 2. Kumpulkan item yang dilindungi (pernah stok opname atau repack konversi stok)
            Set<String> protectedKeys = new HashSet<>();
            Cursor oc = null;
            try {
                oc = db.rawQuery("SELECT items_json FROM stock_opnames", null);
                while (oc.moveToNext()) {
                    String raw = oc.isNull(0) ? "" : oc.getString(0).trim();
                    if (raw.isEmpty()) continue;
                    try {
                        JSONArray arr = new JSONArray(raw);
                        for (int i = 0; i < arr.length(); i++) {
                            JSONObject obj = arr.optJSONObject(i);
                            if (obj == null) continue;
                            String k1 = obj.optString("id", "").trim().toLowerCase(Locale.US);
                            String k2 = obj.optString("item_id", "").trim().toLowerCase(Locale.US);
                            String k3 = obj.optString("barcode", "").trim().toLowerCase(Locale.US);
                            if (!k1.isEmpty()) protectedKeys.add(k1);
                            if (!k2.isEmpty()) protectedKeys.add(k2);
                            if (!k3.isEmpty()) protectedKeys.add(k3);
                        }
                    } catch (Exception ignored) {}
                }
            } finally {
                if (oc != null) oc.close();
            }
            Cursor sc = null;
            try {
                sc = db.rawQuery("SELECT box_item_id, piece_item_id FROM stock_conversions", null);
                while (sc.moveToNext()) {
                    String bId = sc.isNull(0) ? "" : sc.getString(0).trim().toLowerCase(Locale.US);
                    String pId = sc.isNull(1) ? "" : sc.getString(1).trim().toLowerCase(Locale.US);
                    if (!bId.isEmpty()) protectedKeys.add(bId);
                    if (!pId.isEmpty()) protectedKeys.add(pId);
                }
            } finally {
                if (sc != null) sc.close();
            }

            // 3. Pre-load purchases.items_json sekali saja
            List<JSONArray> purchaseArrays = new ArrayList<>();
            Cursor pc = null;
            try {
                pc = db.rawQuery("SELECT items_json FROM purchases", null);
                while (pc.moveToNext()) {
                    String raw = pc.isNull(0) ? "" : pc.getString(0).trim();
                    if (raw.isEmpty()) continue;
                    try {
                        purchaseArrays.add(new JSONArray(raw));
                    } catch (Exception ignored) {}
                }
            } finally {
                if (pc != null) pc.close();
            }

            // 4. Iterasi semua kandidat items yang tidak dilindungi opname/repack
            Cursor ic = null;
            try {
                ic = db.rawQuery("SELECT id, barcode, name, base_uom, stock, COALESCE(initial_stock, 0) FROM items", null);
                while (ic.moveToNext()) {
                    String itemId = ic.isNull(0) ? "" : ic.getString(0).trim();
                    String barcode = ic.isNull(1) ? "" : ic.getString(1).trim();
                    String itemName = ic.isNull(2) ? "" : ic.getString(2).trim();
                    String baseUom = ic.isNull(3) ? "PCS" : ic.getString(3).trim().toUpperCase(Locale.US);
                    double currentStock = ic.getDouble(4);
                    double initStock = ic.getDouble(5);

                    if (protectedKeys.contains(itemId.toLowerCase(Locale.US))
                            || (!barcode.isEmpty() && protectedKeys.contains(barcode.toLowerCase(Locale.US)))) {
                        continue;
                    }

                    Map<String, Double> rates = new HashMap<>();
                    Map<String, Double> itemUoms = uomMap.get(itemId);
                    if (itemUoms != null) rates.putAll(itemUoms);
                    if (!baseUom.isEmpty()) rates.put(baseUom, 1.0);

                    // Hitung penjualan non-VOID (semua satuan, termasuk base_uom)
                    double soldConverted = 0.0;
                    Cursor tc = null;
                    try {
                        tc = db.rawQuery(
                                "SELECT ti.qty, ti.uom FROM transaction_items ti " +
                                "JOIN transactions t ON t.id = ti.transaction_id " +
                                "WHERE UPPER(COALESCE(t.status, '')) != 'VOID' " +
                                "AND (ti.item_id = ? OR ti.item_id = ? OR LOWER(ti.item_name) = LOWER(?))",
                                new String[]{itemId, barcode, itemName});
                        while (tc.moveToNext()) {
                            double q = tc.getDouble(0);
                            String u = tc.isNull(1) ? baseUom : tc.getString(1).trim().toUpperCase(Locale.US);
                            Double rObj = rates.get(u);
                            double r = (rObj != null && rObj > 0) ? rObj : 1.0;
                            soldConverted += q * r;
                        }
                    } finally {
                        if (tc != null) tc.close();
                    }

                    // Hitung pembelian
                    double purchasedConverted = 0.0;
                    String matchKey = barcode.isEmpty() ? itemId : barcode;
                    for (JSONArray arr : purchaseArrays) {
                        for (int i = 0; i < arr.length(); i++) {
                            JSONObject pit = arr.optJSONObject(i);
                            if (pit == null) continue;
                            String pBc = pit.optString("barcode", pit.optString("id", "")).trim();
                            String pId = pit.optString("id", pit.optString("item_id", "")).trim();
                            String pNm = pit.optString("name", pit.optString("item_name", "")).trim();
                            boolean matched = (!pBc.isEmpty() && (pBc.equals(itemId) || pBc.equals(matchKey)))
                                    || (!pId.isEmpty() && (pId.equals(itemId) || pId.equals(matchKey)))
                                    || (!pNm.isEmpty() && !itemName.isEmpty() && pNm.equalsIgnoreCase(itemName));
                            if (!matched) continue;
                            double pq = pit.optDouble("qty", 0.0);
                            String pu = pit.optString("uom", baseUom).trim().toUpperCase(Locale.US);
                            Double rObj = rates.get(pu);
                            double r = (rObj != null && rObj > 0) ? rObj : 1.0;
                            purchasedConverted += pq * r;
                        }
                    }

                    // Hitung retur penjualan & retur pembelian
                    double salesRetConverted = 0.0;
                    Cursor src = null;
                    try {
                        src = db.rawQuery(
                                "SELECT ri.qty, ri.uom FROM return_items ri " +
                                "JOIN returns r ON r.id = ri.return_id " +
                                "WHERE UPPER(COALESCE(r.type, '')) IN ('RETUR_JUAL', 'SALES', 'PENJUALAN') " +
                                "AND (ri.item_id = ? OR ri.item_id = ? OR LOWER(ri.item_name) = LOWER(?))",
                                new String[]{itemId, barcode, itemName});
                        while (src.moveToNext()) {
                            double q = src.getDouble(0);
                            String u = src.isNull(1) ? baseUom : src.getString(1).trim().toUpperCase(Locale.US);
                            Double rObj = rates.get(u);
                            double r = (rObj != null && rObj > 0) ? rObj : 1.0;
                            salesRetConverted += q * r;
                        }
                    } finally {
                        if (src != null) src.close();
                    }

                    double purchRetConverted = 0.0;
                    Cursor prc = null;
                    try {
                        prc = db.rawQuery(
                                "SELECT ri.qty, ri.uom FROM return_items ri " +
                                "JOIN returns r ON r.id = ri.return_id " +
                                "WHERE UPPER(COALESCE(r.type, '')) IN ('RETUR_BELI', 'PURCHASE', 'PEMBELIAN') " +
                                "AND (ri.item_id = ? OR ri.item_id = ? OR LOWER(ri.item_name) = LOWER(?))",
                                new String[]{itemId, barcode, itemName});
                        while (prc.moveToNext()) {
                            double q = prc.getDouble(0);
                            String u = prc.isNull(1) ? baseUom : prc.getString(1).trim().toUpperCase(Locale.US);
                            Double rObj = rates.get(u);
                            double r = (rObj != null && rObj > 0) ? rObj : 1.0;
                            purchRetConverted += q * r;
                        }
                    } finally {
                        if (prc != null) prc.close();
                    }

                    // Hitung penyesuaian stok masuk / keluar
                    double adjMasuk = 0.0;
                    double adjNet = 0.0;
                    Cursor ac = null;
                    try {
                        ac = db.rawQuery(
                                "SELECT type, qty, uom, effective_qty FROM stock_adjustments " +
                                "WHERE item_id = ? OR item_barcode = ? OR LOWER(item_name) = LOWER(?)",
                                new String[]{itemId, barcode, itemName});
                        while (ac.moveToNext()) {
                            String aType = ac.isNull(0) ? "" : ac.getString(0).trim().toUpperCase(Locale.US);
                            double aq = ac.getDouble(1);
                            String au = ac.isNull(2) ? baseUom : ac.getString(2).trim().toUpperCase(Locale.US);
                            double aEff = ac.getDouble(3);
                            Double rObj = rates.get(au);
                            double r = (rObj != null && rObj > 0) ? rObj : 1.0;
                            double eff = (aEff > 0) ? aEff : (aq * r);
                            if ("MASUK".equals(aType)) {
                                adjMasuk += eff;
                                adjNet += eff;
                            } else if ("KELUAR".equals(aType)) {
                                adjNet -= eff;
                            }
                        }
                    } finally {
                        if (ac != null) ac.close();
                    }

                    boolean hasKnownStockIn = (initStock > 0) || (purchasedConverted > 0) || (adjMasuk > 0);
                    double expectedStock = Math.round((initStock + purchasedConverted - purchRetConverted - soldConverted + salesRetConverted + adjNet) * 1000.0) / 1000.0;

                    if (!hasKnownStockIn || expectedStock < 0) continue;
                    if (Math.abs(currentStock - expectedStock) < 0.01) continue;

                    Object val = (Math.abs(expectedStock - Math.rint(expectedStock)) < 1e-6)
                            ? (Object) Math.round(expectedStock)
                            : (Object) expectedStock;
                    db.execSQL("UPDATE items SET stock = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                            new Object[]{val, itemId});
                    android.util.Log.i("PosDatabaseHelper", "Ledger-reconciled stock for " + itemName + " (" + itemId + "): " + currentStock + " -> " + val);
                }
            } finally {
                if (ic != null) ic.close();
            }
        } catch (Exception ignored) {}
    }

    private void seedInitialIfNeeded(SQLiteDatabase db) {
        // Seed gudang default jika kosong
        Cursor wc = null;
        try {
            wc = db.rawQuery("SELECT COUNT(*) FROM warehouses", null);
            if (wc.moveToFirst() && wc.getInt(0) == 0) {
                db.execSQL("INSERT OR IGNORE INTO warehouses (id, code, name, address, description, is_default) VALUES " +
                        "('WH_01', 'GD-01', 'Gudang Utama Toko', 'Area Belakang Toko', 'Gudang penyimpanan stok dus & karton utama', 1)," +
                        "('WH_02', 'TK-01', 'Toko Depan / Rak Display', 'Area Depan Toko', 'Lokasi rak pajangan etalase kasir', 0)," +
                        "('WH_03', 'RAK-A', 'Rak A (Kopi & Minuman)', 'Lorong Kiri', 'Display eceran kopi renteng dan minuman', 0)," +
                        "('WH_04', 'RAK-B', 'Rak B (Sembako & Minyak)', 'Lorong Kanan', 'Display beras, pouch minyak, tepung', 0)");
            }
        } finally {
            if (wc != null) wc.close();
        }

        // Bersihkan akun demo lama (budi/andi/rian) sekali saja pada DB existing
        boolean demoCleaned = false;
        Cursor dc = null;
        try {
            dc = db.rawQuery("SELECT value FROM app_metadata WHERE key = 'demo_users_cleaned'", null);
            if (dc.moveToFirst() && "1".equals(dc.getString(0))) {
                demoCleaned = true;
            }
        } finally {
            if (dc != null) dc.close();
        }
        if (!demoCleaned) {
            db.execSQL("DELETE FROM users WHERE id IN ('usr_kasir_01', 'usr_pencatat_01', 'usr_pending_01')");
            db.execSQL("INSERT OR REPLACE INTO app_metadata (key, value) VALUES ('demo_users_cleaned', '1')");
        }

        // Seed akun default sekali saja saat instalasi pertama
        boolean alreadySeeded = false;
        Cursor mc = null;
        try {
            mc = db.rawQuery("SELECT value FROM app_metadata WHERE key = 'seeded'", null);
            if (mc.moveToFirst() && "1".equals(mc.getString(0))) {
                alreadySeeded = true;
            }
        } finally {
            if (mc != null) mc.close();
        }
        if (alreadySeeded) return;

        Cursor uc = null;
        try {
            uc = db.rawQuery("SELECT COUNT(*) FROM users", null);
            if (uc.moveToFirst() && uc.getInt(0) == 0) {
                db.execSQL("INSERT OR IGNORE INTO users (id, name, username, pin, role, status) VALUES " +
                        "('usr_admin_01', 'Admin', 'admin', 'admin', 'admin', 'active')");
            }
        } finally {
            if (uc != null) uc.close();
        }

        ContentValues cv = new ContentValues();
        cv.put("key", "seeded");
        cv.put("value", "1");
        db.insertWithOnConflict("app_metadata", null, cv, SQLiteDatabase.CONFLICT_REPLACE);
    }

    public File getDatabaseFile() {
        return appContext.getDatabasePath(DB_NAME);
    }

    public File getBackupsDir() {
        File dir = new File(appContext.getFilesDir(), "backups");
        if (!dir.exists()) {
            dir.mkdirs();
        }
        return dir;
    }

    public static String nowTimestampId() {
        return String.valueOf(System.currentTimeMillis());
    }

    public static String todayIso() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    public static JSONArray cursorToJsonArray(Cursor c) {
        JSONArray arr = new JSONArray();
        if (c == null) return arr;
        try {
            String[] cols = c.getColumnNames();
            while (c.moveToNext()) {
                JSONObject obj = new JSONObject();
                for (int i = 0; i < cols.length; i++) {
                    int type = c.getType(i);
                    try {
                        if (type == Cursor.FIELD_TYPE_NULL) {
                            obj.put(cols[i], JSONObject.NULL);
                        } else if (type == Cursor.FIELD_TYPE_INTEGER) {
                            obj.put(cols[i], c.getLong(i));
                        } else if (type == Cursor.FIELD_TYPE_FLOAT) {
                            obj.put(cols[i], c.getDouble(i));
                        } else {
                            obj.put(cols[i], c.getString(i));
                        }
                    } catch (Exception ignored) {}
                }
                arr.put(obj);
            }
        } finally {
            c.close();
        }
        return arr;
    }

    public static boolean copyFile(File src, File dst) {
        if (src == null || !src.exists()) return false;
        try (FileInputStream in = new FileInputStream(src);
             FileOutputStream out = new FileOutputStream(dst)) {
            byte[] buf = new byte[8192];
            int len;
            while ((len = in.read(buf)) > 0) {
                out.write(buf, 0, len);
            }
            out.flush();
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    public static String saveCustomBackupFolder(Context ctx, Uri treeUri) {
        if (ctx == null || treeUri == null) return "";
        String label = formatTreeUriLabel(treeUri);
        SharedPreferences prefs = ctx.getApplicationContext().getSharedPreferences(PREF_BACKUP_NAME, Context.MODE_PRIVATE);
        prefs.edit()
                .putString(KEY_BACKUP_TREE_URI, treeUri.toString())
                .putString(KEY_BACKUP_FOLDER_LABEL, label)
                .apply();
        return label;
    }

    public static void clearCustomBackupFolder(Context ctx) {
        if (ctx == null) return;
        SharedPreferences prefs = ctx.getApplicationContext().getSharedPreferences(PREF_BACKUP_NAME, Context.MODE_PRIVATE);
        prefs.edit().remove(KEY_BACKUP_TREE_URI).remove(KEY_BACKUP_FOLDER_LABEL).apply();
    }

    public static String getCustomBackupFolderLabel(Context ctx) {
        if (ctx == null) return "";
        SharedPreferences prefs = ctx.getApplicationContext().getSharedPreferences(PREF_BACKUP_NAME, Context.MODE_PRIVATE);
        return prefs.getString(KEY_BACKUP_FOLDER_LABEL, "");
    }

    public static Uri getCustomBackupTreeUri(Context ctx) {
        if (ctx == null) return null;
        SharedPreferences prefs = ctx.getApplicationContext().getSharedPreferences(PREF_BACKUP_NAME, Context.MODE_PRIVATE);
        String raw = prefs.getString(KEY_BACKUP_TREE_URI, "");
        if (raw == null || raw.isEmpty()) return null;
        try {
            return Uri.parse(raw);
        } catch (Exception e) {
            return null;
        }
    }

    private static String formatTreeUriLabel(Uri treeUri) {
        try {
            String docId = DocumentsContract.getTreeDocumentId(treeUri);
            if (docId != null && !docId.isEmpty()) {
                int colon = docId.indexOf(':');
                if (colon >= 0) {
                    String vol = docId.substring(0, colon);
                    String rel = docId.substring(colon + 1);
                    String prefix = "primary".equalsIgnoreCase(vol) ? "Penyimpanan Internal" : ("Eksternal (" + vol + ")");
                    return rel.isEmpty() ? prefix : (prefix + "/" + rel);
                }
                return docId;
            }
        } catch (Exception ignored) {}
        String path = treeUri.getLastPathSegment();
        return (path != null && !path.isEmpty()) ? path : "Folder Terpilih";
    }

    public static boolean mirrorFileToCustomBackupFolder(Context ctx, File sourceFile, String fileName) {
        if (ctx == null || sourceFile == null || !sourceFile.exists() || fileName == null || fileName.isEmpty()) return false;
        Uri treeUri = getCustomBackupTreeUri(ctx);
        if (treeUri == null) return false;
        try {
            ContentResolver resolver = ctx.getApplicationContext().getContentResolver();
            String treeDocId = DocumentsContract.getTreeDocumentId(treeUri);
            Uri parentDocUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, treeDocId);
            Uri childrenUri = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, treeDocId);

            Uri existingDocUri = null;
            Cursor c = null;
            try {
                c = resolver.query(
                        childrenUri,
                        new String[]{DocumentsContract.Document.COLUMN_DOCUMENT_ID, DocumentsContract.Document.COLUMN_DISPLAY_NAME},
                        null, null, null);
                if (c != null) {
                    while (c.moveToNext()) {
                        String docId = c.getString(0);
                        String dispName = c.getString(1);
                        if (dispName != null && dispName.equalsIgnoreCase(fileName)) {
                            existingDocUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, docId);
                            break;
                        }
                    }
                }
            } finally {
                if (c != null) c.close();
            }

            Uri targetUri = existingDocUri;
            if (targetUri == null) {
                targetUri = DocumentsContract.createDocument(resolver, parentDocUri, "application/octet-stream", fileName);
            }
            if (targetUri == null) return false;

            java.io.OutputStream os = null;
            try {
                os = resolver.openOutputStream(targetUri, "wt");
            } catch (Exception ignored) {
                os = resolver.openOutputStream(targetUri, "w");
            }
            if (os == null) return false;

            try (FileInputStream in = new FileInputStream(sourceFile);
                 java.io.OutputStream out = os) {
                byte[] buf = new byte[8192];
                int len;
                while ((len = in.read(buf)) > 0) {
                    out.write(buf, 0, len);
                }
                out.flush();
            }
            return true;
        } catch (Exception ignored) {
            return false;
        }
    }
}
