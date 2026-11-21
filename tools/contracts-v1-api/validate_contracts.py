"""Validator offline dokumen dan referensi. Tidak menghubungi aplikasi/provider."""
from pathlib import Path
from decimal import Decimal
from collections import Counter
from datetime import datetime, timezone
import hashlib
import importlib.metadata
import io
import json
import sys
import unittest
import yaml
from jsonschema import Draft202012Validator, FormatChecker
from openapi_spec_validator import validate_spec
from reference import check_case

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'contracts/v1/api'
decision_path = ROOT / 'contracts/v1/Keputusan_Teknis_v1.json'
decision = json.loads(decision_path.read_text(encoding='utf-8'))
checks = []
documents = {}
for service, filename in [('app', 'app.openapi.yaml'), ('ai', 'ai.openapi.yaml')]:
    try:
        document = yaml.safe_load((OUT / filename).read_text(encoding='utf-8'))
        validate_spec(document)
        documents[service] = document
        checks.append({'name': 'openapi_3_1_' + service, 'passed': True})
    except Exception as exc:
        checks.append({'name': 'openapi_3_1_' + service, 'passed': False, 'error': str(exc)})

for service, routes in [('app', decision['fs_api']['routes']), ('ai', decision['ai_contract']['routes'])]:
    if service not in documents:
        continue
    document = documents[service]
    actual = sorted(method.upper() + ' ' + path for path, methods in document['paths'].items() for method in methods)
    checks.append({'name': 'exact_routes_' + service, 'passed': actual == sorted(routes)})
    schemas = document['components']['schemas']
    for name, fields in [('OrderCreate', decision['order']['request_fields']), ('OrderItemInput', decision['order']['item_fields']), ('IntentRequest', decision['ai_contract']['intent_request_fields']), ('Intent', decision['ai_contract']['intent_response_fields']), ('Draft', decision['ai_contract']['generator_output_fields'])]:
        checks.append({'name': service + '_exact_fields_' + name, 'passed': sorted(schemas[name]['properties']) == sorted(fields)})
    checks.append({'name': service + '_exact_intents', 'passed': schemas['Intent']['properties']['intent']['enum'] == decision['ai_contract']['intent_labels']})
    checks.append({'name': service + '_canonical_draft_statuses', 'passed': schemas['Draft']['properties']['draft_status']['enum'] == decision['ai_contract']['generator_draft_statuses']})
    checks.append({'name': service + '_quantity_limits', 'passed': schemas['OrderItemInput']['properties']['quantity']['maximum'] == decision['order']['limits']['quantity_max'] and schemas['OrderItemInput']['properties']['quantity']['multipleOf'] == 0.001})
    checks.append({'name': service + '_closed_inputs', 'passed': all(schemas[name]['additionalProperties'] is False for name in ['OrderCreate', 'OrderItemInput', 'IntentRequest', 'DraftRequest', 'GenerateDraftRequest', 'LoginRequest'])})
    for name, schema in schemas.items():
        try:
            Draft202012Validator.check_schema(schema)
            checks.append({'name': 'json_schema_' + service + '_' + name, 'passed': True})
        except Exception as exc:
            checks.append({'name': 'json_schema_' + service + '_' + name, 'passed': False, 'error': str(exc)})

bundle = json.loads((OUT / 'examples.json').read_text(encoding='utf-8'))
embedded = []
for service, document in documents.items():
    for path, methods in document['paths'].items():
        for method, operation in methods.items():
            if 'requestBody' in operation:
                media = operation['requestBody']['content']['application/json']
                embedded.append({'service': service, 'operation': method.upper() + ' ' + path, 'direction': 'request', 'schema': media['schema'], 'value': media['examples']['synthetic_only']['value']})
            for status, response in operation['responses'].items():
                media = response['content']['application/json']
                embedded.append({'service': service, 'operation': method.upper() + ' ' + path, 'direction': 'response', 'http_status': int(status), 'schema': media['schema'], 'value': media['examples']['synthetic_only']['value']})
checks.append({'name': 'embedded_examples_exactly_match_bundle', 'passed': embedded == bundle['examples'] and bundle['tag'] == 'SYNTHETIC ONLY'})
for index, row in enumerate(bundle['examples']):
    try:
        document = documents[row['service']]
        schema = {**row['schema'], 'components': document['components']}
        schema = json.loads(json.dumps(schema), parse_float=Decimal)
        instance = json.loads(json.dumps(row['value']), parse_float=Decimal)
        errors = list(Draft202012Validator(schema, format_checker=FormatChecker()).iter_errors(instance))
        checks.append({'name': 'example_' + str(index), 'passed': not errors, **({'error': '; '.join(e.message for e in errors)} if errors else {})})
    except Exception as exc:
        checks.append({'name': 'example_' + str(index), 'passed': False, 'error': str(exc)})

fixtures = json.loads((OUT / 'semantic-fixtures.json').read_text(encoding='utf-8'))
for row in fixtures['cases']:
    try:
        actual = check_case(row)
        checks.append({'name': 'semantic_' + row['name'], 'passed': actual == row['expected'], 'actual': actual, 'expected': row['expected']})
    except Exception as exc:
        checks.append({'name': 'semantic_' + row['name'], 'passed': False, 'error': str(exc)})

# Test referensi dijalankan sungguh, bukan summary sintetis.
stream = io.StringIO()
suite = unittest.defaultTestLoader.discover(str(Path(__file__).parent), pattern='test_reference.py')
result = unittest.TextTestRunner(stream=stream, verbosity=2).run(suite)
checks.append({'name': 'reference_unit_tests', 'passed': result.wasSuccessful(), 'output': stream.getvalue()})
failures = [row for row in checks if not row['passed']]
report = {
    'scope': 'offline_structure_and_reference_semantics_only',
    'generated_at': datetime.now(timezone.utc).isoformat(),
    'decision_sha256': hashlib.sha256(decision_path.read_bytes()).hexdigest(),
    'artifact_sha256': {name: hashlib.sha256((OUT / name).read_bytes()).hexdigest() for name in ['app.openapi.yaml', 'ai.openapi.yaml', 'examples.json', 'semantic-fixtures.json']},
    'versions': {name: importlib.metadata.version(name) for name in ['openapi-spec-validator', 'jsonschema', 'PyYAML']},
    'counts': {'documents': len(documents), 'operations': sum(len(methods) for doc in documents.values() for methods in doc['paths'].values()), 'examples': len(bundle['examples']), 'semantic_cases': len(fixtures['cases']), 'semantic_by_kind': dict(Counter(row['kind'] for row in fixtures['cases'])), 'unit_tests': result.testsRun, 'unit_failures': len(result.failures), 'unit_errors': len(result.errors), 'checks': len(checks), 'passed': len(checks) - len(failures), 'failed': len(failures)},
    'not_tested': ['HTTP handlers', 'actual server authentication/authorization', 'DB persistence/concurrency', 'runtime idempotency', 'model training/inference metrics', 'provider/account/key/model access', 'LAN or deployment', 'actual analytics or UMKM UAT'],
    'checks': checks,
}
(OUT / 'validation-report.json').write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding='utf-8')
print(json.dumps(report['counts'], ensure_ascii=False))
for failure in failures:
    print(json.dumps(failure, ensure_ascii=False))
sys.exit(1 if failures else 0)
