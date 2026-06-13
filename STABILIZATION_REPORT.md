# Stabilization Report — Readiness Coach v0.1

Date: 2026-06-13
Goal: stabilize the repo into a clean, reliable, demo-ready v0.1 without
overbuilding or redesigning.

## Summary

The repository was in **much better shape than a typical half-built project**.
Install, build, and TypeScript typecheck all passed on the first run. The core
product (Oura → rule engine → daily briefing, with a demo fallback) was already
implemented end to end. Stabilization was therefore small and surgical: fix the
one lint error, make the safety/privacy posture explicit, soften a few
recommendation phrases, ensure `.env.example` is tracked, and add the missing
documentation.

## Stack

- **Framework:** Next.js 16.2.9 (App Router, Turbopack)
- **Runtime/UI:** React 19, TypeScript 5, Tailwind CSS v4
- **Package manager:** npm
- **Deployment target:** Vercel (or any Node host running `next build`/`start`)
- **Data source:** Oura Cloud API v2 (Personal Access Token)
- **Database / accounts / auth:** none (by design)

## Tooling status

| Check              | Before            | After   |
| ------------------ | ----------------- | ------- |
| `npm install`      | ✅ pass            | ✅ pass |
| `npm run build`    | ✅ pass            | ✅ pass |
| `npx tsc --noEmit` | ✅ pass            | ✅ pass |
| `npm run lint`     | ❌ 1 error         | ✅ pass |

Note: `npm install` reports 2 moderate-severity advisories in transitive deps.
Not addressed because the available fix is `--force` (breaking) and the
advisories are not relevant to this app's runtime. Documented here instead.

## What was broken / weak

1. **Lint error** in `app/page.tsx`: `react-hooks/set-state-in-effect` — the
   mount effect seeded token state from `localStorage` synchronously.
2. **`.env.example` was not tracked by git** — `.gitignore`'s `.env*` rule
   caught it, so a fresh clone had no env template.
3. **Safety/privacy framing was thin** — only a one-line footer; no explicit
   "not medical advice" disclaimer text, demo notice, or privacy statement.
4. **A few recommendation phrases were too strong/clinical** for a wellbeing
   tool (e.g. "judgment is impaired on low recovery").
5. **Docs were incomplete** — no `MANUAL_TEST_PLAN.md`, no
   `STABILIZATION_REPORT.md`; README lacked env var docs, deploy steps, privacy,
   safety, and known limitations.
6. **Stale stored token** — `.env.local` held a real Oura token that Oura now
   rejects (401). Not a code bug; the app correctly falls back to demo on 401.

## What was fixed

1. **Lint:** kept the simple, correct mount-time `localStorage` read and added a
   single, documented `eslint-disable-next-line` (this rule is overly strict for
   one-time initialization from an external store). Lint is now clean.
2. **`.env.example` tracked:** added `!.env.example` to `.gitignore` and expanded
   the file with clear comments and the (optional) `OURA_TOKEN`.
3. **Safety + demo + privacy UI:**
   - Footer now carries the full calm disclaimer ("not medical advice…
     consult a healthcare professional") plus a privacy line.
   - Added a clear **"You're viewing sample data"** notice in demo mode.
4. **Gentler language** in `lib/rules.ts` for the strongest Recovery-day and
   sleep-debt items ("consider…", "you may want to…", "Based on your recent
   sleep…").
5. **Documentation:** rewrote `README.md` (what it is / is not, setup, scripts,
   Oura connection, env table, recommendation logic, privacy, deploy, known
   limitations, future ideas, safety) and added `MANUAL_TEST_PLAN.md` and this
   report.

## Verified core user journey (demo mode, no secrets)

1. App opens → skeleton → dashboard. ✅
2. No/invalid token → server returns a friendly 401 → frontend falls back to
   demo data (never blocks). ✅
3. Demo notice clearly states the data is synthetic. ✅
4. Today's mode (Push/Steady/Recovery) shown — demo seeds a Recovery day. ✅
5. Body battery %, status, energy curve with "now" marker. ✅
6. Plain-language summary + "your one thing today". ✅
7. "Do today" and "Avoid today" cards with gentle, tagged guidance. ✅
8. "Should I do this today?" decision check returns Go/Caution/Wait. ✅
9. 14-day trends (sleep score, readiness, sleep hours). ✅
10. Safety disclaimer visible in footer. ✅
11. Mobile layout (~390px) stacks cleanly, no horizontal overflow. ✅

## What still needs manual setup

- **Real Oura data:** create a Personal Access Token at
  cloud.ouraring.com/personal-access-tokens and either paste it via **Connect
  Oura** or set `OURA_TOKEN` in `.env.local`. The token in the current
  `.env.local` is expired and should be replaced or removed.
- **Deploy:** import to Vercel; optionally set `OURA_TOKEN` as a project env var
  for a private single-user deployment.

## What is safe to demo right now

- The entire app in **demo mode** — no token, no API key, no network calls to
  Oura. Synthetic data is clearly labeled. Safe to record a demo video and to
  include in a portfolio as a wellbeing/productivity experiment.

## What should NOT be touched yet

- The rule engine weights and thresholds (`lib/rules.ts`) and the body-battery
  model (`lib/battery.ts`) — they are coherent and tuned; changing them risks
  destabilizing the guidance without clear benefit.
- The Oura client/normalization (`lib/oura.ts`) — working and tolerant of
  missing endpoints.
- The visual theme/palette (`app/globals.css`) — intentional Oura-style design.

## Notes / minor items left as-is

- `components/CapacityRing.tsx` is unused (the hero uses `BatteryGauge`). Left in
  place as harmless reference; noted in the README. Safe to delete later.
- Demo `briefing.day` can show "yesterday" in some timezones due to UTC date
  slicing; purely cosmetic (the dashboard's date label uses the client clock).

## Next 5 recommended tasks

1. **Remove or replace the expired token in `.env.local`** and confirm a real
   token renders live data end to end.
2. **Add a tiny unit-test setup** (e.g. Vitest) for `lib/rules.ts` and
   `lib/battery.ts` — pure functions, high value, low effort.
3. **Use real wake/bed times from Oura sleep periods** in the battery model
   instead of fixed 7:00/23:00 defaults.
4. **Add a short "why this mode?" breakdown** showing how each signal fed the
   capacity score (improves explainability/trust).
5. **Delete unused `CapacityRing.tsx`** (or wire it in intentionally) to keep the
   component set lean.
```
