import hashlib
import hmac
import json
from datetime import datetime, timezone

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request

from .auth import current_user, database
from .config import get_settings

billing = APIRouter(prefix="/api/v1/billing")


def razor(method, path, **kwargs):
    s = get_settings()
    if not all([s.razorpay_key_id, s.razorpay_key_secret, s.razorpay_plan_id, s.razorpay_webhook_secret]):
        raise HTTPException(503, "Pro checkout is not enabled yet. Free texts reset at midnight IST.")
    try:
        res = httpx.request(method, "https://api.razorpay.com/v1/" + path, timeout=12,
                            auth=(s.razorpay_key_id, s.razorpay_key_secret), **kwargs)
        res.raise_for_status()
        return res.json()
    except httpx.HTTPError:
        raise HTTPException(502, "Payment service unavailable. Check your account before retrying.") from None


@billing.post("/checkout")
def checkout(uid=Depends(current_user)):
    plan_id = get_settings().razorpay_plan_id
    with database() as db:
        sub, link, paid = db.execute("SELECT subscription_id,checkout_url,paid_until>now() "
            "FROM fork_private.accounts WHERE id=%s FOR UPDATE", (uid,)).fetchone()
        if paid:
            raise HTTPException(409, "Pro is already active.")
        if sub:
            state = razor("GET", "subscriptions/" + sub)["status"]
            if state == "created":
                return {"url": link}
            if state not in ("expired", "cancelled", "completed"):
                raise HTTPException(409, "Subscription pending. Refresh your account after payment.")
        plan = razor("GET", "plans/" + plan_id)
        if (plan["period"], plan["interval"], plan["item"]["currency"], plan["item"]["amount"]) != (
                "monthly", 1, "INR", 9900):
            raise HTTPException(503, "Incorrect billing plan.")
        result = razor("POST", "subscriptions", json={
            "plan_id": plan_id, "total_count": 120, "quantity": 1, "customer_notify": True})
        db.execute("UPDATE fork_private.accounts SET subscription_id=%s,checkout_url=%s,cancelling=false "
                   "WHERE id=%s", (result["id"], result["short_url"], uid))
    return {"url": result["short_url"]}


@billing.post("/cancel")
def cancel(uid=Depends(current_user)):
    with database() as db:
        sub, cancelling = db.execute("SELECT subscription_id,cancelling FROM fork_private.accounts "
                                     "WHERE id=%s FOR UPDATE", (uid,)).fetchone()
        if sub and not cancelling:
            razor("POST", "subscriptions/" + sub + "/cancel", json={"cancel_at_cycle_end": 1})
            db.execute("UPDATE fork_private.accounts SET cancelling=true WHERE id=%s", (uid,))
    return {"ok": True}


def process_event(raw, signature):
    s = get_settings()
    secret = s.razorpay_webhook_secret
    if not secret or not hmac.compare_digest(hmac.new(secret.encode(), raw, hashlib.sha256).hexdigest(), signature):
        raise HTTPException(401, "Invalid signature.")
    event = json.loads(raw)
    kind = event["event"]
    if kind not in ("subscription.charged", "subscription.cancelled", "subscription.completed"):
        return {"ok": True}
    sub = event["payload"]["subscription"]["entity"]
    if sub["plan_id"] != s.razorpay_plan_id:
        return {"ok": True}
    with database() as db:
        if kind == "subscription.charged":
            payment = event["payload"]["payment"]["entity"]
            if (payment["currency"], payment["amount"], payment["status"]) != ("INR", 9900, "captured"):
                raise HTTPException(400, "Invalid payment.")
            until = datetime.fromtimestamp(sub["current_end"], timezone.utc)
            db.execute("UPDATE fork_private.accounts SET paid_until=greatest(paid_until,%s) "
                       "WHERE subscription_id=%s", (until, sub["id"]))
        else:
            db.execute("UPDATE fork_private.accounts SET cancelling=true WHERE subscription_id=%s", (sub["id"],))
    return {"ok": True}


@billing.post("/webhook")
async def webhook(request: Request):
    from starlette.concurrency import run_in_threadpool
    return await run_in_threadpool(process_event, await request.body(), request.headers.get("x-razorpay-signature",""))
