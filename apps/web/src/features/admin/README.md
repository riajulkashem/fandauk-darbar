# features/admin

Admin panel (PRD delivery step 2 — frontend screens with sample data).
Login/role enforcement arrives with the backend (phase 3); until then a
demo role switcher (`darbar-demo-role` cookie) scopes every screen.

## Roles (PRD "Users and access")

| Demo role | Sees |
| --- | --- |
| `super_admin` | Every module, incl. users/roles, settings, audit log |
| `accountant` | Ledger (হিসাব কিতাব), donation verification, members, safar payments, institution finance, audit log |
| `content_editor` | Pages/notices/gallery, mahfil schedule + bookings, activities, inbox reviews, messaging — never money figures |
| `donor_member` | Limited preview: only the demo donor's own donations/membership (public users normally use `/account`) |

Visibility lives in `access.ts` (`canViewModule`, `canViewFinance`) and is
applied in `repository.ts` — pages render `RestrictedPanel` when blocked.
Phase 3 must enforce the same matrix server-side.

## Routes (`app/[locale]/(admin)/admin/`)

`/admin` dashboard · `accounts` · `donations` · `mahfil` · `members`
(incl. committees + complex projects) · `safar` · `activities` ·
`institutions` · `content` · `inbox` · `messages` · `users` ·
`settings` · `audit`

## Data

`mock.ts` is a fictional demo dataset: people tagged `(নমুনা)`/`(Demo)`,
mobiles `017000000xx`, emails `@demo.fandauk.local`. Fund balances are
computed from ledger entries in `repository.ts` (never stored), so demo
totals always match the recorded transactions. Public content (mahfils,
notices, albums, activities, institutions, prayer/bank settings) is
reused from the public features' repositories. UI strings live in
`messages/{bn,en}.json` under `admin.*`; amounts/dates go through
`lib/format.ts`. No decorative animation (PRD: none in admin).

Components/hooks land in `components/`; the only client pieces are the
role switcher, nav active-state, table search filter, and demo
verify/approve actions (local state, reset on refresh).

## Dashboard (per role)

`/admin` is organised around each role's primary job
(`components/dashboard-view.tsx`), not one generic widget set:

- **Super admin** — oversight: all-fund totals, monthly income-vs-expense
  chart, a unified "needs attention" queue (pending donations + bookings
  + inbox), fund balances, system status (active users, nisab, publish-
  totals toggle), recent activity.
- **Accountant** — finance workbench: this-month income/expense, balance,
  pending verification count **and ৳ amount**, monthly chart, an inline
  verification queue (verify & post without leaving the dashboard),
  institution finance, finance-only activity.
- **Content editor** — publishing workbench: pending reviews, booking
  requests with inline confirm, upcoming mahfils/slots, content snapshot
  (pages/notices/gallery-consent/contact). Receives no money figures.
- **Donor/member** — own-records preview: my total given, my recent
  donations with receipts, my memberships/projects, receipts CTA to
  `/account`. (Real donors primarily use the donor area, not admin.)

Monthly series, latest-month totals and pending amounts are computed in
`repository.dashboard()` from the ledger/donation rows — never stored.

## Shell

Traditional dashboard layout (not the public site's glass/aurora look):
solid emerald sidebar with grouped nav + pending badges, sticky white
topbar (breadcrumb, module search, role switcher, notifications,
language, avatar), flat white cards and dense tables on a light gray
canvas. This is the `.admin-root` skin in `globals.css` — it flattens
the template classes (`.glass`, `.tbl`, `.chip`, `.btn-*`, `.inp`)
inside admin only and forces a light surface regardless of `data-theme`;
the public site is unchanged. Aurora/grain/WebGL background are hidden
on admin routes (calm surface, PRD).
