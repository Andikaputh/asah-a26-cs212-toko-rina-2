/**
 * schemaFoundation.js
 * Bagian A (Poin 1-6): Fondasi Skema Database (Zero Data Loss)
 * 1. Kolom `uuid` (UUID v4 + UNIQUE INDEX) pada semua tabel utama
 * 2. Kolom `created_at`, `updated_at`, `deleted_at` (soft-delete siap pakai)
 * 3. Kolom `store_id` (UUID instalasi toko persisten di app_metadata)
 * 4. Standardisasi timestamp UTC (ISO-8601 YYYY-MM-DDTHH:mm:ssZ)
 * 6. Kolom `row_version` (auto-increment +1 setiap UPDATE via trigger)
 */

const fs = require('fs');
const crypto = require('crypto');

const FOUNDATION_TABLES = [
  'users',
  'items',
  'item_uoms',
  'customers',
  'suppliers',
  'transactions',
  'transaction_items',
  'warehouses',
  'stock_transfers',
  'debt_payments',
  'returns',
  'return_items',
  'purchases',
  'stock_opnames',
  'work_shifts',
  'stock_conversions',
  'cash_transfers',
  'stock_adjustments',
  'sync_queue',
];

function dbAll(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
}

function dbGet(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

function dbRun(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
}

function utcNowIso() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

async function applySqliteFoundation(db, dbFilePath) {
  // Auto-backup sekali sebelum fondasi diterapkan
  if (dbFilePath && fs.existsSync(dbFilePath)) {
    const bakPath = `${dbFilePath}.pre_foundation.bak`;
    if (!fs.existsSync(bakPath)) {
      try {
        fs.copyFileSync(dbFilePath, bakPath);
      } catch (_) {}
    }
  }

  await dbRun(db, 'CREATE TABLE IF NOT EXISTS app_metadata (key TEXT PRIMARY KEY, value TEXT)');
  let storeMeta = await dbGet(db, "SELECT value FROM app_metadata WHERE key = 'store_id'");
  let storeId = storeMeta && storeMeta.value ? String(storeMeta.value).trim() : '';
  if (!storeId) {
    storeId = crypto.randomUUID();
    await dbRun(db, "INSERT OR REPLACE INTO app_metadata (key, value) VALUES ('store_id', ?)", [storeId]);
  }

  const nowUtc = utcNowIso();
  const existingTables = new Set(
    (await dbAll(db, "SELECT name FROM sqlite_master WHERE type='table'")).map((r) => r.name)
  );

  for (const tbl of FOUNDATION_TABLES) {
    if (!existingTables.has(tbl)) continue;

    const cols = new Set((await dbAll(db, `PRAGMA table_info(${tbl})`)).map((c) => c.name));
    const alterCols = [
      ['uuid', 'TEXT'],
      ['created_at', 'TEXT'],
      ['updated_at', 'TEXT'],
      ['deleted_at', 'TEXT'],
      ['store_id', 'TEXT'],
      ['row_version', 'INTEGER DEFAULT 1'],
    ];
    if (tbl === 'transactions' || tbl === 'purchases') {
      alterCols.push(['tax_name', 'TEXT']);
      alterCols.push(['tax_rate', 'REAL DEFAULT 0']);
      alterCols.push(['tax_amount', 'INTEGER DEFAULT 0']);
    }
    if (tbl === 'customers' || tbl === 'suppliers') {
      alterCols.push(['tax_id', 'TEXT']);
    }

    for (const [colName, colDef] of alterCols) {
      if (!cols.has(colName)) {
        try {
          await dbRun(db, `ALTER TABLE ${tbl} ADD COLUMN ${colName} ${colDef}`);
        } catch (_) {}
      }
    }

    // Backfill UUID v4 untuk baris lama yang belum punya uuid
    const missingUuidRows = await dbAll(db, `SELECT rowid AS rid FROM ${tbl} WHERE uuid IS NULL OR uuid = ''`);
    if (missingUuidRows.length > 0) {
      await dbRun(db, 'BEGIN TRANSACTION');
      try {
        for (const r of missingUuidRows) {
          await dbRun(db, `UPDATE ${tbl} SET uuid = ? WHERE rowid = ?`, [crypto.randomUUID(), r.rid]);
        }
        await dbRun(db, 'COMMIT');
      } catch (err) {
        await dbRun(db, 'ROLLBACK').catch(() => {});
        throw err;
      }
    }

    await dbRun(db, `CREATE UNIQUE INDEX IF NOT EXISTS idx_${tbl}_uuid ON ${tbl}(uuid)`);
    await dbRun(db, `UPDATE ${tbl} SET store_id = ? WHERE store_id IS NULL OR store_id = ''`, [storeId]);
    await dbRun(db, `UPDATE ${tbl} SET created_at = COALESCE(NULLIF(created_at, ''), ?) WHERE created_at IS NULL OR created_at = ''`, [nowUtc]);
    await dbRun(db, `UPDATE ${tbl} SET updated_at = COALESCE(NULLIF(updated_at, ''), NULLIF(created_at, ''), ?) WHERE updated_at IS NULL OR updated_at = ''`, [nowUtc]);
    await dbRun(db, `UPDATE ${tbl} SET row_version = 1 WHERE row_version IS NULL OR row_version < 1`);

    // Trigger otomatis: setiap UPDATE menaikkan row_version + 1 dan memperbarui updated_at UTC
    await dbRun(
      db,
      `CREATE TRIGGER IF NOT EXISTS trg_${tbl}_ver_upd
       AFTER UPDATE ON ${tbl}
       FOR EACH ROW
       WHEN NEW.row_version = OLD.row_version
       BEGIN
         UPDATE ${tbl}
         SET row_version = COALESCE(OLD.row_version, 1) + 1,
             updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
         WHERE rowid = NEW.rowid;
       END;`
    );
  }

  return { storeId, tablesUpdated: FOUNDATION_TABLES.length };
}

async function applyPgFoundation(pool) {
  await pool.query('CREATE TABLE IF NOT EXISTS app_metadata (key TEXT PRIMARY KEY, value TEXT)');
  const metaRes = await pool.query("SELECT value FROM app_metadata WHERE key = 'store_id'");
  let storeId = metaRes.rows[0]?.value ? String(metaRes.rows[0].value).trim() : '';
  if (!storeId) {
    storeId = crypto.randomUUID();
    await pool.query(
      "INSERT INTO app_metadata (key, value) VALUES ('store_id', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value",
      [storeId]
    );
  }

  const nowUtc = utcNowIso();
  for (const tbl of FOUNDATION_TABLES) {
    const check = await pool.query(
      "SELECT to_regclass($1) AS reg",
      [`public.${tbl}`]
    );
    if (!check.rows[0]?.reg) continue;

    await pool.query(`ALTER TABLE ${tbl} ADD COLUMN IF NOT EXISTS uuid TEXT`);
    await pool.query(`ALTER TABLE ${tbl} ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`);
    await pool.query(`ALTER TABLE ${tbl} ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`);
    await pool.query(`ALTER TABLE ${tbl} ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP`);
    await pool.query(`ALTER TABLE ${tbl} ADD COLUMN IF NOT EXISTS store_id TEXT`);
    await pool.query(`ALTER TABLE ${tbl} ADD COLUMN IF NOT EXISTS row_version INTEGER DEFAULT 1`);
    if (tbl === 'transactions' || tbl === 'purchases') {
      await pool.query(`ALTER TABLE ${tbl} ADD COLUMN IF NOT EXISTS tax_name TEXT`);
      await pool.query(`ALTER TABLE ${tbl} ADD COLUMN IF NOT EXISTS tax_rate DOUBLE PRECISION DEFAULT 0`);
      await pool.query(`ALTER TABLE ${tbl} ADD COLUMN IF NOT EXISTS tax_amount INTEGER DEFAULT 0`);
    }
    if (tbl === 'customers' || tbl === 'suppliers') {
      await pool.query(`ALTER TABLE ${tbl} ADD COLUMN IF NOT EXISTS tax_id TEXT`);
    }

    const missing = await pool.query(`SELECT ctid::text AS tid FROM ${tbl} WHERE uuid IS NULL OR uuid = ''`);
    for (const r of missing.rows) {
      await pool.query(`UPDATE ${tbl} SET uuid = $1 WHERE ctid = $2::tid`, [crypto.randomUUID(), r.tid]);
    }
    await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS idx_${tbl}_uuid ON ${tbl}(uuid)`);
    await pool.query(`UPDATE ${tbl} SET store_id = $1 WHERE store_id IS NULL OR store_id = ''`, [storeId]);
    await pool.query(`UPDATE ${tbl} SET updated_at = COALESCE(updated_at, created_at, $1::timestamp) WHERE updated_at IS NULL`, [nowUtc]);
    await pool.query(`UPDATE ${tbl} SET row_version = 1 WHERE row_version IS NULL OR row_version < 1`);
  }

  return { storeId, tablesUpdated: FOUNDATION_TABLES.length };
}

module.exports = {
  FOUNDATION_TABLES,
  applySqliteFoundation,
  applyPgFoundation,
};
