"""Uji katalog dan template tanpa hasil pengukuran rekaan."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from quality import fingerprint

class CatalogProcessTests(unittest.TestCase):
    def cli(self,kind,path,*extra):
        return subprocess.run([sys.executable,str(ROOT/'validate.py'),kind,'--data',str(path),*extra],capture_output=True,text=True,encoding='utf-8')

    def test_catalog_fixture_staging(self):
        r=self.cli('catalog',ROOT/'fixtures/catalog-positive.jsonl','--fixture','--registry',str(ROOT/'fixtures/release-source-registry.json'))
        self.assertEqual(r.returncode,0,r.stdout+r.stderr)

    def test_catalog_rejects_cost_price_field(self):
        r=self.cli('catalog',ROOT/'fixtures/catalog-negative-cost-price.jsonl','--fixture','--registry',str(ROOT/'fixtures/release-source-registry.json'))
        self.assertEqual(r.returncode,1,r.stdout+r.stderr)

    def test_catalog_release_rejects_fixture(self):
        r=self.cli('catalog',ROOT/'fixtures/catalog-positive.jsonl','--profile','release','--registry',str(ROOT/'fixtures/release-source-registry.json'))
        self.assertEqual(r.returncode,1,r.stdout+r.stderr)

    def test_process_planned_template_passes_staging(self):
        r=self.cli('process',ROOT/'templates/process-pending.jsonl')
        self.assertEqual(r.returncode,0,r.stdout+r.stderr)
        rows=[json.loads(x) for x in (ROOT/'templates/process-pending.jsonl').read_text(encoding='utf-8').splitlines()]
        self.assertEqual(len(rows),30)
        self.assertTrue(all(r['duration_ms'] is None and r['reentry_count'] is None and r['field_match']['matched'] is None and r['field_match']['expected'] is None for r in rows))
        self.assertEqual(len({(r['scenario_id'],r['repetition'],r['method']) for r in rows}),30)

    def test_process_pending_is_not_release_observation(self):
        r=self.cli('process',ROOT/'templates/process-pending.jsonl','--profile','release')
        self.assertEqual(r.returncode,1,r.stdout+r.stderr)

    def test_process_observed_without_measurements_rejected(self):
        row=json.loads((ROOT/'templates/process-pending.jsonl').read_text(encoding='utf-8').splitlines()[0]); row['status']='observed'
        with tempfile.TemporaryDirectory(dir=ROOT,prefix='uji-') as tmp:
            p=Path(tmp)/'invalid.jsonl';p.write_text(json.dumps(row)+'\n',encoding='utf-8')
            r=self.cli('process',p)
            self.assertEqual(r.returncode,1,r.stdout+r.stderr)

    def test_fingerprint_preserves_negation_numbers(self):
        self.assertNotEqual(fingerprint('Pesan 2 sak'),fingerprint('Jangan pesan 2 sak'))
        self.assertNotEqual(fingerprint('Pesan 2 sak'),fingerprint('Pesan 3 sak'))
        self.assertEqual(fingerprint('  CEK\t status  '),fingerprint('cek status'))
        self.assertEqual(fingerprint('Cafe\u0301'),fingerprint('Café'))

if __name__=='__main__': unittest.main(verbosity=2)
