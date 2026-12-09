"""Read-only state evidence for this task's disposable database; no store DB access."""
from pathlib import Path
import sqlite3,json,sys,datetime
root=Path(__file__).resolve().parents[3]
db=root/'docs/ui-redesign-v2/implementation/.runtime/backend/database/pos_tokorina2.sqlite'
assert db.exists() and db.is_relative_to(root/'docs/ui-redesign-v2/implementation/.runtime')
c=sqlite3.connect('file:'+db.as_posix()+'?mode=ro',uri=True);c.row_factory=sqlite3.Row
tables=[r[0] for r in c.execute("select name from sqlite_master where type='table' and name not like 'sqlite_%'")]
out={'database':str(db),'capturedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'tables':{}}
for name in tables:
 if name in {'users','settings','activity_logs'}:continue
 out['tables'][name]=[dict(r) for r in c.execute('select * from "'+name+'"')]
label=sys.argv[1] if len(sys.argv)>1 else 'review-state'
assert all(c.isalnum() or c in '-_' for c in label)
(root/f'docs/ui-redesign-v2/implementation/evidence/{label}.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({'label':label,'counts':{k:len(v) for k,v in out['tables'].items()},'qaStock':{r['id']:r['stock'] for r in out['tables'].get('items',[]) if r['id'].startswith('QA-')}}))
