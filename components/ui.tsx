import type { Tier } from "@/lib/types";

// Screen heading used at the top of each screen (H1, 28px / 800).
export function PageHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <header className="mb-[18px]">
      <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.02em]">
        {title}
      </h1>
      {subtitle && (
        <p className="mt-1.5 text-sm font-medium leading-snug text-text-2">
          {subtitle}
        </p>
      )}
    </header>
  );
}

// Uppercase group header (12.5px / 700, letter-spaced).
export function SectionLabel({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`mb-2.5 text-[12.5px] font-bold uppercase tracking-[0.06em] text-text-3 ${className}`}
    >
      {children}
    </div>
  );
}

// A rounded white surface panel with subtle elevation.
export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-card border border-border bg-surface p-[18px] shadow-card ${className}`}
    >
      {children}
    </div>
  );
}

// Square S/A/B tier badge. S = accent-soft, A = grey, B = faint.
export function TierBadge({
  tier,
  size = 32,
}: {
  tier: Tier;
  size?: number;
}) {
  const tone: Record<Tier, string> = {
    S: "bg-accent-soft text-accent-text border-accent",
    A: "bg-surface-3 text-text-2 border-border-strong",
    B: "bg-surface-2 text-text-3 border-border",
  };
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-badge border font-extrabold ${tone[tier]}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.46) }}
    >
      {tier}
    </span>
  );
}

// A rounded outline pill for equipment / rep-range / RIR metadata.
export function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-surface-2 px-2.5 py-1 text-[12.5px] font-semibold tabular-nums text-text-2">
      {children}
    </span>
  );
}

// Weekly-volume bar graded against the RP landmarks. The track is shaded in
// zones (below MEV, MEV→MAV, MAV→MRV, past MRV), the fill shows this week's
// sets, and each landmark's number sits directly under its own tick.
export function ZoneBar({
  value,
  mev,
  mav,
  mrv,
  colorClass,
  height = 12,
}: {
  value: number;
  mev: number;
  mav: number;
  mrv: number;
  colorClass: string;
  height?: number;
}) {
  // Leave a little room past MRV so "over MRV" is visible, and grow the scale
  // if this week's sets run further than that.
  const max = Math.max(Math.ceil(mrv * 1.15), value);
  const at = (n: number) => Math.min(100, (n / max) * 100);
  const pct = at(value);
  const zones = [
    { from: 0, to: mev, cls: "bg-warn/15" },
    { from: mev, to: mav, cls: "bg-accent/15" },
    { from: mav, to: mrv, cls: "bg-accent/30" },
    { from: mrv, to: max, cls: "bg-bad/15" },
  ];
  const ticks = [
    { n: mev, label: "MEV" },
    { n: mav, label: "MAV" },
    { n: mrv, label: "MRV" },
  ];
  return (
    <div>
      <div
        className="relative w-full overflow-hidden rounded-full bg-surface-3"
        style={{ height }}
        role="img"
        aria-label={`${value} sets. MEV ${mev}, MAV ${mav}, MRV ${mrv}.`}
      >
        {zones.map((z) => (
          <div
            key={z.from}
            className={`absolute inset-y-0 ${z.cls}`}
            style={{ left: `${at(z.from)}%`, width: `${at(z.to) - at(z.from)}%` }}
          />
        ))}
        <div
          className={`absolute inset-y-0 left-0 rounded-full transition-[width] duration-300 ease-out ${colorClass}`}
          style={{ width: `${pct}%` }}
        />
        {ticks.map((t) => (
          <div
            key={t.label}
            className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-surface"
            style={{ left: `${at(t.n)}%` }}
          />
        ))}
      </div>
      {/* Labels pinned under their ticks (edge labels anchored inward). */}
      <div className="relative mt-1.5 h-4 text-[11px] font-semibold tabular-nums text-text-3">
        {ticks.map((t) => {
          const left = at(t.n);
          const shift =
            left < 12 ? "translate-x-0" : left > 88 ? "-translate-x-full" : "-translate-x-1/2";
          return (
            <span
              key={t.label}
              className={`absolute top-0 whitespace-nowrap ${shift}`}
              style={{ left: `${left}%` }}
            >
              {t.label} {t.n}
            </span>
          );
        })}
      </div>
    </div>
  );
}

// Circular session-progress ring. Shows `done` over `of total`, centred.
export function RingProgress({
  done,
  total,
  size = 72,
}: {
  done: number;
  total: number;
  size?: number;
}) {
  const r = (size - 8) / 2;
  const circ = 2 * Math.PI * r;
  const pct = total ? done / total : 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          className="stroke-surface-3"
          strokeWidth={7}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          className="stroke-accent"
          strokeWidth={7}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={circ * (1 - pct)}
          style={{ transition: "stroke-dashoffset .4s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="text-xl font-extrabold tabular-nums text-text">
          {done}
        </span>
        <span className="text-[11.5px] font-semibold tabular-nums text-text-3">
          of {total}
        </span>
      </div>
    </div>
  );
}

// Compact +/- stepper used in the plan editor and swap sheet.
export function Stepper({
  value,
  onChange,
  min = 0,
  max = 99,
  suffix,
}: {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  suffix?: string;
}) {
  const btn =
    "press flex h-[38px] w-[38px] items-center justify-center rounded-chip border border-border bg-surface-2 text-xl font-semibold leading-none text-text disabled:opacity-40";
  return (
    <div className="flex items-center gap-2.5">
      <button
        type="button"
        className={btn}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
        aria-label="Decrease"
      >
        −
      </button>
      <span className="min-w-[58px] text-center text-[15px] font-bold tabular-nums text-text">
        {value}
        {suffix ? ` ${suffix}` : ""}
      </span>
      <button
        type="button"
        className={btn}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        aria-label="Increase"
      >
        +
      </button>
    </div>
  );
}

// Small helper: format a weight without trailing ".0".
export function formatWeight(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}
