// Synthetic but realistic signals so the app is fully explorable without an
// Oura token connected yet. Deterministic per day so it doesn't flicker.

import type { DailySignals } from "./types";

function seeded(n: number): number {
  // Cheap deterministic pseudo-random in [0,1).
  const x = Math.sin(n * 9973.13) * 43758.5453;
  return x - Math.floor(x);
}

export function demoHistory(days = 14): DailySignals[] {
  const out: DailySignals[] = [];
  const stressOpts: DailySignals["stressSummary"][] = ["restored", "normal", "stressful"];
  const resOpts: DailySignals["resilienceLevel"][] = [
    "limited",
    "adequate",
    "solid",
    "strong",
  ];

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0); // normalize so the demo is stable across refreshes
    d.setDate(d.getDate() - i);
    const day = d.toISOString().slice(0, 10);
    const r = seeded(d.getTime() / 86400000);

    // Make the most recent day a "recovery" scenario to showcase the guidance.
    const isToday = i === 0;
    const sleepHours = isToday ? 5.4 : 6.2 + r * 2.4; // today: short night
    const sleepScore = isToday ? 54 : Math.round(60 + r * 35);
    const readinessScore = isToday ? 58 : Math.round(58 + seeded(d.getTime()) * 38);

    out.push({
      day,
      sleepScore,
      readinessScore,
      stressSummary: isToday ? "stressful" : stressOpts[Math.floor(r * 3)],
      resilienceLevel: isToday ? "limited" : resOpts[Math.floor(seeded(i + 1) * 4)],
      totalSleepSeconds: Math.round(sleepHours * 3600),
      readinessContributors: {},
      sleepContributors: {},
    });
  }
  return out;
}
