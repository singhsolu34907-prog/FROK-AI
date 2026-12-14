"""Generation orchestration: parallel variants, timeout, retry, partial failure."""

import asyncio
import uuid

from .config import get_settings
from .providers import get_provider
from .schemas import GenerateRequest, GenerateResponse, GenerateResult, TokenUsage
def estimate_tokens(text):
    return (len(text) + 3) // 4


async def _one_variant(provider, request: GenerateRequest, variant: str) -> GenerateResult:
    settings = get_settings()

    async def call() -> str:
        return await provider.generate_one(request.text, variant, request.mode, request.custom_instruction)

    last_error: Exception | None = None
    for _attempt in range(2):  # one retry
        try:
            text = await asyncio.wait_for(call(), timeout=settings.generate_timeout_seconds)
            return GenerateResult(variant=variant, text=text)
        except Exception as e:  # noqa: BLE001 - converted to a per-variant error
            last_error = e
    return GenerateResult(variant=variant, text="", error=f"Generation failed for '{variant}': {last_error}")


async def generate(request: GenerateRequest) -> GenerateResponse:
    provider = get_provider()
    settings = get_settings()
    if len(request.text) > settings.max_text_length:
        raise ValueError("text exceeds maximum length")
    if provider.name == "groq":
        results = await provider.generate(request)
    else:
        results = await asyncio.gather(*[_one_variant(provider, request, v) for v in request.variants])
    prompt_tokens = estimate_tokens(request.text)
    completion_tokens = sum(estimate_tokens(r.text) for r in results)
    return GenerateResponse(
        request_id=uuid.uuid4().hex,
        results=list(results),
        provider=provider.name,

        usage=TokenUsage(prompt_tokens=prompt_tokens, completion_tokens=completion_tokens),
    )
