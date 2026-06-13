"use client";

import { useState } from "react";
import type { ActivityCategory, DailyBriefing } from "@/lib/types";
import { checkActivity } from "@/lib/rules";
import { CATEGORY_META } from "@/lib/ui";

const VERDICT_META = {
  go: { label: "Go for it", color: "var(--color-optimal)", bg: "rgba(111,211,182,0.14)" },
  caution: { label: "Proceed with care", color: "var(--color-fair)", bg: "rgba(233,196,106,0.14)" },
  wait: { label: "Better to wait", color: "var(--color-attention)", bg: "rgba(224,144,107,0.14)" },
} as const;

const ORDER: ActivityCategory[] = ["decisions", "creative", "cognitive", "physical", "social", "admin"];

export default function DecisionCheck({ briefing }: { briefing: DailyBriefing }) {
  const [selected, setSelected] = useState<ActivityCategory | null>(null);
  const result = selected ? checkActivity(selected, briefing) : null;

  return (
    <section className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6">
      <h3 className="text-[10px] font-medium uppercase tracking-[0.18em] text-stone">
        Should I do this today?
      </h3>
      <p className="mt-1.5 text-sm text-stone">Tap what you&apos;re considering for a read on it.</p>

      <div className="mt-4 flex flex-wrap gap-2">
        {ORDER.map((cat) => {
          const active = selected === cat;
          return (
            <button
              key={cat}
              onClick={() => setSelected(active ? null : cat)}
              className={`rounded-full border px-3.5 py-1.5 text-sm transition ${
                active
                  ? "border-white/25 bg-white/[0.08] text-skin"
                  : "border-white/10 text-stone hover:bg-white/[0.04]"
              }`}
            >
              <span className="mr-1.5">{CATEGORY_META[cat].icon}</span>
              {CATEGORY_META[cat].label}
            </button>
          );
        })}
      </div>

      {result && selected && (
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-white/[0.08] bg-black/20 p-4">
          <span
            className="mt-0.5 inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium"
            style={{ background: VERDICT_META[result.verdict].bg, color: VERDICT_META[result.verdict].color }}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: VERDICT_META[result.verdict].color }}
            />
            {VERDICT_META[result.verdict].label}
          </span>
          <p className="text-sm leading-relaxed text-skin/90">{result.reason}</p>
        </div>
      )}
    </section>
  );
}
