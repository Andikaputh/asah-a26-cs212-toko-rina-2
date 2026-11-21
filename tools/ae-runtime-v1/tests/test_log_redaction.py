import sys, unittest, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[3] / 'ai-engineering' / 'runtime-v1'))
from log_redaction import redact_text, safe_provider_log_entry

KEY = 'AIza' + 'A' * 35
TOKEN = 'a' * 64

class RedactionTests(unittest.TestCase):
    def test_google_key_in_url_and_header(self):
        s = redact_text(f'GET https://x/v1?key={KEY} x-goog-api-key: {KEY}')
        self.assertNotIn(KEY, s)
    def test_bearer_and_service_token(self):
        s = redact_text(f'Authorization: Bearer {TOKEN} token={TOKEN}')
        self.assertNotIn(TOKEN, s)
    def test_exact_known_secret(self):
        self.assertNotIn('s3cret-value', redact_text('boom s3cret-value', known_secrets=['s3cret-value']))
    def test_phone_and_email(self):
        s = redact_text('hubungi 081234567890 atau a@b.co')
        self.assertNotIn('081234567890', s); self.assertNotIn('a@b.co', s)
    def test_entry_has_no_prompt_or_response_body(self):
        e = safe_provider_log_entry(status=429, latency_ms=120, error_code='quota',
                                    prompt='SYNTHETIC rahasia', response_body='isi respons')
        text = repr(e)
        self.assertNotIn('rahasia', text); self.assertNotIn('isi respons', text)
        self.assertEqual(e['status'], 429); self.assertIn('prompt_chars', e)
        self.assertFalse(e['synthetic_result_claimed'])
    def test_entry_error_message_redacted(self):
        e = safe_provider_log_entry(status=400, latency_ms=1, error_code='bad', error_message=f'key={KEY}')
        self.assertNotIn(KEY, repr(e))
if __name__ == '__main__':
    unittest.main()
