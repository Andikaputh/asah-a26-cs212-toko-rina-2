import test from 'node:test';
import assert from 'node:assert/strict';
import {validateContext,validateAnalysis,provenance,execution} from '../src/rinainsight/model.js';
const context={contract_version:'rina-workspace-context-1.0',development_only:true,production_integration:false,analysis_mode:'live_development',data_mode:'authorized_development_export',snapshot_fresh:true,snapshot_id:'development-test',snapshot_version:'test',snapshot_timestamp:new Date().toISOString()};
test('live research context retains explicit development and freshness gates',()=>{
 assert.equal(validateContext(context).analysis_mode,'live_development');
 for(const patch of [{production_integration:true},{development_only:false},{snapshot_fresh:false},{analysis_mode:'production'}])assert.throws(()=>validateContext({...context,...patch}));
});
test('persisted model provenance never permits confidential fields in public results',()=>{
 const analysis={contract_version:'rina-dashboard-1.0',analysis_id:'test',run_status:'no_significant_findings',recommendations:[],sources:[],events:[],model_id:'nvidia/nemotron-3.5-super-vl-120b-a12b',provider_mode:'live_nvidia'};
 assert.equal(validateAnalysis(analysis).model_id,analysis.model_id);
 assert.throws(()=>validateAnalysis({...analysis,usage:{reasoning_content:'PRIVATE TEST'}}));
});
test('stored results state whether an article was verified, and never overclaim older runs',()=>{
 const live={provider_mode:'live_nvidia'};
 assert.equal(provenance(null),'Belum ada hasil tersimpan');
 assert.match(provenance({provider_mode:'controlled_development'}),/bukan riset live/);
 assert.match(provenance({...live,research_verification:{verified_source_ids:['a','b']}}),/2 artikel terverifikasi$/);
 for(const value of [undefined,null,{verified_source_ids:[]}])assert.match(provenance({...live,research_verification:value}),/artikel belum terverifikasi$/);
});
test('incomplete research is labelled apart from provider failure and completion',()=>{
 const result=execution({run_status:'failed',failure_category:'RESEARCH_INCOMPLETE_NO_VERIFIED_ARTICLE'});
 assert.equal(result.tone,'danger');assert.match(result.label,/Riset belum lengkap/);
});
