interface Props {
  values: (number | null)[];
  color: string;
  height?: number;
}

// Minimal dependency-free trend chart: bars scaled 0-100.
export default function Sparkline({ values, color, height = 48 }: Props) {
  const max = 100;
  return (
    <div className="flex w-full items-end gap-[3px]" style={{ height }} aria-hidden>
      {values.map((v, i) => {
        const h = v == null ? 3 : Math.max(3, (v / max) * height);
        return (
          <div
            key={i}
            className="flex-1 rounded-[2px]"
            style={{
              height: h,
              background: v == null ? "rgba(255,255,255,0.06)" : color,
              opacity: v == null ? 1 : 0.4 + 0.6 * (i / Math.max(1, values.length - 1)),
            }}
          />
        );
      })}
    </div>
  );
}
