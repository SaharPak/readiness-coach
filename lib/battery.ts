// Body-battery model.
//
// Treat your body like a phone battery: you "charge" overnight (readiness /
// recovery sets the morning level), then "discharge" through the waking day.
// Stress drains you faster. Glance at it any time to see how much energy is
// left and when you'll hit "low power".

import type { DailyBriefing } from "./types";

export type BatteryStatus = "charged" | "good" | "low" | "critical";

export interface BatteryState {
  startCharge: number; // morning full charge (0-100), from overnight recovery
  level: number; // current charge right now (0-100)
  status: BatteryStatus;
  isCharging: boolean; // true overnight / before wake
  drainPerHour: number; // approximate %/hr being spent now
  minutesAwake: number;
  hoursLeftLabel: string | null; // friendly "~6h 20m left" of usable energy
  projectedLowClock: string | null; // e.g. "6:40 PM" when it crosses 20%
  floor: number;
  wakeHour: number;
  bedHour: number;
}

export interface BatteryOptions {
  wakeHour?: number;
  bedHour?: number;
  now?: Date;
}

const DEFAULT_WAKE = 7;
const DEFAULT_BED = 23;

function stressMultiplier(briefing: DailyBriefing): number {
  switch (briefing.signals.stressSummary) {
    case "stressful":
      return 1.3;
    case "restored":
      return 0.85;
    default:
      return 1;
  }
}

export function batteryStatus(level: number): BatteryStatus {
  if (level >= 70) return "charged";
  if (level >= 40) return "good";
  if (level >= 20) return "low";
  return "critical";
}

function clockLabel(hourFloat: number): string {
  let h = Math.floor(hourFloat) % 24;
  const m = Math.round((hourFloat - Math.floor(hourFloat)) * 60);
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${m.toString().padStart(2, "0")} ${ampm}`;
}

export function computeBattery(briefing: DailyBriefing, opts: BatteryOptions = {}): BatteryState {
  const wakeHour = opts.wakeHour ?? DEFAULT_WAKE;
  const bedHour = opts.bedHour ?? DEFAULT_BED;
  const now = opts.now ?? new Date();
  const wakingHours = bedHour - wakeHour;

  const start = briefing.capacityScore;
  const floor = Math.max(5, Math.round(start * 0.08));
  const stress = stressMultiplier(briefing);

  const hourFloat = now.getHours() + now.getMinutes() / 60;

  // Overnight: still charging, sitting at the morning level.
  if (hourFloat < wakeHour) {
    return {
      startCharge: start,
      level: start,
      status: batteryStatus(start),
      isCharging: true,
      drainPerHour: 0,
      minutesAwake: 0,
      hoursLeftLabel: null,
      projectedLowClock: null,
      floor,
      wakeHour,
      bedHour,
    };
  }

  const hoursAwake = Math.min(Math.max(hourFloat - wakeHour, 0), wakingHours);
  const span = start - floor;
  const effProgress = Math.min(1, (hoursAwake / wakingHours) * stress);
  const level = Math.round(start - span * effProgress);

  const drainPerHour = Math.round(((span * stress) / wakingHours) * 10) / 10;

  // When does it cross the "low" line (20%)?
  let projectedLowClock: string | null = null;
  let hoursLeftLabel: string | null = null;
  if (span > 0 && start > 20) {
    const pAtLow = (start - 20) / (span * stress); // fraction of waking window
    const hoursAwakeAtLow = pAtLow * wakingHours;
    const clockAtLow = wakeHour + hoursAwakeAtLow;
    if (clockAtLow > hourFloat && clockAtLow <= bedHour + 1) {
      projectedLowClock = clockLabel(clockAtLow);
      const hoursLeft = Math.max(0, hoursAwakeAtLow - hoursAwake);
      const hh = Math.floor(hoursLeft);
      const mm = Math.round((hoursLeft - hh) * 60);
      hoursLeftLabel = hh > 0 ? `~${hh}h ${mm}m of strong energy left` : `~${mm}m of strong energy left`;
    }
  }

  return {
    startCharge: start,
    level: Math.max(0, level),
    status: batteryStatus(level),
    isCharging: false,
    drainPerHour,
    minutesAwake: Math.round(hoursAwake * 60),
    hoursLeftLabel,
    projectedLowClock,
    floor,
    wakeHour,
    bedHour,
  };
}

// Points across the waking window for the day's energy curve (0..100).
export function energyCurve(
  briefing: DailyBriefing,
  opts: BatteryOptions = {},
  steps = 32
): { points: { hour: number; level: number }[]; nowHour: number; wakeHour: number; bedHour: number } {
  const wakeHour = opts.wakeHour ?? DEFAULT_WAKE;
  const bedHour = opts.bedHour ?? DEFAULT_BED;
  const now = opts.now ?? new Date();
  const wakingHours = bedHour - wakeHour;
  const start = briefing.capacityScore;
  const floor = Math.max(5, Math.round(start * 0.08));
  const span = start - floor;
  const stress = stressMultiplier(briefing);

  const points = Array.from({ length: steps + 1 }, (_, i) => {
    const hour = wakeHour + (i / steps) * wakingHours;
    const progress = ((hour - wakeHour) / wakingHours) * stress;
    const level = Math.max(floor, Math.round(start - span * Math.min(1, progress)));
    return { hour, level };
  });

  const nowHour = Math.min(Math.max(now.getHours() + now.getMinutes() / 60, wakeHour), bedHour);
  return { points, nowHour, wakeHour, bedHour };
}

export const BATTERY_META: Record<
  BatteryStatus,
  { label: string; color: string; cue: string }
> = {
  charged: {
    label: "Fully charged",
    color: "var(--color-optimal)",
    cue: "Plenty in the tank — spend it on what matters most.",
  },
  good: {
    label: "Good charge",
    color: "var(--color-optimal)",
    cue: "Solid energy. Keep going, but don't redline it.",
  },
  low: {
    label: "Running low",
    color: "var(--color-fair)",
    cue: "Reserves are dropping — wrap up demanding work and ease off.",
  },
  critical: {
    label: "Low power",
    color: "var(--color-attention)",
    cue: "You're running on fumes. Stop, recover, and protect tonight's sleep.",
  },
};
