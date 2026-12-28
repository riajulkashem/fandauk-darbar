# Manual End-to-End Test Guide

Fresh-empty-DB walkthrough for the whole site. This guide tests every
feature **through the real UI** (no seed_demo fiction), and along the
way verifies the audit fixes: honest empty states, no placeholder
contact data, single shurjoPay gateway, real QR codes, Bangla PDF
receipts, CMS contract validation, etc.

> **সহজ বাংলা সংস্করণ:** [docs/manual-test-guide-bn.md](manual-test-guide-bn.md)
>
> **Setting up on a new machine (Windows)?** Start with
> [docs/windows-setup-guide.md](windows-setup-guide.md) — prerequisites,
> fresh DB, and the port mapping for this guide.

---

## 1. The test stack (already running)

Your other project (school_saas) occupies the standard ports, so this
stack is isolated on alternates:

| Service | URL / port | Notes |
|---|---|---|
| Web (Next.js) | **http://localhost:3100** | Bangla default; English at `/en` |
| API (Django) | **http://localhost:8001** | `http://localhost:8001/api/v1/health/` |
| Postgres | localhost:**5433** | fresh DB `fandauk_darbar` (project `fandauk-test`, new volumes) |
| Redis | localhost:6379 | dedicated to this stack |

**What's in the DB:** migrations + the approved editorial baseline
(hero, headings, donate funds, visitor guide, silsila, books) + one
admin account. **Zero record data** — you create everything yourself,
which is the point.

### Test credentials

| Account | Email | Password | Role |
|---|---|---|---|
| Super admin | `admin@fandauk.local` | `DarbarAdmin2026!` | full access (panel + Django `/admin/`) |

### Watch these while testing

- **API terminal output** — emails (OTP codes, receipt mails) print to
  the console (`EMAIL_BACKEND=console`). Donation receipt OTP/emails
  appear here.
- **Web terminal** — any `[withApiFallback]` warnings (should be none
  in API mode).

### Money flow

`apps/api/.env` has **real shurjoPay sandbox credentials**, so the
donate flow redirects to the real sandbox checkout. Test with the
sandbox's test payment options. To test the **local mock gateway**
instead (fake confirm page), restart the API with:

```bash
# from apps/api (add the other env vars from section 6 as well)
SHURJOPAY_USERNAME= SHURJOPAY_PASSWORD= .venv/bin/python manage.py runserver 127.0.0.1:8001
```

### Stop / reset everything

```bash
docker compose -p fandauk-test down -v   # removes the fresh volumes too
```

Your **old dev data is safe** in the untouched volume
`fandauk-darbar_postgres_data` (the pre-existing stack).

---

## 2. Public site — expect honest empties first

Open **http://localhost:3100**.

- [ ] Home hero shows the seeded baseline (title ফান্দাউক দরবার শরীফ,
      4 stats, routine, quotes) — from `seed_editorial`, not template fallback.
- [ ] **Institutions / Activities / Notices / Gallery / Mahfil sections
      show the empty state** ("এই অংশের তথ্য এখনো প্রকাশ করা হয়নি…")
      — no invented stats, no blank grids.
- [ ] **Footer + Contact page show NO phone/email** (nothing confirmed
      yet) — no `+880 1711-…` fake, no bracket placeholders. Address
      shows (it's in the baseline) with an "open in maps" link.
- [ ] History page: empty timeline with the same honest empty state.
- [ ] Tools: prayer times render (Karachi/Hanafi label from settings);
      **Zakat calculator says "nisab not published yet"** (no rates
      seeded); Tasbih works (template phrases); Duas shows the
      scholarly-review empty state; Hijri/Qibla work.
- [ ] Site search (`/search`): searching works over the (empty) content;
      with the API up you should get "no results", never an error.
- [ ] Language switch (header) → English at `/en`, back to Bangla.

## 3. Donor self-service (create real data)

1. **Register**: `/register` → name, mobile, email. The **OTP code
   prints in the API terminal** — enter it. You land in the donor area.
2. **Account area** (`/account`): profile edit, donation history
   (empty), membership status.
3. **Log out / log in** with the same email (password you set).

## 4. Donation flow (the audit's core)

1. `/donate` → pick a fund card, amount, fill donor name/mobile/email.
2. **Payment method step**: there is no bKash/Nagad chip picker — one
   note saying payment runs via shurjoPay and the instrument is chosen
   in its checkout. ✔ (the original bug)
3. "পেমেন্টে যান" →
   - **Sandbox mode** (current): you are redirected to
     shurjoPay sandbox. Complete/cancel a test payment; you return to
     the result page showing the server-verified status.
   - **Mock mode** (if you restarted with blank creds): local confirm
     page → confirm → result page.
4. **Result page**: receipt ticket with **purpose-specific fund label**,
   a **real scannable QR** (scan with any QR app — it encodes the
   receipt reference), Bangla copy.
5. **Email receipt**: after verification the API console prints the
   email; if you gave a real email with SMTP unset it logs/records
   honestly. The PDF attachment is generated (check the console email
   dump for the attachment name).
6. **Bank transfer card on /donate is HIDDEN** — no confirmed bank
   details exist yet. (We'll turn it on in §7.)
7. Try an invalid amount (<৳10) → inline Bangla validation error.

## 5. Public forms

- [ ] **Mahfil booking** `/mahfil/book`: currently shows the empty
      state (no events) — no crash. After §7 creates a mahfil, submit
      a booking: success panel shows the reference + a note that the
      committee will review (no fake "24-hour" promise).
- [ ] **Guest pass** (on `/mahfil` once an event exists): form now
      requires mobile; pass QR is real/scannable.
- [ ] **Membership** `/membership`: full form with **consent checkbox
      required**; on submit it says **"আবেদন গৃহীত — যাচাইয়ের
      অপেক্ষায়"** (application received), NOT "member card issued".
- [ ] **Safar registration**: create nothing yet — after a trip exists
      (via admin or seed), its detail page shows the registration
      form; submitting confirms "application received".
- [ ] **Contact form** `/contact`: submit → ticket ID shown; reply
      promise is the softened copy.

## 6. Admin panel — content you create

Log in at **http://localhost:3100/admin** (or `/login`) with the super
admin account above.

### 6.1 Users & roles
- [ ] Create an **editor** (`editor@fandauk.local`) and an
      **accountant** (`accountant@fandauk.local`) via Admin → Users;
      verify the role switcher (demo) is absent in API mode and each
      account sees only its modules.

### 6.2 CMS content (Admin → Content)
Create real data and watch it appear publicly:
- [ ] **Page**: create `/test-page` (Bangla body) → visit
      http://localhost:3100/test-page. ✔ no `template` select anymore.
- [ ] **Notice**: publish one with an **attachment** (upload a PDF via
      media) → public notice modal + detail page show a download link. ✔
- [ ] **Mahfil**: create one for a near date → `/mahfil` lists it;
      booking + guest pass now work (§5).
- [ ] **Gallery album** + upload a photo → `/gallery` shows **your
      actual photo** (not generated art). Upload a small MP4 → video
      plays. Unconsented media stays hidden from the public.
- [ ] **History entry**: create one → timeline renders.
- [ ] **Hero editor**: edit a stat/CTA → home updates. Try saving a CTA
      with a hand-made href → **400 with the offending path** (schema
      validation). Try adding an unknown key via the API directly:
      ```bash
      # login: POST /api/v1/auth/token/ {"email","password"} -> token
      curl -X PATCH http://localhost:8001/api/v1/content/hero/ \
        -H "Authorization: Token <your token>" -H "Content-Type: application/json" \
        -d '{"phantomChips": []}'
      # → 400 {"detail":"Document does not match its contract.",
      #        "errors":["hero_content.phantomChips: unknown key (allowed: …)"]}
      ```
- [ ] **Home/About/Lineage/Contact tabs**: edit office hours, phones,
      email → footer/contact update; **VerifyTag** shows while flagged
      unconfirmed.

### 6.3 Finance (as accountant)
- [ ] **Ledger**: add entries; upload a **voucher PDF**; open the
      voucher link — it streams through the **finance-gated view**
      (`/ledger/{id}/voucher-file/`), and an editor account gets 403.
- [ ] **Verify the donation** from §4 (donations queue) → receipt
      number issued, ledger entry posted.
- [ ] **Receipt PDF**: download it — fully **Bangla, shaped** (conjuncts
      correct), donor name in Bangla first. ✔
- [ ] **Monthly report** PDF: bilingual, paginates.
- [ ] **Bank details** (Admin → Settings): leave blank → donate page
      keeps hiding the bank card. Enter real-looking details + save →
      the card appears on `/donate`. Clear them again if you like.
- [ ] **Nisab**: save rates with the **confirm checkbox** → the public
      zakat calculator switches from "not published" to computing
      (silver standard). Try saving a channel-invalid contact in
      Messaging → 400.

### 6.4 Messaging
- [ ] Create a contact (channels sms/whatsapp — try "telegram" → 400),
      then a campaign and send it. With no provider configured the
      deliveries are marked **SENT, never "delivered"** (honest mock);
      counts match the rows shown.
- [ ] Optional: run a worker to watch dispatch:
      `cd apps/api && CELERY_BROKER_URL=redis://localhost:6379/0 .venv/bin/celery -A config worker --loglevel=info`

### 6.5 Dashboard
- [ ] The system-status card can show **failed emails (7 days)** if you
      force one (e.g., fake SMTP host) — normally zero.

## 7. Settings to flip while testing

| Setting | Where | Expected public effect |
|---|---|---|
| Publish totals | Admin → Settings | fund progress bars on `/donate` appear only when the ledger has verified income for that fund |
| Bank details | Admin → Settings | bank-transfer card on `/donate` shows/hides |
| Prayer method/madhab | Admin → Settings | prayer-times label + computed times change |
| Office hours/phones | CMS → Contact | footer + contact page update, VerifyTag while unconfirmed |

## 8. Things that must NEVER appear (regression list)

- bKash/Nagad/Rocket/SSLCommerz chips on the donate form
- `+880 1711-234567`, `info@fandaukdarbar.org`, or `[যাচাই প্রয়োজন]` placeholders
- "Membership registered — card issued instantly"
- Decorative (unscannable) QR codes
- "Answered within 24 hours" promises
- Bangla text mangled to `?` in any PDF
- Fake "Saved" toasts in the CMS while in demo mode (not applicable —
  you're in API mode, saves are real)
- English-only donor name on receipts

## 9. Restarting the stack later

```bash
cd /Users/riajulkashem/orca/projects/fandauk-darbar
POSTGRES_PORT=5433 docker compose -p fandauk-test up -d postgres redis

cd apps/api
DATABASE_URL="postgres://fandauk:change-me@localhost:5433/fandauk_darbar" \
REDIS_URL="redis://localhost:6379/0" CELERY_BROKER_URL="redis://localhost:6379/0" \
CORS_ALLOWED_ORIGINS="http://localhost:3100" SITE_FRONTEND_URL="http://localhost:3100" \
API_PUBLIC_URL="http://localhost:8001" \
.venv/bin/python manage.py runserver 127.0.0.1:8001

cd ../web
NEXT_PUBLIC_API_URL="http://localhost:8001" NEXT_PUBLIC_SITE_URL="http://localhost:3100" \
pnpm exec next dev -p 3100
```

If you ever free the standard ports (school_saas stopped), use
`docker compose up -d postgres redis` + `manage.py runserver` +
`pnpm dev` with the default `.env` files instead.
