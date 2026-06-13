// Shared domain types for the readiness engine.

export interface OuraDailyScore {
  id?: string;
  day: string; // YYYY-MM-DD
  score: number | null;
  contributors?: Record<string, number | null>;
  timestamp?: string;
}

export interface OuraDailyStress {
  id?: string;
  day: string;
  stress_high: number | null; // seconds in high stress
  recovery_high: number | null; // seconds in high recovery
  day_summary: "restored" | "normal" | "stressful" | null;
}

export interface OuraDailyResilience {
  id?: string;
  day: string;
  level: "limited" | "adequate" | "solid" | "strong" | "exceptional" | null;
  contributors?: {
    sleep_recovery?: number | null;
    daytime_recovery?: number | null;
    stress?: number | null;
  };
}

export interface OuraSleepPeriod {
  id?: string;
  day: string;
  total_sleep_duration: number | null; // seconds
}

// A single day's worth of normalized signals.
export interface DailySignals {
  day: string;
  sleepScore: number | null;
  readinessScore: number | null;
  stressSummary: OuraDailyStress["day_summary"];
  resilienceLevel: OuraDailyResilience["level"];
  totalSleepSeconds: number | null;
  readinessContributors?: Record<string, number | null>;
  sleepContributors?: Record<string, number | null>;
}

export type DayMode = "recovery" | "steady" | "push";

export type ActivityCategory =
  | "cognitive" // deep focus, analysis
  | "creative" // ideation, design, writing
  | "decisions" // high-stakes choices
  | "physical" // training, workouts
  | "social" // meetings, networking
  | "admin"; // low-stakes routine work

export interface Recommendation {
  category: ActivityCategory;
  text: string;
}

export interface SleepDebt {
  // Cumulative deficit (hours) over the lookback window vs the nightly target.
  totalDeficitHours: number;
  nightlyTargetHours: number;
  averageHours: number | null;
  nights: number;
  level: "none" | "mild" | "moderate" | "high";
}

export interface DailyBriefing {
  day: string;
  mode: DayMode;
  headline: string;
  summary: string;
  signals: DailySignals;
  sleepDebt: SleepDebt;
  doToday: Recommendation[];
  avoidToday: Recommendation[];
  oneThing: string;
  // 0-100 composite used internally to pick the mode.
  capacityScore: number;
}

export interface BriefingResponse {
  briefing: DailyBriefing;
  history: DailySignals[]; // most-recent-last, for trend charts
  demo: boolean;
}
