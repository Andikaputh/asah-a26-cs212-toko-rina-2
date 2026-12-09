// Read-only source probe with synthetic canaries; no server/DB calls or real secrets.
import fs from 'node:fs';
import vm from 'node:vm';
const backend=new URL('../../backend/middleware/activityLogger.js',import.meta.url);
const source=fs.readFileSync(backend,'utf8');
const context={module:{exports:{}},console:{log(){},error(){},warn(){}}};
vm.createContext(context);vm.runInContext(source+'\nthis.probe=parseClientAction;',context);
const canary='SYNTHETIC_LOG_CANARY';
const results=[['PUT','/api/users/qa-fixture/pin',{pin:canary}],['POST','/api/settings/verify-admin',{secret:canary}],['POST','/api/settings/admin-security',{currentSecret:canary,newPassword:canary}],['POST','/api/users/register',{name:'QA fixture',username:'qa_fixture',role:'kasir',pin:canary}]].map(([method,url,body])=>({method,endpoint:url,syntheticCredentialReachesLogDetails:context.probe({method,originalUrl:url,body}).details.includes(canary)}));
const out={scope:'Source-level probe using synthetic canary only; no actual credential logged and no backend mutation.',results};
const target=new URL('../../../docs/ui-redesign-v2/implementation/evidence/user-polish/logging-source-audit.json',import.meta.url);
fs.writeFileSync(target,JSON.stringify(out,null,2));console.log(JSON.stringify(out));
