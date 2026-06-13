// Display metadata shared across UI components (no JSX here).

import type { ActivityCategory, DayMode } from "./types";

export const MODE_META: Record<
  DayMode,
  { label: string; emoji: string; accent: string; ring: string; chip: string; glow: string }
> = {
  recovery: {
    label: "Recovery Day",
    emoji: "🌙",
    accent: "text-amber-300",
    ring: "#f59e0b",
    chip: "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30",
    glow: "from-amber-500/20",
  },
  steady: {
    label: "Steady Day",
    emoji: "⚖️",
    accent: "text-sky-300",
    ring: "#38bdf8",
    chip: "bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30",
    glow: "from-sky-500/20",
  },
  push: {
    label: "Push Day",
    emoji: "🚀",
    accent: "text-emerald-300",
    ring: "#34d399",
    chip: "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30",
    glow: "from-emerald-500/20",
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

export function scoreColor(score: number | null): string {
  if (score == null) return "text-slate-500";
  if (score >= 75) return "text-emerald-300";
  if (score >= 55) return "text-sky-300";
  return "text-amber-300";
}
