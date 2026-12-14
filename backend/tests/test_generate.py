ORIGINAL = "Hey I didn't get your reply please check and tell me about the meeting on Friday at 3pm"


async def test_generate_three_variants(client):
    res = await client.post(
        "/api/v1/generate",
        json={"text": ORIGINAL, "mode": "rewrite", "variants": ["professional", "friendly", "concise"]},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["request_id"]
    assert "demo" not in data
    assert data["provider"] == "local-demo-mock"
    assert [r["variant"] for r in data["results"]] == ["professional", "friendly", "concise"]
    texts = {r["text"] for r in data["results"]}
    assert len(texts) == 3  # distinct
    assert data["usage"]["prompt_tokens"] > 0


async def test_generate_preserves_facts(client):
    text = "Hi Priya, invoice #1042 for $250 due 2026-03-01 — see https://pay.example.com/inv/1042 please"
    res = await client.post("/api/v1/generate", json={"text": text, "mode": "rewrite"})
    assert res.status_code == 200
    for r in res.json()["results"]:
        assert "1042" in r["text"]
        assert "250" in r["text"]
        assert "2026-03-01" in r["text"]
        assert "https://pay.example.com/inv/1042" in r["text"]


async def test_generate_default_variants(client):
    res = await client.post("/api/v1/generate", json={"text": ORIGINAL, "mode": "rewrite"})
    assert res.status_code == 200
    assert [r["variant"] for r in res.json()["results"]] == ["professional", "friendly", "concise"]


async def test_all_modes(client):
    for mode, variants in [
        ("improve", ["grammar", "clarity", "structure"]),
        ("creative", ["bold", "persuasive", "storytelling"]),
        ("reply", ["accept", "decline", "clarify"]),
        ("tone", ["confident", "polite", "diplomatic"]),
        ("custom", ["professional", "friendly", "concise"]),
    ]:
        res = await client.post("/api/v1/generate", json={"text": ORIGINAL, "mode": mode, "variants": variants})
        assert res.status_code == 200, mode
        assert len(res.json()["results"]) == 3


async def test_regenerate_single_variant(client):
    res = await client.post(
        "/api/v1/regenerate",
        json={"text": ORIGINAL, "mode": "rewrite", "variant": "concise"},
    )
    assert res.status_code == 200
    data = res.json()
    assert len(data["results"]) == 1
    assert data["results"][0]["variant"] == "concise"


async def test_custom_instruction_accepted(client):
    res = await client.post(
        "/api/v1/generate",
        json={"text": ORIGINAL, "mode": "custom", "custom_instruction": "as a startup founder to an investor"},
    )
    assert res.status_code == 200


async def test_hindi_text_preserved(client):
    res = await client.post(
        "/api/v1/generate",
        json={"text": "नमस्ते, minha reply nahi mila, kya aapne message dekha?", "mode": "rewrite"},
    )
    assert res.status_code == 200
    for r in res.json()["results"]:
        assert any("\u0900" <= ch <= "\u097F" for ch in r["text"])


async def test_long_text(client):
    res = await client.post("/api/v1/generate", json={"text": "word " * 3000, "mode": "rewrite", "variants": ["concise"]})
    assert res.status_code == 200
    assert len(res.json()["results"][0]["text"]) < 15_000
