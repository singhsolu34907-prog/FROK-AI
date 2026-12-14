import hashlib
import hmac
import secrets
from contextlib import contextmanager

import psycopg
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field

from .config import get_settings
from .ratelimit import check_rate_limit

router = APIRouter(prefix="/api/v1")
DAY = "(now() at time zone 'Asia/Kolkata')::date"


@contextmanager
def database():
    if not get_settings().database_url:
        raise HTTPException(503, "Account database unavailable.")
    with psycopg.connect(get_settings().database_url, connect_timeout=8) as db:
        yield db


class Login(BaseModel):
    username: str = Field(pattern=r"^[a-zA-Z0-9_.-]{3,40}$")
    password: str = Field(min_length=10, max_length=128)


def password_hash(password, salt):
    return hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt), n=32768,
                          r=8, p=2, maxmem=67108864).hex()


def digest(token):
    return hashlib.sha256(token.encode()).hexdigest()


def session(request):
    return digest(request.headers.get("Authorization", "").removeprefix("Bearer "))


def current_user(request: Request):
    with database() as db:
        row = db.execute("SELECT account FROM fork_private.sessions WHERE digest=%s AND expires>now()",
                         (session(request),)).fetchone()
    if not row:
        raise HTTPException(401, "Sign in through FORK AI Settings.")
    return str(row[0])


@router.post("/register")
@router.post("/login")
def login(body: Login, request: Request):
    check_rate_limit("login:" + request.client.host)
    username = body.username.lower()
    with database() as db:
        if request.url.path.endswith("/register"):
            salt = secrets.token_hex(16)
            encoded = salt + ":" + password_hash(body.password, salt)
            row = db.execute("INSERT INTO fork_private.accounts(username,password_hash) VALUES(%s,%s) "
                             "ON CONFLICT DO NOTHING RETURNING id", (username, encoded)).fetchone()
            if not row:
                raise HTTPException(409, "Username already taken.")
        else:
            row = db.execute("SELECT id,password_hash FROM fork_private.accounts WHERE username=%s",
                             (username,)).fetchone()
            salt, expected = row[1].split(":") if row else ("00"*16, "")
            if not hmac.compare_digest(expected, password_hash(body.password, salt)):
                raise HTTPException(401, "Check your username and password.")
        token = secrets.token_urlsafe(32)
        db.execute("INSERT INTO fork_private.sessions(digest,account) VALUES(%s,%s)", (digest(token),row[0]))
    return {"token": token}


@router.post("/logout")
def logout(request: Request):
    with database() as db:
        db.execute("DELETE FROM fork_private.sessions WHERE digest=%s", (session(request),))
    return {"ok": True}


@router.get("/account")
def account(uid=Depends(current_user)):
    with database() as db:
        user, paid, until, used, cancelling = db.execute(
            f"""SELECT username,coalesce(paid_until>now(),false),paid_until,coalesce(used,0),cancelling
            FROM fork_private.accounts a LEFT JOIN fork_private.daily d ON d.account=a.id AND d.day={DAY}
            WHERE a.id=%s""", (uid,)).fetchone()
    return dict(username=user, pro=paid, until=until, remaining=5-used, cancelling=cancelling)


def reserve(db, uid):
    paid = db.execute("SELECT paid_until>now() FROM fork_private.accounts WHERE id=%s", (uid,)).fetchone()
    if not paid:
        raise HTTPException(401, "Sign in again.")
    if paid[0]:
        return
    slot = db.execute(f"""INSERT INTO fork_private.daily AS d(account,day,used)
        VALUES (%s,{DAY},1) ON CONFLICT(account,day) DO UPDATE SET used=d.used+1
        WHERE d.used<5 RETURNING used""", (uid,)).fetchone()
    if not slot:
        raise HTTPException(402, "All 5 texts used. Reset at midnight IST or upgrade for INR 99/month.")
