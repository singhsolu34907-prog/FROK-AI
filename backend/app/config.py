from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "FORK AI API"
    version: str = "0.1.0"
    debug: bool = False

    groq_api_key: str = ""
    groq_model: str = "openai/gpt-oss-20b"
    ai_provider: str = "groq"
    database_url: str = ""
    razorpay_key_id: str = ""
    razorpay_key_secret: str = ""
    razorpay_plan_id: str = ""
    razorpay_webhook_secret: str = ""

    # Limits
    max_text_length: int = 20_000
    max_variants: int = 6
    max_custom_instruction_length: int = 500
    generate_timeout_seconds: float = 25.0
    rate_limit_per_minute: int = 30

    auth_required: bool = True

    # CORS — the extension calls from chrome-extension:// origins.
    cors_allow_origin_regex: str = r"^chrome-extension://[a-p]{32}$"


@lru_cache
def get_settings() -> Settings:
    return Settings()
