const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./database/pos_tokorina2.sqlite');

db.all("SELECT name FROM sqlite_master WHERE type='table'", [], (err, tables) => {
  if (err) return console.error(err);
  console.log('Tables in pos_tokorina2.sqlite:');
  let remaining = tables.length;
  tables.forEach(t => {
    db.get('SELECT COUNT(*) as cnt FROM ' + t.name, [], (err, r) => {
      if (!err) console.log(`  ${t.name}: ${r.cnt} rows`);
      remaining--;
      if (remaining === 0) db.close();
    });
  });
});
