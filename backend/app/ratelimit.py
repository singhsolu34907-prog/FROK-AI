"""In-memory sliding-window rate limiter (per user or IP)."""

import time
from collections import defaultdict, deque

from fastapi import HTTPException

from .config import get_settings

_buckets: dict[str, deque[float]] = defaultdict(deque)


def check_rate_limit(key: str) -> None:
    settings = get_settings()
    now = time.monotonic()
    window = 60.0
    bucket = _buckets[key]
    while bucket and now - bucket[0] > window:
        bucket.popleft()
    if len(bucket) >= settings.rate_limit_per_minute:
        raise HTTPException(
            status_code=429,
            detail={
                "error": "rate_limited",
                "message": "Too many requests. Please wait a moment and try again.",
            },
        )
    bucket.append(now)
    # Opportunistic cleanup so the map doesn't grow forever.
    if len(_buckets) > 10_000:
        _buckets.clear()


def reset_rate_limits() -> None:
    _buckets.clear()
