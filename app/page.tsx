"use client";

import { useCallback, useEffect, useState } from "react";
import type { BriefingResponse } from "@/lib/types";
import { MODE_META, CATEGORY_META, scoreColor, scoreBand, BAND_META, hasCrown } from "@/lib/ui";
import CapacityRing from "@/components/CapacityRing";
import Sparkline from "@/components/Sparkline";
import ConnectDialog from "@/components/ConnectDialog";
import DecisionCheck from "@/components/DecisionCheck";
import Crown from "@/components/Crown";

const TOKEN_KEY = "oura_token";

export default function Home() {
  const [data, setData] = useState<BriefingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState<string>("");
  const [dialogOpen, setDialogOpen] = useState(false);

  const load = useCallback(async (tok: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(tok ? "/api/briefing" : "/api/briefing?demo=1", {
        headers: tok ? { "x-oura-token": tok } : {},
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || `Request failed (${res.status})`);
      setData(json as BriefingResponse);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) ?? "" : "";
    setToken(saved);
    load(saved);
  }, [load]);

  const handleSave = (tok: string) => {
    localStorage.setItem(TOKEN_KEY, tok);
    setToken(tok);
    setDialogOpen(false);
    load(tok);
  };

  const handleDisconnect = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken("");
    load("");
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-10 sm:px-8">
      <Header
        connected={!!token}
        demo={data?.demo ?? false}
        onConnect={() => setDialogOpen(true)}
        onDisconnect={handleDisconnect}
        onRefresh={() => load(token)}
      />

      {loading && <SkeletonState />}
      {!loading && error && <ErrorState message={error} onConnect={() => setDialogOpen(true)} />}
      {!loading && !error && data && <Dashboard data={data} />}

      <ConnectDialog
        open={dialogOpen}
        initialToken={token}
        onClose={() => setDialogOpen(false)}
        onSave={handleSave}
      />

      <footer className="mt-16 border-t border-white/[0.06] pt-6 text-center text-xs text-stone">
        Rule-based guidance, not medical advice. Listen to your body.
      </footer>
    </main>
  );
}

function Wordmark() {
  return (
    <div className="flex flex-col">
      {/* macron — Oura's signature graphical device */}
      <span className="mb-1 h-px w-7 bg-skin/70" />
      <span className="text-[15px] font-medium uppercase tracking-[0.32em] text-skin">
        Readiness
      </span>
      <span className="mt-1 text-[11px] tracking-[0.04em] text-stone">
        powered by Ōura
      </span>
    </div>
  );
}

function Header({
  connected,
  demo,
  onConnect,
  onDisconnect,
  onRefresh,
}: {
  connected: boolean;
  demo: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
  onRefresh: () => void;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <Wordmark />
      <div className="flex items-center gap-2">
        {demo && (
          <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-stone">
            Demo data
          </span>
        )}
        <button
          onClick={onRefresh}
          className="rounded-full border border-white/12 px-4 py-1.5 text-sm text-skin/90 transition hover:bg-white/[0.06]"
        >
          Refresh
        </button>
        {connected ? (
          <button
            onClick={onDisconnect}
            className="rounded-full border border-white/12 px-4 py-1.5 text-sm text-skin/90 transition hover:bg-white/[0.06]"
          >
            Disconnect
          </button>
        ) : (
          <button
            onClick={onConnect}
            className="rounded-full bg-skin px-4 py-1.5 text-sm font-medium text-[#15161a] transition hover:bg-white"
          >
            Connect Oura
          </button>
        )}
      </div>
    </header>
  );
}

function Dashboard({ data }: { data: BriefingResponse }) {
  const { briefing, history } = data;
  const mode = MODE_META[briefing.mode];
  const debt = briefing.sleepDebt;

  const today = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  // Split "Recovery Day — protect your energy" into lead + italic emotional turn.
  const [lead, ...rest] = briefing.headline.split(" — ");
  const turn = rest.join(" — ");

  return (
    <div className="mt-8 space-y-4">
      <p className="text-sm text-stone">{today}</p>

      {/* Hero */}
      <section
        className="relative overflow-hidden rounded-[28px] border border-white/[0.08] p-7 sm:p-9"
        style={{
          background: `radial-gradient(120% 120% at 90% 0%, ${mode.glow}, transparent 55%), rgba(255,255,255,0.02)`,
        }}
      >
        <div className="flex flex-col items-start gap-7 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <span
              className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium uppercase tracking-[0.14em]"
              style={{ background: mode.chipBg, color: mode.color }}
            >
              {mode.label} Day
            </span>

            <h1 className="font-display mt-4 text-[34px] leading-[1.1] text-skin sm:text-[42px]">
              {lead}
              {turn && (
                <>
                  {" — "}
                  <span className="italic" style={{ color: mode.color }}>
                    {turn}
                  </span>
                </>
              )}
            </h1>

            <p className="mt-4 text-[15px] leading-relaxed text-stone">{briefing.summary}</p>

            <div className="mt-6 rounded-2xl border border-white/[0.08] bg-black/20 p-4">
              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-stone">
                Your one thing today
              </p>
              <p className="mt-1.5 text-[15px] leading-relaxed text-skin">{briefing.oneThing}</p>
            </div>
          </div>

          <div className="shrink-0">
            <CapacityRing
              score={briefing.capacityScore}
              color={mode.color}
              crown={hasCrown(briefing.capacityScore)}
            />
          </div>
        </div>
      </section>

      {/* Signals */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <ScoreStat label="Sleep" score={briefing.signals.sleepScore} />
        <ScoreStat label="Readiness" score={briefing.signals.readinessScore} />
        <TextStat label="Stress" value={cap(briefing.signals.stressSummary)} />
        <TextStat label="Resilience" value={cap(briefing.signals.resilienceLevel)} />
        <TextStat
          label="Sleep debt"
          value={debt.nights ? `${debt.totalDeficitHours}h` : "—"}
          sub={debt.averageHours ? `avg ${debt.averageHours}h / night` : undefined}
          color={
            debt.level === "high"
              ? "var(--color-attention)"
              : debt.level === "moderate"
                ? "var(--color-fair)"
                : "var(--color-optimal)"
          }
        />
      </section>

      {/* Do / Avoid */}
      <section className="grid gap-4 md:grid-cols-2">
        <GuidanceCard title="Do today" tone="good" items={briefing.doToday} />
        <GuidanceCard title="Avoid today" tone="bad" items={briefing.avoidToday} />
      </section>

      <DecisionCheck briefing={briefing} />

      {/* Trends */}
      <section className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6">
        <h3 className="text-[10px] font-medium uppercase tracking-[0.18em] text-stone">
          Last {history.length} days
        </h3>
        <div className="mt-5 grid gap-6 sm:grid-cols-3">
          <Trend label="Sleep score" color="var(--color-good)" values={history.map((h) => h.sleepScore)} />
          <Trend label="Readiness" color="var(--color-optimal)" values={history.map((h) => h.readinessScore)} />
          <Trend
            label="Sleep hours"
            color="var(--color-skin)"
            values={history.map((h) =>
              h.totalSleepSeconds != null ? Math.round((h.totalSleepSeconds / 3600) * 10) : null
            )}
            footnote={`target ${debt.nightlyTargetHours}h`}
          />
        </div>
      </section>
    </div>
  );
}

function Trend({
  label,
  color,
  values,
  footnote,
}: {
  label: string;
  color: string;
  values: (number | null)[];
  footnote?: string;
}) {
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs text-stone">{label}</span>
        {footnote && <span className="text-[10px] text-stone/70">{footnote}</span>}
      </div>
      <Sparkline values={values} color={color} />
    </div>
  );
}

function ScoreStat({ label, score }: { label: string; score: number | null }) {
  const band = scoreBand(score);
  const color = scoreColor(score);
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-stone">{label}</p>
        {hasCrown(score) && <Crown size={13} color={color} />}
      </div>
      <p className="font-display mt-1 text-3xl leading-none tabular-nums" style={{ color }}>
        {score ?? "—"}
      </p>
      <p className="mt-1.5 text-[11px]" style={{ color }}>
        {score == null ? "no data" : BAND_META[band].label}
      </p>
    </div>
  );
}

function TextStat({
  label,
  value,
  sub,
  color = "var(--color-skin)",
}: {
  label: string;
  value: string;
  sub?: string;
  color?: string;
}) {
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
      <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-stone">{label}</p>
      <p className="mt-1 text-xl font-medium tabular-nums" style={{ color }}>
        {value}
      </p>
      {sub && <p className="mt-0.5 text-[11px] text-stone">{sub}</p>}
    </div>
  );
}

function GuidanceCard({
  title,
  tone,
  items,
}: {
  title: string;
  tone: "good" | "bad";
  items: { category: string; text: string }[];
}) {
  const color = tone === "good" ? "var(--color-optimal)" : "var(--color-attention)";
  return (
    <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6">
      <h3 className="text-[10px] font-medium uppercase tracking-[0.18em]" style={{ color }}>
        {title}
      </h3>
      <ul className="mt-4 space-y-3">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-3">
            <span
              className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ background: color }}
            />
            <span className="text-[14px] leading-relaxed text-skin/90">
              <span className="mr-1.5 opacity-70">
                {CATEGORY_META[item.category as keyof typeof CATEGORY_META]?.icon}
              </span>
              {item.text}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ErrorState({ message, onConnect }: { message: string; onConnect: () => void }) {
  return (
    <div className="mt-10 rounded-3xl border p-7 text-center" style={{ borderColor: "rgba(224,144,107,0.25)", background: "rgba(224,144,107,0.05)" }}>
      <p className="text-sm" style={{ color: "var(--color-attention)" }}>{message}</p>
      <button
        onClick={onConnect}
        className="mt-5 rounded-full bg-skin px-5 py-2 text-sm font-medium text-[#15161a] transition hover:bg-white"
      >
        Connect your Oura token
      </button>
    </div>
  );
}

function SkeletonState() {
  return (
    <div className="mt-8 space-y-4">
      <div className="h-64 animate-pulse rounded-[28px] border border-white/[0.06] bg-white/[0.02]" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.02]" />
        ))}
      </div>
    </div>
  );
}

function cap(s: string | null): string {
  if (!s) return "—";
  return s.charAt(0).toUpperCase() + s.slice(1);
}
