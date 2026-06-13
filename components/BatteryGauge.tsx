interface Props {
  level: number; // 0-100
  color: string;
  isCharging?: boolean;
  critical?: boolean;
  width?: number; // width of the battery body in px
}

// An iPhone-style horizontal battery. The fill width tracks the charge level,
// the color tracks the status, a bolt shows while "charging" overnight, and it
// gently pulses at critical (low-power) levels.
export default function BatteryGauge({
  level,
  color,
  isCharging = false,
  critical = false,
  width = 150,
}: Props) {
  const vbW = 248;
  const vbH = 116;
  const bodyX = 6;
  const bodyY = 8;
  const bodyW = 210;
  const bodyH = 100;
  const pad = 12;
  const innerMaxW = bodyW - pad * 2;
  const fillW = Math.max(6, (Math.max(0, Math.min(100, level)) / 100) * innerMaxW);
  const height = (width / vbW) * vbH;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${vbW} ${vbH}`}
      role="img"
      aria-label={`Body battery ${level} percent`}
      className={critical ? "battery-pulse" : undefined}
    >
      {/* outline */}
      <rect
        x={bodyX}
        y={bodyY}
        width={bodyW}
        height={bodyH}
        rx={26}
        ry={26}
        fill="rgba(255,255,255,0.03)"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth={5}
      />
      {/* terminal nub */}
      <rect x={bodyX + bodyW + 4} y={vbH / 2 - 19} width={14} height={38} rx={7} fill="rgba(255,255,255,0.28)" />
      {/* fill */}
      <rect
        x={bodyX + pad}
        y={bodyY + pad}
        width={fillW}
        height={bodyH - pad * 2}
        rx={15}
        ry={15}
        fill={color}
        style={{ transition: "width 900ms cubic-bezier(0.22,1,0.36,1), fill 400ms ease" }}
      />
      {/* charging bolt */}
      {isCharging && (
        <path
          d={`M ${bodyX + bodyW / 2 + 10} ${bodyY + 24} L ${bodyX + bodyW / 2 - 14} ${vbH / 2 + 6} L ${
            bodyX + bodyW / 2 + 2
          } ${vbH / 2 + 6} L ${bodyX + bodyW / 2 - 8} ${bodyY + bodyH - 22} L ${bodyX + bodyW / 2 + 18} ${
            vbH / 2 - 4
          } L ${bodyX + bodyW / 2 + 4} ${vbH / 2 - 4} Z`}
          fill="#0f1014"
          stroke="rgba(255,255,255,0.5)"
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
