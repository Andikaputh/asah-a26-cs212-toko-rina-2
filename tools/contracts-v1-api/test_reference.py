"""Pengujian referensi lokal, bukan server atau database."""
import unittest
from pathlib import Path
import importlib.util

spec = importlib.util.spec_from_file_location('reference', Path(__file__).with_name('reference.py'))
assert spec is not None
reference = importlib.util.module_from_spec(spec)
if spec.loader and Path(spec.origin or '').is_file():
    spec.loader.exec_module(reference)


class ReferenceTests(unittest.TestCase):
    def test_quantity_milli_and_integer_money(self):
        self.assertTrue(hasattr(reference, 'price_line'), 'price_line belum diimplementasikan')
        self.assertEqual(reference.price_line('1.235', 1000), (1235, 1235))
        self.assertEqual(reference.price_line('0.001', 500), (1, 1))
        self.assertEqual(reference.price_line('1000000', 1000000000), (1000000000, 1000000000000000))
        for qty in ['0', '-1', '1.0001', 'NaN', 'Infinity', '1000000.001']:
            with self.subTest(qty=qty), self.assertRaises(ValueError):
                reference.price_line(qty, 100)


    def test_semantic_fixtures(self):
        import json
        self.assertTrue(hasattr(reference, 'check_case'), 'check_case belum diimplementasikan')
        fixtures = json.loads((Path(__file__).parents[2] / 'contracts/v1/api/semantic-fixtures.json').read_text(encoding='utf-8'))
        for case in fixtures['cases']:
            with self.subTest(case=case['name']):
                self.assertEqual(reference.check_case(case), case['expected'])


if __name__ == '__main__':
    unittest.main()
