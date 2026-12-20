"""Portable stdlib bootstrap/doctor. Never installs system software or prints secrets."""
import argparse,hashlib,importlib.metadata,json,os,re,shutil,socket,sqlite3,subprocess,sys,time
from datetime import datetime,timezone
from pathlib import Path

PORTS=(5000,5199,8104)
DAILY='06:00,12:00,18:00'
KEYS=('NVIDIA_API_KEY','TAVILY_API_KEY','FONNTE_API_TOKEN','FONNTE_TARGET_PHONE','TELEGRAM_BOT_TOKEN','TELEGRAM_CHAT_ID')

def python_path(repo):
    root=repo/'ai-engineering/.venv'
    return root/('Scripts/python.exe' if os.name=='nt' else 'bin/python')

def command_version(command):
    executable=shutil.which(command)
    if not executable:return None
    try:return subprocess.check_output([executable,'--version'],text=True,stderr=subprocess.DEVNULL,timeout=10).strip()
    except Exception:return None

def prerequisites():
    versions={name:command_version(name) for name in ('git','node','npm')}
    failures=[]
    if sys.version_info<(3,11):failures.append('Python minimal 3.11 diperlukan. Pasang Python resmi; setup tidak memasang perangkat lunak sistem.')
    for name,value in versions.items():
        if value is None:failures.append(f'{name} tidak tersedia di PATH. Pasang dari situs resminya lalu buka terminal baru.')
    if versions['node'] and int(re.search(r'\d+',versions['node']).group())<20:failures.append('Node.js minimal 20 diperlukan; versi 24 telah diuji. Jangan mengubah lockfile untuk mengatasi versi Node.')
    return versions,failures

def safe_run(command,repo,stage):
    logs=repo/'ai-engineering/.rinainsight/setup-logs';logs.mkdir(parents=True,exist_ok=True)
    target=logs/(stage+'.log')
    print(f'{stage}: sedang dijalankan; log privat: {target}',flush=True)
    env=os.environ.copy()
    for key in KEYS:env.pop(key,None)
    with target.open('w',encoding='utf-8') as output:
        result=subprocess.run(command,cwd=repo,env=env,stdout=output,stderr=subprocess.STDOUT)
    if result.returncode:
        raise RuntimeError(f'{stage} gagal (exit {result.returncode}). Periksa log privat tersebut. Untuk sqlite3 native, gunakan Node yang didukung atau toolchain resmi yang diperlukan; setup tidak memasang compiler sistem, menonaktifkan TLS, atau mengubah lockfile.')

def setup(repo):
    versions,failures=prerequisites()
    if failures:raise RuntimeError('\n'.join(failures))
    paths=['ai-engineering/requirements-lock.txt','fullstack/backend/package-lock.json','fullstack/frontend/package-lock.json']
    hashes={n:hashlib.sha256((repo/n).read_bytes()).hexdigest() for n in paths}
    interpreter=python_path(repo)
    if not interpreter.exists():safe_run([sys.executable,'-m','venv',str(interpreter.parent.parent)],repo,'python-venv')
    safe_run([str(interpreter),'-m','pip','install','--no-input','--disable-pip-version-check','-r',str(repo/paths[0])],repo,'python-locked')
    safe_run([str(interpreter),'-m','pip','install','--no-input','--disable-pip-version-check','--no-deps','-e',str(repo/'ai-engineering')],repo,'python-package')
    npm=shutil.which('npm')
    for name in ('backend','frontend'):safe_run([npm,'ci','--prefix',str(repo/'fullstack'/name),'--no-audit','--no-fund'],repo,'npm-'+name)
    safe_run([str(interpreter),'-m','pip','check'],repo,'pip-check')
    safe_run([shutil.which('node'),'-e',"const sqlite=require('./fullstack/backend/node_modules/sqlite3');const db=new sqlite.Database(':memory:');db.get('SELECT sqlite_version() version',(e,r)=>{if(e)throw e;console.log(r.version);db.close()});"],repo,'sqlite-native')
    assert all(hashlib.sha256((repo/n).read_bytes()).hexdigest()==h for n,h in hashes.items())
    print(json.dumps({'setup':'siap','lockfiles_unchanged':True,'system_software_installed':False,'next':'Jalankan -Action doctor, lalu -Action record.'},ensure_ascii=False))

def configuration(repo):
    values={}
    path=repo/'ai-engineering/.env'
    if path.is_file():
        for line in path.read_text(encoding='utf-8-sig').splitlines():
            if '=' in line and not line.lstrip().startswith('#'):
                key,value=line.split('=',1);values[key.strip()]=value.strip().strip('\"\'')
    values.update(os.environ)
    return values

def fresh(path,field='valid_until'):
    try:
        raw=json.loads(path.read_text(encoding='utf-8'));now=datetime.now(timezone.utc)
        end=datetime.fromisoformat(raw[field]);start=datetime.fromisoformat(raw.get('valid_from',raw.get('approved_at',raw.get('snapshot_timestamp'))))
        return bool(start<=now<=end)
    except Exception:return False

def worker_state(runtime):
    database=runtime/'advisory.sqlite3'
    if not database.is_file():return {'active':False,'reason':'Belum ada penyimpanan scheduler; recording akan menyiapkannya.'}
    try:
        with sqlite3.connect(database.as_uri()+'?mode=ro',uri=True) as db:
            lease=db.execute("SELECT expires FROM leases WHERE name='rinainsight-worker'").fetchone()
            config=db.execute('SELECT enabled FROM scheduler_configuration WHERE id=1').fetchone()
            return {'active':bool(lease and config and config[0] and lease[0]>time.time()),'persistent_database':str(database)}
    except sqlite3.Error:return {'active':False,'reason':'Penyimpanan belum memiliki konfigurasi scheduler.'}

def doctor(repo,runtime,profile):
    versions,failures=prerequisites();values=configuration(repo)
    interpreter=python_path(repo)
    dependency={'venv_exists':interpreter.is_file(),'locked_python_ready':False,'backend_ready':False,'frontend_ready':False,'sqlite_native':False}
    if interpreter.is_file():
        probe="import importlib.metadata,json;from pathlib import Path;bad=[]\nfor l in Path('ai-engineering/requirements-lock.txt').read_text().splitlines():\n if '==' not in l:continue\n n,v=l.split('==');\n try:a=importlib.metadata.version(n)\n except importlib.metadata.PackageNotFoundError:a=None\n if a!=v:bad.append(n)\nprint(json.dumps({'missing_or_different':bad}))"
        try:dependency['locked_python_ready']=not json.loads(subprocess.check_output([str(interpreter),'-c',probe],cwd=repo,text=True,stderr=subprocess.DEVNULL,timeout=15))['missing_or_different']
        except Exception:pass
    for side,package in [('backend','express'),('frontend','vite')]:
        dependency[side+'_ready']=(repo/f'fullstack/{side}/node_modules'/package/'package.json').is_file()
    if dependency['backend_ready'] and versions['node']:
        result=subprocess.run([shutil.which('node'),'-e',"const s=require('./fullstack/backend/node_modules/sqlite3');const d=new s.Database(':memory:');d.close();"],cwd=repo,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        dependency['sqlite_native']=result.returncode==0
    if not all(dependency.values()):failures.append('Dependensi proyek belum siap atau berbeda dari lock. Jalankan -Action setup; jangan menyalin node_modules atau venv dari laptop lain.')
    ports={}
    for port in PORTS:
        with socket.socket() as connection:
            try:connection.bind(('127.0.0.1',port));ports[str(port)]='tersedia'
            except OSError:ports[str(port)]='terpakai'
    if 'terpakai' in ports.values():failures.append('Port aplikasi terpakai. Jika aplikasi ini sedang berjalan, itu normal. Sebelum start baru, hentikan instance milik Anda; jangan mematikan proses orang lain.')
    runtime_status={'exists':(runtime/'runtime.json').is_file(),'snapshot_fresh':False,'pricing_policy_fresh':False,'notification_policy_fresh':False}
    current=runtime/('current-snapshot.json' if (runtime/'current-snapshot.json').is_file() else 'snapshot.json')
    try:
        snapshot=json.loads(current.read_text());stamp=datetime.fromisoformat(snapshot['snapshot_timestamp']);age=(datetime.now(timezone.utc)-stamp).total_seconds();runtime_status['snapshot_fresh']=0<=age<=86400
    except Exception:pass
    runtime_status['pricing_policy_fresh']=fresh(runtime/'fs-data/pricing-policy.json')
    runtime_status['notification_policy_fresh']=fresh(runtime/('scheduled-live-policy.json' if profile=='scheduled-live' else 'scheduled-research-policy.json' if profile=='scheduled-research' else 'scheduled-demo-policy.json'))
    if runtime_status['exists'] and not(runtime_status['snapshot_fresh'] and runtime_status['pricing_policy_fresh']):failures.append('Snapshot atau kebijakan kedaluwarsa/tidak valid. Siapkan runtime development baru; data toko nyata memerlukan ekspor dan persetujuan asli, bukan penggantian tanggal.')
    if not runtime_status['exists']:failures.append('Runtime belum ada. -Action record menyiapkan runtime disposable baru secara otomatis; gunakan direktori baru untuk demonstrasi baru.')
    presence={key:bool(values.get(key)) for key in KEYS}
    allow={c:bool(values.get(key)) and values.get(target) in [v.strip() for v in values.get(key,'').split(',')] for c,key,target in [('whatsapp','FONNTE_RECIPIENT_ALLOWLIST','FONNTE_TARGET_PHONE'),('telegram','TELEGRAM_RECIPIENT_ALLOWLIST','TELEGRAM_CHAT_ID')]}
    consent=fresh(runtime/'scheduled-live-consent.json')
    try:
        grant=json.loads((runtime/'scheduled-live-consent.json').read_text())
        consent=consent and grant['actual_store_data'] is False and grant['recipient_ownership_confirmed'] is True and grant['schedule']==DAILY and bool(grant['consent_reference'].strip())
        consent=consent and (datetime.fromisoformat(grant['valid_until'])-datetime.fromisoformat(grant['valid_from'])).total_seconds()<=86400
        for channel,key in [('fonnte','FONNTE_TARGET_PHONE'),('telegram','TELEGRAM_CHAT_ID')]:consent=consent and grant['recipients'][channel]==hashlib.sha256(values.get(key,'').encode()).hexdigest()
    except Exception:consent=False
    if profile!='controlled-demo' and not all(presence[k] for k in KEYS[:2]):failures.append('Kunci NVIDIA/Tavily belum tersedia. Isi konfigurasi privat atau variabel proses; doctor tidak menampilkan nilainya.')
    if profile=='scheduled-live' and (not all(presence.values()) or not consent):failures.append('Scheduled-live belum berizin: periksa provider, kepemilikan penerima, allowlist dan consent privat yang masih berlaku. Perbarui consent hanya setelah izin nyata diperoleh.')
    if profile=='scheduled-live' and any(values.get(key) and not allow[channel] for channel,key in [('whatsapp','FONNTE_RECIPIENT_ALLOWLIST'),('telegram','TELEGRAM_RECIPIENT_ALLOWLIST')]):failures.append('Penerima tidak cocok dengan allowlist yang dikonfigurasi. Jangan mengosongkan allowlist untuk melewati pembatasan.')
    result={'ready_to_start':not failures,'versions':versions,'python':sys.version.split()[0],'dependencies':dependency,'ports':ports,'runtime':str(runtime),'runtime_status':runtime_status,'credential_file':str(runtime/'application-credentials.json'),'development_roles':['admin','owner','kasir','pencatat'],'provider_configuration_present':presence,'recipient_allowlist_matches':allow,'recipient_consent_valid':consent,'scheduler':worker_state(runtime),'schedule':DAILY,'timezone':'Asia/Jakarta','selected_development_model':values.get('RINA_NVIDIA_MODEL','nvidia/nemotron-3.5-super-vl-120b-a12b'),'production_approvals':'BLOKIR: data toko asli, autentikasi FS, review inventori, DS dan owner belum disahkan.','failures_id':failures}
    print(json.dumps(result,indent=2,ensure_ascii=False));return 0 if result['ready_to_start'] else 2

def main():
    parser=argparse.ArgumentParser();parser.add_argument('action',choices=['setup','doctor']);parser.add_argument('--repo-root',default=str(Path(__file__).resolve().parents[2]));parser.add_argument('--runtime');parser.add_argument('--profile',default='controlled-demo',choices=['controlled-demo','scheduled-live','scheduled-research']);args=parser.parse_args()
    repo=Path(args.repo_root).resolve();runtime=Path(args.runtime or repo/'ai-engineering/.rinainsight/team-recording').resolve()
    if runtime.is_relative_to(repo/'fullstack/frontend'):raise RuntimeError('Runtime privat tidak boleh berada di direktori frontend.')
    if args.action=='setup':setup(repo)
    else:raise SystemExit(doctor(repo,runtime,args.profile))

if __name__=='__main__':
    try:main()
    except RuntimeError as error:print(str(error),file=sys.stderr);raise SystemExit(2)
