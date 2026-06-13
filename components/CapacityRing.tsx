import Crown from "./Crown";

interface Props {
  score: number;
  color: string;
  label?: string;
  size?: number;
  crown?: boolean;
}

export default function CapacityRing({
  score,
  color,
  label = "Capacity",
  size = 150,
  crown = false,
}: Props) {
  const stroke = 9;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference * (1 - clamped / 100);
  const gid = `ring-grad-${Math.round(score)}`;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={gid} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={color} stopOpacity="0.55" />
            <stop offset="100%" stopColor={color} stopOpacity="1" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.07)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gid})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 900ms cubic-bezier(0.22,1,0.36,1)" }}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        {crown && (
          <span className="mb-0.5">
            <Crown size={18} color={color} />
          </span>
        )}
        <span className="font-display text-5xl leading-none tabular-nums" style={{ color }}>
          {score}
        </span>
        <span className="mt-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-stone">
          {label}
        </span>
      </div>
    </div>
  );
}
