"""shurjoPay direct-API integration tests (transport faked, no network)."""

from decimal import Decimal

import pytest
from rest_framework.test import APIClient

from apps.accounts.models import Fund, LedgerEntry
from apps.donations import shurjopay
from apps.donations.models import Donation, PaymentTransaction, Receipt


@pytest.fixture(autouse=True)
def sp_settings(settings, monkeypatch):
    settings.SHURJOPAY_USERNAME = "sp_sandbox"
    settings.SHURJOPAY_PASSWORD = "sandbox-pass"
    settings.SHURJOPAY_PREFIX = "NOK"
    settings.SHURJOPAY_BASE_URL = "https://sandbox.shurjopayment.com/api"
    settings.SITE_FRONTEND_URL = "http://localhost:3000"
    settings.API_PUBLIC_URL = "http://localhost:8000"
    shurjopay._token_cache.update({"token": None, "store_id": None, "expires_at": 0.0})
    yield
    shurjopay._token_cache.update({"token": None, "store_id": None, "expires_at": 0.0})


@pytest.fixture
def fake_transport(monkeypatch):
    from types import SimpleNamespace

    box = SimpleNamespace(calls={"token": 0, "multipart": [], "verify": []})
    calls = box.calls

    def fake_post_json(url, payload, token=None):
        if url.endswith("/get_token"):
            calls["token"] += 1
            assert payload["username"] == "sp_sandbox"
            return {"token": "tok-123", "store_id": 42, "sp_code": "200", "expires_in": 3600}
        if url.endswith("/verification"):
            calls["verify"].append(payload)
            code = box.verify_code
            return [
                {
                    "order_id": payload["order_id"],
                    "sp_code": code,
                    "sp_message": "Ok" if code == "1000" else "Cancel",
                    "amount": str(box.verify_amount),
                    "transaction_status": "Completed" if code == "1000" else "Cancelled",
                    "method": "bKash",
                    "bank_trx_id": "TRX999",
                }
            ]
        raise AssertionError(f"unexpected url {url}")

    def fake_post_multipart(url, fields, token=None):
        calls["multipart"].append((url, fields, token))
        return {
            "checkout_url": "https://sandbox.securepay.shurjopayment.com/checkout?token=x",
            "sp_order_id": "sp6405testorder",
            "transactionStatus": "Initiated",
        }

    box.verify_code = "1000"  # type: ignore[attr-defined]
    box.verify_amount = Decimal(1500)  # type: ignore[attr-defined]
    monkeypatch.setattr(shurjopay, "post_json", fake_post_json)
    monkeypatch.setattr(shurjopay, "post_multipart", fake_post_multipart)
    return box


@pytest.fixture
def donation(db):
    Fund.objects.get_or_create(
        code="orphanage", defaults={"name_bn": "এতিমখানা", "name_en": "Orphanage"}
    )
    d = Donation.objects.create(
        purpose="orphanage", amount=Decimal(1500), status="pending",
        transaction_ref="TXN-TEST-1", date="2026-12-14",
        donor_name_en="Test Donor", mobile="01700000000", email="donor@example.com",
    )
    PaymentTransaction.objects.create(
        donation=d, provider="shurjopay", provider_txn_id="sp6405testorder"
    )
    return d


@pytest.mark.django_db
def test_token_is_cached(fake_transport):
    t1 = shurjopay.get_token()
    t2 = shurjopay.get_token()
    assert t1["token"] == t2["token"] == "tok-123"
    assert fake_transport.calls["token"] == 1  # second call served from cache


@pytest.mark.django_db
def test_initiate_payment_posts_secret_pay_fields(fake_transport, donation):
    result = shurjopay.initiate_payment(
        donation,
        return_url="http://localhost:8000/api/v1/donations/callback/?ref=TXN-TEST-1",
        cancel_url="http://localhost:8000/api/v1/donations/callback/?ref=TXN-TEST-1",
        client_ip="203.0.113.9",
    )
    assert result["checkout_url"].startswith("https://sandbox.securepay")
    url, fields, token = fake_transport.calls["multipart"][0]
    assert url.endswith("/secret-pay")
    assert token == "tok-123"
    assert fields["prefix"] == "NOK"
    assert fields["store_id"] == "42"
    assert fields["amount"] == "1500.00"
    assert fields["order_id"] == "TXN-TEST-1"
    assert fields["currency"] == "BDT"
    assert fields["customer_name"] == "Test Donor"


@pytest.mark.django_db
def test_initiate_endpoint_returns_checkout_url(fake_transport, donation):
    resp = APIClient().post(f"/api/v1/donations/donations/{donation.id}/initiate/", {}, format="json")
    assert resp.status_code == 200, resp.content
    assert resp.data["checkout_url"].startswith("https://sandbox.securepay")
    assert resp.data["sp_order_id"] == "sp6405testorder"
    assert PaymentTransaction.objects.filter(
        donation=donation, provider="shurjopay", provider_txn_id="sp6405testorder"
    ).exists()


@pytest.mark.django_db
def test_callback_verifies_and_posts_once(fake_transport, donation):
    client = APIClient()
    url = "/api/v1/donations/callback/?ref=TXN-TEST-1&sp_order_id=sp6405testorder"
    resp = client.get(url)
    assert resp.status_code == 302
    assert "/donate/result?order=TXN-TEST-1" in resp.url
    donation.refresh_from_db()
    assert donation.status == "verified"
    assert Receipt.objects.filter(donation=donation).exists()
    assert LedgerEntry.objects.filter(source_type="donation").count() == 1

    # repeat callback (browser refresh) must not double-post
    client.get(url)
    assert LedgerEntry.objects.filter(source_type="donation").count() == 1


@pytest.mark.django_db
def test_callback_amount_mismatch_fails(fake_transport, donation):
    fake_transport.verify_amount = Decimal(999)  # paid amount != order amount
    APIClient().get("/api/v1/donations/callback/?ref=TXN-TEST-1&sp_order_id=sp6405testorder")
    donation.refresh_from_db()
    assert donation.status == "failed"
    assert LedgerEntry.objects.count() == 0
    assert not Receipt.objects.exists()


@pytest.mark.django_db
def test_callback_cancelled(fake_transport, donation):
    fake_transport.verify_code = "1002"
    APIClient().get("/api/v1/donations/callback/?ref=TXN-TEST-1&sp_order_id=sp6405testorder")
    donation.refresh_from_db()
    assert donation.status == "cancelled"
    assert LedgerEntry.objects.count() == 0


@pytest.mark.django_db
def test_ipn_verifies_server_side(fake_transport, donation):
    resp = APIClient().post(
        "/api/v1/donations/ipn/",
        {"sp_order_id": "sp6405testorder", "customer_order_id": "TXN-TEST-1"},
        format="json",
    )
    assert resp.status_code == 200
    assert resp.data["status"] == "verified"
    donation.refresh_from_db()
    assert donation.status == "verified"
    assert LedgerEntry.objects.filter(source_type="donation").count() == 1


@pytest.mark.django_db
def test_initiate_unconfigured_debug_uses_mock_gateway(settings, donation):
    # No merchant credentials + DEBUG on -> dev mock checkout
    # (the test runner forces DEBUG=False, so set it explicitly).
    settings.SHURJOPAY_USERNAME = ""
    settings.SHURJOPAY_PASSWORD = ""
    settings.DEBUG = True
    resp = APIClient().post(f"/api/v1/donations/donations/{donation.id}/initiate/", {}, format="json")
    assert resp.status_code == 200
    assert resp.data["mock"] is True


@pytest.mark.django_db
def test_initiate_unconfigured_production_returns_503(settings, donation):
    # No merchant credentials + DEBUG=False (production) -> never mock.
    settings.SHURJOPAY_USERNAME = ""
    settings.SHURJOPAY_PASSWORD = ""
    settings.DEBUG = False
    resp = APIClient().post(f"/api/v1/donations/donations/{donation.id}/initiate/", {}, format="json")
    assert resp.status_code == 503
    assert resp.data["code"] == "payment_not_configured"
