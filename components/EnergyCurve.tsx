interface Point {
  hour: number;
  level: number;
}

interface Props {
  points: Point[];
  nowHour: number;
  wakeHour: number;
  bedHour: number;
  color: string;
}

// The day's energy curve: charge declining from wake to bedtime, with a marker
// showing where you are *right now*. Past is solid + filled, the rest is dashed.
export default function EnergyCurve({ points, nowHour, wakeHour, bedHour, color }: Props) {
  const W = 720;
  const H = 150;
  const padX = 10;
  const padTop = 14;
  const padBottom = 24;

  const xOf = (hour: number) => padX + ((hour - wakeHour) / (bedHour - wakeHour)) * (W - padX * 2);
  const yOf = (level: number) => padTop + (1 - level / 100) * (H - padTop - padBottom);

  const line = points.map((p, i) => `${i === 0 ? "M" : "L"} ${xOf(p.hour).toFixed(1)} ${yOf(p.level).toFixed(1)}`).join(" ");

  const nowX = xOf(nowHour);
  // Level at "now" by linear interpolation.
  const nowLevel = (() => {
    for (let i = 1; i < points.length; i++) {
      if (points[i].hour >= nowHour) {
        const a = points[i - 1];
        const b = points[i];
        const t = (nowHour - a.hour) / (b.hour - a.hour || 1);
        return a.level + (b.level - a.level) * t;
      }
    }
    return points[points.length - 1].level;
  })();
  const nowY = yOf(nowLevel);

  // Build the "elapsed" (solid) portion clipped up to now.
  const pastPts = points.filter((p) => p.hour <= nowHour).concat([{ hour: nowHour, level: nowLevel }]);
  const pastLine = pastPts
    .map((p, i) => `${i === 0 ? "M" : "L"} ${xOf(p.hour).toFixed(1)} ${yOf(p.level).toFixed(1)}`)
    .join(" ");
  const area = `${pastLine} L ${nowX.toFixed(1)} ${(H - padBottom).toFixed(1)} L ${xOf(wakeHour).toFixed(1)} ${(
    H - padBottom
  ).toFixed(1)} Z`;

  const tick = (h: number) => {
    let hh = h % 24;
    const ap = hh >= 12 ? "p" : "a";
    hh = hh % 12 || 12;
    return `${hh}${ap}`;
  };
  const midHour = Math.round((wakeHour + bedHour) / 2);

  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Energy through the day" className="overflow-visible">
      <defs>
        <linearGradient id="energy-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {/* low-power threshold line at 20% */}
      <line x1={padX} y1={yOf(20)} x2={W - padX} y2={yOf(20)} stroke="rgba(224,144,107,0.35)" strokeDasharray="2 5" strokeWidth={1.5} />
      <text x={W - padX} y={yOf(20) - 5} textAnchor="end" className="fill-[var(--color-attention)]" fontSize="10">
        low power
      </text>

      {/* filled elapsed area */}
      <path d={area} fill="url(#energy-fill)" />

      {/* full projected line (dashed) */}
      <path d={line} fill="none" stroke={color} strokeOpacity={0.4} strokeWidth={2} strokeDasharray="3 5" />
      {/* elapsed line (solid) */}
      <path d={pastLine} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" />

      {/* now marker */}
      <line x1={nowX} y1={padTop - 6} x2={nowX} y2={H - padBottom} stroke="rgba(255,255,255,0.18)" strokeWidth={1} />
      <circle cx={nowX} cy={nowY} r={6} fill={color} stroke="#0f1014" strokeWidth={3} />

      {/* axis labels */}
      <text x={xOf(wakeHour)} y={H - 6} textAnchor="start" className="fill-[var(--color-stone)]" fontSize="10">
        {tick(wakeHour)} wake
      </text>
      <text x={xOf(midHour)} y={H - 6} textAnchor="middle" className="fill-[var(--color-stone)]" fontSize="10">
        {tick(midHour)}
      </text>
      <text x={xOf(bedHour)} y={H - 6} textAnchor="end" className="fill-[var(--color-stone)]" fontSize="10">
        {tick(bedHour)} bed
      </text>
    </svg>
  );
}
