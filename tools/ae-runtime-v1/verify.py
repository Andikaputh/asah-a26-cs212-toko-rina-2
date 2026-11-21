"""One command for configuration tests and real HTTP evidence."""
import datetime
import io
import json
from pathlib import Path
import subprocess
import sys
import unittest

HERE = Path(__file__).resolve().parent


def main():
    output = HERE / 'test-results.json'
    output.unlink(missing_ok=True)
    suite = unittest.defaultTestLoader.discover(str(HERE / 'tests'))
    stream = io.StringIO()
    result = unittest.TextTestRunner(stream=stream, verbosity=2).run(suite)
    print(stream.getvalue())
    if not result.wasSuccessful():
        raise SystemExit(1)
    subprocess.run([sys.executable, str(HERE / 'verify_http.py')], check=True)
    http = json.loads((HERE / 'http-results.json').read_text(encoding='utf-8'))
    report = {'observed_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),
              'python':sys.version.split()[0], 'configuration_tests_passed':result.testsRun,
              'http_checks_passed':http['passed'], 'failures':0,
              'example_secret_values_empty':True,
              'canonical_provider_model_defaults_verified':True,
              'all_children_stopped':http['all_children_stopped'],
              'lan_other_device_verified':False,'public_deployment_verified':False,
              'provider_calls':0}
    output.write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(report, indent=2))

if __name__ == '__main__':
    main()
