from decimal import Decimal
from pathlib import Path
from typing import Literal
from zoneinfo import ZoneInfo

from pydantic import Field, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_ignore_empty=True, extra="ignore", hide_input_in_errors=True)
    nvidia_api_key: SecretStr = SecretStr("")
    nvidia_base_url: str = "https://integrate.api.nvidia.com/v1"
    nvidia_model: str = "moonshotai/kimi-k3.1-pro"
    nvidia_mode: Literal["auto", "native", "json"] = "auto"
    nvidia_reasoning_effort: Literal["low", "high", "max"] = "low"
    nvidia_nemotron_reasoning_effort: Literal['none','low','high'] = 'none'
    tavily_api_key: SecretStr = SecretStr("")
    fonnte_api_token: SecretStr = SecretStr("")
    fonnte_api_url: str = "https://api.fonnte.com/send"
    fonnte_target_phone: SecretStr = SecretStr("")
    fonnte_recipient_allowlist: SecretStr = SecretStr("")
    telegram_bot_token: SecretStr = SecretStr("")
    telegram_chat_id: SecretStr = SecretStr("")
    telegram_recipient_allowlist: SecretStr = SecretStr("")
    notification_provider: Literal["fonnte", "telegram", "both"] = "fonnte"
    notification_enabled: bool = False
    notification_consent_confirmed: bool = False
    notification_max_analysis_age_hours: int = Field(24, ge=1, le=72)
    scheduler_enabled: bool = False
    scheduler_profile: Literal['controlled', 'controlled-demo', 'scheduled-live', 'scheduled-research'] = 'controlled'
    scheduler_runtime: Path | None = None
    scheduler_consent_path: Path | None = None
    scheduler_misfire_grace_seconds: int = Field(120, ge=0, le=900)
    scheduler_recovery_attempts: int = Field(0, ge=0, le=2)
    scheduler_recovery_delay_seconds: int = Field(60, ge=1, le=600)
    notification_policy_path: Path | None = None
    timezone: str = "Asia/Jakarta"
    market_analysis_schedule: str = "06:00,12:00,18:00"
    agent_max_iterations: int = Field(10, ge=1, le=30)
    agent_max_search_calls: int = Field(8, ge=1, le=20)
    agent_max_search_results: int = Field(3, ge=1, le=5)
    agent_timeout_seconds: int = Field(600, ge=1, le=600)
    agent_max_tokens: int = Field(24000, ge=100, le=100000)
    agent_max_output_tokens: int = Field(4096, ge=100, le=8000)
    article_max_chars: int = Field(6000, ge=100, le=12000)
    news_lookback_days: int = Field(7, ge=1, le=30)
    request_timeout_seconds: float = Field(90, gt=0, le=120)
    provider_connect_timeout_seconds: float = Field(10, gt=0, le=30)
    nvidia_read_timeout_seconds: float | None = Field(None, gt=0, le=120)
    dry_run: bool = True
    ai_service_token: SecretStr = SecretStr("")
    market_db_path: Path = Path(".rinainsight/insights.sqlite3")
    market_catalog_path: Path | None = None
    market_catalog_authorized: bool = False
    market_catalog_max_products: int = Field(100, ge=1, le=500)
    pricing_rounding: Decimal = Field(Decimal("500"), gt=0)
    pricing_min_margin: Decimal = Field(Decimal("0.05"), ge=0, lt=1)
    pricing_target_margin: Decimal | None = Field(None, ge=0, lt=1)
    pricing_scenario_percent: Decimal | None = Field(None, gt=-100, le=100)
    pricing_scenario_reason: str = Field("", max_length=300)
    market_engine_version: Literal['1.0','2.0'] = '2.0'
    market_catalog_max_age_hours: int = Field(24,ge=1,le=168)
    market_scenario_policy_path: Path | None = None
    market_scenario_policy_authorized: bool = False
    pricing_max_change_percent: Decimal | None = Field(None,gt=0,le=100)
    pricing_policy_version: str = 'advisory-v2-review-required'
    agent_max_model_calls: int = Field(12, ge=1, le=30)
    agent_max_web_requests: int = Field(24, ge=1, le=60)
    agent_max_resume_attempts: int = Field(2, ge=0, le=3)
    recovery_max_age_seconds: int = Field(3600, ge=60, le=86400)
    provider_retry_attempts: int = Field(3, ge=1, le=3)
    provider_circuit_threshold: int = Field(3, ge=1, le=6)
    provider_circuit_cooldown_seconds: int = Field(60, ge=1, le=600)
    provider_retry_max_delay: float = Field(30, gt=0, le=60)
    market_snapshot_mode: Literal['synthetic_fixture','authorized_development_export','actual_authorized'] | None = None
    market_pricing_policy_path: Path | None = None
    market_pricing_policy_authorized: bool = False
    pricing_numeric_authorized: bool = True
    pricing_tariff_policies: dict = Field(default_factory=dict)

    @field_validator("timezone")
    @classmethod
    def timezone_exists(cls, value):
        ZoneInfo(value)
        return value

    @field_validator("market_analysis_schedule")
    @classmethod
    def schedule_valid(cls, value):
        normalized = set()
        for entry in value.split(","):
            hour, minute = entry.split(":")
            if not (0 <= int(hour) <= 23 and 0 <= int(minute) <= 59):
                raise ValueError("Invalid daily schedule")
            normalized.add(f'{int(hour):02}:{int(minute):02}')
        if not 1 <= len(normalized) <= 24:
            raise ValueError('Daily schedule must contain 1 to 24 times')
        return ','.join(sorted(normalized))

    @field_validator("nvidia_base_url")
    @classmethod
    def trusted_nvidia(cls, value):
        # Explicit allowlist prevents accidental transmission of API keys elsewhere.
        if value.rstrip("/") != "https://integrate.api.nvidia.com/v1":
            raise ValueError("Unapproved NVIDIA origin")
        return value.rstrip("/")

    @field_validator("fonnte_api_url")
    @classmethod
    def trusted_fonnte(cls, value):
        if value != "https://api.fonnte.com/send":
            raise ValueError("Unapproved Fonnte endpoint")
        return value

    @model_validator(mode="after")
    def scenario_and_margin(self):
        if self.pricing_scenario_percent is not None and not self.pricing_scenario_reason.strip():
            raise ValueError("An authorized scenario requires an explicit reason")
        if self.pricing_target_margin is not None and self.pricing_target_margin < self.pricing_min_margin:
            raise ValueError("Target margin below minimum")
        return self


class SafeError(Exception):
    """Only a fixed, non-sensitive code crosses the service boundary."""
    def __init__(self, code: str, diagnostics=None):
        self.code = code
        self.diagnostics = diagnostics or {}
        super().__init__(code)


def require_secret(value: SecretStr, name: str) -> str:
    if not value.get_secret_value().strip():
        raise SafeError(f"MISSING_{name}")
    return value.get_secret_value()
