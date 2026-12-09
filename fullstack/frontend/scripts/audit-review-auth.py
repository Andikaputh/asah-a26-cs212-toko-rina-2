"""Read-only unauthenticated checks against the named disposable loopback server.
Stores response shapes and booleans only, never account secrets or item records.
"""
import json, urllib.request, urllib.error
from pathlib import Path
base='http://127.0.0.1:5199'
results=[]
for endpoint in ['/api/items','/api/users','/api/settings','/api/operations/stock-opnames']:
 try:
  with urllib.request.urlopen(urllib.request.Request(base+endpoint,headers={'Accept':'application/json'}),timeout=10) as response:
   body=json.load(response);records=body if isinstance(body,list) else [body]
   results.append({'endpoint':endpoint,'httpStatus':response.status,'authenticationSent':False,'recordCount':len(records),'containsBuyPrice':any(isinstance(x,dict) and 'buy_price' in x for x in records),'containsCredentialField':any(isinstance(x,dict) and any(k in x for k in ['pin','password','admin_security']) for x in records),'topLevelFields':sorted(body.keys()) if isinstance(body,dict) else []})
 except urllib.error.HTTPError as error:results.append({'endpoint':endpoint,'httpStatus':error.code,'authenticationSent':False})
out={'scope':'Disposable server only. GET requests only; no unauthorized mutations attempted. A 200 response without credentials is not a role authorization pass.','results':results}
path=Path(__file__).resolve().parents[3]/'docs/ui-redesign-v2/implementation/evidence/review-blockers/backend-auth.json'
path.parent.mkdir(parents=True,exist_ok=True);path.write_text(json.dumps(out,indent=2),encoding='utf-8');print(json.dumps(out,indent=2))
