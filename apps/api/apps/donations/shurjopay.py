"""shurjoPay direct REST API client (server-side only).

Implements https://shurjopay.com.bd/frontend-developers/direct-integration-with-api
  1. POST {base}/get_token    {username, password} -> Bearer token (15 min)
  2. POST {base}/secret-pay   multipart checkout -> checkout_url + sp_order_id
  3. POST {base}/verification {order_id: sp_order_id} -> [result] (sp_code)

Credentials come from settings/env only and are never exposed to the
frontend. HTTP goes through module-level `post_json`/`post_multipart`
functions (stdlib urllib) so tests can monkeypatch the transport.
"""

import json
import time
import urllib.error
import urllib.request
import uuid
from decimal import Decimal

from django.conf import settings


class ShurjoPayError(Exception):
    pass


def is_configured() -> bool:
    return bool(
        getattr(settings, "SHURJOPAY_USERNAME", "")
        and getattr(settings, "SHURJOPAY_PASSWORD", "")
    )


# ----------------------------------------------------------------------
# Transport (monkeypatched in tests)
# ----------------------------------------------------------------------
def post_json(url: str, payload: dict, token: str | None = None) -> dict:
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=data, method="POST")
    req.add_header("Content-Type", "application/json")
    req.add_header("Accept", "application/json")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except (urllib.error.URLError, TimeoutError, ValueError) as exc:
        raise ShurjoPayError(f"shurjoPay request failed: {exc}") from exc


def post_multipart(url: str, fields: dict, token: str | None = None) -> dict:
    boundary = f"----FandaukDarbar{uuid.uuid4().hex}"
    chunks = []
    for key, value in fields.items():
        chunks.append(f"--{boundary}\r\n".encode())
        chunks.append(
            f'Content-Disposition: form-data; name="{key}"\r\n\r\n{value}\r\n'.encode()
        )
    chunks.append(f"--{boundary}--\r\n".encode())
    req = urllib.request.Request(url, data=b"".join(chunks), method="POST")
    req.add_header("Content-Type", f"multipart/form-data; boundary={boundary}")
    req.add_header("Accept", "application/json")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except (urllib.error.URLError, TimeoutError, ValueError) as exc:
        raise ShurjoPayError(f"shurjoPay request failed: {exc}") from exc


# ----------------------------------------------------------------------
# Token (cached; doc: valid 15 minutes — cache conservatively 10 min)
# ----------------------------------------------------------------------
_token_cache: dict = {"token": None, "store_id": None, "expires_at": 0.0}


def get_token(force: bool = False) -> dict:
    now = time.time()
    if not force and _token_cache["token"] and now < _token_cache["expires_at"]:
        return {"token": _token_cache["token"], "store_id": _token_cache["store_id"]}
    if not is_configured():
        raise ShurjoPayError("shurjoPay credentials are not configured")
    base = settings.SHURJOPAY_BASE_URL
    resp = post_json(
        f"{base}/get_token",
        {"username": settings.SHURJOPAY_USERNAME, "password": settings.SHURJOPAY_PASSWORD},
    )
    sp_code = str(resp.get("sp_code", ""))
    if sp_code not in ("200", "1000") or not resp.get("token"):
        raise ShurjoPayError(f"shurjoPay token request rejected (sp_code={sp_code})")
    # expires_in is documented inconsistently (seconds in samples);
    # cap our cache at 10 minutes regardless.
    try:
        expires_in = int(resp.get("expires_in") or 900)
    except (TypeError, ValueError):
        expires_in = 900
    ttl = max(60, min(expires_in, 600)) if expires_in > 600 else max(60, expires_in)
    _token_cache.update(
        token=resp["token"],
        store_id=str(resp.get("store_id", "")),
        expires_at=now + ttl,
    )
    return {"token": _token_cache["token"], "store_id": _token_cache["store_id"]}


# ----------------------------------------------------------------------
# Checkout initiation
# ----------------------------------------------------------------------
def initiate_payment(donation, *, return_url: str, cancel_url: str, client_ip: str = "") -> dict:
    """POST /secret-pay. Returns {checkout_url, sp_order_id, raw}."""
    auth = get_token()
    fields = {
        "prefix": getattr(settings, "SHURJOPAY_PREFIX", "sp"),
        "token": auth["token"],
        "return_url": return_url,
        "cancel_url": cancel_url,
        "store_id": auth["store_id"],
        "amount": f"{Decimal(donation.amount):.2f}",
        "order_id": donation.transaction_ref,
        "currency": "BDT",
        "customer_name": (
            "Anonymous Donor" if donation.anonymous else (donation.donor_name_en or "Donor")
        ),
        "customer_address": "Fandauk, Nasirnagar, Brahmanbaria",
        "customer_city": "Brahmanbaria",
        "customer_country": "BD",
        "customer_phone": donation.mobile or "01700000000",
        "customer_email": donation.email or "donor@example.com",
        "client_ip": client_ip or "127.0.0.1",
        "value1": donation.purpose,
        "value2": str(donation.id),
        "value3": "",
        "value4": "",
    }
    resp = post_multipart(
        f"{settings.SHURJOPAY_BASE_URL}/secret-pay", fields, token=auth["token"]
    )
    checkout_url = resp.get("checkout_url")
    sp_order_id = resp.get("sp_order_id") or resp.get("customer_order_id") or ""
    if not checkout_url:
        raise ShurjoPayError(
            f"shurjoPay checkout rejected: {resp.get('message') or resp}"
        )
    return {"checkout_url": checkout_url, "sp_order_id": sp_order_id, "raw": resp}


# ----------------------------------------------------------------------
# Verification (never trust the return/IPN payload alone)
# ----------------------------------------------------------------------
def verify_order(sp_order_id: str) -> dict:
    """POST /verification. Returns the first result row (dict)."""
    auth = get_token()
    resp = post_json(
        f"{settings.SHURJOPAY_BASE_URL}/verification",
        {"order_id": sp_order_id},
        token=auth["token"],
    )
    rows = resp if isinstance(resp, list) else [resp]
    if not rows or not isinstance(rows[0], dict):
        raise ShurjoPayError("shurjoPay verification returned no result")
    return rows[0]


def is_success(result: dict) -> bool:
    """sp_code 1000 = successful transaction (doc: response codes)."""
    return str(result.get("sp_code", "")) == "1000"


def is_cancelled(result: dict) -> bool:
    return str(result.get("sp_code", "")) == "1002"
