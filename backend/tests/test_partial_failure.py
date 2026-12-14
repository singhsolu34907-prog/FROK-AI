"""Partial failure recovery: if one variant fails, the others still return."""

import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app
from app.providers import manager
from app.providers.base import AIProvider
from app.schemas import GenerateRequest, GenerateResult
from app.ratelimit import reset_rate_limits


class FlakyProvider(AIProvider):
    name = "flaky-test"
    is_demo = True

    async def generate(self, request: GenerateRequest):
        raise NotImplementedError

    async def generate_one(self, text, variant, mode, custom_instruction):
        if variant == "friendly":
            raise RuntimeError("boom")
        return f"{variant}: {text}"


@pytest.fixture()
async def flaky_client():
    reset_rate_limits()
    manager._provider = FlakyProvider()
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        yield c
    manager.reset_provider()


async def test_partial_failure_returns_others(flaky_client):
    res = await flaky_client.post(
        "/api/v1/generate",
        json={"text": "hello world", "mode": "rewrite", "variants": ["professional", "friendly", "concise"]},
    )
    assert res.status_code == 200
    results = {r["variant"]: r for r in res.json()["results"]}
    assert results["professional"]["text"] == "professional: hello world"
    assert results["concise"]["text"] == "concise: hello world"
    assert results["friendly"]["error"]  # error surfaced, not a fake success
