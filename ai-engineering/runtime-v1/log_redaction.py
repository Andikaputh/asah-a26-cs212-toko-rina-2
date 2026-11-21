"""Safe logging helpers for future provider probes. No network, no file reads."""
import re
from typing import Iterable

_PATTERNS = [
    (re.compile(r'AIza[0-9A-Za-z_\-]{30,}'), '[REDACTED_API_KEY]'),
    (re.compile(r'(?i)(bearer\s+)[A-Za-z0-9._\-]{16,}'), r'\1[REDACTED]'),
    (re.compile(r'(?i)((?:api[_-]?key|token|key|secret)\s*[=:]\s*)[^\s&"\']{8,}'), r'\1[REDACTED]'),
    (re.compile(r'\b[0-9a-f]{64}\b'), '[REDACTED_TOKEN]'),
    (re.compile(r'[\w.+\-]+@[\w\-]+\.[\w.\-]+'), '[REDACTED_EMAIL]'),
    (re.compile(r'(?<!\d)(?:\+?62|0)8\d{7,11}(?!\d)'), '[REDACTED_PHONE]'),
]

def redact_text(text: str, known_secrets: Iterable[str] = ()) -> str:
    out = str(text)
    for s in known_secrets:
        if s:
            out = out.replace(s, '[REDACTED]')
    for pat, repl in _PATTERNS:
        out = pat.sub(repl, out)
    return out

def safe_provider_log_entry(*, status, latency_ms, error_code=None, error_message=None,
                            prompt='', response_body='', known_secrets=()):
    """Metadata only: prompt/response bodies are never stored, only their length."""
    return {
        'status': status,
        'latency_ms': latency_ms,
        'error_code': error_code,
        'error_message': redact_text(error_message, known_secrets) if error_message else None,
        'prompt_chars': len(prompt or ''),
        'response_chars': len(response_body or ''),
        'synthetic_result_claimed': False,
    }
