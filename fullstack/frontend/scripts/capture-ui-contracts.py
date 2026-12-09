"""Read-only inventory of the frozen frontend. Never regenerates a test baseline implicitly."""
from pathlib import Path
from html.parser import HTMLParser
import json,re,hashlib,subprocess,argparse
from collections import Counter
ROOT=Path(__file__).resolve().parents[3]
FRONT=ROOT/'fullstack/frontend'
OUT=ROOT/'docs/ui-redesign-v2/implementation'
FREEZE='60c2a0d92082d0547caf94e105a19da282563861'
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
class Markup(HTMLParser):
 def __init__(self,file):super().__init__(convert_charrefs=False);self.file=file;self.stack=[];self.nodes=[];self.child={}
 def handle_starttag(self,tag,attrs):
  a=dict(attrs);parent=self.stack[-1] if self.stack else None
  n={'tag':tag,'attrs':a,'file':self.file,'line':self.getpos()[0],'ancestors':[x['attrs']['id'] for x in self.stack if x['attrs'].get('id')],'parentTag':parent['tag'] if parent else None}
  self.nodes.append(n)
  if tag not in {'input','img','br','hr','meta','link','source','area','wbr'}:self.stack.append(n)
 def handle_endtag(self,tag):
  for i in range(len(self.stack)-1,-1,-1):
   if self.stack[i]['tag']==tag:self.stack=self.stack[:i];break
def capture(revision=None):
 nodes=[];sources={};relationships=[]
 def read(p):
  if revision:return subprocess.check_output(['git','show',revision+':'+p.relative_to(ROOT).as_posix()],cwd=ROOT).decode('utf-8')
  return p.read_text(encoding='utf-8')
 def source_hash(p):
  if revision:return hashlib.sha256(read(p).encode('utf-8')).hexdigest()
  return digest(p)
 paths=[FRONT/'index.html',*sorted((FRONT/'src/components/layout').glob('*.js')),*sorted((FRONT/'src/views/tabs').glob('*.js'))]
 for p in paths:
  rel=p.relative_to(ROOT).as_posix();s=read(p);parser=Markup(rel);parser.feed(s);nodes+=parser.nodes;sources[rel]=source_hash(p)
 for p in sorted((FRONT/'src/services').glob('*.js')):
  rel=p.relative_to(ROOT).as_posix();s=read(p);sources[rel]=source_hash(p)
  for i,line in enumerate(s.splitlines(),1):
   if re.search(r'querySelector|closest\(|parentElement|parentNode|children\[|childNodes|addEventListener|innerHTML\s*=|insertAdjacent|outerHTML\s*=',line):relationships.append({'file':rel,'line':i,'expression':line.strip()})
 controls=[n for n in nodes if n['tag'] in {'input','select','textarea','button'}]
 handlers=[{'file':n['file'],'line':n['line'],'id':n['attrs'].get('id'),'ancestors':n['ancestors'],'event':k,'expression':v} for n in nodes for k,v in n['attrs'].items() if k.startswith('on')]
 return {'freeze':'60c2a0d','sources':sources,'nodes':nodes,'controls':controls,'handlers':handlers,'relationshipAssumptions':relationships}
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--verify',action='store_true');ap.add_argument('--verify-freeze',action='store_true');args=ap.parse_args();OUT.mkdir(parents=True,exist_ok=True);snap=capture();base=OUT/'evidence/freeze-extended-contracts.json';base.parent.mkdir(exist_ok=True)
 if args.verify or args.verify_freeze:
  # Local full inventory remains immutable and private. A fresh review clone can compare
  # directly with the pinned historical commit in memory; never capture current markup as baseline.
  from_git=args.verify_freeze or not base.exists();old=capture(FREEZE) if from_git else json.loads(base.read_text(encoding='utf-8'));now={n['attrs']['id']:n for n in snap['nodes'] if n['attrs'].get('id')};errors=[]
  expression=lambda h:(h['file'],h['event'],h['expression'])
  missing=Counter(map(expression,old['handlers']))-Counter(map(expression,snap['handlers']))
  for handler,count in missing.items():errors.append(f'Missing full handler expression ({count}): {handler}')
  for n in old['controls']:
   id=n['attrs'].get('id')
   if not id:continue
   if id not in now:errors.append(f'missing control {id}');continue
   for k in ['type','name','value','readonly','disabled','min','max','step','multiple']:
    if n['attrs'].get(k)!=now[id]['attrs'].get(k):errors.append(f'{id}: {k} changed')
   for k,v in n['attrs'].items():
    if k.startswith('on') and now[id]['attrs'].get(k)!=v:errors.append(f'{id}: full {k} expression changed')
  for rel,h in old['sources'].items():
   actual=hashlib.sha256((ROOT/rel).read_text(encoding='utf-8').encode('utf-8')).hexdigest() if from_git else digest(ROOT/rel)
   if '/services/' in rel and actual!=h:errors.append(f'Frozen controller changed: {rel}')
  result={'errors':errors,'frozenControls':len(old['controls']),'frozenHandlers':len(old['handlers']),'fullHandlerExpressionsPreserved':not missing,'frozenRelationshipReferences':len(old['relationshipAssumptions']),'serviceHashesUnchanged':not any('controller' in e for e in errors)}
  (OUT/'evidence/extended-contract-results.json').write_text(json.dumps(result,indent=2),encoding='utf-8');print(json.dumps(result));raise SystemExit(bool(errors))
 if base.exists():raise SystemExit('Baseline already exists. Refusing to overwrite.')
 base.write_text(json.dumps(snap,ensure_ascii=False,indent=2),encoding='utf-8')
 legacy=(FRONT/'src/services/legacyLogic.js').read_text(encoding='utf-8');apis=sorted(set(re.findall(r"['`\"](/api/[^'`\"\s]*)",legacy)))
 (OUT/'evidence/api-and-selector-inventory.json').write_text(json.dumps({'apis':apis,'relationships':snap['relationshipAssumptions']},ensure_ascii=False,indent=2),encoding='utf-8')
 features=[]
 modules={'MasterTab.js':('MASTER','admin + role matrix','/api/items; /api/customers; /api/suppliers; /api/warehouses'),'PembelianTab.js':('PURCHASE','admin + role matrix','/api/operations/purchases; /api/operations/debt-payments; /api/operations/returns'),'PenjualanTab.js':('SALES','admin/kasir + role matrix','/api/transactions; /api/sales-orders; /api/operations/returns; /api/customers'),'PersediaanTab.js':('STOCK','admin + role matrix','/api/items; /api/warehouses; /api/operations/stock-opnames'),'DashboardTab.js':('DASH','admin + role matrix','/api/transactions; /api/operations/cash-transfers'),'LaporanTab.js':('REPORT','admin + report/export permissions','getDynamicReport; cached API state; ReportExporter'),'PengaturanTab.js':('SETTINGS','admin + role matrix','/api/users; /api/settings; /api/database/*'),'KasirStandaloneView.js':('ROLE','kasir/pencatat + role matrix','/api/sales-orders; LAN WebSocket; pos_pencatat_outbox'),'LoginModalView.js':('AUTH','all; approval gate','/api/users/login; /api/settings/verify-admin'),'HeaderBar.js':('SHELL','authenticated + role matrix','existing public controller handlers'),'Modals.js':('DIALOG','calling workflow permission','existing public controller handlers')}
 seen=set()
 for h in snap['handlers']:
  key=(h['file'],h['event'],h['expression'])
  if key in seen:continue
  seen.add(key);mod,roles,api=modules.get(Path(h['file']).name,('NAV','existing role permissions','existing public controller handlers'))
  expression=h['expression'] or '';fn=re.findall(r'([\w$.]+)\(',expression);desc=expression[:150]
  features.append({'id':f'{mod}-{len(features)+1:04d}','feature':desc,'rolePermissions':roles,'existingLocation':h['ancestors'][-1:] or [h['id'] or Path(h['file']).name],'implementation':f"{h['file']}:{h['line']}",'apiDependencies':api,'domEventDependencies':f"{h['id'] or '(no static id)'} / {h['event']}: {expression}",'conceptALocation':'Same authorized module/subview; Concept A shell, forms, data tables or role workspace','uxImprovement':'Consistent hierarchy, SVG affordances, labeled controls, responsive density; existing action retained','acceptanceCriteria':'Full handler and control contracts preserved; action reachable under original permissions; state/API effects match freeze on disposable DB','implementationStatus':'Inventory captured; pending styling','regressionStatus':'Source present; runtime not yet verified','evidenceBlockers':'Baseline defects are tracked separately; presence does not imply successful functionality'})
 (OUT/'feature-parity.json').write_text(json.dumps(features,ensure_ascii=False,indent=2),encoding='utf-8')
 def cell(s):return str(s).replace('|','/').replace('\n',' ')
 keys=['id','feature','rolePermissions','existingLocation','implementation','apiDependencies','domEventDependencies','conceptALocation','uxImprovement','acceptanceCriteria','implementationStatus','regressionStatus','evidenceBlockers']
 text='# Production feature parity matrix\n\nGenerated from actual freeze template handlers, not the Design Lab. Each unique template event expression is traced below. Dynamic controllers and report definitions have separate inventories. Source presence is not a functional pass.\n\n'+'| '+' | '.join(keys)+' |\n|'+'|'.join(['---']*len(keys))+'|\n'
 for f in features:text+='| '+' | '.join(cell(f[k]) for k in keys)+' |\n'
 (OUT/'02-feature-parity-matrix.md').write_text(text,encoding='utf-8')
 reports=re.findall(r"bukaLaporanFormal\('([^']+)'\)",(FRONT/'src/views/tabs/LaporanTab.js').read_text(encoding='utf-8'))
 (OUT/'evidence/report-types.json').write_text(json.dumps(sorted(set(reports)),indent=2),encoding='utf-8')
 print(json.dumps({'featureRows':len(features),'controls':len(controls) if False else len(snap['controls']),'fullHandlers':len(snap['handlers']),'relationshipReferences':len(snap['relationshipAssumptions']),'reportTypes':len(set(reports))}))
if __name__=='__main__':main()
