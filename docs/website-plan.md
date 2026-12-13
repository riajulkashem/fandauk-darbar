# Website Plan — Fandauk Darbar Sharif (Public UI)

Status: **Plan for approval** · Scope: PRD phase 1–2 frontend (public website first, then admin panel screens)
Stack: Next.js 16 + TypeScript + Tailwind 4 + next-intl · pnpm · Sample data until backend phase 3

> Factual Darbar details (address, phone, history dates, bank account, institution
> names) are **not invented** in this plan. Where copy is needed before those facts
> arrive, it lives in one clearly-marked sample-data file per feature and is
> flagged `[VERIFY]` in §10. Swapping in real content later = editing data files, not pages.

---

## 1. Design direction

**Subject in one line:** a village darbar's front door — calm, trustworthy, Bangla-first —
where a visitor's four jobs are: *know the Darbar, find the next mahfil, give a donation, use a tool.*

**The one memorable element** (everything else stays quiet): a slowly turning
eight-fold Islamic geometric dome/star pattern in the hero (Three.js), echoed as a
flat SVG motif in section dividers and empty states. It is decoration with a job —
it says "Darbar" before a word is read — and it disappears gracefully (§8).

### Palette (subject-grounded: deep mosque emerald, warm paper, brass)

| Token | Hex | Use |
| --- | --- | --- |
| `ink` | `#17251F` | Body text |
| `emerald` (primary) | `#0C4A34` | Headings accents, primary buttons, header |
| `emerald-deep` | `#072E21` | Footer, hero overlay, admin sidebar |
| `paper` | `#FBFAF5` | Page background |
| `sand` | `#E8E1CF` | Borders, dividers, pattern lines |
| `brass` (accent, sparing) | `#B07E2B` | Donate CTA, star motif, focus-ready highlights — never body text |
| `success / warning / error` | `#1E7A46 / #9A6B16 / #B3261E` | Form + status only |

Rules: emerald carries authority; brass is spent only on the single most valuable
action per screen (usually *দান করুন*). No gradients as decoration; flat colour +
pattern texture only. Dark mode: **not in phase 1** (YAGNI) — tokens are variables,
so it can be added later without redesign.

### Typography (Bangla carries the personality)

| Role | Face | Why |
| --- | --- | --- |
| Display (headings) | **Noto Serif Bengali** | Darbar gravitas; instantly distinguishes from generic sans-body sites |
| Body / UI | **Hind Siliguri** | Designed for Bangla screens; clean at small sizes, has Latin too |
| Arabic (Quran/duas only) | **Amiri** | Correct Quranic rendering; used nowhere else |

Loaded via `next/font/google` with `display: swap`, subsetted, only the weights used
(≤3 per family). Scale (rem): display `2.5/1.15` → h2 `1.75` → h3 `1.25` → body `1.0625/1.75`
(Bangla needs generous line-height) → caption `0.875`. Line length ≤ 70ch for prose.
Numbers in prayer/donation contexts use tabular figures. **[VERIFY]** final font choice
with real Bangla content on a mid-range phone before locking (PRD requirement).

### Layout concept

- Max content width `72rem`, side padding `1rem` mobile → `2rem` desktop. Left-aligned throughout (Bangla LTR).
- Editorial rhythm: generous vertical space (`4.5rem` sections), hairline `sand` rules,
  pattern divider between major sections — no boxed-card grids everywhere (§3 reuses 3 section patterns only).
- Hero: left-aligned serif Bangla headline + one-line sub + two actions (primary brass *দান করুন*, quiet text-link *মাহফিল ক্যালেন্ডার*); dome scene behind/right; prayer-times strip overlapping the hero bottom edge (the most useful thing on the page, immediately visible).

---

## 2. Engineering principles applied (DRY · YAGNI · clean code)

| Principle | Concrete form in this codebase |
| --- | --- |
| **DRY — one source of truth** | Design tokens only in `globals.css` `@theme`; UI strings only in `messages/{bn,en}.json`; all sample content in `features/<m>/data.ts` (typed), never hard-coded in pages; one `apiFetch` in `lib/api.ts`; shared section patterns (§5) reused by every page |
| **DRY — one component per concept** | `PageHeader`, `SectionHeading`, `PatternDivider`, `PrayerStrip`, `MahfilCard`, `NoticeRow`, `PurposeCard`, `FormField`, `EmptyState` — pages compose these, they don't re-implement markup |
| **YAGNI** | No state library, no CMS layer, no dark mode, no search, no comments/social in phase 1. Server Components by default; Client Components only for tasbih/qibla/forms/maps. Admin gets tables/forms patterns only — no drag-and-drop builders |
| **Clean code** | Feature folders own their types+data+components (`features/<m>/types.ts`, `data.ts`, `components/`); routes under `app/[locale]/…` stay thin (fetch → compose); naming = domain language (মাহফিল → `mahfil`, সফর → `safar`); functions do one thing; no page imports another feature's internals — shared things go to `components/` or `lib/` |
| **Swap-ability** | `data.ts` exposes async functions returning typed fixtures. Phase 3 replaces their bodies with `apiFetch` calls — pages/components unchanged. This is the *only* planned abstraction, bought because the PRD delivery plan guarantees the swap |

---

## 3. Information architecture (public site)

Bangla default (unprefixed) · English under `/en`. Header shows max 6 items; the rest live in footer + mobile menu (YAGNI: no mega-menu).

| Route | বাংলা | English | Primary job |
| --- | --- | --- | --- |
| `/` | হোম | Home | Next mahfil + today's prayers + donate |
| `/about` | পরিচিতি | About | Who the Darbar is |
| `/history` | ইতিহাস | History | Story/timeline |
| `/mahfil` | মাহফিল ক্যালেন্ডার | Mahfil Calendar | See schedule, open slots, request booking |
| `/gallery` | গ্যালারি | Gallery | Photos/videos by album |
| `/donate` | দান | Donate | Give (shurjoPay / bank), stay anonymous if wished |
| `/notices` | নোটিশ ও সংবাদ | Notices & News | Announcements |
| `/institutions` | প্রতিষ্ঠান | Institutions | Madrasas & other institutions (one page each) |
| `/institutions/[slug]` | … | … | Institution detail |
| `/activities` | কার্যক্রম ও সফর | Activities & Safar | Programs, village meetings, safar registration |
| `/membership` | সদস্যপদ | Membership | Apply: donor / complex member |
| `/contact` | যোগাযোগ | Contact | Address, map, phones, message form |
| `/tools` | ইসলামিক টুলস | Islamic Tools | Hub linking the six tools |
| `/tools/prayer-times` | নামাজের সময় | Prayer Times | By district; Sehri/Iftar; method note |
| `/tools/hijri` | হিজরি ক্যালেন্ডার | Hijri Calendar | Month view + local adjustment note |
| `/tools/qibla` | কিবলার দিক | Qibla Finder | Compass + map fallback |
| `/tools/zakat` | যাকাত ক্যালকুলেটর | Zakat Calculator | Nisab-aware calculation |
| `/tools/tasbih` | ডিজিটাল তসবিহ | Digital Tasbih | On-device counter |
| `/tools/duas` | দোয়া ও কুরআন | Duas & Quran | Verified source, scholar-reviewed |
| `/login` | লগইন | Login | Donor + staff entry (existing stub, becomes real in phase 3) |
| `/donor` | আমার দান | My Donations | Own history + receipts (phase 1: sample view) |

Admin panel (frontend phase 2, same design system, §9): `/admin` + modules for
content, mahfil, accounts, members, safar, activities, institutions, messaging, users/settings.

---

## 4. Global shell

- **Header:** Darbar name (serif) left; nav centre/right (পরিচিতি · মাহফিল · প্রতিষ্ঠান · গ্যালারি · যোগাযোগ); brass *দান করুন* button always visible; language toggle বাংলা | EN; donor-login text link. Sticky, translucent paper background, bottom `sand` hairline. Mobile: name + donate + hamburger → full-screen simple list (no nested submenus).
- **Footer:** emerald-deep; contact block, quick links (all routes), tools links, prayer-method + Hijri note in small print, "হিসাব গোপনীয় — totals shown only where published" line. No donor names/amounts ever (PRD).
- **PageHeader pattern** (every interior page): breadcrumb (small, plain words) → serif h1 → one-line Bengali summary → pattern divider. One component, variants only for alignment.
- **Skip link**, visible focus rings (brass outline), 44px min touch targets, `lang` switches with locale.

---

## 5. Page-by-page plan (sections top → bottom)

Copy is Bangla-first with English mirrors in `messages/`; longer prose (about/history/institutions) is sample data in `features/content/data.ts` / `features/institutions/data.ts`, written in a plain, respectful voice — no marketing superlatives. Headings below are the actual planned copy starters; body text is drafted at build time from `[VERIFY]` facts.

### 5.1 Home `/`
1. **Hero** — H1: «ফান্দাউক দরবার শরীফ» + line: «মাহফিল, দান ও ইসলামিক সেবা — সবার জন্য» · sub: one sentence. CTAs: *দান করুন* (brass), *পরবর্তী মাহফিল দেখুন* (quiet). Three.js dome behind; static pattern image if weak device/no-WebGL/reduced-motion.
2. **PrayerStrip** (overlapping card): district name, Hijri + Gregorian date, next prayer highlighted with countdown-ish "next in mm:ss" (client tick), Sehri/Iftar chips in Ramadan. Link: *সব সময় দেখুন* → `/tools/prayer-times`.
3. **Next mahfil** — `MahfilCard` ×1 featured (date block: day/month bn + hijri note, title, venue, open-slot badge, *বুকিংয়ের অনুরোধ* link if open). Empty state: «আপাতত নির্ধারিত মাহফিল নেই — ক্যালেন্ডার দেখুন».
4. **Latest notices** — 3 `NoticeRow`s + *সব নোটিশ*.
5. **Donate band** (emerald-deep, pattern): «আপনার দান এতিম ও মাদ্রাসার কাজে» + purpose chips (এতিমখানা · মাদ্রাসা · মাহফিল · সাধারণ তহবিল) → `/donate`. No amounts/names of donors.
6. **Institutions teaser** — three quiet text blocks (হাফিজী মাদ্রাসা, আলিয়া মাদ্রাসা, অন্যান্য) linking to pages. No stock-photo heroes.
7. **Tools row** — six icon+label links (shared `ToolLink`), one line each.
Refs reused: `PrayerStrip`, `MahfilCard`, `NoticeRow`, `ToolLink`.

### 5.2 About `/about` & History `/history`
- `PageHeader` → wide intro paragraph → (About) mission/activities list as `SectionHeading` blocks with short paragraphs; (History) vertical timeline — date, serif title, 2–3 sentence entry — **only real dates** `[VERIFY]`; undated eras labelled by period, not invented years.
- Sidebar-free single column (≤70ch). Ends with contact CTA band reuse.

### 5.3 Mahfil calendar `/mahfil`
- Month view default (বাংলা month grid list hybrid: month sections with rows — `MahfilRow`: date block, title, venue/time, status chip: *খোলা আছে / বুকিং অনুরোধ চলছে / সম্পন্ন*). Toggle: মাসিক | বাৎসরিক (year grouping). Open slots get a brass-outline *স্লট বুক করুন* button → booking form (§6.2) pre-filled with slot.
- Past mahfils muted, no booking action. Empty month state with pattern + «এই মাসে কোনো মাহফিল নেই».

### 5.4 Gallery `/gallery`
- Album grid (`AlbumCard`: cover, title, year, count) grouped/filtered by mahfil · safar · institution · year (simple chip filter, client-side on sample data).
- Album view: responsive `next/image` grid + lightbox (keyboard accessible, Esc close). **Consent rule visible in UI:** media flagged guardian-consent only for orphans/students (PRD) — sample data respects it; no names of minors in captions.

### 5.5 Donate `/donate` — the critical flow (§6.1)
Purpose selector (5 radio-cards: এতিমখানা দান, মাদ্রাসা, কমপ্লেক্স প্রকল্প, মাহফিল, সাধারণ তহবিল) → amount presets (৳100/500/1,000/5,000/custom) → name/phone optional + *নাম গোপন রাখুন* checkbox → method: shurjoPay (mobile banking/cards) default, bank-transfer details expandable below → single action *দান করুন*. Success screen: receipt-style summary (sample in phase 1; real receipt after backend verification) + «রসিদ আপনার ইমেইল/ফোনে পাঠানো হবে» only if contact given. No animation beyond a simple state change; trust line: «আপনার নাম ও পরিমাণ প্রকাশ্যে দেখানো হবে না».

### 5.6 Notices `/notices` — dated list, newest first; pinned notice on top (brass left border). Click expands full text in place (no detail pages — YAGNI). Empty state pattern.

### 5.7 Institutions `/institutions` + `/institutions/[slug]`
- Index: one `SectionHeading` block per institution (name bn/en, 2-sentence summary, *বিস্তারিত*).
- Detail: `PageHeader`, about paragraphs, contact/location if provided `[VERIFY]`, related notices filtered by institution, donate link with that institution's purpose pre-selected. Phase-2 Hifz UI intentionally **absent** (YAGNI).

### 5.8 Activities & Safar `/activities`
- Upcoming programs list (`ActivityRow`: date, title, village/venue, recurrence note দ্বিমাসিক/ত্রৈমাসিক if any).
- Safar cards: destination (e.g. মুছাপুর `[VERIFY]`), date, *নিবন্ধনের অনুরোধ* → short form (§6.3). Past safars listed without action.

### 5.9 Membership `/membership`
- Two plain blocks explaining দাতা সদস্য vs কমপ্লেক্স সদস্য (3 bullets each, no invented benefits `[VERIFY]`), then application form (§6.3): name, phone, type select, message. Submit → confirmation «আবেদন পৌঁছেছে — দরবার থেকে যোগাযোগ করা হবে». No payment collected here in phase 1.

### 5.10 Contact `/contact`
- Address/phone/email rows with icons (from sample data `[VERIFY]`), embedded map (lazy iframe, address fallback text beneath for no-JS), message form (§6.3). Office hours if provided.

### 5.11 Islamic Tools hub `/tools`
Six `ToolLink` tiles with one-line Bengali descriptions; below, today's prayer strip reuse. No marketing copy.

### 5.12 Donor area `/donor` (sample phase)
- Login gate copy → sample dashboard: table of own donations (date, purpose, amount, status chip *যাচাইকৃত*), receipt link per row (prints a clean receipt view). Banner: «এটি নমুনা তথ্য» in phase 1. Empty state invites first donation.

---

## 6. Key flows & forms

**Form standard (one component set):** `FormField` (label bn+en, hint, error sentence in Bangla first), single primary button whose verb stays constant through success («পাঠান» → «পাঠানো হয়েছে»), inline errors never toasts, disabled-while-submitting, success panel replaces form. All forms sample-submit in phase 1 (no network), wired to API in phase 3.

### 6.1 Donation flow
Steps on one page (no wizard — fewer clicks on mobile): purpose → amount → (optional) identity/anonymity → method → review line («মোট: ৳… — এতিমখানা দান») → *দান করুন*. shurjoPay button copy explains redirect to payment; bank path shows account details `[VERIFY]` with copy-button. Privacy reassurance adjacent to the name field, not buried in footer.

### 6.2 Mahfil booking
From an open slot: name, phone, village/address, purpose/note, expected attendees → confirm. Success states admin confirmation by phone. Slot becomes non-bookable in-page after submit (sample state).

### 6.3 Generic request forms (membership, safar, contact)
Same `FormField` set; only fields differ. Contact: name/phone/message. Safar: name/phone/party size. Anti-spam honeypot included from day one (cheap, prevents real-world pain).

---

## 7. Islamic tools — behaviour spec

| Tool | UX | Edge cases handled |
| --- | --- | --- |
| **Prayer times** | District select (sample list `[VERIFY]` districts) → today's table (ফজর…ইশা + সূর্যোদয়), next highlighted, Sehri (=ফজর) & Iftar (=মাগরিব) chips, method footnote (admin-set, shown as text). Monthly table below (scroll-x). | Location denied → district select is the fallback, always visible |
| **Hijri calendar** | Current month grid bn/ru/en numerals, today marked, admin adjustment note («স্থানীয় চাঁদ দেখা অনুযায়ী ±১ দিন» when offset ≠ 0) | Month prev/next navigation |
| **Qibla finder** | "কিবলার দিক খুঁজুন" button → live compass dial (deviceorientation) with Kaaba marker; fallback: static bearing + embedded map direction | No sensor/permission denied → bearing number + map only, plain-Bangla instructions |
| **Zakat calculator** | Step form: cash/gold/silver/assets → liabilities → nisab check against admin rates (sample rates `[VERIFY]` source) → amount due (2.5%) with breakdown lines | Below-nisab result states clearly «নিসাব পরিমাণে পৌঁছায়নি» |
| **Digital tasbih** | Big tap target (full-width button), dhikr name cycles (সুবহানাল্লাহ…), count + round progress ring, reset; persisted in `localStorage` | Works offline; no account |
| **Duas & Quran** | Category list (সকাল/সন্ধ্যা/দৈনন্দিন…) → Arabic (Amiri) + Bangla translation + transliteration toggle; Quran surah list → ayah view. Header note: «যাচাইকৃত উৎস থেকে — দরবারের আলেমগণ পর্যালোচিত» | Long pages: sticky surah header, rem-based Arabic sizing |

All tools share `ToolShell` (title, one-line explanation, back-to-hub link) — DRY.

---

## 8. Motion, performance, accessibility

- **Motion:** one orchestrated hero moment (dome fade-in after content, slow rotation). Section reveals: none by default (skill rule — scattered fade-ups read as templated). Micro-motion only answering actions (accordion open, lightbox, compass). All honoured under `prefers-reduced-motion` (already in `globals.css`).
- **Three.js:** `components/three/HeroDome` lazy-loaded via `next/dynamic` after hydration, `frameloop="demand"`/throttled, capped DPR, unmounts off-screen; static SVG pattern poster shown until ready and whenever WebGL unavailable. Never in donate/admin (PRD).
- **Budgets:** LCP < 2.5s on typical mobile (PRD); fonts subsetted; images via `next/image` with explicit sizes; no client JS on content pages except header/menu and tools that need it.
- **A11y (WCAG 2.2 AA floor):** skip link, focus-visible brass rings, semantic landmarks, labelled controls, ≥44px targets, colour never sole carrier of status (chips have text), keyboard lightbox/compass alternatives, `lang` per locale incl. Arabic passages (`lang="ar" dir="rtl"`).

---

## 9. Admin panel UI (frontend phase 2 — outline only)

Same tokens/components, `emerald-deep` sidebar shell (existing stub). Patterns only: list pages (search box + table + status chip), create/edit forms (`FormField` reuse), dashboard = counts by module + recent requests. **No** heavy animation, **no** drag-and-drop, **no** chart library until accounts phase needs totals (YAGNI). Every module screen = thin composition over `features/<m>` data functions, mirroring public structure.

---

## 10. Content & `[VERIFY]` facts needed from the Darbar

Sample copy will be written now so pages look real; these facts swap in later without layout changes:

- [ ] Darbar full address, phone(s), email, office hours, map location
- [ ] One-paragraph পরিচিতি + history milestones/dates (names of founders/key figures if to be published)
- [ ] Bank-transfer details (bank, account name/no) + shurjoPay account readiness (backend phase)
- [ ] Institution short profiles (Hafizi/Alia/…) + which districts/villages for prayer & meeting lists
- [ ] Prayer calculation method to display + current Hijri adjustment (days)
- [ ] Zakat nisab rates + scholar-approved source to cite
- [ ] Which duas/surahs the scholars want listed first (verified source choice)
- [ ] Safar destinations this year (মুছাপুর confirmed in PRD) + donation-purpose wording they prefer
- [ ] Photos: real Darbar/mahfil/madrasa photos when available (sample = pattern/placeholder tiles, never fake people photos of children)

Copy rules: Bangla first, plain words over slogans, numerals consistent (Bangla digits in Bangla UI, Latin digits in EN), one job per sentence, errors say how to fix.

---

## 11. Code structure (as built, per feature)

```text
src/app/[locale]/(public)/<route>/page.tsx     thin: params → data → compose sections
src/features/<module>/
  types.ts        domain types (Mahfil, Notice, PrayerDay, …)
  data.ts         sample fixtures behind async fns  ← phase 3: swap bodies for apiFetch
  components/     feature-only pieces (MahfilRow, PrayerTable, TasbihCounter…)
src/components/
  layout/         Header, Footer, MobileNav, LanguageSwitch
  ui/             Button, FormField, SectionHeading, PageHeader, PatternDivider,
                  Chip, EmptyState, TextLink
  three/          HeroDome (+ static fallback)
  islamic-tools/  ToolShell, PrayerStrip (shared with home)
src/messages/     bn.json · en.json   (chrome + short UI strings only;
                                       long content lives in feature data/CMS later)
```

Conventions: Server Components default; `"use client"` only where interaction/sensors/localStorage demand it (each such file header-comments why); no barrel-file empires; props typed at component boundary; data functions never import components.

---

## 12. Build sequence (UI phase) & acceptance

| Milestone | Contents | Done when |
| --- | --- | --- |
| **M1 Foundation** | Tokens/fonts in `globals.css`, `ui/` primitives, header/footer, `PageHeader`/`PatternDivider`, home skeleton (pattern poster, no Three.js yet) | `/` + `/en` render shell in both languages; lint/build green |
| **M2 Content pages** | about, history, notices, institutions, activities, contact (+map), gallery | All routes live on sample data; consent-flagged gallery |
| **M3 Mahfil + flows** | mahfil calendar, booking form, membership, safar request, donate flow + receipt view | Each form: fill → inline errors → success panel, bn+en |
| **M4 Tools** | prayer-times (+strip), hijri, qibla, zakat, tasbih, duas/quran | Works with sensors denied; tasbih persists reload |
| **M5 Hero Three.js + polish** | `HeroDome` lazy + fallback, motion pass, a11y/perf pass, `/donor` sample area | Reduced-motion & weak-device paths verified; LCP budget checked |
| **M6 Admin screens** | admin shell + module list/form screens (PRD phase 2) | Every PRD module has a reachable screen on sample data |

Per-page acceptance: both locales complete · mobile 360px + desktop · keyboard-only usable · no horizontal scroll · sample-data swap points respected · `pnpm lint && pnpm build` green.

---

## 13. Decisions proposed for approval

1. **Palette/type** (§1) — emerald + brass, Noto Serif Bengali display / Hind Siliguri body / Amiri for Arabic.
2. **Header** keeps only 5 links + donate button; full index in footer/mobile menu.
3. **Donate** is a single-page flow (no wizard), anonymity checkbox prominent.
4. **No dark mode, no search, no blog-style detail pages** in phase 1 (YAGNI) — revisit after launch.
5. Hero centrepiece = Three.js geometric dome with static fallback (PRD), appearing **only** on home.
