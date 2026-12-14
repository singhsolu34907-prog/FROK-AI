"""FORK AI — FastAPI backend.

Endpoints:
  GET  /health
  POST /api/v1/generate
  POST /api/v1/regenerate
  GET  /api/v1/usage
  GET  /api/v1/preferences
  PUT  /api/v1/preferences

Privacy: only explicitly selected text is accepted here, and only after the
user activates the extension. Raw text / outputs are never persisted; usage
events store metadata only. See the repository README.
"""

import logging

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import ValidationError

from .auth import current_user, router, database, reserve
from .billing import billing
from starlette.concurrency import run_in_threadpool
from .config import get_settings
from .generate_service import generate
from .ratelimit import check_rate_limit
from .schemas import (
    ErrorResponse,
    GenerateRequest,
    GenerateResponse,
    Preferences,
    RegenerateRequest,
    UsageResponse,
)
from .usage import get_usage_store
from .providers import get_provider

settings = get_settings()
logging.basicConfig(level=logging.INFO if settings.debug else logging.WARNING)
logger = logging.getLogger("fork-ai")

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None, title=settings.app_name, version=settings.version)

app.include_router(router)
app.include_router(billing)


def metered(user_id, body):
    import asyncio
    # A failed generation rolls back the increment, including for concurrent requests.
    with database() as db:
        reserve(db, user_id)
        return asyncio.run(generate(body))


app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=settings.cors_allow_origin_regex,
    allow_methods=["GET", "POST", "PUT"],
    allow_headers=["Authorization", "Content-Type", "X-Client"],
    allow_credentials=False,
)

# In-memory preferences store for local dev (Supabase-backed in production
# via the user_preferences table + RLS; the schema is identical).
_prefs: dict[str, Preferences] = {}


@app.exception_handler(RequestValidationError)
async def validation_handler(_request: Request, exc: RequestValidationError) -> JSONResponse:
    messages = "; ".join(
        f"{'.'.join(str(p) for p in e['loc'])}: {e['msg']}" for e in exc.errors() if e.get("loc")
    )
    return JSONResponse(
        status_code=422,
        content=ErrorResponse(error="validation_error", message=messages or "Invalid request.").model_dump(),
    )


@app.exception_handler(ValidationError)
async def pydantic_handler(_request: Request, exc: ValidationError) -> JSONResponse:
    return JSONResponse(
        status_code=422,
        content=ErrorResponse(error="validation_error", message=str(exc)).model_dump(),
    )


@app.exception_handler(Exception)
async def unhandled_handler(_request: Request, exc: Exception) -> JSONResponse:
    logger.error("Unhandled request error: %s", type(exc).__name__)  # never logs request bodies / user text
    return JSONResponse(
        status_code=500,
        content=ErrorResponse(error="internal_error", message="Unexpected server error. Please try again.").model_dump(),
    )


@app.get("/")
async def root() -> dict:
    return {
        "service": "fork-ai-api",
        "version": settings.version,
        "provider": settings.ai_provider,
        "daily_free_texts": 5,

    }


@app.get("/health")
async def health() -> dict:
    provider_ok = True
    try:
        get_provider()
    except Exception:
        provider_ok = False
    return {
        "ok": provider_ok,
        "service": "fork-ai-api",
        "version": settings.version,
        "provider": settings.ai_provider,
        "auth_required": settings.auth_required,
    }


@app.post("/api/v1/generate", response_model=GenerateResponse)
async def api_generate(body: GenerateRequest, request: Request, user_id: str = Depends(current_user)) -> GenerateResponse:
    check_rate_limit(user_id if settings.auth_required else (request.client.host if request.client else "anonymous"))
    if len(body.text) > settings.max_text_length:
        raise HTTPException(
            status_code=422,
            detail=ErrorResponse(error="text_too_long", message=f"text exceeds {settings.max_text_length} characters").model_dump(),
        )
    response = await run_in_threadpool(metered, user_id, body)
    get_usage_store().record(
        user_id,
        forks=1,
        tokens=response.usage.prompt_tokens + response.usage.completion_tokens,
        mode=body.mode,
        variants=len(body.variants),
    )
    return response


@app.post("/api/v1/regenerate", response_model=GenerateResponse)
async def api_regenerate(body: RegenerateRequest, request: Request, user_id: str = Depends(current_user)) -> GenerateResponse:
    check_rate_limit(user_id if settings.auth_required else request.client.host if request.client else "anonymous")
    req = GenerateRequest(
        text=body.text,
        mode=body.mode,
        variants=[body.variant],
        language=body.language,
        custom_instruction=body.custom_instruction,
    )
    response = await run_in_threadpool(metered, user_id, req)
    get_usage_store().record(
        user_id,
        forks=1,
        tokens=response.usage.prompt_tokens + response.usage.completion_tokens,
        mode=body.mode,
        variants=1,
    )
    return response


@app.get("/api/v1/usage", response_model=UsageResponse)
async def api_usage(user_id: str = Depends(current_user)) -> UsageResponse:
    rec = get_usage_store().get(user_id)
    return UsageResponse(
        user_id=user_id,
        forks=rec.forks,
        applied=rec.applied,
        tokens_used=rec.tokens_used,
        last_used_at=rec.last_used_at,
    )


@app.get("/api/v1/preferences", response_model=Preferences)
async def api_get_preferences(user_id: str = Depends(current_user)) -> Preferences:
    return _prefs.get(user_id, Preferences())


@app.put("/api/v1/preferences", response_model=Preferences)
async def api_put_preferences(body: Preferences, user_id: str = Depends(current_user)) -> Preferences:
    # In production this upserts into Supabase `user_preferences` (RLS: a user
    # may only touch their own row). Locally we keep it in memory.
    _prefs[user_id] = body
    return body
