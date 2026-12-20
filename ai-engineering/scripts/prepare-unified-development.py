"""New disposable runtime for the EXISTING FS app; no actual-store DB access."""
import argparse,json,secrets,shutil,sqlite3
from pathlib import Path
from tokorina_ai.market_intelligence.phase5_development import prepare
from tokorina_ai.market_intelligence.fs_development import write_new_json

def main():
    p=argparse.ArgumentParser();p.add_argument('--runtime',required=True);p.add_argument('--development-data',action='store_true');args=p.parse_args()
    if not args.development_data:raise ValueError('EXPLICIT_DEVELOPMENT_DATA_REQUIRED')
    repo=Path(__file__).resolve().parents[2];runtime=Path(args.runtime).resolve()
    if runtime.exists():raise ValueError('NEW_RUNTIME_REQUIRED')
    prepare(repo,runtime)
    shutil.copyfile(runtime/'fs-data/rina-development.sqlite3',runtime/'operational.sqlite3')
    credentials={}
    with sqlite3.connect(runtime/'operational.sqlite3') as db:
        db.execute('DELETE FROM users')  # Only the newly created disposable copy.
        for role in ['admin','owner','kasir','pencatat']:
            pin=secrets.token_urlsafe(12);credentials[role]=pin
            # Existing FS schema represents the owner with the administrator role.
            dbrole='admin' if role=='owner' else role
            db.execute('INSERT INTO users(id,name,username,pin,role,status) VALUES(?,?,?,?,?,?)',('unified-'+role,'DEVELOPMENT '+role.title(),role,pin,dbrole,'active'))
    write_new_json(runtime/'application-credentials.json',credentials)
    write_new_json(runtime/'unified-development.json',{'kind':'rinainsight-unified-disposable','actual_store_data':False,'production_mount':False})
    print(json.dumps({'prepared':True,'actual_store_data':False,'messages_sent':0,'application_login':'original Toko Rina login','scheduler_enabled':False}))
if __name__=='__main__':main()
