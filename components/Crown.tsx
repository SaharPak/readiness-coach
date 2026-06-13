export default function Crown({ size = 16, color = "var(--color-optimal)" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-label="Optimal — crown" role="img">
      <path
        d="M3 8.5l4 3 5-7 5 7 4-3-1.6 10.5H4.6L3 8.5z"
        fill={color}
        fillOpacity="0.9"
      />
      <circle cx="3" cy="8.5" r="1.5" fill={color} />
      <circle cx="21" cy="8.5" r="1.5" fill={color} />
      <circle cx="12" cy="4.5" r="1.6" fill={color} />
    </svg>
  );
}
