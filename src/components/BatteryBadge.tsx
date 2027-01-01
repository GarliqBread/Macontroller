interface BatteryBadgeProps {
  percent: number | null;
  state: "discharging" | "charging" | "full" | "wired" | "unknown";
}

export default function BatteryBadge({ percent, state }: BatteryBadgeProps) {
  if (state === "wired") {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-[5px] border border-white/10 bg-white/6 px-2 py-0.5 text-[11px] font-medium text-[#d6d6da]"
        title="Connected via USB / Wired"
      >
        <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path
            d="M6 1.5V10.5M6 1.5L4.2 3.3M6 1.5L7.8 3.3M3.2 5.5V7L6 8.5M8.8 5V6.8L6 8.5"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        Wired
      </span>
    );
  }

  if (percent === null) {
    return null;
  }

  const clamped = Math.max(0, Math.min(100, percent));
  const isCharging = state === "charging";
  const isFull = state === "full" || clamped >= 99;

  const fillColor =
    isCharging || isFull
      ? "#34c759"
      : clamped <= 10
        ? "#ff453a"
        : clamped <= 20
          ? "#d9a24b"
          : "#34c759";

  const fillWidth = Math.max(1.5, (clamped / 100) * 15);

  return (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 rounded-[5px] border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] tabular-nums text-[#e5e5e7]"
      title={
        isCharging
          ? `Charging (${clamped}%)`
          : isFull
            ? `Fully Charged (${clamped}%)`
            : `Battery ${clamped}%`
      }
    >
      <svg width="23" height="11" viewBox="0 0 23 11" fill="none" aria-hidden="true">
        <rect
          x="0.75"
          y="0.75"
          width="18.5"
          height="9.5"
          rx="2.3"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="1.1"
        />
        <path
          d="M20.5 3.6C21.3 3.75 21.8 4.5 21.8 5.5C21.8 6.5 21.3 7.25 20.5 7.4V3.6Z"
          fill="rgba(255,255,255,0.45)"
        />
        <rect x="2.5" y="2.5" width={fillWidth} height="6" rx="1.1" fill={fillColor} />
        {isCharging && (
          <path
            d="M10.8 1.5L7.8 5.8H10.1L9.2 9.5L12.4 5.1H10.1L10.8 1.5Z"
            fill="#16171a"
            stroke="#ffffff"
            strokeWidth="0.55"
            strokeLinejoin="round"
          />
        )}
      </svg>
      <span className="font-medium">{clamped}%</span>
    </span>
  );
}
