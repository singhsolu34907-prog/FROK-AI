async def test_empty_text_rejected(client):
    res = await client.post("/api/v1/generate", json={"text": "   ", "mode": "rewrite"})
    assert res.status_code == 422
    assert res.json()["error"] == "validation_error"


async def test_missing_text_rejected(client):
    res = await client.post("/api/v1/generate", json={"mode": "rewrite"})
    assert res.status_code == 422


async def test_invalid_mode_rejected(client):
    res = await client.post("/api/v1/generate", json={"text": "hello there", "mode": "banana"})
    assert res.status_code == 422


async def test_too_long_text_rejected(client):
    res = await client.post("/api/v1/generate", json={"text": "x" * 20_001, "mode": "rewrite"})
    assert res.status_code == 422


async def test_invalid_json(client):
    res = await client.post("/api/v1/generate", content=b"{not json", headers={"Content-Type": "application/json"})
    assert res.status_code in (400, 422)


async def test_empty_variants_rejected(client):
    res = await client.post("/api/v1/generate", json={"text": "hello", "variants": []})
    assert res.status_code == 422
