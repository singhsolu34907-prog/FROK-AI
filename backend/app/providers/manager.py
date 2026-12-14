from .groq import GroqProvider
from fastapi import HTTPException

from ..config import get_settings
from .base import AIProvider


_provider: AIProvider | None = None


def get_provider() -> AIProvider:
    global _provider
    if _provider is not None:
        return _provider
    settings = get_settings()
    if settings.ai_provider == "groq" and settings.groq_api_key:
        _provider = GroqProvider(settings.groq_api_key, settings.groq_model)
    else:
        raise HTTPException(
            status_code=503,
            detail={
                "error": "provider_not_configured",
                "message": "Check AI_PROVIDER and the server API key.",
            },
        )
    return _provider


def reset_provider() -> None:
    """Test hook."""
    global _provider
    _provider = None
