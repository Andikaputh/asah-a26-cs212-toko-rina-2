import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateMonitoring,monitoringLabel,eligibilityLabels,workspaceData,needsPolling} from '../src/rinainsight/model.js';
const state=()=>({contract_version:'rina-monitoring-1.0',enabled:false,production_activation_allowed:false,next_scheduled_analysis:null,execution_history:[],notification_eligibility:[],jobs:[]});
test('disabled worker has no invented next scheduled run',()=>{
 const value=validateMonitoring(state());assert.equal(monitoringLabel(value),'Nonaktif');assert.equal(value.next_scheduled_analysis,null);
 assert.equal(monitoringLabel(null),'Belum tersedia');
});
test('monitoring contract rejects invalid state and real-send claims in this development workspace',()=>{
 for(const mutate of [s=>s.contract_version='bad',s=>s.enabled='true',s=>s.production_activation_allowed=true,s=>s.next_scheduled_analysis='tomorrow',s=>s.notification_eligibility=[{eligible:true,messages_sent:1,delivery_mode:'live',reasons:[]}]]){const s=state();mutate(s);assert.throws(()=>validateMonitoring(s),/SCHEMA/);}
});
test('eligibility is a preview decision, not a delivered-message status',()=>{
 const s=state();s.notification_eligibility=[{eligible:true,messages_sent:0,delivery_mode:'dry_run',reasons:['MATERIAL_CHANGE']}];
 assert.equal(validateMonitoring(s).notification_eligibility[0].messages_sent,0);
 assert.equal(eligibilityLabels.PREVIOUSLY_DISPATCHED_OR_PREVIEWED,'Sudah dikirim atau dipratinjau');
 assert.equal(eligibilityLabels.INSUFFICIENT_EVIDENCE,'Bukti belum cukup');
});
test('new account workspace contains no monitoring data from a previous account',()=>{
 const previous=workspaceData();previous.monitoring=state();previous.monitoringError='old';
 assert.equal(workspaceData().monitoring,null);assert.equal(workspaceData().monitoringError,'');
});

test('active scheduler refreshes dashboard in the existing bounded polling loop',()=>{
 assert.equal(needsPolling(false,{run_status:'completed'},{enabled:true}),true);
 assert.equal(needsPolling(false,{run_status:'completed'},{enabled:false}),false);
 assert.equal(needsPolling(true,null,null),true);
 assert.equal(needsPolling(false,{run_status:'running'},null),true);
});
