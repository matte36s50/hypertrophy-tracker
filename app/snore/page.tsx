"use client";

import Link from "next/link";
import { useState } from "react";
import { useAppData } from "@/components/DataProvider";
import { Card, PageHeader, SectionLabel } from "@/components/ui";
import {
  IconBell,
  IconChevDown,
  IconLock,
  IconSnowflake,
} from "@/components/icons";
import {
  MilestoneRow,
  FlameGlyph,
  StreakFlame,
  TodayChips,
  WeekStrip,
} from "@/components/snore/StreakParts";
import { addDays, shortDate, toDateKey } from "@/lib/ski/program";
import {
  MEALTIME_HABITS,
  PALATE_HOLD_UNLOCK_DAY,
  SOURCES,
  sessionMinutes,
} from "@/lib/snore/exercises";
import {
  FREEZE_EVERY,
  LEVEL_LABELS,
  MAX_FREEZES,
  PROGRAM_WEEKS,
  computeStreak,
  dayIndex,
  endSnoreProgram,
  nextMilestone,
  rateLastNight,
  ratingOn,
  ratingTrend,
  setReminderTimes,
  startSnoreProgram,
  type StreakSummary,
} from "@/lib/snore/program";
import type { SnoreLevel, SnoreProgram } from "@/lib/snore/types";

export default function SnorePage() {
  const { data, ready } = useAppData();
  if (!ready) {
    return <p className="mt-6 text-center text-xs text-text-3">Loading…</p>;
  }
  return data.snore ? <Dashboard program={data.snore} /> : <Intro />;
}

// ---------------------------------------------------------------------------
// Before starting: what this is, what the evidence says, how streaks work.

function Intro() {
  const { update } = useAppData();
  return (
    <div>
      <PageHeader
        title="Snore training"
        subtitle="Mouth and throat exercises shown in a clinical trial to cut snoring. Two short sessions a day, with a streak to keep you going."
      />

      <Card className="mb-3.5">
        <SectionLabel>The plan</SectionLabel>
        <ul className="space-y-2 text-[14.5px] font-medium leading-snug text-text">
          <li>
            <b>2 sessions a day</b>, morning and evening, about{" "}
            {sessionMinutes(0)} minutes each.
          </li>
          <li>
            <b>5 exercises</b> for the soft palate, tongue and cheeks, guided
            one at a time with a rep counter. A 6th, the silent palate lift,
            joins in week 5.
          </li>
          <li>
            <b>{PROGRAM_WEEKS} weeks</b>, the length of the trial. Most of the
            change came over weeks, not days.
          </li>
        </ul>
      </Card>

      <Evidence defaultOpen />

      <Card className="mb-3.5">
        <SectionLabel>How the streak works</SectionLabel>
        <ul className="space-y-2 text-[14px] font-medium leading-snug text-text-2">
          <li className="flex gap-2.5">
            <span className="text-streak"><FlameGlyph s={18} /></span>
            Finish both sessions to extend your streak by a day. On your first
            day, one session is enough.
          </li>
          <li className="flex gap-2.5">
            <span className="text-freeze"><IconSnowflake s={18} /></span>
            Miss a day and a streak freeze saves your streak. You start with
            one and earn another every {FREEZE_EVERY} days (hold up to{" "}
            {MAX_FREEZES}).
          </li>
          <li className="flex gap-2.5">
            <span className="text-text-3"><IconBell s={18} /></span>
            Add two daily reminders to your phone’s calendar from this tab.
          </li>
        </ul>
      </Card>

      <DoctorCard />

      <button
        type="button"
        onClick={() => update((d) => startSnoreProgram(d, toDateKey(new Date())))}
        className="press mt-1 flex h-[54px] w-full items-center justify-center gap-2 rounded-btn border border-accent bg-accent text-base font-extrabold text-accent-contrast"
      >
        Start snore training
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Once started: today's sessions, the streak, and progress.

function Dashboard({ program }: { program: SnoreProgram }) {
  const today = toDateKey(new Date());
  const summary = computeStreak(program, today);
  const day = dayIndex(program, today);
  const week = Math.floor(day / 7) + 1;

  return (
    <div>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <div className="text-[13px] font-bold uppercase tracking-[0.04em] text-accent-text">
            Week {Math.min(week, PROGRAM_WEEKS)}
            {week > PROGRAM_WEEKS ? "+" : ""} of {PROGRAM_WEEKS}
          </div>
          <h1 className="mt-0.5 text-[28px] font-extrabold leading-tight tracking-[-0.02em]">
            Snore training
          </h1>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <span
            className="flex items-center gap-1 rounded-full border border-freeze/30 bg-freeze/10 px-2.5 py-1.5 text-[13px] font-extrabold tabular-nums text-freeze"
            title="Streak freezes"
          >
            <IconSnowflake s={15} /> {summary.freezes}
          </span>
          <span
            className={`flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[13px] font-extrabold tabular-nums ${
              summary.todayDone
                ? "border-streak/30 bg-streak/10 text-streak"
                : "border-border bg-surface text-text-3"
            }`}
            title="Day streak"
          >
            <FlameGlyph s={15} /> {summary.current}
          </span>
        </div>
      </div>

      <TodayCard program={program} summary={summary} today={today} />

      <Card className="mb-3.5">
        <div className="mb-3 flex items-baseline justify-between">
          <SectionLabel className="mb-0">This week</SectionLabel>
          <span className="text-[12px] font-semibold text-text-3">
            Best streak: <b className="tabular-nums text-text-2">{summary.best}</b>
          </span>
        </div>
        <WeekStrip program={program} summary={summary} today={today} />
        <div className="mt-3 flex flex-wrap gap-x-3.5 gap-y-1 text-[11.5px] font-semibold text-text-3">
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-streak" /> Both done</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full border-2 border-streak/50" /> One session</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-freeze" /> Freeze used</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-surface-3" /> Missed</span>
        </div>
      </Card>

      <MilestonesCard summary={summary} />
      <ProgramCard program={program} day={day} />
      <SnoringLog program={program} today={today} />
      <Reminders program={program} today={today} />

      <Card className="mb-3.5">
        <SectionLabel>At every meal</SectionLabel>
        <p className="-mt-1 mb-2.5 text-[13px] font-medium text-text-3">
          The trial also asked people to build these habits whenever they ate.
        </p>
        <ul className="space-y-2">
          {MEALTIME_HABITS.map((h) => (
            <li key={h.title} className="rounded-row bg-surface-2 px-3.5 py-2.5">
              <div className="text-[14px] font-extrabold text-text">{h.title}</div>
              <div className="text-[13px] font-medium leading-snug text-text-2">{h.body}</div>
            </li>
          ))}
        </ul>
      </Card>

      <Evidence />
      <DoctorCard />
      <EndProgram />
    </div>
  );
}

function TodayCard({
  program,
  summary,
  today,
}: {
  program: SnoreProgram;
  summary: StreakSummary;
  today: string;
}) {
  const left = summary.todayGoal - summary.todayCount;
  const status = summary.todayDone
    ? "Done for today. Your streak is safe."
    : summary.atRisk
      ? `${left === 2 ? "Two sessions" : "One session"} left to keep your ${summary.current}-\u2060day streak.`
      : summary.current === 0 && summary.todayGoal === 1
        ? "One session today starts your streak."
        : `${left === 2 ? "Two sessions" : "One session"} left to start a streak.`;
  return (
    <Card className="mb-3.5">
      <div className="flex items-center gap-4">
        <div className="flex flex-col items-center">
          <StreakFlame lit={summary.todayDone} size={52} />
          <span className="mt-0.5 text-[28px] font-extrabold leading-none tabular-nums">
            {summary.current}
          </span>
          <span className="text-[11px] font-bold uppercase tracking-[0.04em] text-text-3">
            day streak
          </span>
        </div>
        <p
          className={`flex-1 text-[15px] font-bold leading-snug ${
            summary.atRisk ? "text-streak" : "text-text"
          }`}
        >
          {status}
        </p>
      </div>
      <div className="mt-4">
        <TodayChips program={program} summary={summary} today={today} />
      </div>
      {summary.todayDone ? (
        <Link
          href="/snore/session"
          className="press mt-3 flex h-[46px] w-full items-center justify-center rounded-btn border border-border bg-surface-2 text-[14.5px] font-bold text-text-2"
        >
          Extra practice session
        </Link>
      ) : (
        <Link
          href="/snore/session"
          className="press mt-3.5 flex h-[54px] w-full items-center justify-center gap-2 rounded-btn border border-accent bg-accent text-base font-extrabold text-accent-contrast"
        >
          Start session {summary.todayCount + 1} · {sessionMinutes(dayIndex(program, today))} min
        </Link>
      )}
    </Card>
  );
}

function MilestonesCard({ summary }: { summary: StreakSummary }) {
  const next = nextMilestone(summary.current);
  // Next freeze arrives at the next multiple of 7, if there's room to bank it.
  const nextFreezeAt = (Math.floor(summary.current / FREEZE_EVERY) + 1) * FREEZE_EVERY;
  return (
    <Card className="mb-3.5">
      <SectionLabel>Milestones</SectionLabel>
      {next && (
        <div className="mb-3">
          <div className="mb-1.5 flex justify-between text-[13px] font-bold">
            <span className="text-text">
              {next === 84 ? "12 weeks (trial length)" : `${next}-day streak`}
            </span>
            <span className="tabular-nums text-text-3">
              {next - summary.current} to go
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-surface-3">
            <div
              className="h-full rounded-full bg-streak"
              style={{ width: `${(summary.current / next) * 100}%` }}
            />
          </div>
        </div>
      )}
      <MilestoneRow best={summary.best} />
      <p className="mt-3 flex items-start gap-2 text-[12.5px] font-medium leading-snug text-text-3">
        <span className="mt-[1px] text-freeze"><IconSnowflake s={15} /></span>
        {summary.freezes >= MAX_FREEZES
          ? `You have ${MAX_FREEZES} streak freezes, the most you can hold. Each one covers a missed day automatically.`
          : `${summary.freezes === 0 ? "No streak freezes banked." : "1 streak freeze banked."} Next one at a ${nextFreezeAt}-day streak. A freeze covers a missed day automatically.`}
      </p>
    </Card>
  );
}

function ProgramCard({ program, day }: { program: SnoreProgram; day: number }) {
  const pct = Math.min(1, (day + 1) / (PROGRAM_WEEKS * 7));
  const unlockIn = PALATE_HOLD_UNLOCK_DAY - day;
  return (
    <Card className="mb-3.5">
      <SectionLabel>Program</SectionLabel>
      <div className="mb-1.5 flex justify-between text-[13px] font-bold">
        <span className="text-text">
          Day {day + 1} of {PROGRAM_WEEKS * 7}
        </span>
        <span className="text-text-3">Started {shortDate(program.startedOn)}</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-surface-3">
        <div className="h-full rounded-full bg-accent" style={{ width: `${pct * 100}%` }} />
      </div>
      <div className="mt-3 flex items-center gap-2.5 rounded-row bg-surface-2 px-3.5 py-2.5 text-[13px] font-semibold text-text-2">
        <span className={unlockIn > 0 ? "text-text-3" : "text-accent-text"}>
          <IconLock s={16} />
        </span>
        {unlockIn > 0
          ? `Silent palate lift unlocks in ${unlockIn} day${unlockIn === 1 ? "" : "s"}, once you can feel your palate lift.`
          : "Silent palate lift is now part of every session."}
      </div>
      {day >= PROGRAM_WEEKS * 7 && (
        <p className="mt-3 text-[13px] font-medium leading-snug text-text-2">
          You’ve done the full {PROGRAM_WEEKS} weeks of the trial. Nobody has
          tested how long the effect lasts if you stop, so keeping a lighter
          routine going is the safe bet.
        </p>
      )}
    </Card>
  );
}

function SnoringLog({ program, today }: { program: SnoreProgram; today: string }) {
  const { update } = useAppData();
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const rated = ratingOn(program, today);
  const trend = ratingTrend(program);
  const levels: SnoreLevel[] = [0, 1, 2, 3];
  return (
    <Card className="mb-3.5">
      <SectionLabel>Snoring log</SectionLabel>
      <p className="-mt-1 mb-3 text-[13px] font-medium leading-snug text-text-3">
        Rate each night the next morning (ask your partner or use a snore app).
        It’s how you’ll know if this is working.
      </p>
      <div className="flex h-[76px] items-end gap-1">
        {days.map((d) => {
          const r = ratingOn(program, d);
          return (
            <div key={d} className="flex flex-1 flex-col items-center gap-1">
              <div className="flex h-[60px] w-full items-end">
                <div
                  className={`w-full rounded-t-[4px] ${r ? "bg-text-2/70" : "bg-surface-3"}`}
                  style={{ height: r ? `${12 + r.level * 16}px` : "4px" }}
                  title={r ? `${shortDate(d)}: ${LEVEL_LABELS[r.level]}` : `${shortDate(d)}: not rated`}
                />
              </div>
              <span className="text-[9.5px] font-bold text-text-3">
                {d === today ? "T" : Number(d.slice(8))}
              </span>
            </div>
          );
        })}
      </div>
      {trend && (
        <p className="mt-2.5 text-[13px] font-semibold text-text-2">
          First week rated {trend.early.toFixed(1)}, last week {trend.recent.toFixed(1)} (0 = quiet, 3 = very loud).
        </p>
      )}
      <div className="mt-3 text-[13px] font-bold text-text">
        {rated ? "Last night:" : "How was last night?"}
      </div>
      <div className="mt-1.5 grid grid-cols-4 gap-1.5">
        {levels.map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => update((d) => rateLastNight(d, today, l))}
            className={`press rounded-chip border px-1 py-2 text-[12.5px] font-extrabold ${
              rated?.level === l
                ? "border-accent bg-accent text-accent-contrast"
                : "border-border bg-surface-2 text-text"
            }`}
          >
            {LEVEL_LABELS[l]}
          </button>
        ))}
      </div>
    </Card>
  );
}

function Reminders({ program, today }: { program: SnoreProgram; today: string }) {
  const { update } = useAppData();
  const { first, second } = program.reminders;
  const set = (key: "first" | "second", value: string) => {
    if (/^\d{2}:\d{2}$/.test(value)) {
      update((d) => setReminderTimes(d, { ...program.reminders, [key]: value }));
    }
  };
  const href = `/snore/reminders?first=${first}&second=${second}&start=${today.replace(/-/g, "")}`;
  const input =
    "w-full rounded-input border border-border bg-surface-2 px-3 py-2.5 text-[15px] font-bold tabular-nums text-text";
  return (
    <Card className="mb-3.5">
      <SectionLabel>Reminders</SectionLabel>
      <div className="grid grid-cols-2 gap-2.5">
        <label className="text-[12px] font-bold text-text-3">
          Session 1
          <input type="time" value={first} onChange={(e) => set("first", e.target.value)} className={`${input} mt-1`} />
        </label>
        <label className="text-[12px] font-bold text-text-3">
          Session 2
          <input type="time" value={second} onChange={(e) => set("second", e.target.value)} className={`${input} mt-1`} />
        </label>
      </div>
      <a
        href={href}
        target="_blank"
        rel="noopener"
        className="press mt-3 flex h-[48px] w-full items-center justify-center gap-2 rounded-btn border border-border bg-surface-2 text-[15px] font-bold text-text"
      >
        <IconBell s={18} /> Add daily reminders to Calendar
      </a>
      <p className="mt-2 text-[12.5px] font-medium leading-snug text-text-3">
        Adds two repeating events with an alert at these times, linking back
        here. If you change the times, add them again and delete the old ones.
        The tab also shows a dot when a session is due.
      </p>
    </Card>
  );
}

function Evidence({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Card className="mb-3.5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between text-left"
        aria-expanded={open}
      >
        <SectionLabel className="mb-0">What the research says</SectionLabel>
        <span className={`text-text-3 ${open ? "rotate-180" : ""}`}>
          <IconChevDown s={16} />
        </span>
      </button>
      {open && (
        <div className="mt-3 space-y-2.5 text-[14px] font-medium leading-snug text-text-2">
          <p>
            <b className="text-text">The trial.</b> 39 adults who snored did
            these exercises (or breathing exercises plus nasal strips) for 3
            months. In a sleep lab, the exercise group’s snores per hour fell
            from 99.5 to 48.2, and total snoring loudness roughly halved. Bed
            partners also reported quieter, less frequent snoring. The
            comparison group didn’t change on those measures.
          </p>
          <p>
            <b className="text-text">Other studies.</b> A 2018 meta-analysis
            found snoring loudness scores fell from 8.2 to 4.0 out of 10 across
            80 people. A 2020 Cochrane review, of people with sleep apnea, was
            more cautious: the trials are small and short, the exercises probably make snoring slightly
            quieter and reduce daytime sleepiness, and they may not change how
            often you snore.
          </p>
          <p>
            <b className="text-text">What to expect.</b> A reasonable,
            low-risk thing to try for {PROGRAM_WEEKS} weeks. Expect
            improvement over weeks rather than a cure. The trial did 3 sessions
            a day of 20 reps; you do 2 of 30, the same daily total.
          </p>
          <ul className="space-y-1 pt-1">
            {SOURCES.map((s) => (
              <li key={s.url}>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[12.5px] font-semibold text-accent-text underline underline-offset-2"
                >
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

function DoctorCard() {
  return (
    <div className="mb-3.5 rounded-card border border-warn/30 bg-warn/10 p-[18px]">
      <div className="text-[14.5px] font-extrabold text-warn-text">
        When to see a doctor
      </div>
      <p className="mt-1.5 text-[13.5px] font-medium leading-snug text-text-2">
        Snoring that’s new or getting worse can be a sign of sleep apnea. Get it
        checked, and ask about a sleep test, if someone has seen you stop
        breathing, gasp or choke in your sleep, or you’re very sleepy in the
        day, wake with headaches, or have high blood pressure. These exercises
        don’t replace that check.
      </p>
      <p className="mt-2 text-[13px] font-medium leading-snug text-text-3">
        Other common fixes: sleeping on your side, no alcohol in the hours
        before bed, losing weight if you’re carrying extra, and treating a
        blocked nose.
      </p>
    </div>
  );
}

function EndProgram() {
  const { update } = useAppData();
  return (
    <button
      type="button"
      onClick={() => {
        if (
          window.confirm(
            "End snore training? This deletes your sessions, streak and snoring log.",
          )
        ) {
          update(endSnoreProgram);
        }
      }}
      className="press mb-2 mt-2 flex h-[46px] w-full items-center justify-center rounded-btn bg-bad/10 text-[14.5px] font-bold text-bad-text"
    >
      End snore training
    </button>
  );
}
