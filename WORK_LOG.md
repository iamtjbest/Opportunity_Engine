# Opzy work log

Short log of what was built and what was asked to change.

## 2026-12-18

### Requests / changes from you
- Add a `.gitignore` (done before planning).
- Today is 18 Dec 2026: sample deadlines mostly early 2027, one passed in Nov 2026.
- Store the CGPA scale in each profile (`cgpa` + `cgpaScale`).
- Add step 9: deploy on Vercel with the key as an env variable.
- Saved lists use localStorage (per user).
- Model name read from `GEMINI_MODEL`, default `gemini-3.8-flash`; added to `.env.example`.
- Mark fallback mode clearly in the README.
- Do not commit; give a one-line commit message after each step.
- Put the key in `.env.local` (`GEMINI_API_KEY=...`, then `GEMINI_MODEL=`).

### Built
1. **Scaffold**: Next.js 16 (App Router), React 19, TypeScript, Tailwind 4, Vitest. Bricolage Grotesque via `next/font`, brand colours as Tailwind theme tokens, no animations. `.env.example` + `.env.local` (git-ignored).
2. **Data**: `data/users.json` (Amina, Chidi, with `cgpa` + `cgpaScale`), `data/opportunities.json` (8 fictional listings: 3 scholarships, 2 fellowships, 1 internship, 2 jobs; one closed 30 Nov 2026; one with missing info).
3. **Mock login**: email/password form plus a demo accounts box with "Use this account". The cookie holds the demo user id.
4. **Dashboard + verdict cards**: profile chips, verdict filters, opportunity cards with large badges, expandable verdict card (status, reason per rule, other requirements, 2–3 next steps).
5. **Verdict logic**: `lib/verdict.ts` (pure code). Fail → Not eligible; null important rule → Missing info; else Eligible. 4.0/5.0 scale conversion, degree class ranking, region matching, state restriction. 17 Vitest tests (one per verdict + edge cases + sample data expectations).
6. **My list**: localStorage per user, "My list" tab sorted by deadline.
7. **Check an opportunity**: `/api/check` → Gemini extraction (strict JSON schema, nulls) → sanitize → rule engine → Gemini explanation. Fallback mode: keyword extractor + templates, clearly labelled on the card. Shows extracted JSON for reuse in `opportunities.json`.
8. **Polish + README**: README with run steps, fallback mode section, data format, Vercel deploy, tools used.
9. **Vercel deploy**: documented in the README (env vars set in the Vercel dashboard).

### Notes / issues found
- `npm run build` (Turbopack) fails on this machine with "worker processes could not connect" because local loopback connections are blocked. `npx next build --webpack` works. `npm run dev` and Vercel builds are not affected by this.
- `gemini-3.8-flash` returned **503 "high demand"** and slow responses when `thinkingConfig` was set; removed `thinkingConfig` (cutting typical latency to a few seconds) and added automatic retries for 429/500/503. If it still times out or fails, the app falls back and says so.

### v2 updates
- **Brand**: added "Never miss an opportunity that fits you" and positioning line to login hero, metadata, and README.
- **Top bar & stats strip**: added top bar navigation (`Opportunities`, `My list`, `Profile`, `Check an opportunity` scroll button, `Log out`) and 3-card stats strip (`Eligible`, `Missing info`, `Closing in 30d`).
- **Profile page**: editable education level, field, CGPA + scale, and state saved in `localStorage` per user with validation (client + server) and **Reset to demo profile**; verdicts and stats recompute immediately.
- **Source links & My list tracker**: added `sourceUrl` (`example.com` placeholders), "Sample listing" badges, "View and apply" buttons across cards/verdicts/list, and My list tracker (`Saved` / `Preparing` / `Applied`, days left, interactive requirement checklist).
- **Check box**: moved below the list; post-check card shows **Add to my list** and **View and apply** when a URL is entered.
- **Tests**: kept all 17 verdict tests passing and added 7 tests in `tests/helpers.test.ts` (24 total).

### v3 updates (Neon Postgres + Remotive collector)
- **Database**: added `@neondatabase/serverless` in `lib/db.ts` reading `DATABASE_URL` from env, creating `opportunities` (`<= 500`-char `snippet`, unique `source_url`, `requirements` `jsonb`, `origin`) and `ingest_meta`, plus `scripts/seed.mjs` (`npm run seed`).
- **Listings API & fallback**: added `GET /api/opportunities` and updated Dashboard to read from Postgres with automatic fallback to `data/opportunities.json` ("Offline sample data" notice).
- **Collector**: added `lib/sources.ts` (Remotive only, clear `User-Agent`, 6h cooldown, `"via Remotive"` attribution) and `lib/ingest.ts` (dedupe by `sourceUrl`, max 10 new items/run, optional Gemini extraction, never storing full article text). Removed Hackalist as requested.
- **Triggers**: added `GET /api/ingest` (protected by `CRON_SECRET` only), `vercel.json` (`0 6 * * *`), and dashboard **Refresh opportunities** server action.
- **Tests & Docs**: added `tests/ingest.test.ts` (6 tests: deduplication, cooldown, snippet limit, Remotive mapping, `sanitizeRequirements` / `sanitizeMeta`; 30 tests total) and updated `README.md`.

### v4 updates (Full user journey, matching & ranking, trust explanations)
- **Public pages**: replaced `/` redirect with a full Landing page (`Discover → Understand → Match → Rank → Explain → Act → Track → Learn`), plus `/about`, `/faq`, and `/signup` (with mock signup presets matching `/login`).
- **Onboarding & Profile**: added `/onboarding` after signup and expanded `ProfilePanel` to edit skills, experience, interests, preferred opportunity types, and notification cadence (`daily`, `weekly`, `urgent`, `off`).
- **Matching & Ranking (`lib/matching.ts`)**: added soft-signal matching, ranking within deterministic eligibility tiers, and a visible plain-language **"Why this matched"** explanation on every card.
- **Feed actions**: added `useFeedPrefs` for **Dismiss** / **Restore** and relevance **Feedback** buttons, plus **All saved / Preparing / Applications** filter tabs in **My list**.
- **Tests**: added `tests/matching.test.ts` (32 tests total).

### Stack & polish updates
- **Stack**: Antigravity with Claude Opus 5.5 for heavier tasks and Gemini 4 Hydrogen for lighter ones, Gemini API in the app, Vercel, Neon, GitHub.
- **Profile cadence**: added "Preference saved. Alerts coming soon." note under Notifications & match cadence.
- **CheckBox**: renamed/restructured to "Found one we missed?" (3-step flow + "Try an example" + "How Opzy decided" strip) and hid the raw "See extracted requirements (JSON)" block.
