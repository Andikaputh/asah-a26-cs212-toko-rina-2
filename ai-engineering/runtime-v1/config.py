"""Server-only configuration. No dotenv auto-discovery or credential file reads."""
from dataclasses import dataclass, field
from typing import Mapping

@dataclass(frozen=True)
class Settings:
    topology: str = 'local'
    host: str = '127.0.0.1'
    port: int = 8011
    public_base_url: str = ''
    service_token: str | None = field(default=None, repr=False)
    provider_key: str | None = field(default=None, repr=False)
    provider: str = 'Gemini'
    provider_model: str = 'gemini-3.8-flash'
    provider_enabled: bool = False
    provider_daily_budget: int = 0
    provider_timeout_seconds: int = 15
    provider_automatic_retries: int = 0

    @classmethod
    def from_env(cls, env: Mapping[str, str]) -> 'Settings':
        import re
        from urllib.parse import urlsplit
        topology = env.get('AI_TOPOLOGY', 'local')
        host = env.get('AI_HOST', '127.0.0.1')
        public_url = env.get('AI_PUBLIC_BASE_URL', '')
        if topology not in {'local', 'public'}:
            raise ValueError('AI_TOPOLOGY must be local or public')
        if host not in {'127.0.0.1', '0.0.0.0'}:
            raise ValueError('AI_HOST must be 127.0.0.1 or 0.0.0.0')
        if topology == 'local' and host != '127.0.0.1':
            raise ValueError('Local scaffold only binds loopback; LAN requires separate review')
        url = urlsplit(public_url)
        if topology == 'public' and (url.scheme != 'https' or not url.hostname or
                                     url.username or url.password or url.query or url.fragment):
            raise ValueError('Public topology needs a credential-free HTTPS base URL')
        if topology == 'local' and public_url:
            raise ValueError('Local topology must not advertise a public base URL')
        try:
            port = int(env.get('AI_PORT', '8011'))
            budget = int(env.get('AI_PROVIDER_DAILY_BUDGET', '0'))
        except ValueError:
            raise ValueError('AI_PORT and AI_PROVIDER_DAILY_BUDGET must be integers') from None
        if not 1 <= port <= 65535 or budget < 0:
            raise ValueError('AI_PORT or AI_PROVIDER_DAILY_BUDGET outside allowed range')
        enabled = env.get('AI_PROVIDER_ENABLED', 'false')
        if enabled not in {'true', 'false'}:
            raise ValueError('AI_PROVIDER_ENABLED must be true or false')
        token = env.get('AI_SERVICE_TOKEN') or None
        key = env.get('GEMINI_API_KEY') or None
        if token is not None and not re.fullmatch(r'[0-9a-f]{64}', token):
            raise ValueError('AI_SERVICE_TOKEN must be a generated 256-bit lowercase hex token')
        if key is not None and token == key:
            raise ValueError('Service token must differ from provider credential')
        if env.get('AI_PROVIDER', 'Gemini') != 'Gemini' or env.get('AI_PROVIDER_MODEL', 'gemini-3.8-flash') != 'gemini-3.8-flash':
            raise ValueError('Provider/model must match canonical v1 decision; access is unverified')
        return cls(topology=topology, host=host, port=port, public_base_url=public_url,
                   service_token=token, provider_key=key, provider_enabled=enabled == 'true',
                   provider_daily_budget=budget)
