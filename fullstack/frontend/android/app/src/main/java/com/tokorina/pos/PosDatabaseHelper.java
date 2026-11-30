package com.tokorina.pos;

import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * PosDatabaseHelper.java
 * Database SQLite native di dalam perangkat Tablet Android (tanpa perlu Node.js / terminal).
 * Menggunakan skema 100% kompatibel dengan backend desktop pos_tokorina2.sqlite.
 */
public class PosDatabaseHelper extends SQLiteOpenHelper {

    public static final String DB_NAME = "pos_tokorina2.sqlite";
    private static final int DB_VERSION = 2;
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
}
