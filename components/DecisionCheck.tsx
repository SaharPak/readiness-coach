"use client";

import { useState } from "react";
import type { ActivityCategory, DailyBriefing } from "@/lib/types";
import { checkActivity } from "@/lib/rules";
import { CATEGORY_META } from "@/lib/ui";

const VERDICT_META = {
  go: { label: "Go for it", cls: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30", dot: "bg-emerald-400" },
  caution: { label: "Proceed with care", cls: "bg-amber-500/15 text-amber-300 ring-amber-500/30", dot: "bg-amber-400" },
  wait: { label: "Better to wait", cls: "bg-rose-500/15 text-rose-300 ring-rose-500/30", dot: "bg-rose-400" },
} as const;

const ORDER: ActivityCategory[] = ["decisions", "creative", "cognitive", "physical", "social", "admin"];

export default function DecisionCheck({ briefing }: { briefing: DailyBriefing }) {
  const [selected, setSelected] = useState<ActivityCategory | null>(null);
  const result = selected ? checkActivity(selected, briefing) : null;

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <h3 className="text-sm font-semibold text-slate-200">Should I do this today?</h3>
      <p className="mt-1 text-xs text-slate-400">Tap what you&apos;re considering and get a read on it.</p>

      <div className="mt-4 flex flex-wrap gap-2">
        {ORDER.map((cat) => {
          const active = selected === cat;
          return (
            <button
              key={cat}
              onClick={() => setSelected(active ? null : cat)}
              className={`rounded-full px-3 py-1.5 text-sm ring-1 transition ${
                active
                  ? "bg-white/10 text-white ring-white/25"
                  : "bg-white/[0.02] text-slate-300 ring-white/10 hover:bg-white/5"
              }`}
            >
              <span className="mr-1">{CATEGORY_META[cat].icon}</span>
              {CATEGORY_META[cat].label}
            </button>
          );
        })}
      </div>

      {result && selected && (
        <div className="mt-4 flex items-start gap-3 rounded-xl border border-white/10 bg-slate-950/40 p-4">
          <span
            className={`mt-0.5 inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${VERDICT_META[result.verdict].cls}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${VERDICT_META[result.verdict].dot}`} />
            {VERDICT_META[result.verdict].label}
          </span>
          <p className="text-sm text-slate-300">{result.reason}</p>
        </div>
      )}
    </section>
  );
}
