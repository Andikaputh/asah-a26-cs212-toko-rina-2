"""Provider access preflight: classify a real access probe honestly.

Scope: only checks whether the provider endpoint is reachable and whether a
credential is accepted. It never generates intent labels, drafts, or any model
output, and never claims access that a real HTTP 200 did not return.
"""
from dataclasses import dataclass, field
from typing import Callable, Iterable, Optional

from log_redaction import redact_text

DEFAULT_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models'
DEFAULT_TIMEOUT_SECONDS = 15

_NEXT_ACTION = {
    'network_unreachable': 'Periksa jaringan/firewall/DNS dari host ini, lalu ulangi probe.',
    'access_denied_no_credential': 'Butuh keputusan pemilik: sediakan API key provider di secret store server, bukan di frontend/Git.',
    'credential_rejected': 'Key ada tetapi ditolak. Periksa key aktif, project/billing, dan nama model canonical.',
    'quota_or_budget_exhausted': 'Kuota atau budget habis. Tetapkan batas harian sebelum mencoba lagi.',
    'access_granted': 'Akses terbukti. Lanjutkan implementasi adapter dengan batas budget dan log tersamar.',
    'inconclusive': 'Respons tidak cukup untuk menyimpulkan akses akun. Ulangi dengan credential eksplisit.',
    'unexpected_status': 'Status di luar dugaan. Simpan metadata tersamar dan tanyakan ke Boni/Fajral sebelum mencoba lagi.',
}


@dataclass(frozen=True)
class ProbeOutcome:
    category: str
    status: Optional[int]
    endpoint_reachable: bool
    access_granted: bool
    credential_used: bool
    latency_ms: Optional[int] = None
    body_chars: int = 0
    detail: str = ''
    model_response_text: None = None
    next_action: str = ''
    synthetic_result_claimed: bool = field(default=False)

    def as_dict(self) -> dict:
        return {
            'category': self.category,
            'status': self.status,
            'endpoint_reachable': self.endpoint_reachable,
            'access_granted': self.access_granted,
            'credential_used': self.credential_used,
            'latency_ms': self.latency_ms,
            'body_chars': self.body_chars,
            'detail': self.detail,
            'model_response_text': self.model_response_text,
            'next_action': self.next_action,
            'synthetic_result_claimed': self.synthetic_result_claimed,
        }


def classify_probe(*, status: Optional[int], body: str, credential_used: bool,
                   transport_error: str = '', latency_ms: Optional[int] = None,
                   known_secrets: Iterable[str] = ()) -> ProbeOutcome:
    body = body or ''
    if transport_error or status is None:
        category, reachable, granted = 'network_unreachable', False, False
        detail = redact_text(transport_error or 'no response', known_secrets)
    elif status == 200:
        if credential_used:
            category, reachable, granted = 'access_granted', True, True
        else:
            category, reachable, granted = 'inconclusive', True, False
        detail = 'HTTP 200'
    elif status in (401, 403):
        category = 'credential_rejected' if credential_used else 'access_denied_no_credential'
        reachable, granted, detail = True, False, redact_text(body[:200], known_secrets)
    elif status == 400:
        category, reachable, granted = 'credential_rejected', True, False
        detail = redact_text(body[:200], known_secrets)
    elif status == 429:
        category, reachable, granted = 'quota_or_budget_exhausted', True, False
        detail = redact_text(body[:200], known_secrets)
    else:
        category, reachable, granted = 'unexpected_status', True, False
        detail = redact_text(body[:200], known_secrets)
    return ProbeOutcome(category=category, status=status, endpoint_reachable=reachable,
                        access_granted=granted, credential_used=credential_used,
                        latency_ms=latency_ms, body_chars=len(body), detail=detail,
                        next_action=_NEXT_ACTION[category])


def _urllib_transport(url: str, headers: dict, timeout: int):
    import urllib.error, urllib.request
    req = urllib.request.Request(url, headers=headers, method='GET')
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status, resp.read(4096).decode('utf-8', 'replace')
    except urllib.error.HTTPError as exc:
        return exc.code, exc.read(4096).decode('utf-8', 'replace')


def run_probe(*, api_key: Optional[str] = None, endpoint: str = DEFAULT_ENDPOINT,
              transport: Callable = _urllib_transport,
              timeout: int = DEFAULT_TIMEOUT_SECONDS) -> ProbeOutcome:
    """Credential travels in a header only, never in the URL or query string."""
    import time
    headers = {'accept': 'application/json'}
    if api_key:
        headers['x-goog-api-key'] = api_key
    started = time.monotonic()
    try:
        status, body = transport(endpoint, headers, timeout)
        error = ''
    except Exception as exc:  # transport/network failures stay actionable, not fatal
        status, body, error = None, '', f'{type(exc).__name__}: {exc}'
    latency = int((time.monotonic() - started) * 1000)
    return classify_probe(status=status, body=body, credential_used=bool(api_key),
                          transport_error=error, latency_ms=latency,
                          known_secrets=[api_key] if api_key else [])
