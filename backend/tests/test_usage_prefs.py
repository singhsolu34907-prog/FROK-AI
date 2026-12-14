async def test_usage_tracking(client):
    res = await client.get("/api/v1/usage")
    assert res.status_code == 200
    assert res.json()["forks"] == 0
    await client.post("/api/v1/generate", json={"text": "track me please", "mode": "rewrite"})
    res = await client.get("/api/v1/usage")
    data = res.json()
    assert data["forks"] == 1
    assert data["tokens_used"] > 0
    assert data["last_used_at"]


async def test_preferences_roundtrip(client):
    res = await client.get("/api/v1/preferences")
    assert res.status_code == 200
    assert res.json()["theme"] == "dark"
    payload = {
        "theme": "light",
        "default_mode": "creative",
        "language": "hi",
        "floating_icon": False,
        "demo_mode": True,
        "exclusions": ["bank.example.com"],
        "store_history": False,
    }
    res = await client.put("/api/v1/preferences", json=payload)
    assert res.status_code == 200
    assert res.json()["default_mode"] == "creative"
    res = await client.get("/api/v1/preferences")
    assert res.json()["exclusions"] == ["bank.example.com"]
    assert res.json()["theme"] == "light"
