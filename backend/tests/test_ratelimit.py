import os

from app.config import get_settings
from app.ratelimit import reset_rate_limits


async def test_rate_limit_enforced(client, monkeypatch):
    reset_rate_limits()
    get_settings().rate_limit_per_minute = 3
    try:
        for i in range(3):
            res = await client.post("/api/v1/generate", json={"text": f"hello {i}", "mode": "rewrite", "variants": ["concise"]})
            assert res.status_code == 200, i
        res = await client.post("/api/v1/generate", json={"text": "one more", "mode": "rewrite", "variants": ["concise"]})
        assert res.status_code == 429
        assert res.json()["detail"]["error"] == "rate_limited"
    finally:
        get_settings().rate_limit_per_minute = int(os.environ.get("RATE_LIMIT_PER_MINUTE", "1000"))
        reset_rate_limits()
