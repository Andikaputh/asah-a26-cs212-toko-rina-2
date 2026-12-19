/**
 * dbExportImport.js
 * Ekspor & Impor JSON Snapshot (lintas SQLite <-> PostgreSQL) serta Ekspor PostgreSQL SQL Dump (.sql).
 */

const { TABLES_IN_ORDER } = require('./pgSchema');

const SERIAL_TABLES = ['item_uoms', 'transaction_items', 'return_items'];

function dbAllAsync(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
}

function dbRunAsync(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
}

async function exportJsonSnapshot(db, metaInfo = {}) {
  const tables = {};
  const tableCounts = {};

  for (const table of TABLES_IN_ORDER) {
    try {
      const rows = await dbAllAsync(db, `SELECT * FROM ${table}`);
      tables[table] = rows;
      tableCounts[table] = rows.length;
    } catch (_) {
      tables[table] = [];
      tableCounts[table] = 0;
    }
  }

  return {
    app: 'TokoRina2POS',
    schemaVersion: 1,
    dbEngine: metaInfo.engine || (db.isPostgres ? 'postgresql' : 'sqlite'),
    mode: metaInfo.mode || (db.isPostgres ? 'ONLINE' : 'OFFLINE'),
    exportedAt: new Date().toISOString(),
    tableCounts,
    tables,
  };
}

async function importJsonSnapshot(db, snapshot) {
  if (!snapshot || typeof snapshot !== 'object' || snapshot.app !== 'TokoRina2POS' || !snapshot.tables || typeof snapshot.tables !== 'object') {
    throw new Error('Format file JSON Snapshot tidak valid untuk Toko Rina 2 POS.');
  }

  const isPg = typeof db.getModeStatus === 'function'
    ? db.getModeStatus().engine === 'postgresql'
    : !!db.isPostgres;

  // Kosongkan tabel dalam urutan terbalik untuk menghormati Foreign Key
  const reverseTables = [...TABLES_IN_ORDER].reverse();
  for (const table of reverseTables) {
    try {
      await dbRunAsync(db, `DELETE FROM ${table}`);
    } catch (_) {}
  }

  const restoredCounts = {};

  for (const table of TABLES_IN_ORDER) {
    const rows = Array.isArray(snapshot.tables[table]) ? snapshot.tables[table] : [];
    restoredCounts[table] = 0;
    if (rows.length === 0) continue;

    for (const row of rows) {
      if (!row || typeof row !== 'object') continue;
      const cols = Object.keys(row);
      if (cols.length === 0) continue;
      const placeholders = cols.map(() => '?').join(', ');
      const values = cols.map((c) => {
        const v = row[c];
        if (v === undefined) return null;
        if (v === '' && (c === 'created_at' || c === 'updated_at' || c === 'payment_date')) return null;
        return v;
      });
      const sql = `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`;
      await dbRunAsync(db, sql, values);
      restoredCounts[table]++;
    }
  }

  // Sinkronkan ulang sequence SERIAL jika target adalah PostgreSQL
  if (isPg) {
    for (const tbl of SERIAL_TABLES) {
      try {
        await dbRunAsync(
          db,
          `SELECT setval(pg_get_serial_sequence('${tbl}', 'id'), COALESCE((SELECT MAX(id) FROM ${tbl}), 1), (SELECT COUNT(*) > 0 FROM ${tbl}))`
        );
      } catch (_) {}
    }
  }

  return restoredCounts;
}

function escapeSqlValue(val) {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number') {
    return Number.isFinite(val) ? String(val) : 'NULL';
  }
  if (typeof val === 'boolean') {
    return val ? '1' : '0';
  }
  if (val instanceof Date) {
    return `'${val.toISOString().replace(/'/g, "''")}'`;
  }
  const str = String(val).replace(/'/g, "''");
  return `'${str}'`;
}

async function exportPostgresSqlDump(db) {
  const lines = [
    '-- ============================================================',
    '-- Toko Rina 2 POS (F.OS 26) - PostgreSQL SQL Dump',
    `-- Exported at: ${new Date().toISOString()}`,
    '-- ============================================================',
    '',
    'BEGIN;',
    '',
  ];

  const truncateTargets = [...TABLES_IN_ORDER].reverse().join(', ');
  lines.push(`TRUNCATE TABLE ${truncateTargets} RESTART IDENTITY CASCADE;`);
  lines.push('');

  for (const table of TABLES_IN_ORDER) {
    let rows = [];
    try {
      rows = await dbAllAsync(db, `SELECT * FROM ${table}`);
    } catch (_) {
      rows = [];
    }
    if (rows.length === 0) continue;

    lines.push(`-- Data: ${table} (${rows.length} baris)`);
    for (const row of rows) {
      const cols = Object.keys(row);
      const vals = cols.map((c) => escapeSqlValue(row[c]));
      lines.push(`INSERT INTO ${table} (${cols.join(', ')}) VALUES (${vals.join(', ')});`);
    }
    lines.push('');
  }

  for (const tbl of SERIAL_TABLES) {
    lines.push(
      `SELECT setval(pg_get_serial_sequence('${tbl}', 'id'), COALESCE((SELECT MAX(id) FROM ${tbl}), 1), (SELECT COUNT(*) > 0 FROM ${tbl}));`
    );
  }

  lines.push('');
  lines.push('COMMIT;');
  lines.push('');
  return lines.join('\n');
}

module.exports = {
  exportJsonSnapshot,
  importJsonSnapshot,
  exportPostgresSqlDump,
};
