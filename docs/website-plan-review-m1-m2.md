# Review — Implemented M1 + M2 vs Final Website Plan

- Reviewed: code at `7dc3104` (M1 foundation + M2 content pages, built to the earlier draft numbering)
- Against: `docs/website-plan.md` (final, supersedes earlier drafts) — § references below are to that file
- Method: code inspection + route/component inventory + runtime smoke results from the M1/M2 sessions. No code was changed for this review.

## Milestone mapping (read first)

The work was built under the earlier draft's numbering. In final-plan terms:

| Built | Final-plan equivalent | State |
| --- | --- | --- |
| Tokens, fonts, shell, home skeleton | **M1 Foundation** + home part of **M2** | Built, with deviations (§A–C) |
| About, history, contact pages | **M2 Core pages** | Built, prescribed copy/structure missing (§D) |
| Notices (list), institutions, activities/safar, gallery | **M5 Content** (built early) | Partial — built ahead of schedule, several M5 requirements missing (§E) |
| Mahfil, donate, tools, donor area, motion/SEO | M3, M4, M6, M7, M8 | Not started — correct |

**Verdict:** nothing built is wasted — every route, component and data adapter is reusable.
But the implementation followed the superseded draft in several locked decisions.
Verdict by final milestone: **M1 ≈ 70% compliant**, **M2 (final) ≈ 40%** (pages exist; §5.2/§5.3/§5.12 copy and states do not match).

Status key: ✅ compliant · 🟡 partial · ❌ missing · ⚠️ intentional deviation (justified, plan should be amended)

---

## A. Design system (§1–§2)

| # | Finding | Status | Evidence | Fix / when |
| --- | --- | --- | --- | --- |
| A1 | Token names/values differ from §2 table; `marigold`, `marigold-soft`, `mint-soft`, `accent-ink`, `surface`, `muted` tokens absent entirely. Mine: `--color-forest #0c4a34`, `forest-deep`, `paper #fbfaf5`, `brass #b07e2b`, `ink`, `sand`. Plan: `primary #0E4D3A`, `night #072A21`, `accent #C9A24B`, `bg #FAF6EC`… | ❌ | `globals.css:10-19` | Rename/add tokens now, before more pages accumulate the cost. **Alignment pass (pre-M3)** |
| A2 | No radius tokens (`sm/md/lg/pill`); ad-hoc `rounded-3xl/2xl/full` everywhere | 🟡 | throughout | Add `--radius-*` in same pass |
| A3 | `ArchFrame` (mihrab arch mask, §2/§7 signature element) not implemented; gallery/institution covers are plain rounded tiles | ❌ | `features/gallery/components/media-tile.tsx` | Build in alignment pass; apply to gallery covers + home institutions |
| A4 | `lib/format.ts` absent. Dates/times are hand-written bn/en strings in mock data; money/date formatting rules (§2: Intl bn-BD/en-GB, Asia/Dhaka, Bangla digits) have no home | ❌ | `features/*/data.ts` | Create before M3 (mahfil dates) / M6 (prayer). Unit-test per §10 |
| A5 | Fonts: Hind Siliguri weights 400–700 (plan 400/500/600), Noto Serif Bengali 500/600/700 (plan 600/700) | 🟡 | `[locale]/layout.tsx` | Trim weights — trivial, same pass |
| A6 | Content width `72rem` (1152px) vs plan 1200px | 🟡 | `globals.css` `.shell` | Align in token pass |
| A7 | Tailwind via `@tailwindcss/postcss`, plan appendix says `@tailwindcss/turbopack` | ⚠️ | `package.json`, `postcss.config.mjs` | **Keep PostCSS.** Verified empirically: Turbopack dropped `@theme` silently (custom utilities never emitted); PostCSS emits them. Amend plan appendix instead of code |

## B. Shell & navigation (§3)

| # | Finding | Status | Evidence | Fix / when |
| --- | --- | --- | --- | --- |
| B1 | Desktop header items: mine পরিচিতি·মাহফিল·প্রতিষ্ঠান·গ্যালারি·যোগাযোগ + donor-login link. Plan: পরিচিতি·মাহফিল·কার্যক্রম·গ্যালারি·ইসলামী টুলস (+ lang switch + দান করুন) | 🟡 | `components/layout/header.tsx:11-15` | Swap 2 items, drop header login link. Alignment pass |
| B2 | Phone **BottomBar** (হোম·মাহফিল·দান·নামাজ·মেনু) missing — required already in final M1 | ❌ | no `BottomBar` in codebase | Add in alignment pass |
| B3 | Footer address is placeholder text; plan §3/§5.12 already gives `ফান্দাউক, নাসিরনগর, ব্রাহ্মণবাড়িয়া`. Social links (plan: `[যাচাই প্রয়োজন]`) absent; separate institutions column absent (acceptable — link exists under Explore) | 🟡 | `messages/{bn,en}.json` `footer.*` | Use plan address; add social row with VerifyTag |
| B4 | Header translucency/hairline, sticky, skip link, language switch, mobile menu | ✅ | `header.tsx`, `(public)/layout.tsx` | — |
| B5 | Icons: unicode `☰ ✕ ‹ ›` used; plan §8 locks `lucide-react` | 🟡 | `mobile-nav.tsx`, `album-gallery.tsx` | Swap when lucide lands (M3 forms/icons pass) |

## C. Home (§5.1, final M2)

| # | Finding | Status | Evidence | Fix / when |
| --- | --- | --- | --- | --- |
| C1 | Hero eyebrow `বিসমিল্লাহির রাহমানির রাহীম` missing | ❌ | `(public)/page.tsx` hero | Add (messages `home.eyebrow`) |
| C2 | Hero line differs: mine «মাহফিলের সময়সূচি, দান এবং ইসলামিক টুলস…» vs plan «কুরআন-সুন্নাহর আলোয় আত্মশুদ্ধি, ইলম ও খেদমত» | 🟡 | `messages` `home.subtitle` | Copy fix, alignment pass |
| C3 | **Introduction section (§5.1.4) missing entirely** (prescribed নাসিরনগর copy + আরও জানুন) and **gallery preview (§5.1.7, six arch tiles) missing** | ❌ | home page sections | Add both (ArchFrame pass) |
| C4 | Section order differs (plan: mahfil → intro → institutions → notices → gallery → donate → tools; mine: mahfil → notices → donate → institutions → tools) | 🟡 | `(public)/page.tsx` | Reorder with C3 |
| C5 | PrayerStrip does not overlap hero edge (`-mt-2` inside shell); no countdown (M6/`adhan` — expected); Sehri/Iftar shown always vs "in Ramadan" | 🟡 | `prayer-strip.tsx` | Overlap fix now; countdown/Ramadan logic in **M6** |
| C6 | Institutions order/naming (হাফিজী first) vs plan (আলিয়া·হাফিজিয়া·অন্যান্য); no arch covers | 🟡 | home + `institutions/data.ts` | With A3 |
| C7 | Donate band copy differs («আপনার দান এতিম ও মাদ্রাসার কাজে» vs plan «…পৌঁছে যাক ইলম ও এতিমের সেবায়»); purpose taxonomy has 5 purposes vs **6** in §5.6 (হাফিজিয়া ও আলিয়া মাদ্রাসা separate) | 🟡 | `features/donations/*` | Fix taxonomy before **M4** builds on it |
| C8 | Static SVG pattern poster in hero (allowed pre-M8), notices/mahfil/tools sections present, no donor names/amounts anywhere | ✅ | home page | — |

## D. About / History / Contact (§5.2, §5.3, §5.12 + hard rules)

| # | Finding | Status | Evidence | Fix / when |
| --- | --- | --- | --- | --- |
| D1 | **`VerifyTag` component does not exist** (hard rule §0/§7: visible `[যাচাই প্রয়োজন]` + `data-verify` grep attribute). Unverified facts are bracketed plain text in data/messages instead | ❌ | grep: no hits in `src/` | **Blocker for M2 sign-off.** Build VerifyTag; retrofit history/contact/about placeholders |
| D2 | About structure/content invented generically (intro + কার্যক্রম + শিক্ষা ও সেবা). Plan §5.2 requires: introduction → location → present leadership → aims (exact line) → organisations (3 named bodies). All specific blocks absent | ❌ | `features/content/data.ts` `getAboutContent` | Rewrite `getAboutContent` to §5.2; leadership name/photo only behind VerifyTag |
| D3 | History entries are generic and do not match §5.3 table (সিপাহসালার সৈয়দ নাছির উদ্দিন বংশধর, ১৯৫৯ আলিয়া, ১৯৮৬ হাফিজিয়া …) | ❌ | `getHistoryEntries` | Replace with §5.3 draft entries, each VerifyTag'd. Timeline line-drawing is M8 — fine to defer |
| D4 | Contact address placeholder vs plan's known address (see B3); map is an honest pattern placeholder panel — plan D9 wants a **static map image linking out**, no iframe (mine has no iframe only because URL is null) | 🟡 | `contact/page.tsx`, `getContactInfo` | Static-map-link implementation in alignment pass |
| D5 | Forms use hand-rolled `useState` validation; plan locks **React Hook Form + Zod** (§5.5, §8) with per-feature `schema.ts` | ❌ | `contact-form.tsx`, `safar-registration-form.tsx` | Migrate both when M3 forms land; create `schema.ts` per feature then (§F) |
| D6 | Contact form fields + honeypot + success panel match §6.3/§5.12 shape | ✅ | `contact-form.tsx` | — |

## E. Built early from final M5 — notices / institutions / activities / gallery

| # | Finding | Status | Evidence | Fix / when |
| --- | --- | --- | --- | --- |
| E1 | **Notice detail pages `/notices/[slug]` missing** — plan D2 locks detail pages, explicitly *no* expand-in-place. Mine is list-only; data has no `slug` field | ❌ | no route in inventory | Add slug + detail page (small). Do in alignment pass or at M5 resumption |
| E2 | Notices: no category filter, no pagination (both §5.10) | ❌ | `notices/page.tsx` | M5 |
| E3 | Institutions: index/detail/related-notices/donate-CTA present; missing history line (§5.3), classes block, arch covers, purpose pre-select (M4) | 🟡 | `institutions/*` | Fill at M5/M4 |
| E4 | Activities: no tabs (§5.8: গ্রামভিত্তিক · কার্যক্রম · নিয়মিত · সফর), no category on `Activity`; **safar detail `/activities/safar/[slug]` missing**; no past-safar list | 🟡 | `activities/page.tsx` | M5 |
| E5 | Gallery: category filter ✅; **year filter missing**; lightbox has Esc/arrows but **no focus trap / focus return** (§5.9); no `ArchFrame`; tiles are pattern placeholders (acceptable mock stage) | 🟡 | `album-grid.tsx`, `album-gallery.tsx` | Year filter + focus trap in alignment pass (small); ArchFrame with A3 |
| E6 | Route param named `[albumId]` vs plan `[album]` (URL identical) | 🟡 | `gallery/[albumId]/` | Cosmetic — rename whenever touched |
| E7 | Consent badges visible, no minors' names, no income figures on institution pages, no participant/payment data public | ✅ | gallery/institutions/activities | — |

## F. Architecture (§7–§8)

| # | Finding | Status | Evidence | Fix / when |
| --- | --- | --- | --- | --- |
| F1 | **No repository seam.** Pages import `features/*/data.ts` directly. Plan §7: `types.ts · schema.ts · repository.ts · mock.ts`, pages import the repository interface only | ❌ | all pages | **Blocker-adjacent:** retrofit for built features in alignment pass (`data.ts` → `mock.ts` + `repository.ts`); pattern then applies to M3+ |
| F2 | Bilingual content typed `Record<Locale, string>` (both required) vs plan `{ bn: string; en?: string }` with Bangla fallback | ⚠️ | `features/*/types.ts` | **Keep mine** — stricter is safer (missing EN fails typecheck instead of silently falling back). Note the deviation in plan §5 |
| F3 | `ui/` inventory vs §7 list: present = Button, FormField (≈Field), SectionHeading, PageHeader, PatternDivider, Chip (≈StatusBadge), GeometricPattern. Missing = Card, Section, Select, DatePicker, DataList, EmptyState, ErrorState, Skeleton, Pagination, Dialog, VerifyTag, ArchFrame | 🟡 | `components/ui/` | Most belong to M3–M7 surfaces; VerifyTag/ArchFrame/EmptyState are alignment-pass items |
| F4 | `PatternDivider` lives in `ui/`, plan puts it in `components/motion/` — cosmetic | 🟡 | folder layout | Optional move with motion in M8 |
| F5 | No `loading.tsx`/`error.tsx` anywhere; §9 requires loading/empty/error per data view (empty exists only for notices) | ❌ | find: none | Add with repository pass (mock is synchronous today, but states must exist) |
| F6 | Client-component justification comments present on forms/lightbox/mobile-nav (plan §8) | ✅ | component headers | — |
| F7 | No-`any` strict TS; lint + build typecheck green | ✅ | builds | — |

## G. Quality (§9–§10)

| # | Finding | Status | Evidence | Fix / when |
| --- | --- | --- | --- | --- |
| G1 | No test infrastructure: no Vitest/Playwright, no `test`/`e2e` scripts (§10 requires them; per-commit gate is lint·tsc·tests·build — currently lint·build) | ❌ | `package.json` | Add with M6 (calculations) at latest; scripts at alignment pass |
| G2 | Per-page metadata/OG/hreflang absent (only root layout title/description); no `sitemap.ts`/`robots.ts`; `/login` not `noindex` | 🟡 | `[locale]/layout.tsx` | Plan assigns SEO to **M8** — not an M1/M2 failure; listed for completeness |
| G3 | Final-M1 done-check "both locales at 360px and 1280px" was verified by curl only — no viewport/screenshot pass | 🟡 | M1 session record | Screenshot pass in alignment pass |
| G4 | Reduced-motion reset preserved; Server Components default; fonts self-hosted/subsetted | ✅ | `globals.css`, layouts | — |

---

## Recommended remediation — one short "alignment pass" before M3

Ordered by leverage (all small, mostly mechanical):

1. **Tokens (§A1/A2/A5/A6)** — rename to plan token names + add `accent-ink`, `surface`, `muted`, `marigold*`, `mint-soft`, radius tokens; trim font weights; width 1200px. One sweep through `globals.css` + class renames.
2. **VerifyTag + ArchFrame + lib/format.ts** components/modules (§A3/A4/D1) — build once, retrofit history/contact/about markers and plan address (B3/D4).
3. **Repository seam (§F1)** — for already-built features: `data.ts` → `mock.ts`, add `repository.ts` interfaces, repoint pages. Establishes the pattern for M3+.
4. **Shell fixes (§B1/B2)** — header items to plan list; add phone `BottomBar`.
5. **Home fixes (§C1–C4)** — eyebrow, prescribed hero line, introduction + gallery-preview sections, plan ordering.
6. **Copy fixes (§D2/D3)** — about/history content rewritten to §5.2/§5.3 (every unverified fact behind VerifyTag).
7. **Notice details (§E1)** — `slug` + `/notices/[slug]` (replaces nothing; list stays). Year filter + lightbox focus trap (§E5) ride along cheaply.

Deferred to their plan milestones (not alignment blockers): RHF+Zod migration (§D5 → M3), lucide icons (§B5 → M3), purpose taxonomy 6-way (§C7 → M4), PrayerStrip countdown/`adhan` (§C5 → M6), tests (§G1 → M6, scripts in alignment pass), SEO (§G2 → M8), motion/3D (M8).

Intentional deviations to record **in the plan** (code is right, plan text is wrong): A7 (PostCSS over Turbopack plugin), F2 (strict bilingual Record over optional-en fallback).

---

## Resolution — alignment pass executed

All seven pre-M3 items done:

1. **Tokens (§A)** — renamed to plan tokens (`primary/night/accent/accent-ink/bg/surface/text/muted/marigold/marigold-soft/mint-soft/danger`) + supplementary `sand` hairline; radius tokens; font weights trimmed to plan; shell width 1200px.
2. **Components (§A3/A4/D1)** — `VerifyTag` (visible `[যাচাই প্রয়োজন]` + `data-verify`), `ArchFrame`, `lib/format.ts` (Intl bn-BD/en-GB, BDT numbers, Hijri Umm-al-Qura, Bengali calendar, Asia/Dhaka) built; applied to gallery covers/tiles, home institutions, history/contact/about markers, footer socials.
3. **Repository seam (§F1)** — every feature renamed `data.ts → mock.ts` with a typed `repository.ts`; all pages import repositories only.
4. **Shell (§B)** — header items now match §3; phone `BottomBar` added (হোম·মাহফিল·দান·নামাজ·মেনু); footer uses plan address + social placeholders behind VerifyTag.
5. **Home (§C)** — eyebrow, plan hero line, introduction (§5.1.4), institutions with arch covers, gallery preview, plan ordering, donate-band copy, prayer strip overlaps hero; purposes expanded to the six in §5.6.
6. **Copy (§D2/D3)** — about rewritten to §5.2 (location, VerifyTag'd leadership, exact aims line, organisations); history entries replaced with the §5.3 table (all VerifyTag'd).
7. **Notices/gallery (§E1/E5)** — `/notices/[slug]` detail pages with share button; gallery year filter; lightbox focus trap + focus return.

Deferred to their plan milestones (unchanged): RHF+Zod migration (M3), lucide icons (M3), countdown/`adhan` (M6), tests (M6), SEO (M8), motion/3D (M8). 360px/1280px visual check still outstanding — curl-level verification only; schedule with M8 polish.
