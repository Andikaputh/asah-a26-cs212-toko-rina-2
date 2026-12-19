/**
 * seedCapstoneCatalog.js
 * Idempotent additive seeder: menambahkan 22 item sembako & kelontong Multi-UOM realistis
 * ke SQLite Offline DAN PostgreSQL Online (Supabase) agar DS + AI + FS sinkron penuh.
 * Tidak menghapus/menimpa item atau transaksi yang sudah ada.
 */

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const sqlite3 = require('sqlite3').verbose();
const { Pool } = require('pg');
const { applyPgFoundation } = require('./schemaFoundation');

const envPath = fs.existsSync(path.resolve(__dirname, '../../.env'))
  ? path.resolve(__dirname, '../../.env')
  : path.resolve(__dirname, '../../../.env');
require('dotenv').config({ path: envPath });

const CAPSTONE_CATALOG = [
  {
    barcode: '899100110001',
    name: 'Teh Celup Sariwangi Isi 25',
    category: 'Minuman',
    base_uom: 'PCS',
    stock: 240,
    min_stock: 24,
    uoms: [
      { uom_code: 'DUS', conversion_rate: 48, buy_price: 264000, price: 295000 },
      { uom_code: 'BOX', conversion_rate: 25, buy_price: 137500, price: 155000 },
      { uom_code: 'PCS', conversion_rate: 1, buy_price: 5500, price: 6500 },
    ],
  },
  {
    barcode: '899100110002',
    name: 'So Klin Lantai Pembersih 780ml',
    category: 'Kebutuhan Harian',
    base_uom: 'POUCH',
    stock: 60,
    min_stock: 12,
    uoms: [
      { uom_code: 'DUS', conversion_rate: 12, buy_price: 132000, price: 148000 },
      { uom_code: 'POUCH', conversion_rate: 1, buy_price: 11000, price: 13000 },
    ],
  },
  {
    barcode: '899100110003',
    name: 'Coca Cola Botol 390ml',
    category: 'Minuman',
    base_uom: 'BOTOL',
    stock: 120,
    min_stock: 24,
    uoms: [
      { uom_code: 'KARTON', conversion_rate: 24, buy_price: 96000, price: 112000 },
      { uom_code: 'BOTOL', conversion_rate: 1, buy_price: 4000, price: 5000 },
    ],
  },
  {
    barcode: '899100110004',
    name: 'Kopi Kapal Api Special 165gr',
    category: 'Minuman',
    base_uom: 'PCS',
    stock: 180,
    min_stock: 20,
    uoms: [
      { uom_code: 'DUS', conversion_rate: 60, buy_price: 720000, price: 790000 },
      { uom_code: 'RENCENG', conversion_rate: 10, buy_price: 120000, price: 135000 },
      { uom_code: 'PCS', conversion_rate: 1, buy_price: 12000, price: 14000 },
    ],
  },
  {
    barcode: '899100110005',
    name: 'Kopi Good Day Mocca Sachet',
    category: 'Minuman',
    base_uom: 'PCS',
    stock: 300,
    min_stock: 30,
    uoms: [
      { uom_code: 'DUS', conversion_rate: 120, buy_price: 156000, price: 180000 },
      { uom_code: 'RENCENG', conversion_rate: 10, buy_price: 13000, price: 15500 },
      { uom_code: 'PCS', conversion_rate: 1, buy_price: 1300, price: 2000 },
    ],
  },
  {
    barcode: '899100110006',
    name: 'Minyak Goreng Bimoli 2 Liter',
    category: 'Sembako',
    base_uom: 'POUCH',
    stock: 72,
    min_stock: 12,
    uoms: [
      { uom_code: 'DUS', conversion_rate: 6, buy_price: 192000, price: 204000 },
      { uom_code: 'POUCH', conversion_rate: 1, buy_price: 32000, price: 35000 },
    ],
  },
  {
    barcode: '899100110007',
    name: 'Beras Ramos Setra 5 Kg',
    category: 'Sembako',
    base_uom: 'KG',
    stock: 150,
    min_stock: 25,
    uoms: [
      { uom_code: 'KARUNG', conversion_rate: 25, buy_price: 337500, price: 362500 },
      { uom_code: 'PACK', conversion_rate: 5, buy_price: 67500, price: 74000 },
      { uom_code: 'KG', conversion_rate: 1, buy_price: 13500, price: 15500 },
    ],
  },
  {
    barcode: '899100110008',
    name: 'Gula Pasir Gulaku 1 Kg',
    category: 'Sembako',
    base_uom: 'KG',
    stock: 96,
    min_stock: 15,
    uoms: [
      { uom_code: 'DUS', conversion_rate: 24, buy_price: 372000, price: 408000 },
      { uom_code: 'KG', conversion_rate: 1, buy_price: 15500, price: 17500 },
    ],
  },
  {
    barcode: '899100110009',
    name: 'Indomie Goreng Original',
    category: 'Sembako',
    base_uom: 'PCS',
    stock: 320,
    min_stock: 40,
    uoms: [
      { uom_code: 'DUS', conversion_rate: 40, buy_price: 112000, price: 124000 },
      { uom_code: 'PACK', conversion_rate: 5, buy_price: 14000, price: 16000 },
      { uom_code: 'PCS', conversion_rate: 1, buy_price: 2800, price: 3500 },
    ],
  },
  {
    barcode: '899100110010',
    name: 'Indomie Soto Mie',
    category: 'Sembako',
    base_uom: 'PCS',
    stock: 200,
    min_stock: 40,
    uoms: [
      { uom_code: 'DUS', conversion_rate: 40, buy_price: 108000, price: 120000 },
      { uom_code: 'PACK', conversion_rate: 5, buy_price: 13500, price: 15500 },
      { uom_code: 'PCS', conversion_rate: 1, buy_price: 2700, price: 3300 },
    ],
  },
  {
    barcode: '899100110011',
    name: 'Telur Ayam Ras Segar',
    category: 'Sembako',
    base_uom: 'KG',
    stock: 45,
    min_stock: 10,
    uoms: [
      { uom_code: 'PETI', conversion_rate: 15, buy_price: 390000, price: 427500 },
      { uom_code: 'KG', conversion_rate: 1, buy_price: 26000, price: 29000 },
    ],
  },
  {
    barcode: '899100110012',
    name: 'Kecap Manis Bango 520ml',
    category: 'Sembako',
    base_uom: 'POUCH',
    stock: 48,
    min_stock: 8,
    uoms: [
      { uom_code: 'DUS', conversion_rate: 12, buy_price: 240000, price: 264000 },
      { uom_code: 'POUCH', conversion_rate: 1, buy_price: 20000, price: 23000 },
    ],
  },
  {
    barcode: '899100110013',
    name: 'Aqua Air Mineral 600ml',
    category: 'Minuman',
    base_uom: 'BOTOL',
    stock: 144,
    min_stock: 24,
    uoms: [
      { uom_code: 'DUS', conversion_rate: 24, buy_price: 42000, price: 52000 },
      { uom_code: 'BOTOL', conversion_rate: 1, buy_price: 1750, price: 3000 },
    ],
  },
  {
    barcode: '899100110014',
    name: 'Teh Pucuk Harum 350ml',
    category: 'Minuman',
    base_uom: 'BOTOL',
    stock: 96,
    min_stock: 24,
    uoms: [
      { uom_code: 'DUS', conversion_rate: 24, buy_price: 62400, price: 74000 },
      { uom_code: 'BOTOL', conversion_rate: 1, buy_price: 2600, price: 3500 },
    ],
  },
  {
    barcode: '899100110015',
    name: 'Rinso Anti Noda Deterjen 770gr',
    category: 'Kebutuhan Harian',
    base_uom: 'POUCH',
    stock: 36,
    min_stock: 6,
    uoms: [
      { uom_code: 'DUS', conversion_rate: 12, buy_price: 216000, price: 240000 },
      { uom_code: 'POUCH', conversion_rate: 1, buy_price: 18000, price: 21000 },
    ],
  },
  {
    barcode: '899100110016',
    name: 'Sabun Mandi Lifebuoy Total 10',
    category: 'Kebutuhan Harian',
    base_uom: 'PCS',
    stock: 144,
    min_stock: 12,
    uoms: [
      { uom_code: 'DUS', conversion_rate: 72, buy_price: 252000, price: 288000 },
      { uom_code: 'PACK', conversion_rate: 4, buy_price: 14000, price: 16500 },
      { uom_code: 'PCS', conversion_rate: 1, buy_price: 3500, price: 4500 },
    ],
  },
  {
    barcode: '899100110017',
    name: 'Susu Kental Manis Frisian Flag',
    category: 'Sembako',
    base_uom: 'PCS',
    stock: 120,
    min_stock: 18,
    uoms: [
      { uom_code: 'DUS', conversion_rate: 48, buy_price: 336000, price: 372000 },
      { uom_code: 'RENCENG', conversion_rate: 6, buy_price: 42000, price: 48000 },
      { uom_code: 'PCS', conversion_rate: 1, buy_price: 7000, price: 8500 },
    ],
  },
  {
    barcode: '899100110018',
    name: 'Tepung Terigu Segitiga Biru 1 Kg',
    category: 'Sembako',
    base_uom: 'KG',
    stock: 60,
    min_stock: 12,
    uoms: [
      { uom_code: 'DUS', conversion_rate: 12, buy_price: 138000, price: 156000 },
      { uom_code: 'KG', conversion_rate: 1, buy_price: 11500, price: 13500 },
    ],
  },
  {
    barcode: '899100110019',
    name: 'Garam Cap Kapal 250gr',
    category: 'Sembako',
    base_uom: 'PCS',
    stock: 160,
    min_stock: 20,
    uoms: [
      { uom_code: 'BAL', conversion_rate: 40, buy_price: 80000, price: 96000 },
      { uom_code: 'PACK', conversion_rate: 10, buy_price: 20000, price: 25000 },
      { uom_code: 'PCS', conversion_rate: 1, buy_price: 2000, price: 3000 },
    ],
  },
  {
    barcode: '899100110020',
    name: 'Saus Sambal ABC 335ml',
    category: 'Sembako',
    base_uom: 'BOTOL',
    stock: 48,
    min_stock: 8,
    uoms: [
      { uom_code: 'DUS', conversion_rate: 24, buy_price: 336000, price: 372000 },
      { uom_code: 'BOTOL', conversion_rate: 1, buy_price: 14000, price: 16500 },
    ],
  },
  {
    barcode: '899100110021',
    name: 'Wafer Tango Coklat 110gr',
    category: 'Snack Cepat Laku',
    base_uom: 'PCS',
    stock: 120,
    min_stock: 15,
    uoms: [
      { uom_code: 'DUS', conversion_rate: 40, buy_price: 220000, price: 256000 },
      { uom_code: 'PACK', conversion_rate: 10, buy_price: 55000, price: 65000 },
      { uom_code: 'PCS', conversion_rate: 1, buy_price: 5500, price: 7000 },
    ],
  },
  {
    barcode: '899100110022',
    name: 'Sunlight Pencuci Piring 650ml',
    category: 'Kebutuhan Harian',
    base_uom: 'POUCH',
    stock: 48,
    min_stock: 8,
    uoms: [
      { uom_code: 'DUS', conversion_rate: 12, buy_price: 144000, price: 162000 },
      { uom_code: 'POUCH', conversion_rate: 1, buy_price: 12000, price: 14500 },
    ],
  },
];

async function seedSqlite() {
  const dbPath = path.resolve(__dirname, 'pos_tokorina2.sqlite');
  const db = new sqlite3.Database(dbPath);
  const dbGet = (sql, p = []) => new Promise((res, rej) => db.get(sql, p, (e, r) => (e ? rej(e) : res(r))));
  const dbRun = (sql, p = []) => new Promise((res, rej) => db.run(sql, p, function (e) { if (e) rej(e); else res(this); }));

  const meta = await dbGet("SELECT value FROM app_metadata WHERE key = 'store_id'");
  const storeId = meta?.value || 'default-store';
  const nowIso = new Date().toISOString();
  let inserted = 0;
  let skipped = 0;

  for (const prod of CAPSTONE_CATALOG) {
    const exists = await dbGet('SELECT id FROM items WHERE barcode = ? OR LOWER(name) = LOWER(?)', [prod.barcode, prod.name]);
    if (exists) {
      skipped++;
      continue;
    }

    const baseUomObj = prod.uoms.find((u) => u.uom_code === prod.base_uom) || prod.uoms[prod.uoms.length - 1];
    const itemId = `ITEM-CAP-${prod.barcode.slice(-4)}`;
    const itemUuid = crypto.randomUUID();

    await dbRun(
      `INSERT INTO items (id, barcode, name, category, base_uom, stock, buy_price, sell_price, min_stock, max_stock, initial_stock, warehouse_id, uuid, store_id, created_at, updated_at, row_version)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 500, ?, 'GD-01', ?, ?, ?, ?, 1)`,
      [
        itemId,
        prod.barcode,
        prod.name,
        prod.category,
        prod.base_uom,
        prod.stock,
        baseUomObj.buy_price,
        baseUomObj.price,
        prod.min_stock,
        prod.stock,
        itemUuid,
        storeId,
        nowIso,
        nowIso,
      ]
    );

    for (const u of prod.uoms) {
      const uBarcode = u.uom_code === prod.base_uom ? prod.barcode : `${prod.barcode}-${u.uom_code}`;
      await dbRun(
        `INSERT INTO item_uoms (item_id, uom_code, conversion_rate, price, barcode, buy_price, uuid, store_id, created_at, updated_at, row_version)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [itemId, u.uom_code, u.conversion_rate, u.price, uBarcode, u.buy_price, crypto.randomUUID(), storeId, nowIso, nowIso]
      );
    }
    inserted++;
  }

  const totalItems = (await dbGet('SELECT COUNT(*) c FROM items')).c;
  const totalUoms = (await dbGet('SELECT COUNT(*) c FROM item_uoms')).c;
  db.close();
  return { engine: 'sqlite', inserted, skipped, totalItems, totalUoms };
}

async function seedPostgres() {
  let pgUrl = process.env.DATABASE_URL || '';
  const modeCfgPath = path.resolve(__dirname, 'db_mode_config.json');
  if (fs.existsSync(modeCfgPath)) {
    try {
      const cfg = JSON.parse(fs.readFileSync(modeCfgPath, 'utf8'));
      if (cfg.postgresUrl) pgUrl = cfg.postgresUrl;
    } catch (_) {}
  }
  if (!pgUrl) return { engine: 'postgresql', skippedAll: true, reason: 'No postgresUrl configured' };

  const pool = new Pool({
    connectionString: pgUrl,
    ssl: pgUrl.includes('supabase.com') || pgUrl.includes('sslmode=require') ? { rejectUnauthorized: false } : false,
  });

  await applyPgFoundation(pool);

  const metaRes = await pool.query("SELECT value FROM app_metadata WHERE key = 'store_id'");
  const storeId = metaRes.rows[0]?.value || 'default-store';
  const nowIso = new Date().toISOString();
  let inserted = 0;
  let skipped = 0;

  for (const prod of CAPSTONE_CATALOG) {
    const exists = await pool.query('SELECT id FROM items WHERE barcode = $1 OR LOWER(name) = LOWER($2)', [prod.barcode, prod.name]);
    if (exists.rows.length > 0) {
      skipped++;
      continue;
    }

    const baseUomObj = prod.uoms.find((u) => u.uom_code === prod.base_uom) || prod.uoms[prod.uoms.length - 1];
    const itemId = `ITEM-CAP-${prod.barcode.slice(-4)}`;
    const itemUuid = crypto.randomUUID();

    await pool.query(
      `INSERT INTO items (id, barcode, name, category, base_uom, stock, buy_price, sell_price, min_stock, max_stock, initial_stock, warehouse_id, uuid, store_id, created_at, updated_at, row_version)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 500, $10, 'GD-01', $11, $12, $13, $14, 1)`,
      [
        itemId,
        prod.barcode,
        prod.name,
        prod.category,
        prod.base_uom,
        prod.stock,
        baseUomObj.buy_price,
        baseUomObj.price,
        prod.min_stock,
        prod.stock,
        itemUuid,
        storeId,
        nowIso,
        nowIso,
      ]
    );

    for (const u of prod.uoms) {
      const uBarcode = u.uom_code === prod.base_uom ? prod.barcode : `${prod.barcode}-${u.uom_code}`;
      await pool.query(
        `INSERT INTO item_uoms (item_id, uom_code, conversion_rate, price, barcode, buy_price, uuid, store_id, created_at, updated_at, row_version)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 1)`,
        [itemId, u.uom_code, u.conversion_rate, u.price, uBarcode, u.buy_price, crypto.randomUUID(), storeId, nowIso, nowIso]
      );
    }
    inserted++;
  }

  const totalItems = Number((await pool.query('SELECT COUNT(*)::int c FROM items')).rows[0].c);
  const totalUoms = Number((await pool.query('SELECT COUNT(*)::int c FROM item_uoms')).rows[0].c);
  await pool.end();
  return { engine: 'postgresql', inserted, skipped, totalItems, totalUoms };
}

(async () => {
  const sqliteRes = await seedSqlite();
  console.log('[SEED SQLITE]', JSON.stringify(sqliteRes));
  const pgRes = await seedPostgres();
  console.log('[SEED POSTGRES]', JSON.stringify(pgRes));
})();
