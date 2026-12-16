import type { AppData } from "../types";
import { addDays, daysBetween, toDateKey } from "../ski/program";
import type { SnoreLevel, SnoreProgram } from "./types";

// Streak rules (Duolingo-style):
// - A day counts when both of its sessions are done. On the start day one
//   session is enough, since you may start in the evening.
// - Each day the goal is met extends the streak by one.
// - Missing a day (or doing only one session) resets the streak to 0 unless a
//   streak freeze is banked: then the freeze is used up and the streak holds.
// - You start with one freeze, earn another every 7 streak days, and can bank
//   at most two.
// Everything is replayed from the session list, so nothing about the streak
// is stored and it can't drift out of step with the sessions.
export const SESSIONS_PER_DAY = 2;
export const START_FREEZES = 1;
export const MAX_FREEZES = 2;
export const FREEZE_EVERY = 7;
export const PROGRAM_WEEKS = 12; // the trial ran for three months
export const MILESTONES = [3, 7, 14, 30, 50, 84, 100, 200, 365];

export const DEFAULT_REMINDERS = { first: "08:00", second: "21:00" };

export type DayState =
  | "full" // goal met
  | "half" // one session, streak broken
  | "missed" // no session, streak broken
  | "frozen" // goal missed, a freeze kept the streak
  | "pending" // today, goal not met yet
  | "future"
  | "before"; // before the program started

export interface StreakSummary {
  current: number;
  best: number;
  freezes: number;
  todayCount: number;
  todayGoal: number;
  todayDone: boolean;
  // Streak days you'd lose by not finishing today.
  atRisk: boolean;
  states: Record<string, DayState>;
}

export function sessionsOn(program: SnoreProgram, date: string): number {
  return program.sessions.filter((s) => s.date === date).length;
}

export function goalFor(program: SnoreProgram, date: string): number {
  return date === program.startedOn ? 1 : SESSIONS_PER_DAY;
}

export function computeStreak(
  program: SnoreProgram,
  today: string,
): StreakSummary {
  const counts = new Map<string, number>();
  for (const s of program.sessions) {
    counts.set(s.date, (counts.get(s.date) ?? 0) + 1);
  }
  const states: Record<string, DayState> = {};
  let current = 0;
  let best = 0;
  let freezes = START_FREEZES;

  const extend = () => {
    current += 1;
    if (current % FREEZE_EVERY === 0) {
      freezes = Math.min(MAX_FREEZES, freezes + 1);
    }
    best = Math.max(best, current);
  };

  // Every finished day, oldest first.
  for (let d = program.startedOn; d < today; d = addDays(d, 1)) {
    const n = counts.get(d) ?? 0;
    if (n >= goalFor(program, d)) {
      states[d] = "full";
      extend();
    } else if (current > 0 && freezes > 0) {
      freezes -= 1;
      states[d] = "frozen";
    } else {
      states[d] = n > 0 ? "half" : "missed";
      current = 0;
    }
  }

  const todayCount = counts.get(today) ?? 0;
  const todayGoal = goalFor(program, today);
  const todayDone = todayCount >= todayGoal;
  if (today >= program.startedOn) {
    if (todayDone) {
      states[today] = "full";
      extend();
    } else {
      states[today] = "pending";
    }
  }

  return {
    current,
    best,
    freezes,
    todayCount,
    todayGoal,
    todayDone,
    atRisk: current > 0 && !todayDone,
    states,
  };
}

// State of any calendar day, including days outside the replayed range.
export function dayState(
  program: SnoreProgram,
  summary: StreakSummary,
  date: string,
  today: string,
): DayState {
  if (date < program.startedOn) return "before";
  if (date > today) return "future";
  return summary.states[date] ?? "missed";
}

// 0 on the start day.
export function dayIndex(program: SnoreProgram, date: string): number {
  return daysBetween(program.startedOn, date);
}

export function nextMilestone(current: number): number | null {
  return MILESTONES.find((m) => m > current) ?? null;
}

export function startSnoreProgram(data: AppData, today: string): AppData {
  return {
    ...data,
    snore: {
      startedOn: today,
      sessions: [],
      ratings: [],
      reminders: { ...DEFAULT_REMINDERS },
    },
  };
}

export function endSnoreProgram(data: AppData): AppData {
  return { ...data, snore: null };
}

export function recordSnoreSession(data: AppData, now: Date): AppData {
  const program = data.snore;
  if (!program) return data;
  return {
    ...data,
    snore: {
      ...program,
      sessions: [
        ...program.sessions,
        {
          id: `snore-${now.getTime()}`,
          date: toDateKey(now),
          finishedAt: now.toISOString(),
        },
      ],
    },
  };
}

export function ratingOn(program: SnoreProgram, date: string) {
  return program.ratings.find((r) => r.date === date) ?? null;
}

export function rateLastNight(
  data: AppData,
  date: string,
  level: SnoreLevel,
): AppData {
  const program = data.snore;
  if (!program) return data;
  return {
    ...data,
    snore: {
      ...program,
      ratings: [
        ...program.ratings.filter((r) => r.date !== date),
        { date, level },
      ].sort((a, b) => a.date.localeCompare(b.date)),
    },
  };
}

export function setReminderTimes(
  data: AppData,
  reminders: SnoreProgram["reminders"],
): AppData {
  if (!data.snore) return data;
  return { ...data, snore: { ...data.snore, reminders } };
}

export const LEVEL_LABELS: Record<SnoreLevel, string> = {
  0: "Quiet",
  1: "Some",
  2: "Loud",
  3: "Very loud",
};

// Average snoring level over the first and the most recent `n` ratings, once
// there are enough of them to compare.
export function ratingTrend(
  program: SnoreProgram,
  n = 7,
): { early: number; recent: number } | null {
  const r = [...program.ratings].sort((a, b) => a.date.localeCompare(b.date));
  if (r.length < n * 2) return null;
  const avg = (xs: { level: number }[]) =>
    xs.reduce((t, x) => t + x.level, 0) / xs.length;
  return { early: avg(r.slice(0, n)), recent: avg(r.slice(-n)) };
}

// "HH:MM" → minutes after midnight.
export function minutesOf(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

// True when a session is due right now: past a reminder time with fewer
// sessions done than that time calls for.
export function sessionDue(program: SnoreProgram, now: Date): boolean {
  const today = toDateKey(now);
  const done = sessionsOn(program, today);
  if (done >= goalFor(program, today)) return false;
  const mins = now.getHours() * 60 + now.getMinutes();
  const expected =
    (mins >= minutesOf(program.reminders.first) ? 1 : 0) +
    (mins >= minutesOf(program.reminders.second) ? 1 : 0);
  return done < Math.min(expected, goalFor(program, today));
}
