import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateMonitoring,activeChannels,notificationLabel} from '../src/rinainsight/model.js';
const state=()=>({contract_version:'rina-monitoring-1.0',enabled:false,production_activation_allowed:false,execution_history:[],jobs:[],next_scheduled_analysis:null,notification_eligibility:[]});
test('configured delivery channels stay inactive without a live worker lease',()=>{
 const value={...state(),active_notification_channels:['fonnte','telegram']};assert.deepEqual(activeChannels(value),[]);
 value.enabled=true;assert.deepEqual(activeChannels(value),['fonnte','telegram']);assert.deepEqual(activeChannels({...value,active_notification_channels:['evil']}),[]);
});
test('scheduled live outcomes accept bounded submissions and retain strict dry-run semantics',()=>{
 const value=state();value.notification_eligibility=[{eligible:true,delivery_mode:'scheduled_live',messages_sent:1,reasons:['SCHEDULED_DIGEST']}];assert.equal(validateMonitoring(value),value);
 value.notification_eligibility[0].messages_sent=2;assert.throws(()=>validateMonitoring(value));
 value.notification_eligibility[0]={eligible:true,delivery_mode:'dry_run',messages_sent:1,reasons:[]};assert.throws(()=>validateMonitoring(value));
});
test('queued and accepted results never claim recipient receipt',()=>{
 assert.match(notificationLabel({status:'queued'}),/penerimaan belum terbukti/);assert.match(notificationLabel({status:'accepted'}),/belum bukti dibaca/);
});
