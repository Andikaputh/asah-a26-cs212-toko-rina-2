"""Seed only this implementation's explicitly disposable backend copy."""
from pathlib import Path
import sqlite3,json,datetime,sys
root=Path(__file__).resolve().parents[3]
db=root/'docs/ui-redesign-v2/implementation/.runtime/backend/database/pos_tokorina2.sqlite'
assert db.is_relative_to(root/'docs/ui-redesign-v2/implementation/.runtime') and db.exists()
c=sqlite3.connect(db)
items=[('QA-SEM','QA-Semen Portland 50 kg','Semen','SAK',148,52000,65000),('QA-BES','QA-Besi beton ulir 10 mm','Besi','BTG',86,62000,78000),('QA-CAT','QA-Cat tembok putih 5 kg','Cat','PAIL',23,132000,165000),('QA-PIP','QA-Pipa PVC 3 inci','Pipa','BTG',8,71000,89000),('QA-PAS','QA-Pasir pasang','Agregat','M3',12,190000,245000),('QA-PAK','QA-Paku beton 5 cm','Perkakas','KG',36,22000,28000),('QA-KER','QA-Keramik 40 x 40','Keramik','DUS',42,54000,68000),('QA-BAT','QA-Bata ringan','Bata','PCS',420,6500,8500)]
for id,n,cat,u,stock,buy,sell in items:
 c.execute('INSERT OR IGNORE INTO items(id,barcode,name,category,base_uom,stock,buy_price,sell_price,min_stock,warehouse_id) VALUES(?,?,?,?,?,?,?,?,?,?)',(id,id,n,cat,u,stock,buy,sell,10,'WH_01'))
if '--uom' in sys.argv:
 c.execute("INSERT INTO item_uoms(item_id,uom_code,conversion_rate,price,barcode,buy_price) SELECT 'QA-SEM','DUS',20,1250000,'QA-SEM-DUS',1040000 WHERE NOT EXISTS(SELECT 1 FROM item_uoms WHERE item_id='QA-SEM' AND uom_code='DUS')")
c.commit()
state={'scope':'Disposable test database only; never imported by production UI','database':str(db),'items':c.execute("select id,stock,buy_price,sell_price from items where id like 'QA-%'").fetchall(),'transactions':c.execute('select count(*),coalesce(sum(grand_total),0) from transactions').fetchone()}
initial=root/'docs/ui-redesign-v2/implementation/evidence/seed-state.json'
if not initial.exists():initial.write_text(json.dumps(state,indent=2),encoding='utf-8')
print('Seeded',len(state['items']),'QA-labelled material fixtures; existing synthetic seed products retained.');c.close()
