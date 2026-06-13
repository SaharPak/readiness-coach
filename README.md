# Readiness Coach

A daily operating manual for your body. It reads your **Oura ring** data (sleep,
readiness, stress, resilience) and turns it into a plain-language briefing:
**what to do today, what to avoid, and the one thing that matters most** — so you
can make good daily decisions even when you're carrying sleep debt or running low.

Oura tells you *what* your numbers are. Readiness Coach tells you *what to do
because of them*.

## What it does

- **Body Battery** — treats your body like a phone battery. You "charge"
  overnight (recovery sets your morning level), then "discharge" through the
  waking day; stress drains you faster. Glance any time to see your current %,
  an iPhone-style gauge, when you'll hit **low power**, and a live energy curve
  with a "now" marker so you know when to stop.
- **Daily mode** — every morning it classifies the day as `Recovery`, `Steady`,
  or `Push` from a weighted blend of your signals.
- **Do / Avoid lists** — concrete, category-tagged guidance (deep focus,
  creative work, big decisions, training, social, routine).
- **Sleep-debt aware** — tracks your cumulative sleep deficit over the last week
  and tells you to defer high-stakes decisions and creative work when you're
  behind.
- **"Should I do X today?"** — tap an activity and get a Go / Caution / Wait read
  grounded in today's data.
- **Trends** — sleep score, readiness, and sleep hours over the last 14 days.

It works out of the box in **demo mode** so you can explore before connecting a
ring.

## How the recommendations are generated

A transparent, deterministic **rule-based engine** (`lib/rules.ts`) — no model,
no API cost, works offline, and you can always trace *why* it said what it said.

| Signal | Weight |
| --- | --- |
| Readiness score | 40% |
| Sleep score | 30% |
| Resilience level | 20% |
| Daytime stress | 10% |

Sleep debt then applies a penalty on top, and the resulting `capacity` score
(0–100) selects the day's mode:

- `≥ 75` → **Push**
- `55–74` → **Steady**
- `< 55` → **Recovery**

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000. It starts in demo mode. Click **Connect Oura** and
paste a [Personal Access Token](https://cloud.ouraring.com/personal-access-tokens).
The token is stored only in your browser (`localStorage`) and sent directly to
the Oura API via the server proxy.

For a single-user self-hosted setup, you can instead set `OURA_TOKEN` in
`.env.local` (see `.env.example`).

## Tech

Next.js (App Router) · TypeScript · Tailwind CSS · Oura Cloud API v2.

## Project structure

```
app/
  page.tsx              # dashboard (client)
  api/briefing/route.ts # server proxy: fetch Oura + run engine
lib/
  oura.ts               # Oura API client + normalization
  rules.ts              # the readiness engine (mode, do/avoid, sleep debt, decision check)
  types.ts              # shared domain types
  demo.ts               # synthetic data for demo mode
  ui.ts                 # display metadata
components/              # CapacityRing, Sparkline, ConnectDialog, DecisionCheck
```

> Rule-based guidance, not medical advice.
