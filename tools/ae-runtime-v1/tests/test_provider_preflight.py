import sys, unittest, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[3] / 'ai-engineering' / 'runtime-v1'))
from provider_preflight import classify_probe, run_probe, ProbeOutcome

KEY = 'AIza' + 'B' * 35

class ClassifyTests(unittest.TestCase):
    def test_no_credential_403_is_blocked_not_failure_of_network(self):
        o = classify_probe(status=403, body='{"error":{"status":"PERMISSION_DENIED"}}', credential_used=False)
        self.assertEqual(o.category, 'access_denied_no_credential')
        self.assertTrue(o.endpoint_reachable)
        self.assertFalse(o.access_granted)
        self.assertTrue(o.next_action)

    def test_invalid_credential_400(self):
        o = classify_probe(status=400, body='{"error":{"status":"INVALID_ARGUMENT","message":"API key not valid"}}', credential_used=True)
        self.assertEqual(o.category, 'credential_rejected')
        self.assertFalse(o.access_granted)

    def test_quota_429_distinguished(self):
        o = classify_probe(status=429, body='RESOURCE_EXHAUSTED', credential_used=True)
        self.assertEqual(o.category, 'quota_or_budget_exhausted')

    def test_network_failure_is_not_reachable(self):
        o = classify_probe(status=None, body='', credential_used=False, transport_error='getaddrinfo failed')
        self.assertEqual(o.category, 'network_unreachable')
        self.assertFalse(o.endpoint_reachable)

    def test_only_real_200_grants_access(self):
        o = classify_probe(status=200, body='{"models":[{"name":"models/x"}]}', credential_used=True)
        self.assertEqual(o.category, 'access_granted')
        self.assertTrue(o.access_granted)

    def test_200_without_credential_does_not_claim_account_access(self):
        o = classify_probe(status=200, body='{"models":[]}', credential_used=False)
        self.assertFalse(o.access_granted)
        self.assertEqual(o.category, 'inconclusive')

    def test_outcome_dict_never_contains_secret_or_body(self):
        o = classify_probe(status=400, body=f'bad key {KEY}', credential_used=True, known_secrets=[KEY])
        d = o.as_dict()
        self.assertNotIn(KEY, repr(d))
        self.assertNotIn('body', d)
        self.assertIn('body_chars', d)

class RunProbeTests(unittest.TestCase):
    def test_run_probe_uses_injected_transport_and_sends_no_secret_in_url(self):
        seen = {}
        def fake(url, headers, timeout):
            seen['url'] = url; seen['headers'] = dict(headers)
            return 403, '{"error":{"status":"PERMISSION_DENIED"}}'
        o = run_probe(api_key=None, transport=fake)
        self.assertEqual(o.category, 'access_denied_no_credential')
        self.assertNotIn('key=', seen['url'])
        self.assertNotIn('x-goog-api-key', {k.lower() for k in seen['headers']})

    def test_run_probe_sends_key_in_header_not_url(self):
        seen = {}
        def fake(url, headers, timeout):
            seen['url'] = url; seen['headers'] = dict(headers)
            return 200, '{"models":[{"name":"models/x"}]}'
        o = run_probe(api_key=KEY, transport=fake)
        self.assertNotIn(KEY, seen['url'])
        self.assertEqual(seen['headers']['x-goog-api-key'], KEY)
        self.assertTrue(o.access_granted)
        self.assertNotIn(KEY, repr(o.as_dict()))

    def test_transport_exception_becomes_network_unreachable(self):
        def fake(url, headers, timeout):
            raise OSError('getaddrinfo failed')
        self.assertEqual(run_probe(api_key=None, transport=fake).category, 'network_unreachable')

    def test_probe_never_fabricates_model_output(self):
        def fake(url, headers, timeout):
            return 403, 'denied'
        o = run_probe(api_key=None, transport=fake)
        d = o.as_dict()
        self.assertFalse(d['access_granted'])
        self.assertIsNone(d.get('model_response_text'))

if __name__ == '__main__':
    unittest.main(verbosity=1)
