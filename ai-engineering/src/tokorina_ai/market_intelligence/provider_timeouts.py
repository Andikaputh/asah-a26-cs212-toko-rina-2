"""Separate transport timeouts without changing cumulative run/retry budgets."""
import httpx

def nvidia_timeout(cfg):
    return httpx.Timeout(connect=cfg.provider_connect_timeout_seconds,
        read=cfg.nvidia_read_timeout_seconds or cfg.request_timeout_seconds,
        write=15, pool=5)
