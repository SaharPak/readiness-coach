// Display metadata shared across UI components (no JSX here).
// Mirrors Oura's semantic score system and brand palette.

import type { ActivityCategory, DayMode } from "./types";

// ---- Oura semantic score bands -------------------------------------------
// 85-100 Optimal · 70-84 Good · 60-69 Fair · 0-59 Pay Attention

export type ScoreBand = "optimal" | "good" | "fair" | "attention";

export const BAND_META: Record<ScoreBand, { label: string; color: string }> = {
  optimal: { label: "Optimal", color: "var(--color-optimal)" },
  good: { label: "Good", color: "var(--color-good)" },
  fair: { label: "Fair", color: "var(--color-fair)" },
  attention: { label: "Pay attention", color: "var(--color-attention)" },
};

export function scoreBand(score: number | null): ScoreBand {
  if (score == null) return "attention";
  if (score >= 85) return "optimal";
  if (score >= 70) return "good";
  if (score >= 60) return "fair";
  return "attention";
}

export function scoreColor(score: number | null): string {
  if (score == null) return "var(--color-stone)";
  return BAND_META[scoreBand(score)].color;
}

// Crown shows at 85+, exactly like the Oura app.
export function hasCrown(score: number | null): boolean {
  return score != null && score >= 85;
}

// ---- Day mode (our product layer on top of Oura signals) -----------------

export const MODE_META: Record<
  DayMode,
  { label: string; color: string; chipBg: string; glow: string }
> = {
  recovery: {
    label: "Recovery",
    color: "var(--color-attention)",
    chipBg: "rgba(224, 144, 107, 0.14)",
    glow: "rgba(224, 144, 107, 0.16)",
  },
  steady: {
    label: "Steady",
    color: "var(--color-good)",
    chipBg: "rgba(143, 188, 234, 0.14)",
    glow: "rgba(143, 188, 234, 0.16)",
  },
  push: {
    label: "Push",
    color: "var(--color-optimal)",
    chipBg: "rgba(111, 211, 182, 0.14)",
    glow: "rgba(111, 211, 182, 0.16)",
  },
};

export const CATEGORY_META: Record<ActivityCategory, { label: string; icon: string }> = {
  cognitive: { label: "Deep focus", icon: "🧠" },
  creative: { label: "Creative", icon: "🎨" },
  decisions: { label: "Decisions", icon: "🎯" },
  physical: { label: "Training", icon: "💪" },
  social: { label: "Social", icon: "💬" },
  admin: { label: "Routine", icon: "🗂️" },
};
