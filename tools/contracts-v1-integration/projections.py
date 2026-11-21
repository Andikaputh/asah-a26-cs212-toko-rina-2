"""Explicit data-to-wire projections. Not a loader, approval tool or HTTP handler."""
from pathlib import Path
from datetime import datetime
import json
import yaml
from jsonschema import Draft202012Validator
ROOT=Path(__file__).resolve().parents[2]

def _validate(name,value):
 schema=json.loads((ROOT/'contracts/v1/data'/name).read_text(encoding='utf-8'))
 errors=list(Draft202012Validator(schema).iter_errors(value))
 if errors:raise ValueError('Data contract rejected: '+errors[0].message)

def _validate_wire(name,value):
 document=yaml.safe_load((ROOT/'contracts/v1/api/app.openapi.yaml').read_text(encoding='utf-8'))
 errors=list(Draft202012Validator(document['components']['schemas'][name]).iter_errors(value))
 if errors:raise ValueError('Wire contract rejected: '+errors[0].message)

def catalog_to_api(row,registry,*,fixture=False):
 _validate('catalog.schema.json',row)
 source_ref=row['provenance']['source_ref']
 matches=[s for s in registry.get('sources',[]) if s.get('source_ref')==source_ref]
 if len(matches)!=1:raise ValueError('Exactly one registry source is required')
 source=matches[0]
 if source.get('source_version')!=row['source_version']:raise ValueError('Source version mismatch')
 source_type=source.get('source_type')
 if source_type not in ['real','synthetic']:raise ValueError('Source is not publishable catalog type')
 is_fixture=registry.get('purpose')=='documentation_test_fixture' or source.get('status')=='fixture_only'
 if is_fixture:
  if not fixture:raise ValueError('Fixture cannot be projected as actual catalog')
  label='SYNTHETIC ONLY documentation test fixture; no verified selling price or permission'
 else:
  if fixture:raise ValueError('Fixture mode cannot authorize real records')
  prov=row['provenance']
  if source.get('status')!='verified' or prov['selling_price_status']!='verified' or prov['permission_status']!='verified' or not prov['evidence_ref']:
   raise ValueError('Verified price and permission references are required')
  if source.get('permissions',{}).get('internal_processing') is not True or not source.get('permission_evidence_ref'):
   raise ValueError('Internal-processing permission is not recorded')
  label=source_type+'; '+row['source_version']
 result={k:row[k] for k in ['product_id','name','unit','unit_price','source_version']}
 result['provenance']=label
 _validate_wire('Product',result)
 return result

def process_to_api(row,scope):
 _validate('process-measurement.schema.json',row)
 if row['status']!='observed':raise ValueError('Pending trial is not an observation; do not produce zero measurement')
 if scope not in ['synthetic_controlled_self_test','permitted_actual_measurement']:raise ValueError('Unknown explicit measurement scope')
 start=datetime.fromisoformat(row['started_at'].replace('Z','+00:00'))
 end=datetime.fromisoformat(row['ended_at'].replace('Z','+00:00'))
 if start.tzinfo is None or end.tzinfo is None:raise ValueError('Timezone-aware timestamps required')
 delta=end-start
 millis=delta.days*86400000+delta.seconds*1000+delta.microseconds//1000
 if millis<0 or millis!=row['duration_ms']:raise ValueError('Duration disagrees with captured timestamps')
 match=row['field_match']
 if match['matched']>match['expected']:raise ValueError('Matched cannot exceed expected')
 result={'scenario_id':row['scenario_id'],'repetition':row['repetition'],'method':{'lama':'old','baru':'new'}[row['method']],
 'duration_ms':row['duration_ms'],'reentry_count':row['reentry_count'],'field_match':match['matched']==match['expected'],
 'errors':list(row['errors']),'provenance':scope+'; '+row['study_version'],'measured_at':row['ended_at']}
 _validate_wire('ProcessMeasurement',result)
 return result
