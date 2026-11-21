"""Regresi encoding dan penolakan rilis tanpa bukti nyata."""
import json
from pathlib import Path
import sys
import unittest
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from validate import parse_json, schema_check
from quality import validate_intent, check_registry

class FailClosedTests(unittest.TestCase):
    def test_unicode_surrogate_escaped_rejected(self):
        with self.assertRaises(ValueError):
            parse_json('{"text":"\\ud800"}')

    def test_registry_missing_rejected(self):
        with self.assertRaisesRegex(ValueError,'Registry'):
            validate_intent(ROOT/'fixtures/release-positive.jsonl',None,'release')

    def test_manifest_missing_rejected(self):
        with self.assertRaisesRegex(ValueError,'manifest'):
            validate_intent(ROOT/'fixtures/release-positive.jsonl',ROOT/'fixtures/release-source-registry.json','release',fixture=True)

    def test_fixture_forged_review_evidence_rejected(self):
        registry=json.loads((ROOT/'fixtures/release-source-registry.json').read_text(encoding='utf-8'))
        registry['sources'][0]['permission_evidence_ref']='NOT-ACTUAL-EVIDENCE'
        with self.assertRaisesRegex(ValueError,'Fixture'):
            check_registry(registry,True)

    def test_staging_approved_needs_label_and_group(self):
        row=json.loads((ROOT/'fixtures/staging-positive.jsonl').read_text(encoding='utf-8'))
        row['review_status']='approved'
        with self.assertRaises(ValueError): schema_check(row,'intent-staging.schema.json')

    def test_catalog_typed_price_rejects_string_bool_negative(self):
        row=json.loads((ROOT/'fixtures/catalog-positive.jsonl').read_text(encoding='utf-8'))
        for value in ['1000',True,-1,1.5,None]:
            with self.subTest(value=value):
                row['unit_price']=value
                with self.assertRaises(ValueError): schema_check(row,'catalog.schema.json')

if __name__=='__main__': unittest.main(verbosity=2)
