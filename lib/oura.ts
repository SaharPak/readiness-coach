// Thin client for the Oura Cloud API v2.
// Docs: https://cloud.ouraring.com/v2/docs

import type {
  DailySignals,
  OuraDailyResilience,
  OuraDailyScore,
  OuraDailyStress,
  OuraSleepPeriod,
} from "./types";

const BASE = "https://api.ouraring.com/v2/usercollection";

export class OuraError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "OuraError";
  }
}

interface OuraList<T> {
  data: T[];
  next_token: string | null;
}

async function ouraGet<T>(
  path: string,
  token: string,
  params: Record<string, string>
): Promise<T[]> {
  const url = new URL(`${BASE}/${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    if (res.status === 401) {
      throw new OuraError(401, "Oura rejected the token (401). Check your personal access token.");
    }
    if (res.status === 429) {
      throw new OuraError(429, "Oura rate limit hit (429). Try again shortly.");
    }
    throw new OuraError(res.status, `Oura request failed (${res.status}): ${body.slice(0, 200)}`);
  }

  const json = (await res.json()) as OuraList<T>;
  return json.data ?? [];
}

export function dateRange(daysBack: number): { start: string; end: string } {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - daysBack);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  return { start: fmt(start), end: fmt(end) };
}

export interface OuraBundle {
  sleep: OuraDailyScore[];
  readiness: OuraDailyScore[];
  stress: OuraDailyStress[];
  resilience: OuraDailyResilience[];
  sleepPeriods: OuraSleepPeriod[];
}

// Pull all relevant collections for the lookback window in parallel.
// Resilience is newer / not on every account, so we tolerate its failure.
export async function fetchOuraBundle(token: string, daysBack = 14): Promise<OuraBundle> {
  const { start, end } = dateRange(daysBack);
  const params = { start_date: start, end_date: end };

  const [sleep, readiness, stress, sleepPeriods, resilience] = await Promise.all([
    ouraGet<OuraDailyScore>("daily_sleep", token, params),
    ouraGet<OuraDailyScore>("daily_readiness", token, params),
    ouraGet<OuraDailyStress>("daily_stress", token, params),
    ouraGet<OuraSleepPeriod>("sleep", token, params),
    ouraGet<OuraDailyResilience>("daily_resilience", token, params).catch(() => [] as OuraDailyResilience[]),
  ]);

  return { sleep, readiness, stress, resilience, sleepPeriods };
}

// Merge the separate collections into one normalized signal per day.
export function normalizeBundle(bundle: OuraBundle): DailySignals[] {
  const byDay = new Map<string, DailySignals>();

  const ensure = (day: string): DailySignals => {
    let s = byDay.get(day);
    if (!s) {
      s = {
        day,
        sleepScore: null,
        readinessScore: null,
        stressSummary: null,
        resilienceLevel: null,
        totalSleepSeconds: null,
      };
      byDay.set(day, s);
    }
    return s;
  };

  for (const r of bundle.sleep) {
    const s = ensure(r.day);
    s.sleepScore = r.score;
    s.sleepContributors = r.contributors;
  }
  for (const r of bundle.readiness) {
    const s = ensure(r.day);
    s.readinessScore = r.score;
    s.readinessContributors = r.contributors;
  }
  for (const r of bundle.stress) {
    ensure(r.day).stressSummary = r.day_summary;
  }
  for (const r of bundle.resilience) {
    ensure(r.day).resilienceLevel = r.level;
  }
  // Multiple sleep periods can map to one day (naps); sum them.
  for (const r of bundle.sleepPeriods) {
    const s = ensure(r.day);
    const prev = s.totalSleepSeconds ?? 0;
    s.totalSleepSeconds = prev + (r.total_sleep_duration ?? 0);
  }

  return [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day));
}
