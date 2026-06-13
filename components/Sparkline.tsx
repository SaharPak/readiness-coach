interface Props {
  values: (number | null)[];
  color: string;
  height?: number;
}

// Minimal dependency-free trend chart: bars scaled 0-100.
export default function Sparkline({ values, color, height = 44 }: Props) {
  const max = 100;
  const gap = 3;
  return (
    <div className="flex items-end gap-[3px]" style={{ height }} aria-hidden>
      {values.map((v, i) => {
        const h = v == null ? 2 : Math.max(2, (v / max) * height);
        return (
          <div
            key={i}
            className="flex-1 rounded-sm"
            style={{
              height: h,
              minWidth: 4,
              marginLeft: i === 0 ? 0 : gap,
              background: v == null ? "rgba(255,255,255,0.08)" : color,
              opacity: v == null ? 1 : 0.35 + 0.65 * (i / Math.max(1, values.length - 1)),
            }}
          />
        );
      })}
    </div>
  );
}
