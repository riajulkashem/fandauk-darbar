# Fandauk Darbar Sharif — Final Website Plan

**Status: final, for build** · Written 13 December 2026 · Supersedes the earlier two drafts (the "calm/dignified" plan previously saved here, and the emerald+brass review draft).
**Scope:** the complete public website, Islamic tools and donor area in `apps/web`, on mock data. No backend work. The admin panel is a later phase.

> Factual Darbar details (history dates, names, phones, bank account, mahfil schedule)
> are **never invented**. Where copy is needed before facts arrive it lives in one
> sample-data file per feature, flagged with a visible `[যাচাই প্রয়োজন]` marker.
> Swapping in real content later = editing data files, not pages.

---

## 0. Read this first (for any AI agent or developer)

**Task:** build everything in section 3 (sitemap) in `apps/web`, front-end only, sample data. Then the admin panel comes as a separate plan.

**Repository facts — verified 13 December 2026:**

| Item | Value |
| --- | --- |
| Web app | `apps/web` — Next.js **16.5.1**, React **19.3.1**, TypeScript **6.0.3**, pnpm 12.29 |
| Styling | Tailwind **4.3.5** (via `@tailwindcss/turbopack`), tokens go in `globals.css` `@theme` |
| i18n | next-intl **4.17.2**, already wired: `bn` default unprefixed (`/`), `en` under `/en`, locale routing in `src/proxy.ts` (Next 16 Proxy) |
| Route groups | `app/[locale]/(public)` · `(auth)/login` · `(admin)/admin` (stub) |
| Feature folders | Already scaffolded with READMEs: `content`, `mahfil`, `donations`, `donor-area`, `members`, `safar`, `activities`, `institutions`, `gallery`, `islamic-tools`, `messaging`, `admin` |
| Messages | `src/messages/bn.json` + `en.json` exist with `site`, `nav`, `home`, `admin`, `auth` namespaces — extend these, don't invent a parallel system |
| `globals.css` | Already has a `prefers-reduced-motion` reset and a Bangla-first font stack — keep both, build on them |

**Before coding**
1. Read `README.md`, `docs/PRD.md`, `docs/architecture.md`, `docs/data-model.md` and this file.
2. Next 16 is NOT the Next.js in your training data: read the relevant guide in `apps/web/node_modules/next/dist/docs/` first. Use the scaffold's conventions: async `params`, typed `PageProps<'/path'>` / `LayoutProps<'/path'>`, Server Components by default.
3. Work through section 11 (milestones) in order. One milestone at a time, small commits, checks green.
4. Where `PRD.md` and this file differ, this file is newer.

**Decisions locked** (these resolve conflicts between the two earlier drafts):

| # | Decision |
| --- | --- |
| D1 | Donor area lives at **`/account`** (`/account/donations`, `/account/receipts/[id]`), login at `/login`. New `(account)` route group with one shared guard. |
| D2 | Notices keep **detail pages** `/notices/[slug]` (bodies are long, attachments + share need a page). No expand-in-place. |
| D3 | Donate is a **single-page flow** (no wizard): purpose → amount → identity → one review row → one CTA. |
| D4 | Design direction is **"dignified with a light heart"** — see §1. Play is rationed per surface; the donation flow, sacred text and admin get none. |
| D5 | One animation library: **`motion`** (v14, `motion/react`; `motion/react-client` from server components). No GSAP. |
| D6 | 3D: **@react-three/fiber ^9.8** (verified compatible with React 19.3), home hero only, `next/dynamic` `ssr: false`, static poster fallback. |
| D7 | Prayer times via the **`adhan`** package — Karachi method, Hanafi Asr as defaults (verified the library supports both). |
| D8 | Quran reader is deferred until the Darbar picks a licensed, verified source; the duas page shows an approved-data-only list with an empty state until then. |
| D9 | Contact map is a **static map image linking out** to map apps (no iframe) — faster, private, works offline. |
| D10 | Messaging (SMS/WhatsApp) and accounts are admin-only, no public UI (the `messaging` feature folder has none). |

**Hard rules**
- Never invent history, dates, names, quotes, statistics or account numbers. Every unverified fact carries a visible `[যাচাই প্রয়োজন]` marker (see `VerifyTag`, §7).
- Never write Quran, hadith or dua text from memory. Only from a source the Darbar's scholars approve.
- No shurjoPay credentials or secrets in frontend code; payments are created and verified by the backend only (mocked here).
- Sample donor/member data must be obviously fictional (e.g. `মোঃ নমুনা উত্তম`).
- No human or animal figures anywhere. No sacred text on moving or distorted surfaces.

---

## 1. The feel: dignified with a light heart

**One line:** a village darbar's front door — emerald, ivory and brass; Bangla-first; a visitor's four jobs are *know the Darbar, find the next mahfil, give a donation, use a tool.*

**"Playful" here means** lively, warm and tactile — geometry that responds, springy buttons, sticker-like badges, arched photo frames, friendly Bangla copy. **It never means** cartoons, emoji, jokes, gimmicks, or motion that blocks reading. Three things stay serious at all times: the donation flow, anything holding sacred text, and the admin panel.

### The playful budget

| Surface | Play level | What is allowed |
| --- | --- | --- |
| Home hero | High | The 3D star lattice, entrance choreography |
| Tasbih | High | Haptic tick, filling progress ring, gentle burst at target |
| Mahfil calendar | Medium | Ticket-style date cards, sticker badges, hover lift |
| Tools hub | Medium | Tiles that lift/tilt slightly on hover |
| Home body, gallery, institutions | Low–Medium | Small staggered entrances, marigold accents, arch frames |
| All forms (booking, membership, contact) | Low | Springy button press, one calm success moment |
| Donate | Low | Only a state change and a quiet success panel |
| Donor area / admin | None | Tables, chips, nothing decorative |

### Three signature moments
1. **Hero lattice** — an eight-point star lattice turning slowly with drifting light, appearing *after* the text (never before), with a static SVG poster fallback.
2. **Tasbih** — a counter that feels physical: haptic tick, a ring that fills toward the target, a soft burst when the round completes.
3. **Arch frames + sticker badges** — photos sit in mihrab-arch masks (`ArchFrame`); slot and payment states are sticker-like badges with icon + text, never colour alone.

---

## 2. Design system

Define tokens **once** in `globals.css` `@theme`. Components never use raw hex values. Dark mode is out of scope (tokens are variables, so it can be added later without redesign).

### Palette

| Token | Hex | Use |
| --- | --- | --- |
| `--color-primary` | `#0E4D3A` | Buttons, links, header |
| `--color-night` | `#072A21` | Hero, footer, donate band |
| `--color-accent` | `#C9A24B` | Brass ornament, star motif, text **on dark only** |
| `--color-accent-ink` | `#7A5C14` | Gold-toned text on light backgrounds |
| `--color-bg` | `#FAF6EC` | Page (warm ivory) |
| `--color-surface` | `#FFFFFF` | Cards |
| `--color-text` | `#1F2A26` | Body |
| `--color-muted` | `#55635D` | Secondary text |
| `--color-marigold` | `#E8A13C` | The playful highlight: "today" marker, badges, hover, count-up |
| `--color-marigold-soft` | `#FBEED3` | Tint for badges and tool tiles |
| `--color-mint-soft` | `#E4EFE7` | Soft card tint (tool tiles, alt rows) |
| `--color-success` | `#1E7A46` | Success only |
| `--color-warning` | `#9A6B16` | Warnings only |
| `--color-danger` | `#B3261E` | Errors only |

Emerald carries authority. Brass is spent on one thing per screen — usually the *দান করুন* CTA. Marigold is the play colour and appears only in small doses (badges, highlights, hovers). No gradients as decoration; flat colour plus the star-pattern texture only.

### Typography (via `next/font/google`, `display: swap`, subsetted, only the weights used)

| Role | Face | Weights |
| --- | --- | --- |
| Display / headings | **Noto Serif Bengali** | 600, 700 |
| Body / UI (Bangla + Latin) | **Hind Siliguri** | 400, 500, 600 |
| Arabic (Quran/duas only) | **Amiri** | 400, 700 |

Body ≥ 17px with line-height 1.7; scale: display 2.5/1.15 → h2 1.75 → h3 1.25 → body 1.0625 → caption 0.875. Prose ≤ 70ch. **No letter-spacing on Bangla.** Tabular figures (`font-variant-numeric: tabular-nums`) for prayer times and money.

### Layout and shape language
- 4px spacing base · content width 1200px · prose 70ch · touch targets ≥ 44px.
- Radius tokens: `sm 8px · md 12px · lg 20px · pill 999px`.
- **`ArchFrame`** — the mihrab arch image mask (full-width rounded top) used for gallery covers and institution/album photos. This plus the eight-point star motif is what makes the site recognisably "Darbar" at a glance.
- `PatternDivider` between major sections: a single flat SVG row of eight-point stars in `sand`/brass.

### Numbers, dates, money — one `lib/format.ts`
`Intl` with `bn-BD` or `en-GB`; currency BDT; timezone `Asia/Dhaka`. Bangla UI uses Bangla digits (`৳ ৫,০০০`, `১৩ ডিসেম্বর ২০২৬`), English uses Latin. Bangla months (বাংলা ক্যালেন্ডার) and Hijri dates both supported. Everything routes through this file — no ad-hoc `toLocaleString`.

---

## 3. Sitemap and routes

All routes exist under `app/[locale]` with the `(public)` group for the site, `(auth)` for login, a new `(account)` group for the donor area. Locale prefixing is already handled by `proxy.ts`.

| Route | বাংলা | English |
| --- | --- | --- |
| `/` | হোম | Home |
| `/about` | পরিচিতি | About |
| `/history` | ইতিহাস | History |
| `/mahfil` · `/mahfil/book` | মাহফিল ক্যালেন্ডার · বুকিং অনুরোধ | Mahfil calendar · Booking request |
| `/donate` · `/donate/pay`* · `/donate/result` | দান · পেমেন্ট · ফলাফল | Donate · Pay · Result |
| `/institutions` · `/institutions/[slug]` | প্রতিষ্ঠান | Institutions |
| `/activities` · `/activities/safar/[slug]` | কার্যক্রম ও সফর | Activities & safar |
| `/gallery` · `/gallery/[album]` | গ্যালারি | Gallery |
| `/notices` · `/notices/[slug]` | নোটিশ ও সংবাদ | Notices & news |
| `/tools` + `/tools/prayer-times`, `qibla`, `zakat`, `tasbih`, `hijri`, `duas` | ইসলামী টুলস | Islamic tools |
| `/membership` | সদস্যপদ | Membership |
| `/contact` | যোগাযোগ | Contact |
| `/login` | লগইন | Login |
| `/account` · `/account/donations` · `/account/receipts/[id]` | আমার দান | Donor area |

\* `/donate/pay` is a mock gateway, development only.

**Header (desktop):** পরিচিতি · মাহফিল · কার্যক্রম · গ্যালারি · ইসলামী টুলস · language switch (বাংলা | EN) · **দান করুন** (brass). Sticky, translucent ivory, sand hairline. Everything else lives in the footer and mobile menu — max 6 header items, no mega-menu.
**Phone:** top bar with menu button + a bottom bar: হোম · মাহফিল · দান · নামাজ · মেনু.
**Footer (night green):** address `ফান্দাউক, নাসিরনগর, ব্রাহ্মণবাড়িয়া`, phones `[যাচাই প্রয়োজন]`, quick links, institutions, tools, social links `[যাচাই প্রয়োজন]`, and the small print: হিসাব গোপনীয় — only totals the Darbar chooses to publish appear on the site. No donor names or amounts, ever.

**Shared shell components:** `Header`, `MobileNav`, `BottomBar`, `Footer`, `LanguageSwitch`, `PageHeader` (breadcrumb → serif h1 → one-line summary → `PatternDivider`), `SkipLink`.

---

## 4. Motion and the Three.js hero

| Effect | Where | Limit |
| --- | --- | --- |
| Star lattice turning slowly, drifting light | Home hero only | One canvas, home only |
| Entrance choreography (text → canvas fade-in) | Home hero | Once, ~600 ms total |
| Staggered card entrances | Home sections, mahfil rows | ≤ 400 ms, once, 60–80 ms stagger |
| Hover lift/tilt on tool tiles, ticket cards | Tools, mahfil | Transform/opacity only |
| Springy button press (`scale 0.97`, spring) | All buttons | No delay on actions |
| Ring fill + soft burst | Tasbih | SVG, haptic via `navigator.vibrate` |
| Timeline line drawing | History | CSS or Motion, once |
| Count-up | Only real, admin-published figures | Once |
| Page/section reveals | Nowhere else | Donate, admin, sacred text: none |

Rules:
- `@react-three/fiber@^9.8` + three.js, loaded with `next/dynamic` `ssr: false` after the hero text is rendered. A static SVG poster (the star lattice, flat) shows until the canvas is ready, and **stays** if WebGL is missing, data-saver is on, or `prefers-reduced-motion` is set.
- Pause when off-screen or the tab is hidden; cap device pixel ratio at 1.5; `frameloop="demand"` or throttled.
- One animation library (Motion, D5). If some effect seems to need GSAP, reconsider the effect first.
- All motion honours `prefers-reduced-motion` (reset already present in `globals.css`).
- No animation in the donate flow or admin. No human/animal figures. No sacred text on moving surfaces.

---

## 5. Page specifications and copy

Draft copy below goes in `messages/bn.json` (with `en.json` mirrors) for UI strings; long editable content (history, notices, institutions) lives in feature mock data, typed `{ bn: string; en?: string }`, falling back to Bangla. Every fact awaiting confirmation carries `VerifyTag` → `[যাচাই প্রয়োজন]`.

### 5.1 Home `/`
1. **Hero** — eyebrow `বিসমিল্লাহির রাহমানির রাহীম`; title `ফান্দাউক দরবার শরীফ` (serif); line `কুরআন-সুন্নাহর আলোয় আত্মশুদ্ধি, ইলম ও খেদমত`; actions: `দান করুন` (brass) and quiet `মাহফিলের সূচি`. Star lattice behind/right.
2. **PrayerStrip** (overlapping the hero's bottom edge — the most useful thing on the page): district, Hijri + Gregorian date, next prayer highlighted with a countdown, Sehri/Iftar chips in Ramadan, link `সব সময় দেখুন`.
3. **Next mahfil** — one featured ticket card: date block (Bangla day/month + Hijri note), title, venue, slot badge, `বুকিংয়ের অনুরোধ` if open. Empty state: `আপাতত নির্ধারিত মাহফিল নেই — ক্যালেন্ডার দেখুন`.
4. **Introduction** — `ব্রাহ্মণবাড়িয়ার নাসিরনগর উপজেলার ফান্দাউক গ্রামে অবস্থিত এই দরবার দীনি শিক্ষা, যিকির ও মানবসেবার এক কেন্দ্র।` + `আরও জানুন`.
5. **Institutions** — three quiet cards (আলিয়া মাদরাসা · হাফিজিয়া মাদরাসা · অন্যান্য), arch-framed pattern covers until real photos arrive.
6. **Latest notices** — three rows + `সব নোটিশ`.
7. **Gallery preview** — six arch-framed tiles.
8. **Donation band** (night green, pattern): `আপনার দান পৌঁছে যাক ইলম ও এতিমের সেবায়` + purpose chips → `/donate`. No amounts, no donor names.
9. **Tools row** — six `ToolLink` tiles with one line each.

### 5.2 About `/about`
`PageHeader` → introduction → location → present leadership → aims → organisations. Aims: `শরীয়ত, তরীকত, হাকীকত ও মারেফাতের আলোকে জীবন গঠনের দাওয়াত।` Organisations: বাংলাদেশ আঞ্জুমানে খাদিমুল ইসলাম · যুব খাদিমুল ইসলাম · ইসলামী ছাত্র মহল. Press reports name মাওলানা মুফতী সৈয়দ সালেহ আহমাদ মামুন আল-হোসাইনী as the present Pir — publish only with `VerifyTag` for name, title and photo. Single column ≤ 70ch, sidebar-free.

### 5.3 History `/history`
Vertical timeline with the line-drawing effect. **Only real dates**; undated eras get period labels, never invented years.

| When | Draft entry |
| --- | --- |
| প্রায় এক শতাব্দী আগে (source undated) `[যাচাই প্রয়োজন]` | সিপাহসালার সৈয়দ নাছির উদ্দিন (রহ.)-এর বংশধর সৈয়দ আফতাব উদ্দিন সাহেব নাছিরপুর থেকে এসে ফান্দাউকে বসতি স্থাপন করেন। |
| পরবর্তী সময় `[যাচাই প্রয়োজন]` | হযরত সৈয়দ আব্দুস সাত্তার (রহ.) ও হযরত সৈয়দ নাছিরুল হক মাছুম (রহ.)-এর মাধ্যমে দরবারের দাওয়াত বিস্তৃত হয়। |
| ১৯৫৯ `[যাচাই প্রয়োজন]` | ফান্দাউক মদিনাতুল উলুম আলিয়া মাদরাসা প্রতিষ্ঠা। |
| ১৯৮৬ `[যাচাই প্রয়োজন]` | ফান্দাউক মদিনাতুল উলুম হাফিজিয়া মাদরাসা প্রতিষ্ঠা। |

### 5.4 Mahfil calendar `/mahfil`
- **List view is the default on phones; month grid and list toggle.** Year filter. Filters: type (বার্ষিক, মাসিক, সাপ্তাহিক, অন্যান্য) and district.
- Ticket-style rows: date block, title, venue/time, status badge — `খালি` (dotted border, icon), `অনুরোধ করা হয়েছে`, `বুকড` (solid). Text + icon, never colour alone. Past mahfils are muted, no booking action.
- Recurring items rendered from data: weekly Thursday milad; annual Isale Sawab on the last Friday and Saturday of Falgun — both `[যাচাই প্রয়োজন]` until confirmed.
- Empty month state: pattern + `এই মাসে কোনো মাহফিল নেই`.
- `খালি` slots show a `স্লট বুক করুন` button → `/mahfil/book` pre-filled with the slot.

### 5.5 Booking request `/mahfil/book`
Fields: name, mobile, village, union, upazila, district, preferred date, alternate date, event type, expected attendance, note. React Hook Form + Zod; honeypot field from day one. Success message: `আপনার অনুরোধ পাওয়া গেছে। দরবার থেকে যোগাযোগ করে নিশ্চিত করা হবে।` A request is **never** shown as confirmed; after submit the slot flips to `অনুরোধ করা হয়েছে` in the sample state.

### 5.6 Donate `/donate` — the critical flow (calm, no animation)
One page: 1) purpose radio-cards (এতিমখানা · হাফিজিয়া মাদরাসা · আলিয়া মাদরাসা · কমপ্লেক্স প্রকল্প · মাহফিল · সাধারণ তহবিল) — a pre-selected purpose arrives via `?purpose=` from institution pages; 2) amount chips (৳১০০ / ৳৫০০ / ৳১,০০০ / ৳৫,০০০) + custom field; 3) donor: name, mobile, optional email, `নাম গোপন রাখুন` checkbox with the privacy line beside the field (`আপনার নাম ও পরিমাণ প্রকাশ্যে দেখানো হবে না`); 4) one review row (`মোট: ৳… — এতিমখানা দান`); 5) `পেমেন্ট করুন`. Bank-transfer details expandable below, `[যাচাই প্রয়োজন]` placeholders with a copy button.

**Mock flow (backend shape):** `createPayment()` returns a redirect URL to `/donate/pay` (dev only), which offers success / fail / cancel. `/donate/result` calls `verifyPayment(orderId)` and renders the returned status — including `pending` ("যাচাই চলছে") — with a receipt-style summary. It **never** trusts a status in the URL. A success panel shows the receipt number and, if contact was given, `রসিদ আপনার ফোনে পাঠানো হবে` (assumed — confirm). Error/cancel states say what to do next.

### 5.7 Institutions `/institutions` + `[slug]`
Index: one block per institution (bn/en name, 2-sentence summary, `বিস্তারিত`), arch-framed covers. Detail: about paragraphs, history line from §5.3, classes, contact `[যাচাই প্রয়োজন]`, related notices, and a donate button with that institution's purpose pre-selected. **No income or expense figures.** Phase-2 Hifz UI intentionally absent.

### 5.8 Activities and safar `/activities`
Tabs: গ্রামভিত্তিক সভা · দরবারের কার্যক্রম · নিয়মিত কার্যক্রম (দ্বিমাসিক/ত্রৈমাসিক) · সফর. Safar cards (e.g. মুছাপুর `[যাচাই প্রয়োজন]`): date, route, cost, seats + `নিবন্ধনের অনুরোধ` form (name, phone, party size). Detail pages at `/activities/safar/[slug]`. No participant lists or payment data in public. Past safars listed without action.

### 5.9 Gallery `/gallery` + `/gallery/[album]`
Album grid (cover, title, year, count) filterable by মাহফিল · সফর · প্রতিষ্ঠান · year. Album view: lazy `next/image` grid in `ArchFrame`s + keyboard-accessible lightbox (Esc close, arrows, focus trap). **Consent rule visible in UI:** photos of children publish only with guardian consent; sample data respects it; no minors' names in captions.

### 5.10 Notices `/notices` + `/notices/[slug]`
List newest first, category filter, pagination, pinned notice with brass left border. Detail: date, full body, attachments, share button. Empty state pattern.

### 5.11 Membership `/membership`
Two plain blocks (আজীবন দাতা সদস্য · কমপ্লেক্স সদস্য — no invented benefits), then the application form: type select, complex project multi-select (one person can join several), personal details, consent checkbox. Says clearly: approval is required; no payment collected here. Success: `আবেদন পৌঁছেছে — দরবার থেকে যোগাযোগ করা হবে।`

### 5.12 Contact `/contact`
Address `ফান্দাউক, নাসিরনগর, ব্রাহ্মণবাড়িয়া`; phones `[যাচাই প্রয়োজন]`; static map image linking to map apps (D9); office hours if provided `[যাচাই প্রয়োজন]`; message form (name, phone, message) with honeypot.

### 5.13 Tools hub `/tools`
Six `ToolLink` tiles (each a marigold/mint tinted tile that lifts on hover) + today's `PrayerStrip` reused below. No marketing copy.

### 5.14 Login `/login` and donor area `/account`
- **Login:** mobile number + one-time code (assumed scheme — confirm with the Darbar). The mock code displays **only in development**. `(auth)` group, `noindex`.
- **`/account`** (new `(account)` group, one shared guard): total given by the user, recent donations, memberships. History table becomes cards on phones. Receipt page `/account/receipts/[id]` has print styles and a print button. Banner in phase 1: `এটি নমুনা তথ্য` — donors see only their own records. Empty state invites the first donation. `noindex`.

---

## 6. Islamic tools

All tools share `ToolShell` (title, one-line explanation, back-to-hub link). Calculations run client-side; admin-configurable values (method, Hijri offset, nisab rates) come from settings-shaped mock data now, the API later.

| Tool | Behaviour | Edge cases handled |
| --- | --- | --- |
| **Prayer times** | `adhan` package; district select (static district → coordinates table `[যাচাই প্রয়োজন]`); Karachi method + Hanafi Asr defaults; Sehri (ফজর) and Iftar (মাগরিব) chips; monthly table; footnote "গণনাকৃত সময় — স্থানীয় মসজিদ অনুসরণ করুন" | Location denied → district select remains visible; times always formatted in `Asia/Dhaka` |
| **Hijri calendar** | `Intl` Islamic calendar (islamic-umalqura) + a day offset from settings, for local moon sighting; month grid, prev/next | Adjustment note `স্থানীয় চাঁদ দেখা অনুযায়ী ±১ দিন` shown when offset ≠ 0 |
| **Qibla** | Bearing from `adhan`; compass needs a permission tap; Kaaba marker on the dial | No sensor / denied → static bearing; the degree value is always visible; map-direction fallback |
| **Zakat** | Step form: cash, gold, silver, assets → liabilities → nisab check → 2.5% of net zakatable wealth with a breakdown | Nisab thresholds 87.48 g gold / 612.36 g silver; prices are settings with an "updated on" date; below-nisab result says `নিসাব পরিমাণে পৌঁছায়নি`; scholar-review note on the page |
| **Tasbih** | Big tap target, dhikr name from approved data only, count + target + progress ring, haptic tick, reset confirmation, persisted in `localStorage` | Works offline; no account |
| **Duas (+ Quran)** | Category list (সকাল/সন্ধ্যা/দৈনন্দিন…) from approved data only — Arabic (Amiri, `lang="ar" dir="rtl"`) + Bangla translation; Quran reader section labelled `কুরআন তিলাওয়াত — শীঘ্রই` until the Darbar picks a licensed source | Empty state until approved content is supplied |

---

## 7. Architecture

```text
apps/web/src/
  app/[locale]/(public)/<route>/page.tsx   thin: fetch → compose sections
  app/[locale]/(auth)/login/               exists (stub)
  app/[locale]/(account)/account/...       NEW group, one shared guard
  app/[locale]/(admin)/admin/              exists (stub) — phase 2, out of this plan
  components/ui/        Button, Card, Section, PageHeader, Field, Select, DatePicker,
                        StatusBadge, DataList, EmptyState, ErrorState, Skeleton,
                        Pagination, Dialog, VerifyTag
  components/layout/    Header, MobileNav, BottomBar, Footer, LanguageSwitch
  components/motion/    Reveal, PatternDivider
  components/three/     HeroLattice (scene) + static poster fallback
  features/<name>/      types.ts · schema.ts · repository.ts · mock.ts · components/
  lib/                  api.ts (exists) · format.ts · utils.ts (exists)
  messages/             bn.json · en.json (extend existing namespaces)
```

Feature folder names follow the scaffolded READMEs: `content`, `mahfil`, `donations`, `donor-area`, `members`, `safar`, `activities`, `institutions`, `gallery`, `islamic-tools` (plus `messaging`, `admin` — no public UI).

**Data access — one seam, built now:**

```ts
export interface NoticeRepository {
  list(params: { page: number; category?: string }): Promise<Paginated<Notice>>;
  bySlug(slug: string): Promise<Notice | null>;
}
```

Pages import the **repository**, never `mock.ts`. Phase 3 replaces mock bodies with `apiFetch` calls from `lib/api.ts` — pages and components unchanged. This is the only planned abstraction. Domain types mirror `docs/data-model.md` (Mahfil, MahfilSlot, BookingRequest, Donation, Receipt, SafarTrip, Institution, Notice…), with editable content typed `{ bn: string; en?: string }`.

**Built once, reused everywhere:** the `ui/` primitives above plus `VerifyTag` (renders the visible `[যাচাই প্রয়োজন]` marker and a `data-verify` attribute so a build-time grep lists unverified facts), `ArchFrame`, `PatternDivider`, `PrayerStrip`, `ToolLink`, `MahfilCard`, `NoticeRow`, `FormField`.

---

## 8. Engineering rules

- **DRY:** one source for tokens (`@theme`), formatting (`lib/format.ts`), navigation items, validation schemas, and UI strings (`messages/`).
- **YAGNI:** no global state library, CMS, PWA, search or dark mode. No abstraction before a second use. Server Components by default; `"use client"` only for interaction, sensors or localStorage — each such file gets a one-line header comment saying why.
- **Clean code:** strict TypeScript, no `any`; small components; business logic outside JSX; forms via React Hook Form + Zod; every interface string through next-intl.
- Next 16 conventions: async `params`, typed `PageProps`/`LayoutProps`, `proxy.ts` untouched, `next/font`, `next/image` with explicit sizes, icons via tree-shaken `lucide-react` + a custom SVG star/arch ornament set.
- No secrets in frontend code; shurjoPay keys never appear client-side, even mocked.

## 9. Quality targets

- LCP under 2.5 s on a mid-range phone over 4G; initial JS under 170 KB gzipped, excluding the lazy 3D chunk; fonts subsetted; no client JS on content pages except the header/menu.
- WCAG 2.2 AA: contrast, keyboard use, visible focus (brass ring), form errors linked to fields, `lang`/`dir` per locale (Arabic passages `lang="ar" dir="rtl"`), colour never the sole status carrier.
- Every data view has loading, empty and error states.
- Each page: title, description, Open Graph image (one static pattern-based OG image to start), hreflang alternates. `/login` and `/account/**` are `noindex`. Add `sitemap.ts` and `robots.ts` in the polish milestone.

## 10. Testing

- **Vitest** unit tests: `lib/format.ts`, zakat calculation, Hijri offset, all Zod schemas, prayer-time formatting.
- **Playwright** E2E: donate (success/failed/cancelled/pending), mahfil booking, login flow, language switch — in `bn`.
- Before each commit: `pnpm lint` · `tsc --noEmit` · tests · `pnpm build`. Add `test`/`e2e` scripts to `package.json`.

## 11. Milestones

- [ ] **M1 Foundation:** `@theme` tokens, `next/font` families, header/footer/bottom bar, `PageHeader`/`PatternDivider`/`VerifyTag`/`ArchFrame`, shared `ui/` primitives, motion tokens, home shell (static hero poster, no 3D yet). *Done when:* both locales render the shell at 360 px and 1280 px, lint/build green.
- [ ] **M2 Core pages:** home (static hero), about, history, contact. *Done when:* copy in place with verification markers; all states handled.
- [ ] **M3 Mahfil:** calendar (list default, month toggle, filters, three slot states) + booking form. *Done when:* all slot states and validation work in both locales.
- [ ] **M4 Donation:** single-page form, mock gateway, result page. *Done when:* success, failed, cancelled and pending are tested; nothing trusts the URL.
- [ ] **M5 Content:** institutions (+ detail), activities + safar (+ registration), gallery (+ lightbox, consent flags), notices (+ detail), membership. *Done when:* every route lives on typed mock data behind repositories.
- [ ] **M6 Tools:** prayer times (+ `PrayerStrip` on home), hijri, qibla, zakat, tasbih, duas. *Done when:* calculations have tests; denied-permission paths work; tasbih survives reload.
- [ ] **M7 Donor area:** `(account)` group + guard, mock OTP login, dashboard, history, receipt with print styles. *Done when:* only the mock user's records are reachable; `noindex` verified.
- [ ] **M8 Motion, 3D and polish:** hero lattice lazy-load + fallback, entrance choreography, staggered reveals, count-up, SEO (OG, sitemap, robots), a11y and performance passes against §9. *Done when:* reduced-motion / weak-device / no-WebGL paths verified; LCP and JS budgets checked.

After M8: admin panel screens (same tokens, emerald-deep sidebar, no decorative motion) are planned separately, then the backend phase swaps `mock.ts` bodies for API calls.

## 12. Needed from the Darbar

- [ ] Logo, real photos and permission to publish (guardian consent for minors)
- [ ] Verified history, names, titles and dates (clears every `VerifyTag`)
- [ ] Phone numbers, address confirmation, bank details, social links
- [ ] Mahfil schedule, including the recurring milad/Isale Sawab dates
- [ ] Approved duas and Zakat guidance, plus the chosen Quran source
- [ ] District list (or confirmation of the standard 64) for prayer times; Hijri offset to display
- [ ] shurjoPay merchant account (needed for the backend phase)

## Appendix — verified environment and libraries

| Package | Version | Note |
| --- | --- | --- |
| next / react / react-dom | 16.5.1 / 19.3.1 | scaffold, do not bump mid-build |
| tailwindcss + @tailwindcss/turbopack | 4.3.5 | tokens in `@theme` |
| next-intl | ^4.17.2 | wired via `proxy.ts` + `i18n/` |
| typescript | ^6.0.3 | strict |
| pnpm | 12.29.0 | |
| @react-three/fiber (to add) | ^9.8 | pairs with React 19; 9.8.0+ supports React 19.3 |
| motion (to add) | ^14 | `motion/react`; no breaking React changes v12→v14 |
| adhan (to add) | ^4 | Karachi method + `Madhab.Hanafi` confirmed |
| zod · react-hook-form · lucide-react (to add) | latest stable | forms and icons |
| vitest · playwright (to add) | latest stable | tests per §10 |
