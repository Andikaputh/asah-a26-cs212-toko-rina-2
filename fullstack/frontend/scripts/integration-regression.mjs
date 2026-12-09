// Pre-integration gate. Actual repository code + SQLite :memory:, never a store DB.
// Report serializers use an in-memory download sink; no browser/PDF/printer claim.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {ReportExporter} from '../src/services/reportExporter.js';
const frontend=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),root=path.resolve(frontend,'../..');
let sqlite;
for(const candidate of [path.join(root,'fullstack/backend/package.json'),path.resolve(root,'../Capstone-Project-ASAH-Toko-Rina/fullstack/backend/package.json')]){
 try{sqlite=createRequire(candidate)('sqlite3');break;}catch{}
}
if(!sqlite)throw new Error('Existing SQLite dependency unavailable; do not claim repository tests passed.');
const db=new sqlite.Database(':memory:');
const exec=sql=>new Promise((resolve,reject)=>db.exec(sql,e=>e?reject(e):resolve()));
const get=(sql,args=[])=>new Promise((resolve,reject)=>db.get(sql,args,(e,r)=>e?reject(e):resolve(r)));
await exec(`CREATE TABLE items(id TEXT,barcode TEXT,name TEXT,base_uom TEXT,stock REAL,updated_at TEXT);
CREATE TABLE customers(id TEXT,name TEXT,current_debt REAL DEFAULT 0);
CREATE TABLE transactions(id TEXT,invoice_no TEXT,cashier_id TEXT,cashier_name TEXT,salesman_name TEXT,customer_id TEXT,payment_method TEXT,subtotal REAL,discount_percent REAL,discount_amount REAL,grand_total REAL,cash_given REAL,change_amount REAL,status TEXT,paid_amount REAL,sisa_piutang REAL,due_date TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE transaction_items(transaction_id TEXT,item_id TEXT,item_name TEXT,uom TEXT,qty REAL,price REAL,subtotal REAL,buy_price_at_sale REAL);
INSERT INTO items VALUES('QA-BASE','QA-BASE','Integration fixture','PCS',100,NULL);
INSERT INTO items VALUES('QA-UOM','QA-UOM','Conversion fixture','SAK',145,NULL);
INSERT INTO customers VALUES('QA-CUSTOMER','QA customer',0);`);
const context={module:{exports:{}},require:name=>{if(name==='../database/dbConnection')return db;throw Error('Unexpected repository dependency');},console};
vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(root,'fullstack/backend/repositories/transactionRepository.js'),'utf8'),context);
const repo=context.module.exports,checks=[];
for(const [i,method]of ['CASH','BCA','QRIS','TEMPO'].entries()){
 const before=(await get("SELECT stock FROM items WHERE id='QA-BASE'")).stock;
 await repo.createTransaction({id:'QA-INTEGRATION-'+i,invoice_no:'QA-INTEGRATION-'+i,cashier_id:'QA-CASHIER',customer_id:'QA-CUSTOMER',payment_method:method,subtotal:8500,grand_total:8500,cash_given:method==='TEMPO'?500:method==='CASH'?10000:8500,paid_amount:method==='TEMPO'?500:8500,change_amount:method==='CASH'?1500:0,sisa_piutang:method==='TEMPO'?8000:0,items:[{item_id:'QA-BASE',item_name:'Integration fixture',uom:'PCS',qty:1,price:8500,subtotal:8500}]});
 const tx=await get('SELECT * FROM transactions WHERE id=?',['QA-INTEGRATION-'+i]),after=(await get("SELECT stock FROM items WHERE id='QA-BASE'")).stock;
 checks.push({name:'base-unit-'+method,pass:after===before-1&&tx.grand_total===8500&&tx.paid_amount===(method==='TEMPO'?500:8500)&&tx.sisa_piutang===(method==='TEMPO'?8000:0),stockBefore:before,stockAfter:after});
}
checks.push({name:'tempo-customer-receivable',pass:(await get("SELECT current_debt FROM customers WHERE id='QA-CUSTOMER'")).current_debt===8000});
await repo.createTransaction({id:'QA-UOM-TX',invoice_no:'QA-UOM-TX',payment_method:'CASH',grand_total:1250000,items:[{item_id:'QA-UOM',item_name:'Conversion fixture',uom:'DUS',qty:1,conversion_rate:20,price:1250000,subtotal:1250000}]});
const stock=(await get("SELECT stock FROM items WHERE id='QA-UOM'")).stock;
checks.push({name:'alternate-UOM-stock',pass:stock===125,before:145,expectedAfter:125,actualAfter:stock,classification:'Critical baseline data-integrity gate; no business-rule fix in UI integration.'});
await new Promise((resolve,reject)=>db.close(e=>e?reject(e):resolve()));
globalThis.window={appState:{storeProfile:{nama:'QA Integration',alamat:'QA fixture',telp:''}}};globalThis.localStorage={getItem:()=>null};
const report={title:'QA report',periode:'Synthetic integration fixture',columns:[{label:'Barang'},{label:'Total',align:'right'}],rows:[{cells:['QA "quoted"; item',8500]}]},downloads=[];
const sink=ReportExporter.saveOrDownloadFile;
ReportExporter.saveOrDownloadFile=(content,name,mime)=>downloads.push({content,name,mime});
try{
 ReportExporter.exportToCsv(report);ReportExporter.exportToExcel(report);
 const html=ReportExporter.buildIposHtmlDocument(report);
 checks.push({name:'report-html-serialization',pass:html.includes('QA report')&&html.includes('8500')});
 checks.push({name:'report-csv-serialization',pass:downloads[0].name.endsWith('.csv')&&downloads[0].content.startsWith('\uFEFF')&&downloads[0].content.includes('"QA ""quoted""; item"')});
 checks.push({name:'report-excel-serialization',pass:downloads[1].name.endsWith('.xls')&&downloads[1].content.includes('8500'),actualFormat:'.xls (HTML), not XLSX'});
}finally{ReportExporter.saveOrDownloadFile=sink;}
const result={scope:'Repository/SQLite in-memory and report serialization only; not UI payment, real export download, PDF or thermal printer certification.',checks,mergeGatePassed:checks.every(c=>c.pass)};
const out=path.join(root,'docs/ui-redesign-v2/implementation/evidence/integration');fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'critical-regression.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify(result,null,2));if(!result.mergeGatePassed)process.exitCode=1;
