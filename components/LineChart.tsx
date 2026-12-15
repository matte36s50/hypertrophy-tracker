"use client";

import { useId } from "react";

// A small dependency-free SVG line chart for one numeric series, built for
// phone screens. It draws a y scale with light gridlines, an area wash under
// the line, a dot per session, a few evenly spaced date labels (not one per
// point), the latest value, and a "PB" marker on the best result.
// Colours come from the theme variables, so it works in light and dark mode.
export interface ChartPoint {
  label: string;
  value: number;
}

const TONES = {
  accent: "rgb(var(--c-accent))",
  muted: "rgb(var(--c-text-2))",
  power: "rgb(var(--c-ski-power))",
} as const;

// Round a raw step up to 1, 2, 2.5 or 5 × a power of ten.
function niceStep(raw: number) {
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / pow;
  const nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return nice * pow;
}

function formatTick(v: number) {
  if (Math.abs(v) >= 10000) return `${Math.round(v / 1000)}k`;
  if (Math.abs(v) >= 1000) return `${(v / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

export function LineChart({
  points,
  unit,
  tone = "accent",
  showBest = true,
}: {
  points: ChartPoint[];
  unit?: string;
  tone?: keyof typeof TONES;
  showBest?: boolean;
}) {
  const gid = `lc-${useId().replace(/[^a-z0-9]/gi, "")}`;
  const W = 300;
  const H = 150;
  const padL = 34;
  const padR = 14;
  const padTop = 22;
  const padBot = 24;

  if (points.length === 0) return null;
  const color = TONES[tone];

  // y scale: about four nice ticks spanning the data.
  const vals = points.map((p) => p.value);
  let lo = Math.min(...vals);
  let hi = Math.max(...vals);
  if (lo === hi) {
    lo -= Math.max(1, Math.abs(lo) * 0.1);
    hi += Math.max(1, Math.abs(hi) * 0.1);
  }
  const step = niceStep((hi - lo) / 3);
  const min = Math.floor(lo / step) * step;
  const max = Math.ceil(hi / step) * step;
  const ticks: number[] = [];
  for (let t = min; t <= max + step / 2; t += step) ticks.push(t);

  const plotW = W - padL - padR;
  const x = (i: number) =>
    padL + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
  const y = (v: number) => padTop + (1 - (v - min) / (max - min)) * (H - padTop - padBot);

  const line = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`)
    .join(" ");
  const base = (H - padBot).toFixed(1);
  const area = `${line} L${x(points.length - 1).toFixed(1)},${base} L${x(0).toFixed(1)},${base} Z`;

  // Show at most five date labels, always including the first and last.
  const maxLabels = 5;
  const every = Math.max(1, Math.ceil((points.length - 1) / (maxLabels - 1)));
  const showLabel = (i: number) =>
    i === points.length - 1 ||
    (i % every === 0 && points.length - 1 - i >= every * 0.6);

  // Best result (latest one if tied). Only marked when there's history.
  let bestIdx = 0;
  vals.forEach((v, i) => {
    if (v >= vals[bestIdx]) bestIdx = i;
  });
  const markBest = showBest && points.length > 1;
  const lastIdx = points.length - 1;
  const last = points[lastIdx];
  const lastIsBest = markBest && bestIdx === lastIdx;

  return (
    <svg
      width="100%"
      viewBox={`0 0 ${W} ${H}`}
      style={{ display: "block", overflow: "visible" }}
      role="img"
      aria-label={`Latest ${Math.round(last.value)}${unit ? ` ${unit}` : ""}${
        markBest ? `, best ${Math.round(vals[bestIdx])}` : ""
      }`}
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" style={{ stopColor: color, stopOpacity: 0.2 }} />
          <stop offset="100%" style={{ stopColor: color, stopOpacity: 0 }} />
        </linearGradient>
      </defs>

      {/* y gridlines and labels */}
      {ticks.map((t) => (
        <g key={t}>
          <line
            x1={padL}
            x2={W - padR}
            y1={y(t)}
            y2={y(t)}
            style={{ stroke: "rgb(var(--c-border))" }}
            strokeWidth={1}
            strokeDasharray={t === min ? undefined : "2 3"}
          />
          <text
            x={padL - 6}
            y={y(t) + 3.5}
            textAnchor="end"
            fontSize="9.5"
            fontWeight="600"
            style={{ fill: "rgb(var(--c-text-3))" }}
            className="tabular-nums"
          >
            {formatTick(t)}
          </text>
        </g>
      ))}

      <path d={area} fill={`url(#${gid})`} />
      <path
        d={line}
        fill="none"
        style={{ stroke: color }}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {points.map((p, i) => {
        const anchor = i === lastIdx ? "end" : i === 0 ? "start" : "middle";
        const big = i === lastIdx || (markBest && i === bestIdx);
        return (
          <g key={i}>
            <circle
              cx={x(i)}
              cy={y(p.value)}
              r={big ? 4.5 : 2.75}
              style={{ fill: "rgb(var(--c-surface))", stroke: color }}
              strokeWidth={big ? 2.75 : 2}
            />
            {showLabel(i) && (
              <text
                x={x(i)}
                y={H - padBot + 15}
                textAnchor={points.length === 1 ? "middle" : anchor}
                fontSize="9.5"
                fontWeight="600"
                style={{ fill: "rgb(var(--c-text-3))" }}
                className="tabular-nums"
              >
                {p.label}
              </text>
            )}
          </g>
        );
      })}

      {/* Personal best marker (skipped when the latest point is the best;
          the latest label says so instead). */}
      {markBest && !lastIsBest && (
        <g>
          <rect
            x={x(bestIdx) - 13}
            y={y(vals[bestIdx]) - 21}
            width={26}
            height={13}
            rx={6.5}
            style={{ fill: color }}
          />
          <text
            x={x(bestIdx)}
            y={y(vals[bestIdx]) - 11.5}
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="800"
            style={{ fill: "rgb(var(--c-surface))" }}
          >
            PB
          </text>
        </g>
      )}

      {/* Latest value */}
      <text
        x={x(lastIdx) + (points.length === 1 ? 0 : 2)}
        y={y(last.value) - 10}
        textAnchor={points.length === 1 ? "middle" : "end"}
        fontSize="11.5"
        fontWeight="800"
        style={{ fill: color }}
        className="tabular-nums"
      >
        {Math.round(last.value)}
        {unit ? ` ${unit}` : ""}
        {lastIsBest ? " · PB" : ""}
      </text>
    </svg>
  );
}
