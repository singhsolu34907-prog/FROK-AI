"""Usage tracking.

Only metadata is ever recorded (counts + token estimates + mode/variants).
Raw selected text and AI outputs are NEVER stored — by design.
"""

import threading
from datetime import datetime, timezone
from typing import Optional, Protocol


from pydantic import BaseModel




class UsageRecord(BaseModel):
    forks: int = 0
    applied: int = 0
    tokens_used: int = 0
    last_used_at: Optional[str] = None


class UsageStore(Protocol):
    def record(self, user_id: str, *, forks: int = 0, applied: int = 0, tokens: int = 0, mode: str = "", variants: int = 0) -> None: ...
    def get(self, user_id: str) -> UsageRecord: ...


class InMemoryUsageStore:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._data: dict[str, UsageRecord] = {}

    def record(self, user_id: str, *, forks: int = 0, applied: int = 0, tokens: int = 0, mode: str = "", variants: int = 0) -> None:
        with self._lock:
            rec = self._data.setdefault(user_id, UsageRecord())
            rec.forks += forks
            rec.applied += applied
            rec.tokens_used += tokens
            rec.last_used_at = datetime.now(timezone.utc).isoformat()

    def get(self, user_id: str) -> UsageRecord:
        with self._lock:
            return self._data.get(user_id, UsageRecord())


_store: UsageStore | None = None


def reset_usage_store() -> None:
    """Test hook: drop the cached store (and its in-memory data)."""
    global _store
    _store = None


def get_usage_store() -> UsageStore:
    global _store
    if _store is None:
        _store = InMemoryUsageStore()
    return _store
