"""Lightweight HttpOnly Signed Cookie Authentication for RinoShek / Fern Studio."""
from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from typing import Any, Dict, Optional

from fastapi import Cookie, HTTPException, Request, Response

from . import DATA_DIR, ensure_dirs, load_env

COOKIE_NAME = "rinoshek_session"
SESSION_TTL_SEC = 60 * 60 * 24 * 14  # 14 days
USERS_PATH = os.path.join(DATA_DIR, "users.json")
SECRET_PATH = os.path.join(DATA_DIR, ".auth_secret")


def _get_signing_secret() -> bytes:
    env_secret = (load_env().get("AUTH_SECRET") or "").strip()
    if env_secret:
        return env_secret.encode("utf-8")
    ensure_dirs()
    if os.path.isfile(SECRET_PATH):
        try:
            with open(SECRET_PATH, "r", encoding="utf-8") as f:
                val = f.read().strip()
            if val:
                return val.encode("utf-8")
        except Exception:
            pass
    generated = secrets.token_hex(32)
    try:
        with open(SECRET_PATH, "w", encoding="utf-8") as f:
            f.write(generated)
    except Exception:
        pass
    return generated.encode("utf-8")


def hash_password(password: str, salt: Optional[str] = None) -> str:
    salt_hex = salt or secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt_hex.encode("utf-8"), 120_000)
    return f"pbkdf2_sha256${salt_hex}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    parts = (stored_hash or "").split("$")
    if len(parts) != 3 or parts[0] != "pbkdf2_sha256":
        return False
    _, salt_hex, expected_hex = parts
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt_hex.encode("utf-8"), 120_000)
    return hmac.compare_digest(dk.hex(), expected_hex)


def _load_or_seed_users() -> Dict[str, Dict[str, Any]]:
    ensure_dirs()
    users: Dict[str, Dict[str, Any]] = {}
    if os.path.isfile(USERS_PATH):
        try:
            with open(USERS_PATH, "r", encoding="utf-8") as f:
                raw = json.load(f)
            if isinstance(raw, dict):
                users = raw
        except Exception:
            users = {}

    changed = False
    if "ShekRino" not in users:
        users["ShekRino"] = {
            "username": "ShekRino",
            "displayName": "Abhishek (RinoShek)",
            "role": "owner",
            "passwordHash": hash_password("123456"),
        }
        changed = True

    env = load_env()
    friend_user = (env.get("RINOSHEK_FRIEND_USER") or "").strip()
    friend_pass = (env.get("RINOSHEK_FRIEND_PASS") or "").strip()
    if friend_user and friend_pass and friend_user not in users:
        users[friend_user] = {
            "username": friend_user,
            "displayName": friend_user,
            "role": "collaborator",
            "passwordHash": hash_password(friend_pass),
        }
        changed = True

    if changed:
        try:
            with open(USERS_PATH, "w", encoding="utf-8") as f:
                json.dump(users, f, indent=2)
        except Exception:
            pass
    return users


def authenticate_user(username: str, password: str) -> Optional[Dict[str, str]]:
    clean_u = (username or "").strip()
    users = _load_or_seed_users()
    rec = users.get(clean_u)
    if not rec:
        # Case-insensitive lookup convenience
        for k, v in users.items():
            if k.lower() == clean_u.lower():
                rec = v
                break
    if not rec or not verify_password(password or "", rec.get("passwordHash", "")):
        return None
    return {
        "username": rec["username"],
        "displayName": rec.get("displayName", rec["username"]),
        "role": rec.get("role", "collaborator"),
    }


def upsert_collaborator(username: str, password: str, display_name: str = "") -> Dict[str, str]:
    clean_u = (username or "").strip()
    if not clean_u or len(password or "") < 4:
        raise ValueError("Username required and password must be at least 4 characters.")
    users = _load_or_seed_users()
    users[clean_u] = {
        "username": clean_u,
        "displayName": display_name.strip() or clean_u,
        "role": "collaborator" if clean_u != "ShekRino" else "owner",
        "passwordHash": hash_password(password),
    }
    with open(USERS_PATH, "w", encoding="utf-8") as f:
        json.dump(users, f, indent=2)
    return {
        "username": users[clean_u]["username"],
        "displayName": users[clean_u]["displayName"],
        "role": users[clean_u]["role"],
    }


def list_collaborators() -> list[Dict[str, str]]:
    users = _load_or_seed_users()
    return [
        {
            "username": u["username"],
            "displayName": u.get("displayName", u["username"]),
            "role": u.get("role", "collaborator"),
        }
        for u in users.values()
    ]


def issue_session_token(user: Dict[str, str]) -> str:
    payload = {
        "sub": user["username"],
        "displayName": user.get("displayName", user["username"]),
        "role": user.get("role", "collaborator"),
        "exp": int(time.time()) + SESSION_TTL_SEC,
    }
    raw = json.dumps(payload, separators=(",", ":"), sort_keys=True).encode("utf-8")
    b64 = base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")
    sig = hmac.new(_get_signing_secret(), b64.encode("ascii"), hashlib.sha256).hexdigest()
    return f"{b64}.{sig}"


def verify_session_token(token: str) -> Optional[Dict[str, str]]:
    if not token or "." not in token:
        return None
    b64, sig = token.split(".", 1)
    expected_sig = hmac.new(_get_signing_secret(), b64.encode("ascii"), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(sig, expected_sig):
        return None
    try:
        padded = b64 + "=" * (-len(b64) % 4)
        payload = json.loads(base64.urlsafe_b64decode(padded).decode("utf-8"))
        if int(payload.get("exp", 0)) < int(time.time()):
            return None
        return {
            "username": str(payload.get("sub") or ""),
            "displayName": str(payload.get("displayName") or payload.get("sub") or ""),
            "role": str(payload.get("role") or "collaborator"),
        }
    except Exception:
        return None


def set_session_cookie(response: Response, token: str, request: Request) -> None:
    is_https = request.url.scheme == "https" or request.headers.get("x-forwarded-proto") == "https"
    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        max_age=SESSION_TTL_SEC,
        httponly=True,
        samesite="lax",
        secure=is_https,
        path="/",
    )


def clear_session_cookie(response: Response) -> None:
    response.delete_cookie(key=COOKIE_NAME, path="/")


def get_optional_user(
    rinoshek_session: Optional[str] = Cookie(default=None),
) -> Optional[Dict[str, str]]:
    return verify_session_token(rinoshek_session or "")


def is_auth_required() -> bool:
    return (load_env().get("AUTH_REQUIRED") or "0").strip() in ("1", "true", "yes", "on")


def require_user(
    request: Request,
    rinoshek_session: Optional[str] = Cookie(default=None),
) -> Dict[str, str]:
    user = verify_session_token(rinoshek_session or "")
    if user:
        return user
    if not is_auth_required():
        return {"username": "ShekRino", "displayName": "Local Creator", "role": "owner"}
    raise HTTPException(
        status_code=401,
        detail={
            "code": "UNAUTHORIZED",
            "message": "Authentication required. Please log in to continue.",
            "retryable": False,
        },
    )
