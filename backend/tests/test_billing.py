import hashlib
import hmac
import json
from contextlib import nullcontext
from unittest.mock import MagicMock
import pytest
from fastapi import HTTPException
from app import billing
from app.auth import reserve


def test_free_limit():
    db = MagicMock()
    db.execute.return_value.fetchone.side_effect = [(False,), None]
    with pytest.raises(HTTPException) as caught:
        reserve(db, "id")
    assert caught.value.status_code == 402


def test_pro_skips_quota():
    db = MagicMock()
    db.execute.return_value.fetchone.return_value = (True,)
    reserve(db, "id")
    assert db.execute.call_count == 1


def test_payment(monkeypatch):
    conf = billing.get_settings()
    monkeypatch.setattr(conf, "razorpay_webhook_secret", "secret")
    monkeypatch.setattr(conf, "razorpay_plan_id", "plan")
    db = MagicMock()
    monkeypatch.setattr(billing, "database", lambda: nullcontext(db))
    data = {"event":"subscription.charged","payload":{
        "subscription":{"entity":{"plan_id":"plan","id":"sub","current_end":1900000000}},
        "payment":{"entity":{"currency":"INR","amount":9900,"status":"captured"}}}}
    raw = json.dumps(data).encode()
    with pytest.raises(HTTPException):
        billing.process_event(raw, "bad")
    assert not db.execute.called
    sign = lambda body: hmac.new(b"secret", body, hashlib.sha256).hexdigest()
    bad = raw.replace(b"9900",b"100")
    with pytest.raises(HTTPException):
        billing.process_event(bad, sign(bad))
    assert not db.execute.called
    billing.process_event(raw, sign(raw))
    assert db.execute.call_args.args[1][1] == "sub"
