from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator

Mode = Literal["rewrite", "improve", "creative", "reply", "tone", "custom"]

DEFAULT_VARIANTS = ["professional", "friendly", "concise"]


class GenerateRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=20_000)
    mode: Mode = "rewrite"
    variants: list[str] = Field(default_factory=lambda: list(DEFAULT_VARIANTS), min_length=1, max_length=6)
    language: str = Field(default="auto", max_length=20)
    custom_instruction: Optional[str] = Field(default=None, max_length=500)

    @field_validator("text")
    @classmethod
    def text_not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("text must not be empty or whitespace-only")
        return v

    @field_validator("variants")
    @classmethod
    def variants_clean(cls, v: list[str]) -> list[str]:
        cleaned = [x.strip().lower() for x in v if x and x.strip()]
        if not cleaned:
            raise ValueError("at least one variant is required")
        return cleaned

    @field_validator("custom_instruction")
    @classmethod
    def instruction_clean(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not v.strip():
            return None
        return v


class RegenerateRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=20_000)
    mode: Mode = "rewrite"
    variant: str = Field(..., min_length=1, max_length=50)
    language: str = Field(default="auto", max_length=20)
    custom_instruction: Optional[str] = Field(default=None, max_length=500)

    @field_validator("text")
    @classmethod
    def text_not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("text must not be empty or whitespace-only")
        return v


class GenerateResult(BaseModel):
    variant: str
    text: str
    error: Optional[str] = None


class TokenUsage(BaseModel):
    prompt_tokens: int = 0
    completion_tokens: int = 0


class GenerateResponse(BaseModel):
    request_id: str
    results: list[GenerateResult]
    provider: str
    usage: TokenUsage = TokenUsage()


class Preferences(BaseModel):
    theme: Literal["dark", "light", "system"] = "dark"
    default_mode: Mode = "rewrite"
    language: str = "auto"
    floating_icon: bool = True
    exclusions: list[str] = Field(default_factory=list)
    store_history: bool = False


class UsageResponse(BaseModel):
    user_id: str
    forks: int
    applied: int
    tokens_used: int
    last_used_at: Optional[str] = None


class ErrorResponse(BaseModel):
    error: str
    message: str
