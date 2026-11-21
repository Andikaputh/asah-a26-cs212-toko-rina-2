import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / 'ai-engineering/runtime-v1'))

class ConfigTests(unittest.TestCase):
    def test_safe_defaults(self):
        try:
            from config import Settings
        except ImportError:
            self.fail('Typed environment loader is not implemented')
        settings = Settings.from_env({})
        self.assertEqual(settings.topology, 'local')
        self.assertEqual(settings.host, '127.0.0.1')
        self.assertEqual(settings.port, 8011)
        self.assertFalse(settings.provider_enabled)
        self.assertEqual(settings.provider_daily_budget, 0)
        self.assertEqual(settings.provider, 'Gemini')
        self.assertEqual(settings.provider_model, 'gemini-3.8-flash')
        self.assertIsNone(settings.service_token)
        self.assertIsNone(settings.provider_key)

    def test_explicit_env_and_secret_separation(self):
        from config import Settings
        import secrets
        token, key = secrets.token_hex(32), secrets.token_hex(32)
        settings = Settings.from_env({'AI_SERVICE_TOKEN': token, 'GEMINI_API_KEY': key,
                                      'AI_PORT': '8012', 'AI_TOPOLOGY': 'public',
                                      'AI_PUBLIC_BASE_URL': 'https://ai.example.invalid'})
        self.assertTrue(settings.service_token == token, 'service secret was not loaded')
        self.assertTrue(settings.provider_key == key, 'provider secret was not loaded')
        self.assertEqual(settings.port, 8012)
        self.assertTrue(token not in repr(settings), 'service secret must be redacted')
        self.assertTrue(key not in repr(settings), 'provider secret must be redacted')
        for env in [
            {'AI_SERVICE_TOKEN': 'weak'},
            {'AI_SERVICE_TOKEN': token, 'GEMINI_API_KEY': token},
            {'AI_PORT': 'abc'}, {'AI_PORT': '0'}, {'AI_PORT': '65536'},
            {'AI_PROVIDER_ENABLED': 'yes'}, {'AI_PROVIDER_DAILY_BUDGET': '-1'},
            {'AI_TOPOLOGY': 'unknown'}, {'AI_TOPOLOGY': 'public'},
            {'AI_TOPOLOGY': 'public', 'AI_PUBLIC_BASE_URL': 'http://ai.example.invalid'},
            {'AI_HOST': '0.0.0.0'},
            {'AI_PROVIDER': 'other'}, {'AI_PROVIDER_MODEL': 'invented'},
        ]:
            with self.subTest(fields=sorted(env)):
                with self.assertRaises(ValueError) as caught:
                    Settings.from_env(env)
                self.assertTrue(token not in str(caught.exception), 'error must not expose service secret')
                self.assertTrue(key not in str(caught.exception), 'error must not expose provider secret')

    def test_examples_and_canonical_defaults(self):
        import json
        from config import Settings
        decision = json.loads((ROOT / 'contracts/v1/Keputusan_Teknis_v1.json').read_text(encoding='utf-8'))
        for filename in ('.env.example', '.env.public.example'):
            text = (ROOT / 'ai-engineering/runtime-v1' / filename).read_text(encoding='utf-8')
            env = dict(line.split('=', 1) for line in text.splitlines() if line and not line.startswith('#'))
            self.assertTrue(env['AI_SERVICE_TOKEN'] == '')
            self.assertTrue(env['GEMINI_API_KEY'] == '')
            settings = Settings.from_env(env)
            self.assertEqual(settings.provider, decision['stack']['genai_provider'])
            self.assertEqual(settings.provider_model, decision['stack']['genai_model'])
            self.assertEqual(settings.provider_timeout_seconds, decision['ai_contract']['provider_timeout_seconds'])
            self.assertEqual(settings.provider_automatic_retries, decision['ai_contract']['provider_automatic_retries'])
            self.assertFalse(settings.provider_enabled)
            self.assertEqual(settings.provider_daily_budget, 0)

if __name__ == '__main__':
    unittest.main()
