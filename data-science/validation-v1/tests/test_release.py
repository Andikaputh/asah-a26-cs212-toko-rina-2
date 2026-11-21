"""Gerbang rilis diuji memakai fixture dokumentasi saja."""
import copy
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
ROOT = Path(__file__).resolve().parents[1]
FIX = ROOT / 'fixtures'

class ReleaseTests(unittest.TestCase):
    def setUp(self):
        self.rows = [json.loads(x) for x in (FIX/'release-positive.jsonl').read_text(encoding='utf-8').splitlines()]
        self.registry = json.loads((FIX/'release-source-registry.json').read_text(encoding='utf-8'))
        self.manifest = json.loads((FIX/'release-manifest.json').read_text(encoding='utf-8'))

    def run_bundle(self, fixture=True, repair=True, raw=None):
        with tempfile.TemporaryDirectory(dir=ROOT, prefix='uji-') as tmp:
            p = Path(tmp)
            content = raw if raw is not None else ''.join(json.dumps(r, ensure_ascii=False)+'\n' for r in self.rows)
            if repair:
                self.manifest['corpus_sha256'] = hashlib.sha256(content.encode()).hexdigest()
                self.manifest['assignments'] = [{k:r[k] for k in ['sample_id','group_id','split']} for r in self.rows]
            (p/'data.jsonl').write_bytes(content.encode())
            for name,value in [('registry',self.registry),('manifest',self.manifest)]:
                (p/(name+'.json')).write_text(json.dumps(value), encoding='utf-8')
            args = [sys.executable,str(ROOT/'validate.py'),'intent','--profile','release','--data',str(p/'data.jsonl'),'--registry',str(p/'registry.json'),'--manifest',str(p/'manifest.json')]
            if fixture: args.append('--fixture')
            return subprocess.run(args, capture_output=True, text=True, encoding='utf-8')

    def test_positive_documentation_fixture(self):
        result = self.run_bundle()
        self.assertEqual(result.returncode, 0, result.stdout+result.stderr)
        self.assertIn('documentation_test_fixture',result.stdout)

    def test_fixture_cannot_pass_normal_release(self):
        result = self.run_bundle(fixture=False)
        self.assertEqual(result.returncode,1,result.stdout+result.stderr)
        self.assertIn('fixture',result.stdout.lower())

    def test_negative_integrity_cases(self):
        cases = ['pending','null_label','null_group','illustrative','extra_field','missing_field','unknown_label','missing_source','missing_permission','wrong_source_type','duplicate_id','group_overlap','duplicate_cross_split','duplicate_conflict','manifest_missing_assignment','manifest_extra_assignment','manifest_mismatch','hash_mismatch','dataset_version','registry_duplicate_source','parent_missing','lineage_cross_split','fixture_marker_missing','fake_human_review','unassigned','blank_text','empty_corpus','invalid_json','duplicate_key','nan']
        for case in cases:
            with self.subTest(case=case):
                self.setUp()
                raw=None
                if case=='pending': self.rows[0]['review_status']='pending_review'
                elif case=='null_label': self.rows[0]['label']=None
                elif case=='null_group': self.rows[0]['group_id']=None
                elif case=='illustrative': self.rows[0]['source_type']='illustrative'
                elif case=='extra_field': self.rows[0]['price']=100
                elif case=='missing_field': del self.rows[0]['label']
                elif case=='unknown_label': self.rows[0]['label']='needs_clarification'
                elif case=='missing_source': self.registry['sources']=[]
                elif case=='missing_permission': del self.registry['sources'][0]['permissions']
                elif case=='wrong_source_type': self.registry['sources'][0]['source_type']='real'
                elif case=='duplicate_id': self.rows[1]['sample_id']=self.rows[0]['sample_id']
                elif case=='group_overlap':
                    self.rows[1]['group_id']=self.rows[0]['group_id']; self.registry['sources'][1]['group_ids']=[self.rows[0]['group_id']]
                elif case in ['duplicate_cross_split','duplicate_conflict']:
                    self.rows[1]['text']='  BUAT   DRAF PESANAN SEMEN 2 SAK. '
                    if case=='duplicate_cross_split': self.rows[1]['label']=self.rows[0]['label']
                elif case=='manifest_missing_assignment': self.manifest['assignments'].pop()
                elif case=='manifest_extra_assignment': self.manifest['assignments'].append({'sample_id':'UNKNOWN','group_id':'G','split':'test'})
                elif case=='manifest_mismatch': self.manifest['assignments'][0]['group_id']='OTHER'
                elif case=='hash_mismatch': self.manifest['corpus_sha256']='0'*64
                elif case=='dataset_version': self.manifest['dataset_version']='wrong'
                elif case=='registry_duplicate_source': self.registry['sources'].append(copy.deepcopy(self.registry['sources'][0]))
                elif case=='parent_missing': self.registry['sources'][0]['parent_refs']=['absent']
                elif case=='lineage_cross_split': self.registry['sources'][1]['parent_refs']=[self.registry['sources'][0]['source_ref']]
                elif case=='fixture_marker_missing': self.registry['purpose']='dataset_release'
                elif case=='fake_human_review': self.registry['sources'][0]['status']='verified'
                elif case=='unassigned': self.rows[0]['split']='unassigned'
                elif case=='blank_text': self.rows[0]['text']='  \t '
                elif case=='empty_corpus': self.rows=[]
                elif case=='invalid_json': raw='{not json}\n'
                elif case=='duplicate_key': raw='{"sample_id":"a","sample_id":"b"}\n'
                elif case=='nan': raw='{"sample_id":NaN}\n'
                repair = not case.startswith('manifest_') and case!='hash_mismatch'
                result=self.run_bundle(repair=repair,raw=raw)
                self.assertEqual(result.returncode,1,result.stdout+result.stderr)
                self.assertIn('"ok": false',result.stdout)

    def test_checked_in_negative_fixtures_rejected(self):
        for name in ['negative-group-overlap.jsonl','negative-duplicate-cross-split.jsonl']:
            with self.subTest(name=name):
                self.setUp()
                self.rows=[json.loads(x) for x in (FIX/name).read_text(encoding='utf-8').splitlines()]
                self.registry['sources'][1]['group_ids']=[self.rows[1]['group_id']]
                self.assertEqual(self.run_bundle().returncode,1)

    def test_denied_permission_normal_release(self):
        self.registry['purpose']='dataset_release'
        # Keadaan hipotetis negatif saja, tetap tanpa bukti atau approval manusia.
        for source in self.registry['sources']:
            source['status']='verified'
        self.registry['sources'][0]['permissions']={k:False for k in ['internal_processing','training','evaluation']}
        result=self.run_bundle(fixture=False)
        self.assertEqual(result.returncode,1)
        self.assertIn('izin',result.stdout.lower())

if __name__=='__main__': unittest.main(verbosity=2)
