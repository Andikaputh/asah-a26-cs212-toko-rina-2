'use strict';
// Explicit disposable SQLite adapter only. The production main adapter is unchanged.
const sqlite = require('sqlite3');
const {developmentRuntime} = require('./unifiedDevelopment.cjs');
const {migrate,DEFAULT_WAREHOUSES} = require('../../database/migrations');
const {get,run} = require('../../services/inventoryMutation');
function open(){
 const runtime=developmentRuntime();
 const db=new sqlite.Database(runtime.database);db.file=runtime.database;db.configure('busyTimeout',5000);
 db.ready=(async()=>{await migrate(db);if(!(await get(db,'SELECT COUNT(*) n FROM warehouses')).n)
  for(const row of DEFAULT_WAREHOUSES)await run(db,'INSERT INTO warehouses(id,code,name,address,description,is_default) VALUES(?,?,?,?,?,?)',row);
 })();db.ready.catch(()=>{});
 db.getModeStatus=()=>({mode:'OFFLINE',isPostgres:false,development:true,production:false,fs_review_required:true});
 db.isPostgres=false;
 return db;
}
module.exports={open};
