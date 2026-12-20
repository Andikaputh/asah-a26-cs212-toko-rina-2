"""Redact provider credentials/recipient identifiers from library log messages.
Do not install HTTP body or private-reasoning logging in the host application.
"""
import logging
import re


class ProviderRedaction(logging.Filter):
    def __init__(self, cfg):
        super().__init__()
        self.secrets = {v.get_secret_value() for name in (
            "nvidia_api_key", "tavily_api_key", "fonnte_api_token", "telegram_bot_token",
            "ai_service_token", "fonnte_target_phone", "telegram_chat_id")
            if (v := getattr(cfg, name)).get_secret_value()}

    def filter(self, record):
        message = record.getMessage()
        if "reasoning_content" in message:
            message = "Provider protocol payload omitted (private reasoning)."
        for secret in self.secrets:
            message = message.replace(secret, "[REDACTED]")
        message = re.sub(r"(api\.telegram\.org/bot)[^/\s]+", r"\1[REDACTED]", message)
        record.msg, record.args = message, ()
        # Never format a provider exception traceback containing raw request URLs.
        if record.exc_info:
            record.exc_info, record.exc_text = None, None
        return True


def protect_provider_logs(cfg):
    filter_ = ProviderRedaction(cfg)
    for name in ("httpx", "httpcore", "httpcore.connection", "httpcore.http11", "httpcore.http2", "openai", "openai._base_client"):
        logger = logging.getLogger(name)
        # Keep one filter per config instance/client lifecycle. Multiple credential
        # sets on an existing host remain redacted without replacing host handlers.
        existing = next((f for f in logger.filters if isinstance(f, ProviderRedaction)), None)
        if existing:
            existing.secrets.update(filter_.secrets)
        else:
            logger.addFilter(filter_)
