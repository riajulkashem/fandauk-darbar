"""Seed the editorial baseline (approved design copy) as CMS data.

Deploy step — the app containers run this at startup (see
apps/api/Dockerfile), so a fresh production DB renders the approved
baseline instead of blank sections. ``get_or_create`` semantics:
existing rows (admin edits, seed_demo values) are never clobbered and
re-running is a no-op.

Deliberately NOT seeded:
- ``bank_details`` — stays unconfigured (empty + configured:false)
  until the Darbar confirms real account details.
- ``publish_totals`` — off by default; accounts stay private.
- typed rows (notices, institutions, leadership, districts, nisab) —
  editorial/verified data, entered via the admin/CMS.
"""

from django.core.management.base import BaseCommand

from apps.content.baseline import EDITORIAL_BASELINE
from apps.core.models import SiteSetting


class Command(BaseCommand):
    help = "Seed the editorial baseline composite settings (idempotent, never clobbers edits)."

    def handle(self, *args, **options):
        created = skipped = 0
        for key, value in EDITORIAL_BASELINE.items():
            _, was_created = SiteSetting.objects.get_or_create(
                key=key, defaults={"value": value}
            )
            if was_created:
                created += 1
            else:
                skipped += 1
        self.stdout.write(
            self.style.SUCCESS(
                f"Editorial baseline: {created} seeded, {skipped} already present."
            )
        )
