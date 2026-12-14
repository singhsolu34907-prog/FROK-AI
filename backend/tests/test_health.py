async def test_health(client):
    res = await client.get("/health")
    assert res.status_code == 200
    data = res.json()
    assert data["ok"] is True
    assert data["provider"] == "mock"


async def test_root(client):
    res = await client.get("/")
    assert res.status_code == 200
    assert res.json()["service"] == "fork-ai-api"
