"use client";

import { useCallback, useEffect, useState } from "react";
import type { BriefingResponse } from "@/lib/types";
import { MODE_META, CATEGORY_META, scoreColor } from "@/lib/ui";
import CapacityRing from "@/components/CapacityRing";
import Sparkline from "@/components/Sparkline";
import ConnectDialog from "@/components/ConnectDialog";
import DecisionCheck from "@/components/DecisionCheck";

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
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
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

      <footer className="mt-12 text-center text-xs text-slate-600">
        Rule-based guidance, not medical advice. Listen to your body.
      </footer>
    </main>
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
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          Readiness Coach
        </h1>
        <p className="text-sm text-slate-400">
          {new Date().toLocaleDateString(undefined, {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </p>
      </div>
      <div className="flex items-center gap-2">
        {demo && (
          <span className="rounded-full bg-purple-500/15 px-2.5 py-1 text-xs text-purple-300 ring-1 ring-purple-500/30">
            Demo data
          </span>
        )}
        <button
          onClick={onRefresh}
          className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-sm text-slate-300 hover:bg-white/10"
        >
          Refresh
        </button>
        {connected ? (
          <button
            onClick={onDisconnect}
            className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-sm text-slate-300 hover:bg-white/10"
          >
            Disconnect
          </button>
        ) : (
          <button
            onClick={onConnect}
            className="rounded-lg bg-sky-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-sky-400"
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

  return (
    <div className="mt-6 space-y-5">
      {/* Hero */}
      <section
        className={`relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br ${mode.glow} to-transparent p-6 sm:p-8`}
      >
        <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium ${mode.chip}`}>
              <span>{mode.emoji}</span>
              {mode.label}
            </span>
            <h2 className={`mt-3 text-2xl font-semibold ${mode.accent}`}>{briefing.headline}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{briefing.summary}</p>
            <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-3">
              <p className="text-xs uppercase tracking-wide text-slate-400">Your one thing today</p>
              <p className="mt-1 text-sm font-medium text-slate-100">{briefing.oneThing}</p>
            </div>
          </div>
          <CapacityRing score={briefing.capacityScore} color={mode.ring} />
        </div>
      </section>

      {/* Signals */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <Stat label="Sleep" value={fmt(briefing.signals.sleepScore)} color={scoreColor(briefing.signals.sleepScore)} />
        <Stat
          label="Readiness"
          value={fmt(briefing.signals.readinessScore)}
          color={scoreColor(briefing.signals.readinessScore)}
        />
        <Stat label="Stress" value={cap(briefing.signals.stressSummary)} color="text-slate-200" />
        <Stat label="Resilience" value={cap(briefing.signals.resilienceLevel)} color="text-slate-200" />
        <Stat
          label="Sleep debt"
          value={debt.nights ? `${debt.totalDeficitHours}h` : "—"}
          sub={debt.averageHours ? `avg ${debt.averageHours}h/night` : undefined}
          color={
            debt.level === "high"
              ? "text-rose-300"
              : debt.level === "moderate"
                ? "text-amber-300"
                : "text-emerald-300"
          }
        />
      </section>

      {/* Do / Avoid */}
      <section className="grid gap-4 md:grid-cols-2">
        <GuidanceCard
          title="Do today"
          tone="good"
          items={briefing.doToday}
        />
        <GuidanceCard
          title="Avoid today"
          tone="bad"
          items={briefing.avoidToday}
        />
      </section>

      <DecisionCheck briefing={briefing} />

      {/* Trends */}
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <h3 className="text-sm font-semibold text-slate-200">Last {history.length} days</h3>
        <div className="mt-4 grid gap-5 sm:grid-cols-3">
          <Trend label="Sleep score" color="#38bdf8" values={history.map((h) => h.sleepScore)} />
          <Trend label="Readiness" color="#34d399" values={history.map((h) => h.readinessScore)} />
          <Trend
            label="Sleep hours"
            color="#a78bfa"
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
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs text-slate-400">{label}</span>
        {footnote && <span className="text-[10px] text-slate-500">{footnote}</span>}
      </div>
      <Sparkline values={values} color={color} />
    </div>
  );
}

function Stat({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: string;
  sub?: string;
  color: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <p className="text-xs uppercase tracking-wide text-slate-400">{label}</p>
      <p className={`mt-1 text-2xl font-semibold tabular-nums ${color}`}>{value}</p>
      {sub && <p className="mt-0.5 text-[11px] text-slate-500">{sub}</p>}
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
  const accent = tone === "good" ? "text-emerald-300" : "text-rose-300";
  const dot = tone === "good" ? "bg-emerald-400" : "bg-rose-400";
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <h3 className={`text-sm font-semibold ${accent}`}>{title}</h3>
      <ul className="mt-3 space-y-2.5">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-3">
            <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />
            <span className="text-sm leading-relaxed text-slate-200">
              <span className="mr-1.5 text-slate-400">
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
    <div className="mt-8 rounded-2xl border border-rose-500/20 bg-rose-500/5 p-6 text-center">
      <p className="text-sm text-rose-200">{message}</p>
      <button
        onClick={onConnect}
        className="mt-4 rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-white hover:bg-sky-400"
      >
        Connect your Oura token
      </button>
    </div>
  );
}

function SkeletonState() {
  return (
    <div className="mt-6 space-y-5">
      <div className="h-56 animate-pulse rounded-3xl border border-white/10 bg-white/[0.03]" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl border border-white/10 bg-white/[0.03]" />
        ))}
      </div>
    </div>
  );
}

function fmt(n: number | null): string {
  return n == null ? "—" : String(n);
}
function cap(s: string | null): string {
  if (!s) return "—";
  return s.charAt(0).toUpperCase() + s.slice(1);
}
