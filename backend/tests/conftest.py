import os

os.environ.setdefault("AI_PROVIDER", "mock")
os.environ.setdefault("AUTH_REQUIRED", "false")
os.environ.setdefault("RATE_LIMIT_PER_MINUTE", "1000")

import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app
from app.ratelimit import reset_rate_limits
from app.usage import reset_usage_store


@pytest.fixture()
async def client():
    reset_rate_limits()
    reset_usage_store()
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        yield c

@pytest.fixture(autouse=True)
def isolated(monkeypatch):
    from app import main
    from app.auth import current_user
    from app.providers import manager
    from fake_provider import MockProvider
    import asyncio
    app.dependency_overrides[current_user] = lambda: "anonymous"
    monkeypatch.setattr(manager, "_provider", MockProvider())
    monkeypatch.setattr(main, "metered", lambda uid, body: asyncio.run(main.generate(body)))
    yield
    app.dependency_overrides.clear()
