"""Phase-3 API tests: auth/roles, donor scoping, donation verification
(server-side: receipt + ledger, idempotent), computed fund totals."""

import pytest
from django.contrib.auth.models import User
from django.core.management import call_command
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from apps.accounts.models import LedgerEntry
from apps.donations.models import Donation, Receipt
from apps.donations.services import verify_donation
from apps.users.models import Person, Profile, Role

PASSWORD = "test12345"


@pytest.fixture
def make_user(db):
    def _make(email, role, person=None):
        user = User.objects.create_user(
            username=email, email=email, password=PASSWORD
        )
        Profile.objects.create(user=user, role=role, person=person)
        return user

    return _make


@pytest.fixture
def person(db):
    return Person.objects.create(
        code="p-test", name_bn="পরীক্ষক (নমুনা)", name_en="Tester (Demo)",
        mobile="01700000099", village_bn="ফান্দাউক", village_en="Fandauk",
    )


def client_for(user):
    client = APIClient()
    token = Token.objects.create(user=user) if not Token.objects.filter(user=user).exists() else Token.objects.get(user=user)
    client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
    return client


@pytest.mark.django_db
def test_token_login_and_me(make_user, person):
    make_user("donor@demo.fandauk.local", Role.DONOR_MEMBER, person)
    client = APIClient()
    bad = client.post(
        "/api/v1/auth/token/",
        {"email": "donor@demo.fandauk.local", "password": "wrong"},
        format="json",
    )
    assert bad.status_code == 401

    ok = client.post(
        "/api/v1/auth/token/",
        {"email": "donor@demo.fandauk.local", "password": PASSWORD},
        format="json",
    )
    assert ok.status_code == 200
    assert ok.data["user"]["role"] == Role.DONOR_MEMBER
    client.credentials(HTTP_AUTHORIZATION=f"Token {ok.data['token']}")
    me = client.get("/api/v1/auth/me/")
    assert me.status_code == 200
    assert me.data["role"] == Role.DONOR_MEMBER

    # SSR path: no Authorization header, httpOnly cookie only.
    cookie_client = APIClient()
    cookie_client.cookies["darbar-api-token"] = ok.data["token"]
    me_via_cookie = cookie_client.get("/api/v1/auth/me/")
    assert me_via_cookie.status_code == 200
    assert me_via_cookie.data["role"] == Role.DONOR_MEMBER

    # A bogus cookie value must not authenticate.
    bogus = APIClient()
    bogus.cookies["darbar-api-token"] = "not-a-real-token"
    assert bogus.get("/api/v1/auth/me/").status_code in (401, 403)


@pytest.mark.django_db
def test_admin_dashboard_requires_auth_and_is_role_scoped(make_user, person):
    assert APIClient().get("/api/v1/admin/dashboard/").status_code in (401, 403)

    accountant = make_user("acc@test.local", Role.ACCOUNTANT)
    editor = make_user("ed@test.local", Role.CONTENT_EDITOR)
    donor = make_user("don@test.local", Role.DONOR_MEMBER, person)

    acc = client_for(accountant).get("/api/v1/admin/dashboard/")
    assert acc.status_code == 200
    assert "funds" in acc.data

    ed = client_for(editor).get("/api/v1/admin/dashboard/")
    assert ed.status_code == 200
    assert ed.data["funds"] == []
    assert ed.data["pendingDonations"] == 0
    assert ed.data["totalIncome"] == 0

    don = client_for(donor).get("/api/v1/admin/dashboard/")
    assert don.status_code == 200
    assert don.data["role"] == Role.DONOR_MEMBER


@pytest.mark.django_db
def test_ledger_is_finance_only(make_user):
    from apps.accounts.models import Fund

    Fund.objects.create(code="general", name_bn="সাধারণ", name_en="General")
    accountant = make_user("acc@test.local", Role.ACCOUNTANT)
    editor = make_user("ed@test.local", Role.CONTENT_EDITOR)
    assert client_for(accountant).get("/api/v1/accounts/ledger/").status_code == 200
    assert client_for(editor).get("/api/v1/accounts/ledger/").status_code == 403
    assert APIClient().get("/api/v1/accounts/ledger/").status_code in (401, 403)


@pytest.mark.django_db
def test_fund_summary_matches_ledger_rows(make_user):
    from apps.accounts.models import Fund
    from apps.accounts.services import post_entry

    Fund.objects.create(code="general", name_bn="সাধারণ", name_en="General")
    accountant = make_user("acc@test.local", Role.ACCOUNTANT)
    post_entry(
        fund_code="general", kind="income", amount=5000,
        category={"bn": "দান", "en": "Donation"},
        source_type="manual", source_ref="TEST-1", recorded_by=accountant,
    )
    post_entry(
        fund_code="general", kind="expense", amount=1200,
        category={"bn": "ব্যয়", "en": "Expense"},
        source_type="manual", source_ref="TEST-2", recorded_by=accountant,
    )
    resp = client_for(accountant).get("/api/v1/accounts/funds/summary/")
    assert resp.status_code == 200
    row = next(r for r in resp.data if r["fund"] == "general")
    assert float(row["income"]) == 5000
    assert float(row["expense"]) == 1200
    assert float(row["balance"]) == 3800


@pytest.mark.django_db
def test_donation_create_verify_posts_receipt_and_ledger_once(make_user, person, settings):
    # Mock gateway: no merchant credentials + DEBUG on (tests force DEBUG off).
    settings.SHURJOPAY_USERNAME = ""
    settings.SHURJOPAY_PASSWORD = ""
    settings.DEBUG = True
    from apps.accounts.models import Fund

    Fund.objects.get_or_create(code="orphanage", defaults={"name_bn": "এতিমখানা", "name_en": "Orphanage"})
    client = APIClient()  # public create
    created = client.post(
        "/api/v1/donations/donations/",
        {
            "purpose": "orphanage", "amount": "1500", "method": "bKash",
            "anonymous": False, "name": person.name_en, "mobile": person.mobile,
            "person_code": "p-test",
        },
        format="json",
    )
    assert created.status_code == 201, created.content
    assert created.data["status"] == "pending"
    ref = created.data["transaction_ref"]
    # unpaid until server-side verification (never from the URL/client)
    assert not Receipt.objects.exists()
    assert LedgerEntry.objects.count() == 0

    done = client.post(
        "/api/v1/donations/donations/mock-complete/",
        {"ref": ref, "outcome": "success"},
        format="json",
    )
    assert done.status_code == 200
    assert done.data["status"] == "verified"
    assert done.data["receipt_no"].startswith("DRB-")
    assert LedgerEntry.objects.filter(
        source_type="donation", source_ref=done.data["receipt_no"]
    ).count() == 1

    again = client.post(
        "/api/v1/donations/donations/mock-complete/",
        {"ref": ref, "outcome": "success"},
        format="json",
    )
    assert again.data["receipt_no"] == done.data["receipt_no"]
    assert LedgerEntry.objects.count() == 1  # idempotent


@pytest.mark.django_db
def test_anonymous_donation_hides_identity():
    client = APIClient()
    created = client.post(
        "/api/v1/donations/donations/",
        {
            "purpose": "general", "amount": "500", "anonymous": True,
            "name": "Should Not Store", "mobile": "01799999999",
        },
        format="json",
    )
    assert created.status_code == 201
    assert created.data["anonymous"] is True
    assert created.data["person"] is None
    assert created.data["mobile"] == ""


@pytest.mark.django_db
def test_donor_endpoints_are_row_scoped(make_user, person):
    other = Person.objects.create(
        code="p-other", name_bn="অন্য", name_en="Other Demo",
        mobile="01700000098", village_bn="", village_en="",
    )
    Donation.objects.create(
        person=person, purpose="general", amount=1000, status="verified",
        transaction_ref="OWN-1", date="2026-12-01",
    )
    Donation.objects.create(
        person=other, purpose="general", amount=9999, status="verified",
        transaction_ref="OTHER-1", date="2026-12-01",
    )
    # service-level verify helper sanity (no double posting)
    pending = Donation.objects.create(
        purpose="mahfil", amount=700, status="pending",
        transaction_ref="OWN-2", date="2026-12-02",
    )
    from apps.accounts.models import Fund

    Fund.objects.create(code="mahfil", name_bn="মাহফিল", name_en="Mahfil")
    Fund.objects.create(code="general", name_bn="সাধারণ", name_en="General")
    verify_donation(pending, success=True)
    verify_donation(pending, success=True)
    assert pending.receipt is not None
    assert LedgerEntry.objects.filter(source_ref=pending.receipt.number).count() == 1

    donor = make_user("don@test.local", Role.DONOR_MEMBER, person)
    resp = client_for(donor).get("/api/v1/donor/donations/")
    assert resp.status_code == 200
    refs = {d["transaction_ref"] for d in resp.data}
    assert "OWN-1" in refs
    assert "OTHER-1" not in refs


@pytest.mark.django_db
def test_editor_writes_content_accountant_cannot(make_user):
    editor = make_user("ed@test.local", Role.CONTENT_EDITOR)
    accountant = make_user("acc@test.local", Role.ACCOUNTANT)
    payload = {
        "slug": "test-notice",
        "category": "general",
        "title_bn": "পরীক্ষা", "title_en": "Test",
        "body_bn": "বিবরণ", "body_en": "Body",
        "date_label_bn": "১ ডিসেম্বর ২০২৬", "date_label_en": "1 December 2026",
    }
    assert client_for(editor).post("/api/v1/content/notices/", payload, format="json").status_code == 201
    assert client_for(accountant).post("/api/v1/content/notices/", {**payload, "slug": "test-2"}, format="json").status_code == 403


@pytest.mark.django_db
def test_me_patch_updates_email_and_person(make_user, person):
    user = make_user("donor@demo.fandauk.local", Role.DONOR_MEMBER, person)
    other = make_user("other@test.local", Role.DONOR_MEMBER)
    client = client_for(user)

    resp = client.patch(
        "/api/v1/auth/me/",
        {
            "email": "new-donor@test.local",
            "name_bn": "নতুন নাম",
            "name_en": "New Name",
            "mobile": "+880 1700-000099",
            "village_bn": "নতুন গ্রাম",
            "village_en": "New Village",
        },
        format="json",
    )
    assert resp.status_code == 200, resp.content
    assert resp.data["email"] == "new-donor@test.local"
    assert resp.data["person"]["name_en"] == "New Name"
    assert resp.data["person"]["mobile"] == "+880 1700-000099"
    person.refresh_from_db()
    assert person.name_bn == "নতুন নাম"
    assert person.village_en == "New Village"
    user.refresh_from_db()
    assert user.email == "new-donor@test.local"

    # duplicate email (case-insensitive) rejected; anon rejected
    clash = client.patch("/api/v1/auth/me/", {"email": "OTHER@test.local"}, format="json")
    assert clash.status_code == 400
    assert APIClient().patch("/api/v1/auth/me/", {"name_en": "X"}, format="json").status_code in (401, 403)
    assert other is not None


@pytest.mark.django_db
def test_me_patch_creates_person_for_staff_without_person(make_user):
    user = make_user("acc@test.local", Role.ACCOUNTANT)
    client = client_for(user)
    resp = client.patch(
        "/api/v1/auth/me/",
        {"name_bn": "হিসাবরক্ষক", "name_en": "Accountant", "mobile": "01700000001"},
        format="json",
    )
    assert resp.status_code == 200, resp.content
    # fresh query: the test's user instance caches the old profile relation
    from apps.users.models import Profile as _Profile

    person = _Profile.objects.select_related("person").get(user=user).person
    assert person is not None
    assert person.code == f"user-{user.pk}"
    assert person.name_en == "Accountant"


@pytest.mark.django_db
def test_change_password(make_user):
    user = make_user("donor@demo.fandauk.local", Role.DONOR_MEMBER)
    client = client_for(user)
    current_token = Token.objects.get(user=user)

    assert client.post(
        "/api/v1/auth/change-password/",
        {"current_password": "wrong", "new_password": "N0vember-2026!"},
        format="json",
    ).status_code == 400
    weak = client.post(
        "/api/v1/auth/change-password/",
        {"current_password": PASSWORD, "new_password": "12345678"},
        format="json",
    )
    assert weak.status_code == 400
    assert "new_password" in weak.data

    ok = client.post(
        "/api/v1/auth/change-password/",
        {"current_password": PASSWORD, "new_password": "N0vember-2026!"},
        format="json",
    )
    assert ok.status_code == 200, ok.content
    # current session token kept (tokens are OneToOne per user, so
    # there is no second token to revoke — the endpoint still clears
    # any others defensively)
    assert Token.objects.filter(pk=current_token.pk).exists()
    assert client.get("/api/v1/auth/me/").status_code == 200
    # old password no longer logs in; new one does (fresh client, no creds)
    fresh = APIClient()
    assert fresh.post(
        "/api/v1/auth/token/",
        {"email": "donor@demo.fandauk.local", "password": PASSWORD},
        format="json",
    ).status_code == 401
    assert fresh.post(
        "/api/v1/auth/token/",
        {"email": "donor@demo.fandauk.local", "password": "N0vember-2026!"},
        format="json",
    ).status_code == 200


@pytest.mark.django_db
def test_password_reset_flow(make_user, settings, mailoutbox):
    import re

    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    user = make_user("donor@demo.fandauk.local", Role.DONOR_MEMBER)

    # unknown email: same 200, no mail (no enumeration)
    unknown = APIClient().post(
        "/api/v1/auth/password-reset/request/",
        {"email": "nobody@test.local"},
        format="json",
    )
    assert unknown.status_code == 200
    assert len(mailoutbox) == 0

    known = APIClient().post(
        "/api/v1/auth/password-reset/request/",
        {"email": "donor@demo.fandauk.local", "locale": "en"},
        format="json",
    )
    assert known.status_code == 200
    assert len(mailoutbox) == 1
    match = re.search(r"uid=([^&\s]+)&token=([^\s]+)", mailoutbox[0].body)
    assert match, mailoutbox[0].body
    uid, token = match.groups()

    bad = APIClient().post(
        "/api/v1/auth/password-reset/confirm/",
        {"uid": uid, "token": "bogus", "new_password": "N0vember-2026!"},
        format="json",
    )
    assert bad.status_code == 400

    ok = APIClient().post(
        "/api/v1/auth/password-reset/confirm/",
        {"uid": uid, "token": token, "new_password": "N0vember-2026!"},
        format="json",
    )
    assert ok.status_code == 200, ok.content
    # token single-use (bound to password hash) + tokens revoked
    again = APIClient().post(
        "/api/v1/auth/password-reset/confirm/",
        {"uid": uid, "token": token, "new_password": "An0ther-2026!"},
        format="json",
    )
    assert again.status_code == 400
    assert not Token.objects.filter(user=user).exists()
    assert APIClient().post(
        "/api/v1/auth/token/",
        {"email": "donor@demo.fandauk.local", "password": "N0vember-2026!"},
        format="json",
    ).status_code == 200


@pytest.mark.django_db
def test_seed_demo_is_idempotent(settings):
    settings.DEBUG = True
    call_command("seed_demo", verbosity=0)
    counts1 = (Person.objects.count(), LedgerEntry.objects.count(), Donation.objects.count())
    call_command("seed_demo", verbosity=0)
    counts2 = (Person.objects.count(), LedgerEntry.objects.count(), Donation.objects.count())
    assert counts1 == counts2
    assert counts1[0] >= 11
    # seeded totals match rows (fund summary endpoint basis)
    total_income = LedgerEntry.objects.filter(kind="income").aggregate(
        s=__import__("django.db.models", fromlist=["Sum"]).Sum("amount")
    )["s"]
    assert total_income > 0


@pytest.mark.django_db
def test_seed_demo_refused_when_debug_off(settings):
    from django.core.management.base import CommandError

    settings.DEBUG = False
    with pytest.raises(CommandError):
        call_command("seed_demo", verbosity=0)
