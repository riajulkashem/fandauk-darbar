"""Regression tests: AuditedModel attribution (core.models bases),
donor-me since labels, contact mark-read permissions, admin users
list, ledger create validation, and person directory totals."""

import time

import pytest
from django.contrib.auth.models import User
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from apps.accounts.models import Fund
from apps.activities.models import Activity
from apps.content.models import ContactMessage, Page
from apps.core.context import reset_current_user, set_current_user
from apps.donations.models import Donation
from apps.members.models import Committee, CommitteeMembership, Membership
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


def client_for(user):
    client = APIClient()
    token, _ = Token.objects.get_or_create(user=user)
    client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
    return client


@pytest.fixture
def actor(db, make_user):
    user = make_user("actor@test.local", Role.CONTENT_EDITOR)
    token = set_current_user(user)
    yield user
    reset_current_user(token)


@pytest.mark.django_db
def test_audited_create_and_update_fill_actor(actor, make_user):
    other = make_user("other@test.local", Role.CONTENT_EDITOR)
    act = Activity.objects.create(
        code="audit-act", category="village", title_bn="a", title_en="a"
    )
    assert act.created_by == actor
    assert act.updated_by == actor
    assert act.created_at and act.updated_at

    first_updated = act.updated_at
    time.sleep(0.02)
    token = set_current_user(other)
    try:
        act.category = "darbar"
        act.save(update_fields=["category"])
    finally:
        reset_current_user(token)
    act.refresh_from_db()
    assert act.created_by == actor
    assert act.updated_by == other
    assert act.updated_at > first_updated


@pytest.mark.django_db
def test_anonymous_save_does_not_erase_editor(actor):
    act = Activity.objects.create(
        code="audit-act-2", category="village", title_bn="a", title_en="a"
    )
    token = set_current_user(None)
    try:
        act.category = "darbar"
        act.save(update_fields=["category"])
    finally:
        reset_current_user(token)
    act.refresh_from_db()
    assert act.updated_by == actor


@pytest.mark.django_db
def test_explicit_created_by_is_respected(actor, make_user):
    other = make_user("other@test.local", Role.CONTENT_EDITOR)
    act = Activity.objects.create(
        code="audit-act-3",
        category="village",
        title_bn="a",
        title_en="a",
        created_by=other,
    )
    assert act.created_by == other


@pytest.mark.django_db
def test_bulk_create_sets_timestamp_but_not_actor():
    Person.objects.bulk_create(
        [Person(code="bulk-1", name_bn="n", name_en="n", mobile="01")]
    )
    person = Person.objects.get(code="bulk-1")
    assert person.created_at is not None
    assert person.created_by_id is None


@pytest.mark.django_db
def test_audit_actor_fields_not_exposed_in_api():
    Page.objects.create(
        slug="audit-page", title_bn="t", title_en="t", status="published"
    )
    resp = APIClient().get("/api/v1/content/pages/")
    assert resp.status_code == 200
    row = resp.json()["results"][0]
    assert "created_at" in row
    assert "created_by" not in row
    assert "updated_by" not in row


@pytest.mark.django_db
def test_donor_me_since_labels(make_user):
    person = Person.objects.create(
        code="p-since", name_bn="n", name_en="n", mobile="01700000001"
    )
    Membership.objects.create(
        person=person, kind="donor", since_bn="", since_en="", since_year=2020
    )
    Membership.objects.create(
        person=person, kind="complex", since_bn="স্থানীয়", since_year=None
    )
    donor = make_user("don@test.local", Role.DONOR_MEMBER, person)
    resp = client_for(donor).get("/api/v1/donor/me/")
    assert resp.status_code == 200
    by_kind = {m["kind"]: m for m in resp.data["memberships"]}
    assert by_kind["donor"]["since_bn"] == "2020 থেকে"
    assert by_kind["donor"]["since_en"] == "Since 2020"
    assert by_kind["complex"]["since_bn"] == "স্থানীয়"


@pytest.mark.django_db
def test_contact_mark_read_requires_editor(make_user):
    msg = ContactMessage.objects.create(name="n", mobile="01", message="hi")
    url = f"/api/v1/content/contact-messages/{msg.id}/mark-read/"
    assert APIClient().post(url, {}, format="json").status_code in (401, 403)
    editor = make_user("ed@test.local", Role.CONTENT_EDITOR)
    resp = client_for(editor).post(url, {}, format="json")
    assert resp.status_code == 200
    msg.refresh_from_db()
    assert msg.status == "read"


@pytest.mark.django_db
def test_admin_users_includes_profile_less_superuser(make_user):
    admin = make_user("root@test.local", Role.SUPER_ADMIN)
    User.objects.create_superuser(
        username="boss", email="boss@test.local", password=PASSWORD
    )
    resp = client_for(admin).get("/api/v1/admin/users/")
    assert resp.status_code == 200
    rows = {r["email"]: r for r in resp.data["results"]}
    assert rows["boss@test.local"]["role"] == "super_admin"
    assert rows["boss@test.local"]["person_id"] is None


@pytest.mark.django_db
def test_ledger_create_validation_returns_400(make_user):
    Fund.objects.create(code="general", name_bn="সাধারণ", name_en="General")
    accountant = make_user("acc@test.local", Role.ACCOUNTANT)
    client = client_for(accountant)
    base = {
        "fund_code": "general",
        "kind": "expense",
        "amount": "100",
        "category_bn": "x",
        "category_en": "x",
        "date": "2026-12-01",
    }
    assert client.post("/api/v1/accounts/ledger/", {**base, "fund_code": "nope"}, format="json").status_code == 400
    assert client.post("/api/v1/accounts/ledger/", {**base, "amount": "abc"}, format="json").status_code == 400
    assert client.post("/api/v1/accounts/ledger/", {**base, "amount": "-5"}, format="json").status_code == 400
    assert client.post("/api/v1/accounts/ledger/", {**base, "date": "not-a-date"}, format="json").status_code == 400
    assert client.post("/api/v1/accounts/ledger/", {**base, "kind": "bogus"}, format="json").status_code == 400
    assert client.post("/api/v1/accounts/ledger/", base, format="json").status_code == 201


@pytest.mark.django_db
def test_person_directory_total_given(make_user):
    person = Person.objects.create(
        code="p-total", name_bn="n", name_en="n", mobile="01700000002"
    )
    Donation.objects.create(
        person=person, purpose="general", amount=500, status="verified",
        transaction_ref="T-1", date="2026-12-01",
    )
    Donation.objects.create(
        person=person, purpose="general", amount=700, status="pending",
        transaction_ref="T-2", date="2026-12-01",
    )
    accountant = make_user("acc@test.local", Role.ACCOUNTANT)
    resp = client_for(accountant).get("/api/v1/persons/?code=p-total")
    assert resp.status_code == 200
    row = resp.json()["results"][0]
    # String formatting of a Sum is DB-dependent ("500" vs "500.00");
    # the numeric value is the contract.
    assert float(row["total_given"]) == 500


@pytest.mark.django_db
def test_committee_donor_list_is_paginated_and_scoped(make_user):
    donor_person = Person.objects.create(
        code="p-donor", name_bn="n", name_en="n", mobile="01700000003"
    )
    other_person = Person.objects.create(
        code="p-other2", name_bn="n", name_en="n", mobile="01700000004"
    )
    owned = Committee.objects.create(code="c-owned", name_bn="n", name_en="n")
    CommitteeMembership.objects.create(
        committee=owned, person=donor_person, role_bn="r", role_en="r"
    )
    CommitteeMembership.objects.create(
        committee=owned, person=other_person, role_bn="r", role_en="r"
    )
    foreign = Committee.objects.create(code="c-foreign", name_bn="n", name_en="n")
    CommitteeMembership.objects.create(
        committee=foreign, person=other_person, role_bn="r", role_en="r"
    )

    donor = make_user("don@test.local", Role.DONOR_MEMBER, donor_person)
    resp = client_for(donor).get("/api/v1/members/committees/")
    assert resp.status_code == 200
    payload = resp.json()
    # Same paginated shape as non-donor lists (no bare-list bypass).
    assert set(payload) >= {"count", "next", "previous", "results"}
    assert payload["count"] == 1
    row = payload["results"][0]
    assert row["code"] == "c-owned"
    assert [m["person"] for m in row["members"]] == [donor_person.id]

    accountant = make_user("acc@test.local", Role.ACCOUNTANT)
    resp = client_for(accountant).get("/api/v1/members/committees/")
    assert resp.json()["count"] == 2


@pytest.mark.django_db
def test_all_local_models_registered_in_admin(db):
    from django.apps import apps
    from django.contrib import admin
    from django.test import RequestFactory

    from apps.content.models import Page
    from apps.core.models import AuditLog
    from apps.donations.models import ReceiptCounter

    admin.autodiscover()
    missing = []
    for app_config in apps.get_app_configs():
        if not app_config.name.startswith("apps."):
            continue
        for model in app_config.get_models():
            if not admin.site.is_registered(model):
                missing.append(f"{model._meta.app_label}.{model.__name__}")
    assert missing == []

    page_admin = admin.site._registry[Page]
    assert "created_by" in page_admin.readonly_fields
    audit_admin = admin.site._registry[AuditLog]
    assert audit_admin.has_add_permission(RequestFactory().get("/")) is False
    assert audit_admin.has_delete_permission(RequestFactory().get("/")) is False
    counter_admin = admin.site._registry[ReceiptCounter]
    assert "last_number" in counter_admin.readonly_fields
