"use client";

import { IconCheck, IconSnowflake } from "@/components/icons";
import { addDays, fromDateKey } from "@/lib/ski/program";
import {
  MILESTONES,
  dayState,
  type DayState,
  type StreakSummary,
} from "@/lib/snore/program";
import type { SnoreProgram } from "@/lib/snore/types";

// A two-tone streak flame: the outer flame takes the text colour, the core
// is a lighter tint, so it reads as fire even when grey.
export function FlameGlyph({ s = 18 }: { s?: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12.4 1.6c.5 3 2.6 4.7 4.4 7 1.6 2 2.5 4.1 2.5 6.4 0 4.2-3.2 7.4-7.3 7.4S4.7 19.2 4.7 15c0-2.6 1.2-4.7 2.9-6.3.2 1.8 1 3 2.2 3.6-.4-3.9.9-7.6 2.6-10.7z"
      />
      <path
        fill="#fff"
        fillOpacity={0.6}
        d="M12 12.2c1.7 1.5 3.1 3 3.1 5.1 0 1.8-1.4 3.2-3.1 3.2s-3.1-1.4-3.1-3.2c0-1.9 1.4-3.6 3.1-5.1z"
      />
    </svg>
  );
}

// The streak flame: orange and flickering when today's goal is met, grey
// while today is still open (Duolingo's "light it up" cue).
export function StreakFlame({
  lit,
  size = 28,
  animate = true,
}: {
  lit: boolean;
  size?: number;
  animate?: boolean;
}) {
  return (
    <span
      className={`inline-flex ${lit ? "text-streak" : "text-text-3/60"} ${
        lit && animate ? "flame-flicker" : ""
      }`}
    >
      <FlameGlyph s={size} />
    </span>
  );
}

const WEEKDAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];

// This week, Monday to Sunday, one circle per day.
export function WeekStrip({
  program,
  summary,
  today,
}: {
  program: SnoreProgram;
  summary: StreakSummary;
  today: string;
}) {
  const dow = (fromDateKey(today).getDay() + 6) % 7; // Monday = 0
  const monday = addDays(today, -dow);
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  return (
    <div className="grid grid-cols-7 gap-1">
      {days.map((d, i) => {
        const state = dayState(program, summary, d, today);
        return (
          <div key={d} className="flex flex-col items-center gap-1.5">
            <span
              className={`text-[11px] font-bold ${
                d === today ? "text-text" : "text-text-3"
              }`}
            >
              {WEEKDAY_LETTERS[i]}
            </span>
            <DayDot state={state} today={d === today} count={summary.todayCount} goal={summary.todayGoal} />
          </div>
        );
      })}
    </div>
  );
}

function DayDot({
  state,
  today,
  count,
  goal,
}: {
  state: DayState;
  today: boolean;
  count: number;
  goal: number;
}) {
  const base =
    "flex h-9 w-9 items-center justify-center rounded-full text-[11px] font-extrabold tabular-nums";
  const ring = today ? "ring-2 ring-offset-2 ring-offset-surface ring-text/20" : "";
  switch (state) {
    case "full":
      return (
        <span className={`${base} ${ring} bg-streak text-white`} aria-label="Goal met">
          <FlameGlyph s={17} />
        </span>
      );
    case "frozen":
      return (
        <span className={`${base} ${ring} bg-freeze/15 text-freeze`} aria-label="Streak freeze used">
          <IconSnowflake s={17} />
        </span>
      );
    case "half":
      return (
        <span
          className={`${base} ${ring} border-2 border-streak/50 text-streak`}
          style={{
            background:
              "linear-gradient(to top, rgb(var(--c-streak) / 0.28) 50%, transparent 50%)",
          }}
          aria-label="1 of 2 sessions"
        >
          ½
        </span>
      );
    case "missed":
      return <span className={`${base} ${ring} bg-surface-3`} aria-label="Missed" />;
    case "pending":
      return (
        <span
          className={`${base} ${ring} border-2 border-dashed border-streak/60 text-streak`}
          aria-label={`${count} of ${goal} today`}
        >
          {count}/{goal}
        </span>
      );
    case "future":
      return <span className={`${base} border border-border`} aria-label="Upcoming" />;
    default:
      return <span className={`${base} opacity-30`} aria-label="Before you started" />;
  }
}

// Today's sessions as two chips: done (with the time) or still to do.
export function TodayChips({
  program,
  summary,
  today,
}: {
  program: SnoreProgram;
  summary: StreakSummary;
  today: string;
}) {
  const done = program.sessions
    .filter((s) => s.date === today)
    .sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
  const slots = Math.max(summary.todayGoal, Math.min(done.length, 2));
  return (
    <div className="grid grid-cols-2 gap-2">
      {Array.from({ length: slots }, (_, i) => {
        const s = done[i];
        return (
          <div
            key={i}
            className={`flex items-center gap-2 rounded-row border px-3 py-2.5 ${
              s
                ? "border-streak/40 bg-streak/10"
                : "border-dashed border-border-strong bg-surface-2"
            }`}
          >
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                s ? "bg-streak text-white" : "border-2 border-border-strong"
              }`}
            >
              {s && <IconCheck s={14} />}
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block text-[13px] font-extrabold text-text">
                Session {i + 1}
              </span>
              <span className="block text-[11.5px] font-semibold text-text-3">
                {s
                  ? `Done ${new Date(s.finishedAt).toLocaleTimeString([], {
                      hour: "numeric",
                      minute: "2-digit",
                    })}`
                  : i === 0
                    ? "Morning"
                    : "Evening"}
              </span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

const MILESTONE_LABEL = (m: number) => (m === 84 ? "12 wk" : `${m}`);

// Streak badges: earned ones in colour, the rest locked.
export function MilestoneRow({ best }: { best: number }) {
  return (
    <div className="flex flex-wrap gap-2">
      {MILESTONES.map((m) => {
        const earned = best >= m;
        return (
          <span
            key={m}
            className={`flex h-[52px] w-[52px] flex-col items-center justify-center rounded-[16px] border text-center leading-none ${
              earned
                ? "border-streak/40 bg-streak/15 text-streak"
                : "border-border bg-surface-2 text-text-3"
            }`}
            title={earned ? `${m}-day streak reached` : `Reach a ${m}-day streak`}
          >
            <FlameGlyph s={16} />
            <span className="mt-1 text-[12px] font-extrabold tabular-nums">
              {MILESTONE_LABEL(m)}
            </span>
          </span>
        );
      })}
    </div>
  );
}
