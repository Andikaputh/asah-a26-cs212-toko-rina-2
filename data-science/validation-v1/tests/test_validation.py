"""Uji kontrak dengan fixture dokumentasi, bukan data pelatihan."""
import subprocess
import sys
import unittest
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]

class ValidationTests(unittest.TestCase):
    def cli(self, *args):
        return subprocess.run([sys.executable, str(ROOT / 'validate.py'), *map(str,args)], capture_output=True, text=True, encoding='utf-8')

    def test_staging_fixture_positive(self):
        result = self.cli('intent', '--profile', 'staging', '--data', ROOT/'fixtures/staging-positive.jsonl', '--registry', ROOT/'fixtures/source-registry.json', '--fixture')
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertIn('documentation_test_fixture', result.stdout)

if __name__ == '__main__':
    unittest.main(verbosity=2)
