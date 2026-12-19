/**
 * pgAdapter.js
 * Adapter PostgreSQL yang mengimplementasikan API callback SQLite3 (run, get, all, exec, serialize, prepare, close)
 * serta menerjemahkan sintaks SQLite -> PostgreSQL secara otomatis agar seluruh repository/route tetap utuh.
 */

const { Pool, types } = require('pg');
const { initPgSchema } = require('./pgSchema');

// Pastikan hasil agregat BIGINT (COUNT/SUM integer) dan NUMERIC dikembalikan sebagai number JS seperti SQLite
types.setTypeParser(20, (val) => (val === null ? null : parseInt(val, 10)));
types.setTypeParser(1700, (val) => (val === null ? null : parseFloat(val)));

function shouldUseSsl(connectionString) {
  const lower = String(connectionString || '').toLowerCase();
  if (lower.includes('sslmode=disable')) return false;
  if (
    lower.includes('sslmode=require') ||
    lower.includes('supabase') ||
    lower.includes('neon.tech') ||
    lower.includes('render.com') ||
    lower.includes('railway.app')
  ) {
    return true;
  }
  const isLocal = lower.includes('localhost') || lower.includes('127.0.0.1');
  return !isLocal;
}

/**
 * Mengganti placeholder ? (di luar string literal '...') menjadi $1, $2, ...
 */
function replacePlaceholders(sql) {
  let out = '';
  let idx = 1;
  let inSingleQuote = false;
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'") {
      if (inSingleQuote && sql[i + 1] === "'") {
        out += "''";
        i++;
        continue;
      }
      inSingleQuote = !inSingleQuote;
      out += ch;
    } else if (ch === '?' && !inSingleQuote) {
      out += `$${idx++}`;
    } else {
      out += ch;
    }
  }
  return out;
}

/**
 * Menerjemahkan dialek SQL SQLite -> PostgreSQL
 */
function translateSqliteToPg(rawSql) {
  let sql = String(rawSql || '').trim();
  if (!sql) return sql;

  // sqlite_master -> information_schema.tables
  sql = sql.replace(
    /SELECT\s+name\s+FROM\s+sqlite_master\s+WHERE\s+type\s*=\s*'table'(\s+AND\s+name\s+NOT\s+LIKE\s+'sqlite_%')?/gi,
    "SELECT table_name AS name FROM information_schema.tables WHERE table_schema = 'public'"
  );

  // Fungsi JSON & tanggal & null-handling SQLite (harus sebelum replace \bDATETIME\b)
  sql = sql.replace(/\bjson_group_array\s*\(/gi, 'json_agg(');
  sql = sql.replace(/\bjson_object\s*\(/gi, 'json_build_object(');
  sql = sql.replace(/datetime\(\s*'now'\s*,\s*'localtime'\s*\)/gi, 'CURRENT_TIMESTAMP');
  sql = sql.replace(/\bIFNULL\s*\(/gi, 'COALESCE(');
  sql = sql.replace(/strftime\('%Y-%m-%d',\s*([^)]+)\)/gi, "to_char($1::timestamp, 'YYYY-MM-DD')");
  sql = sql.replace(/date\('now',\s*'(-?\d+)\s+days'\)/gi, "(CURRENT_DATE + ($1 || ' days')::interval)::date");

  // Tipe DDL umum SQLite
  sql = sql.replace(/\bINTEGER\s+PRIMARY\s+KEY\s+AUTOINCREMENT\b/gi, 'SERIAL PRIMARY KEY');
  sql = sql.replace(/\bDATETIME\b/gi, 'TIMESTAMP');

  // INSERT OR IGNORE INTO ...
  if (/^\s*INSERT\s+OR\s+IGNORE\s+INTO\b/i.test(sql)) {
    sql = sql.replace(/^\s*INSERT\s+OR\s+IGNORE\s+INTO\b/i, 'INSERT INTO');
    if (!/\bON\s+CONFLICT\b/i.test(sql)) {
      sql = sql.replace(/;?\s*$/, ' ON CONFLICT DO NOTHING');
    }
  }

  // INSERT OR REPLACE INTO table (col1, col2, ...) VALUES (...)
  const replaceMatch = sql.match(/^\s*INSERT\s+OR\s+REPLACE\s+INTO\s+([a-zA-Z0-9_]+)\s*\(([^)]+)\)\s*VALUES\s*([\s\S]+)$/i);
  if (replaceMatch) {
    const tableName = replaceMatch[1];
    const cols = replaceMatch[2].split(',').map((c) => c.trim()).filter(Boolean);
    const conflictCol = cols[0];
    const updateCols = cols.slice(1);
    const rest = replaceMatch[3].replace(/;?\s*$/, '');
    if (updateCols.length > 0) {
      const setClause = updateCols.map((c) => `${c} = EXCLUDED.${c}`).join(', ');
      sql = `INSERT INTO ${tableName} (${cols.join(', ')}) VALUES ${rest} ON CONFLICT (${conflictCol}) DO UPDATE SET ${setClause}`;
    } else {
      sql = `INSERT INTO ${tableName} (${cols.join(', ')}) VALUES ${rest} ON CONFLICT (${conflictCol}) DO NOTHING`;
    }
  }

  sql = replacePlaceholders(sql);
  return sql;
}

function normalizeRow(row) {
  if (!row || typeof row !== 'object') return row;
  if (typeof row.count === 'string' && /^\d+$/.test(row.count)) {
    row.count = Number(row.count);
  }
  // SQLite mengembalikan json_group_array sebagai string JSON; pg mengembalikan array JS
  for (const key of Object.keys(row)) {
    if (key.endsWith('_json') && row[key] !== null && typeof row[key] === 'object') {
      row[key] = JSON.stringify(row[key]);
    }
  }
  return row;
}

function parseArgs(paramsOrCb, maybeCb) {
  if (typeof paramsOrCb === 'function') {
    return { params: [], cb: paramsOrCb };
  }
  if (Array.isArray(paramsOrCb)) {
    return { params: paramsOrCb, cb: typeof maybeCb === 'function' ? maybeCb : null };
  }
  if (paramsOrCb === undefined || paramsOrCb === null) {
    return { params: [], cb: typeof maybeCb === 'function' ? maybeCb : null };
  }
  return { params: [paramsOrCb], cb: typeof maybeCb === 'function' ? maybeCb : null };
}

function createPgAdapter(connectionString) {
  const pool = new Pool({
    connectionString,
    ssl: shouldUseSsl(connectionString) ? { rejectUnauthorized: false } : false,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });

  pool.on('error', (err) => {
    console.error('⚠️ [PostgreSQL Pool] Idle client error:', err.message);
  });

  const adapter = {
    pool,
    isPostgres: true,

    async init() {
      await initPgSchema(pool);
    },

    run(sql, paramsOrCb, maybeCb) {
      const { params, cb } = parseArgs(paramsOrCb, maybeCb);
      const pgSql = translateSqliteToPg(sql);

      pool.query(pgSql, params)
        .then((result) => {
          const ctx = {
            lastID: result.rows && result.rows[0] && result.rows[0].id ? result.rows[0].id : 0,
            changes: result.rowCount || 0,
          };
          if (cb) cb.call(ctx, null);
        })
        .catch((err) => {
          if (cb) cb.call({ lastID: 0, changes: 0 }, err);
        });
      return adapter;
    },

    get(sql, paramsOrCb, maybeCb) {
      const { params, cb } = parseArgs(paramsOrCb, maybeCb);
      const pgSql = translateSqliteToPg(sql);

      pool.query(pgSql, params)
        .then((result) => {
          const row = result.rows && result.rows[0] ? normalizeRow(result.rows[0]) : undefined;
          if (cb) cb(null, row);
        })
        .catch((err) => {
          if (cb) cb(err, undefined);
        });
      return adapter;
    },

    all(sql, paramsOrCb, maybeCb) {
      const { params, cb } = parseArgs(paramsOrCb, maybeCb);
      const pgSql = translateSqliteToPg(sql);

      pool.query(pgSql, params)
        .then((result) => {
          const rows = (result.rows || []).map(normalizeRow);
          if (cb) cb(null, rows);
        })
        .catch((err) => {
          if (cb) cb(err, []);
        });
      return adapter;
    },

    exec(sql, cb) {
      const pgSql = translateSqliteToPg(sql);
      pool.query(pgSql)
        .then(() => {
          if (cb) cb(null);
        })
        .catch((err) => {
          if (cb) cb(err);
        });
      return adapter;
    },

    serialize(fn) {
      if (typeof fn === 'function') fn();
      return adapter;
    },

    prepare(sql) {
      const pending = [];
      return {
        run(...args) {
          let params = args;
          let cb = null;
          if (args.length > 0 && typeof args[args.length - 1] === 'function') {
            cb = args[args.length - 1];
            params = args.slice(0, -1);
          }
          if (params.length === 1 && Array.isArray(params[0])) {
            params = params[0];
          }
          const p = new Promise((resolve) => {
            adapter.run(sql, params, function (err) {
              if (cb) cb.call(this, err);
              resolve();
            });
          });
          pending.push(p);
          return this;
        },
        finalize(cb) {
          Promise.all(pending)
            .then(() => { if (cb) cb(null); })
            .catch((err) => { if (cb) cb(err); });
        },
      };
    },

    close(cb) {
      pool.end()
        .then(() => { if (cb) cb(null); })
        .catch((err) => { if (cb) cb(err); });
    },
  };

  return adapter;
}

async function testPgConnection(connectionString) {
  const url = String(connectionString || '').trim();
  if (!url) {
    throw new Error('PostgreSQL Connection URL tidak boleh kosong.');
  }
  const start = Date.now();
  const pool = new Pool({
    connectionString: url,
    ssl: shouldUseSsl(url) ? { rejectUnauthorized: false } : false,
    max: 1,
    connectionTimeoutMillis: 10000,
  });
  try {
    const res = await pool.query('SELECT version() AS version, current_database() AS database');
    return {
      version: res.rows[0]?.version || 'PostgreSQL',
      database: res.rows[0]?.database || '',
      latencyMs: Date.now() - start,
    };
  } finally {
    await pool.end().catch(() => {});
  }
}

module.exports = {
  createPgAdapter,
  testPgConnection,
  translateSqliteToPg,
  shouldUseSsl,
};
