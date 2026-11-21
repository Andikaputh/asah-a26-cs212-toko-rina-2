"""Regression for pre-implementation contract boundary choices, not live services."""
from pathlib import Path
import sys,unittest,json,copy
import yaml
from jsonschema import Draft202012Validator
ROOT=Path(__file__).resolve().parents[2]

class BoundaryTests(unittest.TestCase):
 def test_ai_inference_requires_separate_service_bearer(self):
  ai=yaml.safe_load((ROOT/'contracts/v1/api/ai.openapi.yaml').read_text(encoding='utf-8'))
  for path in ['/predict-intent','/generate-draft']:
   self.assertEqual(ai['paths'][path]['post']['security'],[{'service_bearer':[]}])
  self.assertEqual(ai['paths']['/health']['get']['security'],[])
  self.assertEqual(ai['components']['securitySchemes']['service_bearer']['scheme'],'bearer')
 def mapper(self):
  target=ROOT/'tools/contracts-v1-integration/projections.py'
  self.assertTrue(target.exists(),'Explicit DS-to-API projection is not implemented yet')
  sys.path.insert(0,str(target.parent))
  import projections
  return projections
 def test_catalog_fixture_projects_without_exposing_evidence(self):
  m=self.mapper();raw=json.loads((ROOT/'data-science/validation-v1/fixtures/catalog-positive.jsonl').read_text(encoding='utf-8').splitlines()[0]);registry=json.loads((ROOT/'data-science/validation-v1/fixtures/release-source-registry.json').read_text(encoding='utf-8'))
  result=m.catalog_to_api(raw,registry,fixture=True)
  app=yaml.safe_load((ROOT/'contracts/v1/api/app.openapi.yaml').read_text(encoding='utf-8'))
  Draft202012Validator(app['components']['schemas']['Product']).validate(result)
  self.assertIn('SYNTHETIC ONLY',result['provenance'])
  self.assertNotIn('evidence_ref',json.dumps(result));self.assertEqual(result['unit_price'],raw['unit_price'])
  with self.assertRaises(ValueError):m.catalog_to_api(raw,registry)
 def test_catalog_projection_respects_wire_limits(self):
  m=self.mapper();raw=json.loads((ROOT/'data-science/validation-v1/fixtures/catalog-positive.jsonl').read_text(encoding='utf-8').splitlines()[0]);registry=json.loads((ROOT/'data-science/validation-v1/fixtures/release-source-registry.json').read_text(encoding='utf-8'))
  for key,value in [('unit_price',10**30),('name','a'*3000)]:
   bad=copy.deepcopy(raw);bad[key]=value
   with self.subTest(key=key),self.assertRaises(ValueError):m.catalog_to_api(bad,registry,fixture=True)
 def test_pending_process_is_not_an_observation(self):
  m=self.mapper();raw=json.loads((ROOT/'data-science/validation-v1/templates/process-pending.jsonl').read_text(encoding='utf-8').splitlines()[0])
  with self.assertRaises(ValueError):m.process_to_api(raw,'synthetic_controlled_self_test')
 def test_observed_shape_projection_uses_explicit_field_mapping(self):
  m=self.mapper();raw=json.loads((ROOT/'data-science/validation-v1/templates/process-pending.jsonl').read_text(encoding='utf-8').splitlines()[0])
  # Hypothetical in-memory shape for mapping test only, never an actual measured trial.
  raw.update({'trial_id':'DOCUMENTATION_TEST_FIXTURE_NOT_OBSERVATION','status':'observed','operator_ref':'DOCUMENTATION_FIXTURE','method':'lama','started_at':'2026-11-20T00:00:00+07:00','ended_at':'2026-11-20T00:00:00.250+07:00','duration_ms':250,'reentry_count':1,'field_match':{'matched':2,'expected':3},'errors':['DOCUMENTATION TEST FIXTURE']})
  raw['provenance'].update({'capture_method':'DOCUMENTATION TEST FIXTURE','evidence_ref':'fixture-only-no-human-evidence','observer_ref':'DOCUMENTATION_FIXTURE'})
  result=m.process_to_api(raw,'synthetic_controlled_self_test')
  app=yaml.safe_load((ROOT/'contracts/v1/api/app.openapi.yaml').read_text(encoding='utf-8'))
  Draft202012Validator(app['components']['schemas']['ProcessMeasurement']).validate(result)
  self.assertEqual(result['method'],'old');self.assertFalse(result['field_match']);self.assertEqual(result['measured_at'],raw['ended_at'])
  raw['method']='baru';raw['field_match']={'matched':3,'expected':3}
  self.assertEqual(m.process_to_api(raw,'synthetic_controlled_self_test')['method'],'new')
  self.assertTrue(m.process_to_api(raw,'synthetic_controlled_self_test')['field_match'])

if __name__=='__main__':unittest.main(verbosity=2)
