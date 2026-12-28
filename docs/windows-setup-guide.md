# Windows Setup Guide — Fresh Laptop, Fresh DB

Everything you need to run the Fandauk Darbar site locally on a new
Windows laptop and then follow
**[docs/manual-test-guide.md](manual-test-guide.md)** end to end.

> **Good news:** on a new laptop nothing fights over ports, so you use
> the **standard ports** — simpler than the Mac setup. Wherever the
> test guide says `3100 / 8001 / 5433`, read `3000 / 8000 / 5432`
> (mapping table in §8).

Commands below are for **PowerShell** (Windows Terminal / PowerShell 7
both fine). If you use WSL2 (Ubuntu), skip this guide's install steps
and follow the Mac/Linux commands in the test guide directly — they
work as-is inside WSL.

---

## 1. Install the prerequisites (once)

| Tool | Install (PowerShell, admin) | Check |
|---|---|---|
| Git | `winget install Git.Git` | `git --version` |
| Docker Desktop | `winget install Docker.DockerDesktop` (then launch it once and finish the WSL2 setup) | `docker info` |
| uv (Python manager) | `powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 \| iex"` | `uv --version` |
| Node.js 22 LTS | `winget install OpenJS.NodeJS.LTS` | `node --version` |
| pnpm | `npm install -g pnpm@12` | `pnpm --version` |

Notes:

- **uv downloads Python 3.12 by itself** when you run `uv sync` — no
  separate Python install needed.
- **Close and reopen the terminal** after installing (PATH refresh).
- Git: allow long paths once —
  `git config --global core.longpaths true` (this repo has deep
  `app/[locale]/(public)/...` paths).
- When Windows Firewall asks about **Python / Node** — allow access
  (private networks) so `localhost` works.

## 2. Get the code

```powershell
git clone <your-repo-url> fandauk-darbar
cd fandauk-darbar
```

(If you received the project as a zip, just extract it and `cd` in.)

## 3. Start Postgres + Redis (Docker Desktop must be running)

```powershell
docker compose up -d postgres redis
```

First run pulls the images and creates **fresh, empty** volumes —
exactly what we want. Check they're healthy:

```powershell
docker ps
# fandauk-darbar-postgres  ... (healthy)
# fandauk-darbar-redis     ... (healthy)
```

> **No Docker on this laptop?** Skip this step and use the SQLite
> fallback: in `apps/api/.env` (next step) leave `DATABASE_URL`
> **commented out** — the API then uses a local `db.sqlite3` file.
> Everything in the test guide works the same; only Postgres-specific
> things (none in the guide) would differ. Delete `apps/api/db.sqlite3`
> whenever you want a fresh DB again.

## 4. Set up the API

```powershell
cd apps/api
Copy-Item .env.example .env
```

The example file is already correct for local testing
(`DJANGO_DEBUG=True`, Postgres on 5432, CORS for `localhost:3000`,
blank shurjoPay credentials → see §7 about payments).

Install dependencies + create the fresh DB:

```powershell
uv sync                       # installs Python 3.12 + all packages
uv run python manage.py migrate --noinput
uv run python manage.py seed_editorial   # approved baseline content
```

Create the test admin account (one line — paste as-is):

```powershell
uv run python manage.py shell -c "from django.contrib.auth.models import User; from apps.users.models import Profile, Role; u,_=User.objects.get_or_create(username='admin@fandauk.local', email='admin@fandauk.local', defaults=dict(is_staff=True, is_superuser=True)); u.set_password('DarbarAdmin2026!'); u.save(); Profile.objects.get_or_create(user=u, defaults={'role': Role.SUPER_ADMIN}); print('admin ready')"
```

Start the API (keep this terminal open — **OTP codes and emails print
here** while you test):

```powershell
uv run python manage.py runserver
```

## 5. Set up the web app

Open a **second** terminal:

```powershell
cd apps\web
Copy-Item .env.example .env.local
```

Edit `apps/web/.env.local` and **uncomment the API flag** so it reads:

```ini
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_USE_API=1
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

(Without `NEXT_PUBLIC_USE_API=1` the site shows mock demo data — not
what you want for this test.)

Install and run:

```powershell
pnpm install
pnpm dev
```

## 6. First sanity checks

```powershell
# API health
curl http://localhost:8000/api/v1/health/
# → {"status": "ok", ...}

# Hero serves the seeded baseline (not empty {})
curl http://localhost:8000/api/v1/content/hero/
```

Then open **http://localhost:3000** in a browser:

- [ ] Home hero: "ফান্দাউক দরবার শরীফ" + stats + routine
- [ ] Institutions / Activities / Notices / Gallery / Mahfil sections
      show the empty state ("এই অংশের তথ্য এখনো প্রকাশ করা হয়নি…")
- [ ] No phone/email in the footer (nothing confirmed yet — correct)
- [ ] Login at http://localhost:3000/admin with
      `admin@fandauk.local` / `DarbarAdmin2026!` works

All good? You're ready for the full walkthrough.

## 7. Payments on this setup

With blank `SHURJOPAY_*` values in `apps/api/.env` and `DJANGO_DEBUG=True`,
the donate flow uses the **local mock gateway** (a fake confirm page)
— easiest for a first pass: you can complete/cancel payments offline.

To test the **real shurjoPay sandbox** instead, put the sandbox
credentials into `apps/api/.env`:

```ini
SHURJOPAY_USERNAME=<sandbox username>
SHURJOPAY_PASSWORD=<sandbox password>
SHURJOPAY_BASE_URL=https://sandbox.shurjopayment.com/api
```

and restart the API (`Ctrl+C`, `uv run python manage.py runserver`).

## 8. Now follow the test guide

Open **[docs/manual-test-guide.md](manual-test-guide.md)** and go
section by section. This laptop uses the standard ports, so translate
addresses like this:

| Test guide says | On this Windows setup |
|---|---|
| `http://localhost:3100` (web) | **http://localhost:3000** |
| `http://localhost:8001` (API) | **http://localhost:8000** |
| Postgres `localhost:5433` | `localhost:5432` |
| `/donate`, `/admin`, all page paths | unchanged |
| Admin credentials `admin@fandauk.local` / `DarbarAdmin2026!` | same (you created it in §4) |

Everything else in the guide applies one-to-one: OTP codes appear in
the **API terminal** (§4's window), receipt PDFs are downloaded from
the admin, etc.

## 9. Optional — run the automated suites (sanity on new hardware)

```powershell
# API tests (176):
cd apps\api
uv run pytest

# Web tests:
cd ..\web
pnpm lint ; pnpm test
```

## 10. Stop / reset

```powershell
# Stop the site: Ctrl+C in both terminals (web + api)

# Stop database/redis (data kept):
docker compose stop

# FULL reset — wipe the database and start over with a fresh DB:
docker compose down -v
# then repeat §4 (migrate, seed_editorial, admin) — §3-§5 otherwise unchanged

# SQLite path instead: just delete apps\api\db.sqlite3 and repeat §4
```

## 11. Windows troubleshooting

| Symptom | Fix |
|---|---|
| `pnpm: command not found` | `npm install -g pnpm@12`; reopen terminal |
| `uv: command not found` | Reopen terminal; or run `~\.local\bin\uv.exe` directly |
| `docker: cannot connect to the daemon` | Start **Docker Desktop** first, wait for the whale icon |
| `port 3000/8000 already in use` | Something else runs there: `netstat -ano \| findstr :3000`, stop it, or run `pnpm exec next dev -p 3100` / `manage.py runserver 8001` and add `NEXT_PUBLIC_API_URL=http://localhost:8001` to `.env.local` |
| API starts but web shows demo data | `NEXT_PUBLIC_USE_API=1` missing/typo in `apps/web/.env.local` — restart `pnpm dev` after saving |
| OTP never arrives | It doesn't email by default — look in the **API terminal** (console backend) |
| `git clone` fails on long paths | `git config --global core.longpaths true`, clone again |
| Password reset / receipt emails "fail" | Expected locally (no SMTP): the API records them honestly; see Admin dashboard "failed emails (7 days)" |

---

**Next step:** open [docs/manual-test-guide.md](manual-test-guide.md)
(English) or [docs/manual-test-guide-bn.md](manual-test-guide-bn.md)
(সহজ বাংলা) and start at §2 with http://localhost:3000.
