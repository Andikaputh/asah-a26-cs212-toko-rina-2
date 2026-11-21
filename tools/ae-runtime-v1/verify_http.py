"""Real loopback HTTP smoke tests. Starts child services and always stops them."""
import contextlib
import datetime
import json
import os
from pathlib import Path
import secrets
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request
import uuid
from jsonschema import Draft202012Validator, FormatChecker
import yaml

ROOT = Path(__file__).resolve().parents[2]
RUNTIME = ROOT / 'ai-engineering/runtime-v1'
RESULTS = []
CONTRACT = yaml.safe_load((ROOT / 'contracts/v1/api/ai.openapi.yaml').read_text(encoding='utf-8'))
OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}))

@contextlib.contextmanager
def service(extra):
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        port = sock.getsockname()[1]
    env = {k: os.environ[k] for k in ('SYSTEMROOT', 'WINDIR', 'PATH', 'TEMP', 'TMP') if k in os.environ}
    env.update({'AI_PORT': str(port), 'PYTHONUNBUFFERED': '1', **extra})
    child = subprocess.Popen([sys.executable, str(RUNTIME / 'run.py')], env=env,
                             stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    base = f'http://127.0.0.1:{port}'
    try:
        for _ in range(150):
            if child.poll() is not None:
                raise AssertionError('Service exited before HTTP readiness')
            try:
                with OPENER.open(base + '/health', timeout=0.3) as response:
                    if response.status == 200:
                        break
            except (OSError, urllib.error.URLError):
                time.sleep(0.1)
        else:
            raise AssertionError('Service did not become HTTP ready')
        yield base
    finally:
        if os.name == 'nt' and child.poll() is None:
            # Windows venv launcher owns a second Python process. Stop the tree,
            # not just its launcher, before asserting that the listener is gone.
            subprocess.run(['taskkill', '/PID', str(child.pid), '/T', '/F'],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=False)
        else:
            child.terminate()
        try:
            child.wait(timeout=5)
        except subprocess.TimeoutExpired:
            child.kill()
            child.wait(timeout=5)
        assert child.poll() is not None, 'Child must be stopped'
        for _ in range(20):
            with socket.socket() as stopped_socket:
                stopped_socket.settimeout(0.3)
                if stopped_socket.connect_ex(('127.0.0.1', port)) != 0:
                    break
            time.sleep(0.1)
        else:
            raise AssertionError('Test listener must be closed')


def check(base, name, path, expected, payload=None, token=None, method=None, raw=None, content_type='application/json'):
    data = raw if raw is not None else (json.dumps(payload).encode() if payload is not None else None)
    headers = {'Content-Type': content_type}
    if token:
        headers['Authorization'] = 'Bearer ' + token
    req = urllib.request.Request(base + path, data=data, headers=headers, method=method)
    start = time.perf_counter()
    try:
        response = OPENER.open(req, timeout=3)
    except urllib.error.HTTPError as error:
        response = error
    with response:
        status = response.status
        body = json.loads(response.read())
        challenge = response.headers.get('WWW-Authenticate')
    assert status == expected, f'{name}: expected {expected}, received {status}'
    schema_name = 'HealthResponse' if status == 200 else 'Error'
    Draft202012Validator({'$ref':'#/components/schemas/' + schema_name,
                           'components':CONTRACT['components']}, format_checker=FormatChecker()).validate(body)
    uuid.UUID(body['request_id'])
    assert set(body) == ({'data', 'request_id'} if status == 200 else {'error', 'request_id'})
    if status != 200:
        codes = {400:'invalid_request',401:'unauthorized',404:'not_found',413:'payload_too_large',422:'validation_error',503:'service_unavailable'}
        assert body['error']['code'] == codes[status], name
        assert set(body['error']) == {'code', 'message'}
    if status == 401:
        assert challenge == 'Bearer'
    if token:
        assert token not in json.dumps(body), 'Secret must not be reflected'
    RESULTS.append({'name': name, 'path': path, 'http_status': status,
                    'duration_ms': round((time.perf_counter()-start)*1000, 3), 'response': body})
    return body


def main():
    RESULTS.clear()
    (Path(__file__).parent / 'http-results.json').unlink(missing_ok=True)
    with service({}) as base:
        body = check(base, 'public_health', '/health', 200)
        assert body['data'] == {'status':'ok', 'service':'ai', 'version':'1.0.0'}
        check(base, 'auth_unconfigured_intent', '/predict-intent', 503, {'text':'SYNTHETIC ONLY'})
        check(base, 'auth_unconfigured_draft', '/generate-draft', 503, {'text':'SYNTHETIC ONLY', 'catalog':[]})
    token = secrets.token_hex(32)
    with service({'AI_SERVICE_TOKEN': token}) as base:
        for path in ('/predict-intent', '/generate-draft'):
            check(base, 'missing_bearer_' + path, path, 401, {'text':'SYNTHETIC ONLY'})
            check(base, 'wrong_bearer_' + path, path, 401, {'text':'SYNTHETIC ONLY'}, secrets.token_hex(32))
        check(base, 'model_not_trained', '/predict-intent', 503, {'text':'SYNTHETIC ONLY'}, token)
        check(base, 'provider_disabled', '/generate-draft', 503,
              {'text':'SYNTHETIC ONLY', 'catalog':[{'product_id':'synthetic-semen','name':'SYNTHETIC ONLY semen','unit':'sak'}]}, token)
        check(base, 'unknown_query', '/health?debug=true', 400)
        check(base, 'health_rejects_body', '/health', 400, method='GET', raw=b'{}')
        check(base, 'missing_route', '/not-a-route', 404)
        check(base, 'malformed_json', '/predict-intent', 400, token=token, raw=b'{')
        check(base, 'invalid_utf8', '/predict-intent', 400, token=token, raw=b'\xff')
        check(base, 'nonfinite_json', '/predict-intent', 400, token=token, raw=b'{"text":NaN}')
        check(base, 'duplicate_json_key', '/predict-intent', 400, token=token, raw=b'{"text":"a","text":"b"}')
        check(base, 'wrong_content_type', '/predict-intent', 400, token=token, raw=b'{}', content_type='text/plain')
        for name, payload in [('empty_text',{'text':' '}), ('too_long',{'text':'a'*1001}),
                              ('unknown_field',{'text':'SYNTHETIC ONLY','customer_alias':'not forwarded'}),
                              ('wrong_text_type',{'text':3}), ('missing_text',{})]:
            check(base, name, '/predict-intent', 422, payload, token)
        check(base, 'body_cap', '/predict-intent', 413, token=token, raw=b' '*65537)
        check(base, 'catalog_price_forbidden', '/generate-draft', 422,
              {'text':'SYNTHETIC ONLY','catalog':[{'product_id':'synthetic-semen','name':'SYNTHETIC ONLY','unit':'sak','unit_price':1000}]}, token)
        check(base, 'catalog_empty', '/generate-draft', 422, {'text':'SYNTHETIC ONLY','catalog':[]}, token)
    with service({'AI_TOPOLOGY':'public','AI_PUBLIC_BASE_URL':'https://ai.example.invalid',
                  'AI_SERVICE_TOKEN':token}) as base:
        check(base, 'public_config_loopback_only_not_deployed', '/health', 200)
    for name, provider_env, message in [
        ('provider_key_missing', {'AI_PROVIDER_ENABLED':'true'}, 'credential is not configured'),
        ('provider_budget_zero', {'AI_PROVIDER_ENABLED':'true','GEMINI_API_KEY':secrets.token_hex(32)}, 'budget is zero'),
        ('provider_adapter_unimplemented', {'AI_PROVIDER_ENABLED':'true','GEMINI_API_KEY':secrets.token_hex(32),'AI_PROVIDER_DAILY_BUDGET':'1'}, 'not implemented'),
    ]:
        with service({'AI_SERVICE_TOKEN': token, **provider_env}) as base:
            body = check(base, name, '/generate-draft', 503,
                         {'text':'SYNTHETIC ONLY','catalog':[{'product_id':'synthetic-semen','name':'SYNTHETIC ONLY','unit':'sak'}]}, token)
            assert message in body['error']['message']
            if 'GEMINI_API_KEY' in provider_env:
                check(base, name + '_provider_key_is_not_service_bearer', '/predict-intent', 401,
                      {'text':'SYNTHETIC ONLY'}, provider_env['GEMINI_API_KEY'])
                assert provider_env['GEMINI_API_KEY'] not in json.dumps(RESULTS), 'No provider secret in evidence'
    report = {'observed_at': datetime.datetime.now(datetime.timezone.utc).isoformat(),
              'transport': 'real HTTP over IPv4 loopback, child Uvicorn process',
              'provider_calls': 0, 'lan_other_device_verified': False, 'public_deployment_verified': False,
              'all_children_stopped': True, 'passed': len(RESULTS), 'results': RESULTS}
    output = Path(__file__).parent / 'http-results.json'
    output.write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
    print(json.dumps({k:v for k,v in report.items() if k != 'results'}, indent=2))

if __name__ == '__main__':
    main()
