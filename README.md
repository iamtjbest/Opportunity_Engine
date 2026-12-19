# Opzy: Never miss an opportunity that fits you

Opzy is a personalised opportunity discovery and tracking tool, not a job board. Relevance over volume.

**Kwara AI Summit 2.0 AI Hackathon · Track: Work · Theme: Agentic AI: Building Skills, Creating Wealth**

Nigerian students and graduates miss scholarships, fellowships, internships and jobs because listings are scattered across WhatsApp, X, LinkedIn, school groups and blogs, and the eligibility rules are hard to read. Opzy is an AI agent that reads an opportunity, pulls out its requirements and deadline, compares them with your profile, and gives a clear verdict:

- **Eligible**: you meet every rule it could check
- **Not eligible**: you fail at least one rule (including a passed deadline)
- **Missing info**: the listing does not say something important (deadline, country or education level)

Each verdict shows a reason for every rule checked (deadline, country/state, education level, field, grade) and 2 or 3 next steps. You can edit your profile to test how verdicts change, save opportunities to **My list**, and track your progress (`Saved`, `Preparing`, `Applied`) with an application checklist and **View and apply** links.

> All people and listings are fictional test data. There is no real authentication.

## How the verdict works

```
Pasted text ──► Gemini: extract requirements as JSON (null = not stated, never invent)
            ──► sanitize (bad values become null)
            ──► plain TypeScript rules decide the verdict   (lib/verdict.ts, no AI)
            ──► Gemini: write a short explanation + next steps (cannot change the verdict)
```

Verdict rules (`lib/verdict.ts`):
1. Any rule **fails** → Not eligible
2. Else any **important** rule is null (deadline, country, education level) → Missing info
3. Else → Eligible

Field of study and minimum grade only restrict you when the listing states them. Grades are compared across 4.0 and 5.0 scales, and degree classes (First Class, 2:1, 2:2…) are ranked. "Today" uses Nigerian time (Africa/Lagos).

The dashboard's sample opportunities already have structured requirements, so they use the rule engine with template text and need no AI calls.

## Run it locally

Requirements: Node.js 20+ and npm.

```bash
npm install
cp .env.example .env.local     # Windows PowerShell: Copy-Item .env.example .env.local
# edit .env.local and set GEMINI_API_KEY (GEMINI_MODEL is optional)
npm run dev
```

Open http://localhost:3000 and use a demo account from the box on the login page:

| Persona | Email | Password |
|---|---|---|
| Amina Yusuf: 300L Computer Engineering, Zaria | `amina@demo.opzy` | `amina123` |
| Chidi Okeke: Economics graduate (2:1), Ilorin | `chidi@demo.opzy` | `chidi123` |

Run the verdict tests:

```bash
npm test
```

### Environment variables

| Name | Required | Default | Notes |
|---|---|---|---|
| `GEMINI_API_KEY` | For AI mode | none | Server only. Never sent to the browser. Never commit `.env.local`. |
| `GEMINI_MODEL` | No | `gemini-3.8-flash` | Any Gemini model name, e.g. `gemini-3.5-flash`. |
| `DATABASE_URL` | For live DB | none | Neon Postgres connection string. Without it, Opzy falls back to `data/opportunities.json`. |
| `CRON_SECRET` | For `/api/ingest` | none | Bearer token checked by `GET /api/ingest` (`Authorization: Bearer <CRON_SECRET>`). |

## Data pipeline (Neon Postgres + Remotive collector)

- **Database (`lib/db.ts`)**: Neon Postgres (`@neondatabase/serverless`) stores `opportunities` (`id`, `title`, `organisation`, `type`, `location`, `source`, `source_url` unique, `snippet` max 500 chars, `requirements` `jsonb`, `created_at`, `origin`: `"seed"` or `"collected"`) and `ingest_meta` (rate-limit and collection timestamps).
- **Seed & offline fallback**: `npm run seed` (`scripts/seed.mjs`) loads `data/opportunities.json` into Postgres. `GET /api/opportunities` reads from Postgres; if `DATABASE_URL` is missing, empty, or unreachable, it falls back to `data/opportunities.json` and the dashboard shows an **Offline sample data** notice.
- **Collector (`lib/ingest.ts`, `lib/sources.ts`)**: fetches remote roles from the Remotive public API (`https://remotive.com/api/remote-jobs`) with a clear `User-Agent`, enforces a **6-hour cooldown** (at most 4 fetches/day), deduplicates by `sourceUrl`, caps at **10 new items per run**, extracts requirements with Gemini when free text is present (otherwise `null` for unstated rules), and stores only structured fields, a `<= 500`-char snippet, and the source link (never full article text). Collected cards show **via Remotive** with a link back.
- **Triggers**:
  - **Daily cron**: `vercel.json` schedules `GET /api/ingest` at `0 6 * * *` (once daily on Vercel Hobby), protected by `CRON_SECRET`.
  - **Manual refresh**: the **Refresh opportunities** button on the dashboard calls a Next.js server action (`refreshOpportunities`), keeping `CRON_SECRET` and `DATABASE_URL` off the browser.

## ⚠️ Fallback mode (no AI)

If `GEMINI_API_KEY` is missing, or the Gemini call fails or times out, **"Check an opportunity" still works in fallback mode**:

- Requirements are read with **simple keyword and regex matching** (`lib/heuristic.ts`), not AI. This is rough and can miss or misread rules.
- The explanation and next steps come from **built-in templates** (`lib/explain.ts`).
- The verdict card shows an **orange "Fallback mode" notice** so the user knows to double-check.
- The verdict itself is always decided by the same rule engine.

If extraction succeeds but the second (explanation) call fails, the card says that the explanation came from templates.

## Editing the data

- `data/users.json`: the two personas. `cgpa` + `cgpaScale` store the grade and its scale (e.g. 4.21 on 5.0).
- `data/opportunities.json`: the listings. Each has `rawText` (the original listing) and a `requirements` block:

```json
"requirements": {
  "deadline": "2027-01-31",            // YYYY-MM-DD or null
  "allowedCountries": ["Nigeria"],     // ["Any"], ["Africa"], ["West Africa"] or null
  "allowedStates": ["Kwara"],          // null = no state restriction
  "educationLevels": ["graduate"],     // secondary | undergraduate | graduate | postgraduate, or null
  "fields": ["Any"],                   // field names, ["Any"], or null
  "minGrade": { "cgpa": 3.5, "scale": 5.0, "classification": null },  // or null
  "otherRequirements": ["CV"]          // shown to the user, not checked
}
```

Tip: paste a real listing into **Check an opportunity**, open **See extracted requirements (JSON)**, and copy it into a new entry.

## Deploy on Vercel

1. Push the repo to GitHub (`.env.local` is git-ignored).
2. On vercel.com, click **Add New → Project** and import the repo. The framework is detected as Next.js and no build settings are needed.
3. Add **Neon Postgres** from the Vercel Marketplace (sets `DATABASE_URL` automatically).
4. Under **Settings → Environment Variables**, add `GEMINI_API_KEY`, `CRON_SECRET` (a random secret string for Vercel Cron), and optionally `GEMINI_MODEL`.
5. Deploy, then run `npm run seed` locally once (with `DATABASE_URL` in `.env.local`) to seed the 8 starter opportunities. `vercel.json` will trigger `/api/ingest` daily at `06:00 UTC`.

Or use the CLI: `npm i -g vercel`, `vercel`, `vercel env add GEMINI_API_KEY`, `vercel env add CRON_SECRET`, `vercel --prod`.

Notes: saved lists and custom profile edits live in each browser's `localStorage`.

## Project structure

```
app/
  page.tsx          landing page (Discover -> Understand -> Match -> Rank -> Explain -> Act -> Track -> Learn)
  about/            how Opzy's matching & ranking model works
  faq/              answers on eligibility, Missing info, and privacy
  signup/           mock signup + demo presets -> /onboarding
  onboarding/       guided profile + opportunity type + cadence setup
  login/            login page + demo accounts box
  dashboard/        top bar, split hero, matched feed, My list / Applications tracker, Profile
  api/check/        AI extraction + explanation route
  api/opportunities/ GET listings from Postgres (or offline fallback)
  api/ingest/       cron-protected collector route (CRON_SECRET)
  actions.ts        mock login/signup/logout + refreshOpportunities server action
components/         PublicHeader, VerdictCard, VerdictBadge, CheckBox, ProfilePanel, MyListTracker, hooks
lib/
  db.ts             Neon Postgres client and schema helpers
  sources.ts        Remotive API mapper + 6h cooldown
  ingest.ts         shared collector (dedupe, 10/run cap, Gemini extraction)
  verdict.ts        hard-constraint rule engine + stats helper (no AI)
  matching.ts       soft-signal matching, ranking, and plain-English explanations
  profile.ts        profile edit validation and merging
  tracker.ts        My list status, checklist, and days-left helpers
  explain.ts        template explanations / next steps
  gemini.ts         Gemini REST calls (server only)
  heuristic.ts      fallback keyword extractor
  sanitize.ts       cleans extracted JSON
scripts/            seed.mjs (npm run seed)
data/               users.json, opportunities.json
tests/              verdict, helper, ingest, and matching tests (Vitest)
```

## AI tools and stack

- **Build tools**: Antigravity with Claude Opus 5.5 for heavier tasks and Gemini 4 Hydrogen for lighter ones.
- **In-app AI**: Gemini API (`gemini-3.8-flash` by default) for requirement extraction and plain-language explanations, called over REST from a server route.
- **Platform & Database**: Vercel (hosting + daily Cron), Neon (Postgres), GitHub.
- **Framework & UI**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Bricolage Grotesque (Google Fonts via `next/font`).
- **Testing**: Vitest (`32` unit tests).

## Troubleshooting

- **`npm run build` fails with "worker processes could not connect to Turbopack"**: a firewall is blocking local connections. Use `npx next build --webpack` instead.
- **Checks always show fallback mode**: check `GEMINI_API_KEY` in `.env.local` and restart `npm run dev`. The server console logs the Gemini error.
