# Readiness Coach

A calm daily dashboard that turns your **Oura ring** data (sleep, readiness,
stress, resilience) into a plain-language briefing: **what kind of day today is,
how much energy you have, what to lean into, and what to keep lighter.**

Oura tells you *what* your numbers are. Readiness Coach offers a gentle read on
*what you might do because of them*.

> This is a personal wellbeing and productivity tool. It is **not** medical
> advice, diagnosis, or treatment. Always consult a healthcare professional for
> health concerns.

## What it is

- A single-page **personal energy dashboard**.
- A **rule-based, explainable** translation of recovery signals into daily
  guidance (Push / Steady / Recovery).
- A tool that works **out of the box in demo mode** with synthetic data, so you
  can explore (or record a demo) without an Oura account or any API key.

## What it is not

- Not a medical or diagnostic product. It does not detect, treat, or predict
  health conditions.
- Not a full quantified-self platform, and not a data store. It keeps no
  database and no accounts.
- Not an AI product. Recommendations come from a small, transparent rule engine
  you can read in `lib/rules.ts`.

## What it shows

- **Body Battery** — treats your body like a phone battery. You "charge"
  overnight (recovery sets your morning level), then "discharge" through the
  day; stress drains faster. See your current %, an estimate of when you'll hit
  low power, and a live energy curve with a "now" marker.
- **Today's mode** — `Recovery`, `Steady`, or `Push`, from a weighted blend of
  your signals.
- **Do / Avoid lists** — concrete, category-tagged, gently-worded guidance.
- **Sleep-debt awareness** — your cumulative sleep deficit over the last week.
- **"Should I do X today?"** — tap an activity for a Go / Caution / Wait read.
- **Trends** — sleep score, readiness, and sleep hours over the last 14 days.

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:3000. It starts in **demo mode** with sample data.

### Other scripts

```bash
npm run build   # production build
npm run start   # run the production build (after npm run build)
npm run lint    # eslint
npx tsc --noEmit  # typecheck
```

## Connecting Oura (optional)

You can use the app fully in demo mode. To see your own data:

1. Create a Personal Access Token at
   https://cloud.ouraring.com/personal-access-tokens
2. Either:
   - **In the browser:** click **Connect Oura** and paste the token. It is
     stored only in your browser's `localStorage` and sent with each request to
     the app's server proxy, which forwards it to Oura. It is never persisted
     server-side.
   - **Self-hosted single user:** set `OURA_TOKEN` in `.env.local` (see
     `.env.example`). The server uses it when no browser token is present.

If the token is missing or rejected, the app shows a friendly message and falls
back to demo data rather than breaking.

## Environment variables

Copy `.env.example` to `.env.local` and fill in what you need. All are optional.

| Variable     | Required | Default | Description |
| ------------ | -------- | ------- | ----------- |
| `OURA_TOKEN` | No       | _empty_ | Oura Personal Access Token for a self-hosted, single-user setup. Leave blank to use demo mode or to connect a token from the UI. Keep real tokens only in `.env.local`. |

## How recommendations are generated

A transparent, deterministic **rule-based engine** (`lib/rules.ts`) — no model,
no API cost, works offline, and you can always trace *why* it said what it said.

| Signal           | Weight |
| ---------------- | ------ |
| Readiness score  | 40%    |
| Sleep score      | 30%    |
| Resilience level | 20%    |
| Daytime stress   | 10%    |

Sleep debt then applies a penalty on top, and the resulting `capacity` score
(0–100) selects the day's mode:

- `≥ 75` → **Push** (good for deep work, important meetings, creative work, harder training)
- `55–74` → **Steady** (normal tasks, light focus, admin, moderate activity)
- `< 55` → **Recovery** (lighter tasks, rest, hydration; keep big decisions for later)

Language is intentionally gentle ("Based on your recent data…", "you may want
to…", "consider…") and avoids medical claims.

## Privacy

- **No accounts, no database.** Nothing is stored on a server.
- Your Oura token lives only in your browser `localStorage` (or in your own
  `.env.local` if self-hosting). It is sent to the app's server route solely to
  proxy the request to Oura, and is not logged or persisted.
- Health data is fetched on demand, used to render the page, and not saved.
- Demo mode uses locally-generated synthetic data and contacts no external API.

## Deploy

This is a standard Next.js app and deploys cleanly to **Vercel**:

1. Push the repo to GitHub and import it in Vercel.
2. (Optional) For a private single-user deployment, set `OURA_TOKEN` as an
   environment variable in the Vercel project settings. Otherwise leave it unset
   and connect a token from the UI.
3. Deploy. No database or other services are required.

Any Node host that can run `next build` && `next start` also works.

## Tech

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Oura Cloud
API v2.

## Project structure

```
app/
  page.tsx              # dashboard (client)
  layout.tsx            # fonts, metadata
  globals.css           # theme + Oura palette
  api/briefing/route.ts # server proxy: fetch Oura + run engine (or demo)
lib/
  oura.ts               # Oura API client + normalization
  rules.ts              # the readiness engine (mode, do/avoid, sleep debt, decision check)
  battery.ts            # body-battery + energy-curve model
  demo.ts               # synthetic data for demo mode
  types.ts              # shared domain types
  ui.ts                 # display metadata (bands, modes, categories)
components/             # BatteryGauge, EnergyCurve, Sparkline, ConnectDialog, DecisionCheck, Crown
```

## Known limitations

- The body-battery model uses fixed default wake (7:00) and bed (23:00) times;
  it does not yet read your actual sleep/wake times from Oura.
- Demo "today" is seeded to a Recovery scenario to showcase guidance, so demo
  numbers do not change much day to day.
- Oura's resilience endpoint is newer and not on every account; the app
  tolerates its absence.
- `components/CapacityRing.tsx` is currently unused (kept for reference; the
  hero uses `BatteryGauge`).
- No automated tests yet (see below).

## Future ideas

- Read real wake/bed times from Oura sleep periods for a more personal battery.
- A short "why this mode?" breakdown of the capacity score.
- Optional unit tests for the rule engine.
- Persist a small amount of history locally for longer trends.

## Safety

This app offers general wellbeing and productivity suggestions based on your own
recent data. It is not medical advice and should never replace professional
guidance. If you have health concerns, talk to a healthcare professional.
