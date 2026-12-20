"""Explicit NVIDIA request profiles; no automatic model substitution."""
from .config import SafeError

KIMI = 'moonshotai/kimi-k3.1-pro'
NEMOTRON = 'nvidia/nemotron-3.5-super-vl-120b-a12b'
MISTRAL = 'mistralai/mistral-large-4-1t-a52b'
DEVELOPMENT_MODEL = NEMOTRON  # Four successful live capability probes, 2026-12-19.

def request_parameters(cfg):
    if cfg.nvidia_model == KIMI:
        return {'reasoning_effort': cfg.nvidia_reasoning_effort}
    if cfg.nvidia_model == NEMOTRON:
        return {'reasoning_effort': cfg.nvidia_nemotron_reasoning_effort}
    if cfg.nvidia_model == MISTRAL:
        return {'reasoning_effort': 'high'}
    # Explicit unknown models may use the generic protocol, without leaking
    # Kimi-only settings into another model. There is never a fallback selection.
    return {}
