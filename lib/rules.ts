// Rule-based readiness engine.
//
// Turns the day's Oura signals into a "mode" and concrete do/avoid guidance.
// Everything here is deterministic and explainable on purpose: no model, no API
// cost, works offline, and you can always trace *why* it said what it said.

import type {
  ActivityCategory,
  DailyBriefing,
  DailySignals,
  DayMode,
  Recommendation,
  SleepDebt,
} from "./types";

const NIGHTLY_TARGET_HOURS = 8;

// ---- Sleep debt ----------------------------------------------------------

export function computeSleepDebt(
  history: DailySignals[],
  nightlyTargetHours = NIGHTLY_TARGET_HOURS,
  lookbackNights = 7
): SleepDebt {
  const recent = history
    .filter((d) => d.totalSleepSeconds != null && d.totalSleepSeconds > 0)
    .slice(-lookbackNights);

  if (recent.length === 0) {
    return {
      totalDeficitHours: 0,
      nightlyTargetHours,
      averageHours: null,
      nights: 0,
      level: "none",
    };
  }

  let deficit = 0;
  let totalHours = 0;
  for (const d of recent) {
    const hours = (d.totalSleepSeconds as number) / 3600;
    totalHours += hours;
    // Only nights *below* target add to debt; extra sleep doesn't bank fully.
    deficit += Math.max(0, nightlyTargetHours - hours);
  }

  const averageHours = totalHours / recent.length;
  const level: SleepDebt["level"] =
    deficit >= 7 ? "high" : deficit >= 4 ? "moderate" : deficit >= 1.5 ? "mild" : "none";

  return {
    totalDeficitHours: round1(deficit),
    nightlyTargetHours,
    averageHours: round1(averageHours),
    nights: recent.length,
    level,
  };
}

// ---- Capacity score ------------------------------------------------------

const RESILIENCE_POINTS: Record<string, number> = {
  limited: 30,
  adequate: 55,
  solid: 70,
  strong: 85,
  exceptional: 95,
};

const STRESS_POINTS: Record<string, number> = {
  restored: 90,
  normal: 65,
  stressful: 35,
};

// Weighted blend of the signals into a single 0-100 "capacity" number.
// Readiness leads, sleep close behind, then resilience and stress as modifiers.
export function computeCapacity(today: DailySignals, debt: SleepDebt): number {
  const parts: { value: number; weight: number }[] = [];

  if (today.readinessScore != null) parts.push({ value: today.readinessScore, weight: 0.4 });
  if (today.sleepScore != null) parts.push({ value: today.sleepScore, weight: 0.3 });
  if (today.resilienceLevel) parts.push({ value: RESILIENCE_POINTS[today.resilienceLevel], weight: 0.2 });
  if (today.stressSummary) parts.push({ value: STRESS_POINTS[today.stressSummary], weight: 0.1 });

  if (parts.length === 0) return 50; // no data → assume neutral

  const totalWeight = parts.reduce((s, p) => s + p.weight, 0);
  let score = parts.reduce((s, p) => s + p.value * p.weight, 0) / totalWeight;

  // Sleep debt drags capacity down regardless of a single good night.
  const debtPenalty = { none: 0, mild: 4, moderate: 9, high: 16 }[debt.level];
  score -= debtPenalty;

  return clamp(Math.round(score), 0, 100);
}

export function pickMode(capacity: number): DayMode {
  if (capacity >= 75) return "push";
  if (capacity >= 55) return "steady";
  return "recovery";
}

// ---- Recommendations -----------------------------------------------------

interface ModeProfile {
  headline: string;
  summary: string;
  doToday: Recommendation[];
  avoidToday: Recommendation[];
}

function rec(category: ActivityCategory, text: string): Recommendation {
  return { category, text };
}

function baseProfile(mode: DayMode): ModeProfile {
  switch (mode) {
    case "push":
      return {
        headline: "Push Day — you're primed",
        summary:
          "Your body and brain are well recovered. This is a green light for your most demanding work and training. Spend the capacity on what matters most.",
        doToday: [
          rec("cognitive", "Tackle your hardest deep-focus work and analysis."),
          rec("decisions", "Make the big decisions you've been holding — judgment is sharp today."),
          rec("creative", "Block time for creative or strategic thinking."),
          rec("physical", "Go for a hard or long workout if you train."),
          rec("social", "Schedule the important meetings or hard conversations."),
        ],
        avoidToday: [
          rec("admin", "Don't waste a high-capacity day on low-value busywork."),
        ],
      };
    case "steady":
      return {
        headline: "Steady Day — solid but not unlimited",
        summary:
          "You're in a normal, workable range. Get meaningful things done, but pace yourself and don't stack too many demanding tasks back-to-back.",
        doToday: [
          rec("cognitive", "Do focused work in 1–2 deep blocks, with real breaks between."),
          rec("admin", "Knock out planning, email, and routine tasks."),
          rec("physical", "Moderate exercise — a steady session, not an all-out effort."),
          rec("social", "Normal meetings are fine; keep the hardest one for a Push day if you can."),
        ],
        avoidToday: [
          rec("decisions", "Defer truly irreversible, high-stakes decisions if they can wait."),
          rec("physical", "Skip maximal/PR-attempt training today."),
        ],
      };
    case "recovery":
      return {
        headline: "Recovery Day — protect your energy",
        summary:
          "Your recovery signals are low. Treat today as a recovery day: lower the cognitive load, be gentle on your body, and postpone anything that needs you at your sharpest.",
        doToday: [
          rec("admin", "Stick to low-stakes, routine, well-defined tasks."),
          rec("physical", "Light movement only — a walk, mobility, or easy stretching."),
          rec("social", "Keep the day light; protect quiet time and get to bed early."),
        ],
        avoidToday: [
          rec("decisions", "Consider holding off on big or irreversible decisions — judgment tends to dip when recovery is low."),
          rec("creative", "You may want to postpone demanding creative or strategic deep work."),
          rec("cognitive", "Maybe skip long, intense focus marathons today."),
          rec("physical", "Consider going easy on hard training so your body can recover."),
        ],
      };
  }
}

// Layer specific, signal-driven nudges on top of the base mode profile.
function applyModifiers(profile: ModeProfile, today: DailySignals, debt: SleepDebt): ModeProfile {
  const doToday = [...profile.doToday];
  const avoidToday = [...profile.avoidToday];

  if (debt.level === "high" || debt.level === "moderate") {
    avoidToday.unshift(
      rec(
        "decisions",
        `Based on your recent sleep, you're carrying ~${debt.totalDeficitHours}h of sleep debt over ${debt.nights} nights — you may want to keep high-stakes decisions and creative deep work lighter until you've caught up.`
      )
    );
    doToday.push(rec("admin", "Prioritize an earlier bedtime tonight to start clearing the sleep debt."));
  }

  if (today.stressSummary === "stressful") {
    avoidToday.push(rec("social", "Stress was high recently — go easy on conflict-heavy or draining interactions."));
    doToday.push(rec("admin", "Build in a few short recovery breaks (walk, breathwork) between tasks."));
  }

  if (today.resilienceLevel === "limited") {
    avoidToday.push(rec("physical", "Resilience is limited — keep training load light and prioritize rest."));
  }

  if (today.sleepScore != null && today.sleepScore < 60) {
    doToday.push(rec("admin", "Get morning daylight and avoid heavy decisions before noon while you wake up."));
  }

  return { ...profile, doToday: dedupe(doToday), avoidToday: dedupe(avoidToday) };
}

function buildOneThing(mode: DayMode, debt: SleepDebt, today: DailySignals): string {
  if (debt.level === "high")
    return `Catch up on sleep tonight — clearing your ${debt.totalDeficitHours}h sleep debt is the highest-leverage thing you can do.`;
  if (mode === "recovery")
    return "Pick the single must-do task, do it, and let everything else slide to tomorrow.";
  if (mode === "push")
    return "Front-load your hardest, most important work into the morning while capacity is peak.";
  if (today.stressSummary === "stressful")
    return "Protect one real recovery break today so stress doesn't compound.";
  return "Do your one most important task in a focused morning block before anything else.";
}

// ---- Public entry point --------------------------------------------------

export function buildBriefing(history: DailySignals[]): DailyBriefing {
  const today = history[history.length - 1] ?? {
    day: new Date().toISOString().slice(0, 10),
    sleepScore: null,
    readinessScore: null,
    stressSummary: null,
    resilienceLevel: null,
    totalSleepSeconds: null,
  };

  const sleepDebt = computeSleepDebt(history);
  const capacityScore = computeCapacity(today, sleepDebt);
  const mode = pickMode(capacityScore);
  const profile = applyModifiers(baseProfile(mode), today, sleepDebt);

  return {
    day: today.day,
    mode,
    headline: profile.headline,
    summary: profile.summary,
    signals: today,
    sleepDebt,
    doToday: profile.doToday,
    avoidToday: profile.avoidToday,
    oneThing: buildOneThing(mode, sleepDebt, today),
    capacityScore,
  };
}

// ---- "Should I do X today?" decision check -------------------------------

export interface DecisionCheck {
  verdict: "go" | "caution" | "wait";
  reason: string;
}

export function checkActivity(category: ActivityCategory, briefing: DailyBriefing): DecisionCheck {
  const { mode, sleepDebt, signals, capacityScore } = briefing;

  // Categories that are sensitive to low recovery.
  const demanding: ActivityCategory[] = ["cognitive", "creative", "decisions", "physical"];

  if (!demanding.includes(category)) {
    return { verdict: "go", reason: `${capacityScore}/100 capacity is plenty for low-stakes ${labelFor(category)}.` };
  }

  if (mode === "push") {
    return { verdict: "go", reason: `Push day (${capacityScore}/100) — green light for ${labelFor(category)}.` };
  }

  if (mode === "recovery") {
    if (category === "decisions" || category === "creative") {
      return {
        verdict: "wait",
        reason: `Recovery day (${capacityScore}/100)${
          sleepDebt.level !== "none" ? ` with ${sleepDebt.totalDeficitHours}h sleep debt` : ""
        } — defer ${labelFor(category)} if you can.`,
      };
    }
    return {
      verdict: "caution",
      reason: `Recovery day (${capacityScore}/100) — keep ${labelFor(category)} light and short.`,
    };
  }

  // steady
  if (category === "decisions" && sleepDebt.level !== "none") {
    return {
      verdict: "caution",
      reason: `Steady day but ${sleepDebt.totalDeficitHours}h sleep debt — sleep on truly irreversible calls.`,
    };
  }
  if (category === "physical" && signals.resilienceLevel === "limited") {
    return { verdict: "caution", reason: "Steady day but resilience is limited — moderate intensity only." };
  }
  return { verdict: "go", reason: `Steady day (${capacityScore}/100) — you're good for ${labelFor(category)}.` };
}

function labelFor(category: ActivityCategory): string {
  return {
    cognitive: "deep focus work",
    creative: "creative work",
    decisions: "big decisions",
    physical: "hard training",
    social: "demanding social time",
    admin: "routine tasks",
  }[category];
}

// ---- helpers -------------------------------------------------------------

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}
function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
function dedupe(recs: Recommendation[]): Recommendation[] {
  const seen = new Set<string>();
  return recs.filter((r) => {
    if (seen.has(r.text)) return false;
    seen.add(r.text);
    return true;
  });
}
