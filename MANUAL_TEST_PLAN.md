# Manual Test Plan — Readiness Coach

A short, repeatable checklist to verify the v0.1 build before a demo or deploy.
No real Oura token is required for the core cases.

## Setup

```bash
npm install
npm run dev
# open http://localhost:3000
```

To exercise the "no server token" path, make sure `.env.local` either does not
exist or has `OURA_TOKEN=` empty. (With a token set, the server tries Oura
first.)

## Test cases

| #  | Case | Steps | Expected result |
| -- | ---- | ----- | --------------- |
| 1  | App opens | Visit `/` | Page loads, no console errors, header with wordmark is visible. |
| 2  | Demo mode loads | Open `/` with no connected token | A skeleton briefly shows, then the dashboard renders. A **"You're viewing sample data"** notice and a **"Demo data"** pill appear. |
| 3  | Body battery shows | Look at the hero card | A battery gauge with a 0–100% level, a status label (e.g. "Running low"), and a short cue line are visible. |
| 4  | Today's mode shows | Look at the hero chip / headline | One of **Push / Steady / Recovery** is shown with a matching headline. (Demo seeds a Recovery day.) |
| 5  | Recommended actions appear | Find the "Do today" card | At least one gently-worded, category-tagged item is listed. |
| 6  | Avoid actions appear | Find the "Avoid today" card | At least one item is listed, worded calmly ("consider…", "you may want to…"). |
| 7  | Explanation present | Read the hero narrative + "Your one thing today" | A plain-language summary and a single focus suggestion are shown. |
| 8  | Decision check works | In "Should I do this today?", tap a category (e.g. Decisions) | A Go / Caution / Wait verdict with a one-line reason appears. Tapping again deselects. |
| 9  | Trends appear | Scroll to "Last N days" | Three sparklines (sleep score, readiness, sleep hours) render. |
| 10 | Energy curve | Look at "Energy through the day" | A curve with a "now" marker and a "low power" threshold line renders. |
| 11 | Missing token → demo | With no token, confirm app does not error | App shows demo data (does not get stuck on an error screen). |
| 12 | Connect dialog | Click **Connect Oura** | A modal opens with a masked (password-type) token input and a link to Oura. Cancel closes it. |
| 13 | Invalid/expired token | Connect a clearly fake token (e.g. `not-a-real-token`) and Save | App shows a friendly message and/or falls back to demo; it does not crash or leak the token in the page. |
| 14 | Disconnect | After connecting, click **Disconnect** | Token is cleared from `localStorage`; app returns to demo data. |
| 15 | Refresh | Click **Refresh** | Data reloads without a full page reload. |
| 16 | Safety disclaimer visible | Scroll to footer | The "not medical advice… consult a healthcare professional" disclaimer is visible. |
| 17 | Privacy wording | Footer + Connect dialog | Text confirms the token stays in the browser and is sent only to Oura. |
| 18 | No secrets exposed | Open devtools → Network/Elements | No real token or personal health data is hardcoded in the page source. |
| 19 | Mobile layout | Resize to ~375px wide (or device toolbar) | Cards stack vertically, text is readable, nothing overflows horizontally. |
| 20 | Build passes | `npm run build` | Build completes successfully. |
| 21 | Lint passes | `npm run lint` | No errors. |
| 22 | Typecheck passes | `npx tsc --noEmit` | No errors. |

## API smoke tests (optional)

```bash
# Demo briefing (no token needed) → 200 with a briefing JSON
curl -s -o /dev/null -w "%{http_code}\n" "http://localhost:3000/api/briefing?demo=1"

# No/invalid token → 401 with a friendly JSON error (frontend falls back to demo)
curl -s -o /dev/null -w "%{http_code}\n" -H "x-oura-token: not-a-real-token" \
  "http://localhost:3000/api/briefing"
```

## Pass criteria

All cases 1–22 pass. Demo mode is the primary path that must always work without
any secret.
