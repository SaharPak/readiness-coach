"use client";

import { useCallback, useEffect, useState } from "react";
import type { BriefingResponse, DailyBriefing } from "@/lib/types";
import { MODE_META, CATEGORY_META, scoreColor, scoreBand, BAND_META, hasCrown } from "@/lib/ui";
import { computeBattery, energyCurve, BATTERY_META } from "@/lib/battery";
import Sparkline from "@/components/Sparkline";
import ConnectDialog from "@/components/ConnectDialog";
import DecisionCheck from "@/components/DecisionCheck";
import Crown from "@/components/Crown";
import BatteryGauge from "@/components/BatteryGauge";
import EnergyCurve from "@/components/EnergyCurve";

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
      // Try real data first — uses the browser token if set, otherwise the
      // server's OURA_TOKEN env. Only fall back to demo when no token exists.
      const res = await fetch("/api/briefing", {
        headers: tok ? { "x-oura-token": tok } : {},
        cache: "no-store",
      });
      if (res.ok) {
        setData((await res.json()) as BriefingResponse);
        return;
      }
      if (res.status === 401) {
        const demo = await fetch("/api/briefing?demo=1", { cache: "no-store" });
        setData((await demo.json()) as BriefingResponse);
        return;
      }
      const json = await res.json();
      throw new Error(json.error || `Request failed (${res.status})`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // One-time mount hydration: seed the token from localStorage (an external
    // store that isn't available during SSR) and kick off the initial load.
    // This is the intended use of setState-on-mount; the cascading-render
    // lint rule does not apply to a single initialization read.
    const saved = typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) ?? "" : "";
    // eslint-disable-next-line react-hooks/set-state-in-effect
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

      <footer className="mt-16 border-t border-white/[0.06] pt-6 text-center text-xs leading-relaxed text-stone">
        <p className="mx-auto max-w-xl">
          This is a personal wellbeing and productivity tool. It is not medical
          advice, diagnosis, or treatment. Always consult a healthcare
          professional for health concerns.
        </p>
        <p className="mt-2 text-stone/70">
          Rule-based guidance. Your Oura token stays in your browser and is sent
          only to Oura. Listen to your body.
        </p>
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
        {demo ? (
          <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-stone">
            Demo data
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-skin/90">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--color-optimal)" }} />
            Live · Ōura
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

function BatteryHero({
  briefing,
  mode,
  now,
}: {
  briefing: DailyBriefing;
  mode: (typeof MODE_META)[keyof typeof MODE_META];
  now: Date;
}) {
  const battery = computeBattery(briefing, { now });
  const meta = BATTERY_META[battery.status];

  // Split "Recovery Day — protect your energy" into lead + italic emotional turn.
  const [lead, ...rest] = briefing.headline.split(" — ");
  const turn = rest.join(" — ");

  return (
    <section
      className="relative overflow-hidden rounded-[28px] border border-white/[0.08] p-7 sm:p-9"
      style={{
        background: `radial-gradient(130% 130% at 92% -10%, ${mode.glow}, transparent 55%), rgba(255,255,255,0.02)`,
      }}
    >
      <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
        {/* Battery cluster */}
        <div className="shrink-0">
          <div className="flex items-end gap-5">
            <BatteryGauge
              level={battery.level}
              color={meta.color}
              isCharging={battery.isCharging}
              critical={battery.status === "critical"}
              width={172}
            />
            <div className="pb-1">
              <div className="flex items-baseline">
                <span className="font-display text-6xl leading-none tabular-nums" style={{ color: meta.color }}>
                  {battery.level}
                </span>
                <span className="font-display text-2xl" style={{ color: meta.color }}>
                  %
                </span>
              </div>
              <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.18em] text-stone">
                Body battery
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <span
              className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium"
              style={{ background: mode.chipBg, color: meta.color }}
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: meta.color }} />
              {meta.label}
            </span>
            <span className="text-xs text-stone">
              {battery.isCharging ? "charging overnight" : `charged to ${battery.startCharge}% overnight`}
            </span>
          </div>

          <p className="mt-3 max-w-sm text-[14px] leading-relaxed" style={{ color: meta.color }}>
            {meta.cue}
          </p>

          {!battery.isCharging && (battery.hoursLeftLabel || battery.projectedLowClock) && (
            <p className="mt-2 text-xs text-stone">
              {battery.hoursLeftLabel}
              {battery.projectedLowClock && (
                <>
                  {battery.hoursLeftLabel ? " · " : ""}low power around{" "}
                  <span className="text-skin/80">{battery.projectedLowClock}</span>
                </>
              )}
              {battery.drainPerHour > 0 && <> · draining ~{battery.drainPerHour}%/hr</>}
            </p>
          )}
        </div>

        {/* Narrative */}
        <div className="max-w-md lg:text-right">
          <h1 className="font-display text-[30px] leading-[1.12] text-skin sm:text-[38px]">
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
          <div className="mt-5 rounded-2xl border border-white/[0.08] bg-black/20 p-4 lg:text-left">
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-stone">
              Your one thing today
            </p>
            <p className="mt-1.5 text-[14px] leading-relaxed text-skin">{briefing.oneThing}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function EnergyDay({ briefing, now }: { briefing: DailyBriefing; now: Date }) {
  const curve = energyCurve(briefing, { now });
  const battery = computeBattery(briefing, { now });
  const meta = BATTERY_META[battery.status];

  return (
    <section className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6">
      <div className="flex items-center justify-between">
        <h3 className="text-[10px] font-medium uppercase tracking-[0.18em] text-stone">
          Energy through the day
        </h3>
        <span className="text-xs text-stone">
          now <span style={{ color: meta.color }}>{battery.level}%</span>
        </span>
      </div>
      <div className="mt-3">
        <EnergyCurve
          points={curve.points}
          nowHour={curve.nowHour}
          wakeHour={curve.wakeHour}
          bedHour={curve.bedHour}
          color={meta.color}
        />
      </div>
    </section>
  );
}

function Dashboard({ data }: { data: BriefingResponse }) {
  const { briefing, history } = data;
  const mode = MODE_META[briefing.mode];
  const debt = briefing.sleepDebt;

  // Tick every minute so the battery reflects "right now" whenever you glance.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);

  const dateLabel = now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  const timeLabel = now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

  return (
    <div className="mt-8 space-y-4">
      {data.demo && <DemoNotice />}

      <p className="text-sm text-stone">
        {dateLabel} · <span className="text-skin/80">{timeLabel}</span>
      </p>

      <BatteryHero briefing={briefing} mode={mode} now={now} />

      <EnergyDay briefing={briefing} now={now} />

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

function DemoNotice() {
  return (
    <div
      className="flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm leading-relaxed"
      style={{ borderColor: "rgba(143,188,234,0.22)", background: "rgba(143,188,234,0.06)" }}
    >
      <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: "var(--color-good)" }} />
      <p className="text-skin/80">
        <span className="text-skin">You&apos;re viewing sample data.</span> These numbers are
        synthetic, not from a real Oura ring. Connect your Oura token to see your
        own readiness.
      </p>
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
