# Data model

Derived from [PRD.md](PRD.md). **Implemented in backend phase 3**
(2026-12-14, ADR 0002): models + initial migrations exist for every
app below, seeded by `manage.py seed_demo`. Money is `DecimalField`
in BDT; every financial change writes an `AuditLog`. All
income/expense ultimately becomes a ledger entry in `apps.accounts`
(the single source of account totals); expenses are ledger rows (no
separate Expense model). Phase 2 Hifz models remain unimplemented.

## Core & identity

| Model | App | Notes |
| --- | --- | --- |
| Person | users | One record per person (PRD suggested addition), linked to memberships, donations, safar, messaging contacts |
| User | users | Login account (custom user model — decision pending), role FK |
| Role / Permission | users | Visitor(donor) · Member · Accountant · Content editor · Super admin |
| AuditLog | core | Every financial change: actor, action, model, before/after, timestamp |
| SiteSetting | core | Key/value settings edited by super admin (contact details, toggles) |

## Content & public site

| Model | App | Notes |
| --- | --- | --- |
| MediaAsset | content | Shared image library (covers + rich-text inline images): file, bilingual alt/caption, credit, `guardian_consent`, dimensions; consent-gated file serving |
| Page | content | परिचিতি / ইতিহাস / custom pages, bilingual title+body, slug, status (draft/published/scheduled/archived), template, parent/sort, cover image, excerpt, author, publish window, SEO fields |
| Article | content | নোটিশ ও সংবাদ + blog/news unified (renamed from Notice, same rows): kind (notice/news/blog), status, category, bilingual title/body/excerpt, cover image, author, publish window, tags (M2M `Tag`), SEO fields; `/notices/` alias filters kind=notice |
| GalleryAlbum / GalleryMedia | content | Grouped by mahfil, safar, institution, year; `guardian_consent` required for orphan/student photos |
| ContactMessage | content | Public contact form submissions, reviewed in admin |

## Mahfil

| Model | App | Notes |
| --- | --- | --- |
| Mahfil | mahfil | মাসিক / বাৎসরিক schedule entries: date (Gregorian + Hijri note), venue, description |
| MahfilSlot | mahfil | Open/bookable slots on a mahfil date |
| BookingRequest | mahfil | Public request → admin confirms; requester contact, purpose, status |

## Donations & accounts

| Model | App | Notes |
| --- | --- | --- |
| Donation | donations | Donor (optional — anonymous allowed), purpose (orphanage, madrasa, complex project, mahfil, general), amount, channel (shurjoPay/bank/cash), status |
| PaymentTransaction | donations | shurjoPay transaction ids, initiation + server-verification timestamps/payloads |
| Receipt | donations | Numbered receipt per verified donation; donor-visible PDF/list |
| Fund / AccountCategory | accounts | Funds and income/expense categories (orphanage donations, donor-member donations, general, …) |
| LedgerEntry | accounts | The accounts book: debit/credit, amount, date, category, source type+id (donation/safar/institution/manual), recorded_by |
| Expense | accounts | Expenses with vouchers/notes, posted to ledger |

Rule: account totals are **computed from LedgerEntry rows**, never stored
and hand-adjusted. A donation posts a ledger entry only when verified paid.

## Members & committees

| Model | App | Notes |
| --- | --- | --- |
| LifetimeDonorMember | members | আজীবন দাতা সদস্য |
| DonorMembership | members | Donor members + per-member donation history (via Person) |
| ComplexProject | members | Multiple projects (কমপ্লেক্স) |
| ComplexMembership | members | Person ↔ project (many-to-many; one person, several projects) |
| Committee / CommitteeType | members | Custom types created as needed; complex management committees included |
| CommitteeMembership | members | Person ↔ committee with role/term |
| MembershipApplication | members | Public donor/complex membership applications for admin review |

## Safar, activities, institutions

| Model | App | Notes |
| --- | --- | --- |
| SafarTrip | safar | By destination (e.g. মুছাপুর), dates, headcount derived from participants |
| SafarParticipant | safar | Person, payment status/history |
| SafarExpense | safar | Trip expenses → posted to accounts |
| Activity | activities | Village meetings (গ্রাম ভিত্তিক সভা), Darbar activities; recurrence: bimonthly/quarterly/custom |
| Institution | institutions | Hafizi Madrasa, Alia Madrasa, others; own income/expenses posted to main accounts |
| — Phase 2 — Student, MemorizationRecord, Certification | institutions | Hifz tracking + certificates (phase 2 only) |

## Messaging

| Model | App | Notes |
| --- | --- | --- |
| Contact | messaging | Phone directory (optionally linked to Person), channel preferences |
| MessageCampaign / MessageDelivery | messaging | SMS + WhatsApp sends via Celery; per-recipient delivery status |

## Islamic tools (admin-configurable data)

| Model | App | Notes |
| --- | --- | --- |
| PrayerCalculationSetting | islamic_tools | District/method, admin-set calculation method |
| HijriAdjustment | islamic_tools | Local moon-sighting offset (days) |
| ZakatNisabRate | islamic_tools | Gold/silver nisab rates, admin-updated with effective date |

Tools themselves (prayer times, Qibla compass, tasbih counter, duas/Quran)
run client-side in `apps/web/src/features/islamic-tools` using this config
plus a verified source reviewed by the Darbar's scholars (PRD).

## Relationships at a glance

```text
Person ──< Donation >── PaymentTransaction        (verified ⇒ LedgerEntry + Receipt)
Person ──< ComplexMembership >── ComplexProject
Person ──< CommitteeMembership >── Committee
Person ──< SafarParticipant >── SafarTrip ──< SafarExpense ⇒ LedgerEntry
Institution ──< LedgerEntry (source=institution)
Donation / SafarExpense / Institution income ⇒ LedgerEntry (source typed)
AuditLog references any financial model change
```
