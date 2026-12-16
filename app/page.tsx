"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useAppData } from "@/components/DataProvider";
import { useRestTimer } from "@/components/RestTimerProvider";
import { Card, RingProgress, formatWeight } from "@/components/ui";
import {
  IconArrowUp,
  IconCheck,
  IconChevron,
  IconEdit,
  IconPlus,
  IconSwap,
  IconTrophy,
} from "@/components/icons";
import { SetLogSheet, type SetLogValues } from "@/components/SetLogSheet";
import { SwapSheet } from "@/components/SwapSheet";
import { WorkoutCompleteSheet } from "@/components/WorkoutCompleteSheet";
import { DemoThumb } from "@/components/DemoThumb";
import { exerciseImage } from "@/lib/exerciseImages";
import { getExercise } from "@/lib/exercises";
import { setExerciseSets, swapExerciseInSplit } from "@/lib/plan";
import { finishSession, finishedSessionForDay } from "@/lib/sessions";
import { dayForWeekday } from "@/lib/split";
import { MUSCLE_LABELS } from "@/lib/muscles";
import {
  addSet,
  deleteSet,
  fineWeightStep,
  isSameDay,
  lastLogForExercise,
  todaysLogsForExercise,
  updateSet,
  weightStep,
} from "@/lib/logs";
import { analyzeExercise } from "@/lib/progression";
import type { MuscleGroup, SetLog } from "@/lib/types";
import {
  PROGRAM_DAYS,
  dayIndexFor,
  pendingMorningCheck,
  sessionOn,
  toDateKey,
} from "@/lib/ski/program";
import { DAY_KIND_LABELS } from "@/lib/ski/sessions";
import { computeStreak } from "@/lib/snore/program";
import { FlameGlyph } from "@/components/snore/StreakParts";

// Describes which set the logging sheet is currently editing/adding.
interface SheetTarget {
  exerciseId: string;
  setNumber: number;
  editingId?: string;
  initial: SetLogValues;
}

export default function TodayPage() {
  const { data, ready, update } = useAppData();
  const router = useRouter();
  const restTimer = useRestTimer();
  const [sheet, setSheet] = useState<SheetTarget | null>(null);
  // Exercise id currently open in the swap/edit sheet.
  const [swapId, setSwapId] = useState<string | null>(null);
  // Whether the workout-complete celebration sheet is showing.
  const [showComplete, setShowComplete] = useState(false);
  // Finished exercises fold down to one line; these are the ones re-opened.
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const now = new Date();
  const weekday = now.getDay();
  const { day, isToday } = useMemo(
    () => dayForWeekday(weekday, data.split),
    [weekday, data.split],
  );

  // Planned & logged sets per muscle for this session (live running counts).
  const muscleBreakdown = useMemo(() => {
    const planned: Partial<Record<MuscleGroup, number>> = {};
    const done: Partial<Record<MuscleGroup, number>> = {};
    for (const item of day.exercises) {
      const ex = getExercise(item.exerciseId);
      if (!ex) continue;
      planned[ex.primaryMuscle] = (planned[ex.primaryMuscle] ?? 0) + item.sets;
      done[ex.primaryMuscle] =
        (done[ex.primaryMuscle] ?? 0) +
        todaysLogsForExercise(data, item.exerciseId).length;
    }
    return (Object.keys(planned) as MuscleGroup[]).map((m) => ({
      m,
      planned: planned[m] ?? 0,
      done: done[m] ?? 0,
    }));
  }, [data, day]);

  // Everything below depends on today's date and the saved plan, neither of
  // which exists when the page is pre-rendered at build time. Rendering it
  // before the client has loaded makes React's hydration fail (error #418) on
  // any day other than the build day, so wait until data is loaded.
  if (!ready) {
    return (
      <p className="mt-6 text-center text-xs text-text-3">Loading your data…</p>
    );
  }

  const totalPlanned = day.exercises.reduce((s, e) => s + e.sets, 0);
  const totalLogged = day.exercises.reduce(
    (s, e) => s + todaysLogsForExercise(data, e.exerciseId).length,
    0,
  );
  const left = totalPlanned - totalLogged;
  const sessionComplete = totalPlanned > 0 && totalLogged >= totalPlanned;

  // Recap stats for the finish celebration: everything logged today, including
  // any extra sets or swapped exercises.
  const todaysLogs = data.logs.filter((l) =>
    isSameDay(new Date(l.loggedAt), now),
  );
  const sessionVolume = todaysLogs.reduce((s, l) => s + l.weight * l.reps, 0);
  const musclesTrained = new Set(
    todaysLogs
      .map((l) => getExercise(l.exerciseId)?.primaryMuscle)
      .filter(Boolean),
  ).size;
  // A stamped session for today's day, if the workout's already been closed out.
  const finishedSession = finishedSessionForDay(data, day.key, now);

  const dateLabel = now.toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  // Build the initial values when opening the sheet for a new set: reuse the
  // last logged values so you only nudge what changed.
  function defaultsFor(exerciseId: string): SetLogValues {
    const ex = getExercise(exerciseId)!;
    // If a weight bump is recommended and nothing's logged yet today, prefill
    // the suggested weight so the nudge carries straight into the logger.
    const advice = analyzeExercise(data, exerciseId);
    if (
      advice.status === "add-weight" &&
      advice.suggestedWeight != null &&
      todaysLogsForExercise(data, exerciseId).length === 0
    ) {
      return {
        weight: advice.suggestedWeight,
        reps: ex.repRange.min,
        rir: ex.targetRIR,
      };
    }
    const last = lastLogForExercise(data, exerciseId);
    if (last) return { weight: last.weight, reps: last.reps, rir: last.rir };
    return {
      weight: data.unit === "kg" ? 20 : 45,
      reps: ex.repRange.min,
      rir: ex.targetRIR,
    };
  }

  function openAdd(exerciseId: string, setNumber: number) {
    setSheet({ exerciseId, setNumber, initial: defaultsFor(exerciseId) });
  }

  function openEdit(log: SetLog, setNumber: number) {
    setSheet({
      exerciseId: log.exerciseId,
      setNumber,
      editingId: log.id,
      initial: { weight: log.weight, reps: log.reps, rir: log.rir },
    });
  }

  function handleSave(values: SetLogValues) {
    if (!sheet) return;
    if (sheet.editingId) {
      update((d) => updateSet(d, sheet.editingId!, values));
    } else {
      update((d) => addSet(d, { exerciseId: sheet.exerciseId, ...values }));
      // Start the rest timer after logging a new set (not when editing).
      restTimer.start();
    }
    setSheet(null);
  }

  function handleDelete() {
    if (!sheet?.editingId) return;
    update((d) => deleteSet(d, sheet.editingId!));
    setSheet(null);
  }

  // Close out (or refresh) today's session, then show the celebration recap.
  function handleFinish() {
    update((d) =>
      finishSession(d, {
        dayKey: day.key,
        dayLabel: day.label,
        complete: sessionComplete,
        setsLogged: todaysLogs.length,
        volume: sessionVolume,
        musclesTrained,
      }),
    );
    setShowComplete(true);
  }

  function handleSwap(toExerciseId: string) {
    if (!swapId) return;
    update((d) => swapExerciseInSplit(d, day.key, swapId, toExerciseId));
    setSwapId(null);
  }

  function handleSetsChange(sets: number) {
    if (!swapId) return;
    update((d) => setExerciseSets(d, day.key, swapId, sets));
  }

  // The first exercise (in plan order) that still has sets to log.
  const upNextId = day.exercises.find(
    (e) => todaysLogsForExercise(data, e.exerciseId).length < e.sets,
  )?.exerciseId;

  function toggleExpanded(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const sheetExercise = sheet ? getExercise(sheet.exerciseId) : null;
  const swapExercise = swapId ? getExercise(swapId) : null;
  const swapSets =
    day.exercises.find((e) => e.exerciseId === swapId)?.sets ?? 3;

  const statusLine = finishedSession
    ? "Session finished ✓"
    : sessionComplete
      ? "Session complete"
      : totalLogged === 0
        ? "Ready to train"
        : "In progress";
  // The complete state gets a check badge + accent text on the status line.
  const statusComplete = sessionComplete && !finishedSession;

  return (
    <div>
      {/* Header */}
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-bold uppercase tracking-[0.04em] text-accent-text">
            {isToday ? "Today" : "Next up"}
          </div>
          <h1 className="mt-0.5 break-words text-[30px] font-extrabold tracking-[-0.02em]">
            {day.label} Day
          </h1>
          <p className="mt-1 text-sm font-medium text-text-2">{dateLabel}</p>
        </div>
        <button
          type="button"
          onClick={() => router.push("/plan")}
          className="flex shrink-0 items-center gap-1.5 rounded-input border border-border bg-surface px-3 py-2.5 text-[13.5px] font-bold text-text shadow-card active:bg-surface-2"
        >
          <IconEdit s={15} /> Plan
        </button>
      </div>

      {data.ski && <SkiTodayCard />}
      {data.snore && <SnoreTodayCard />}

      {/* Session progress card */}
      <Card className="mb-3.5">
        <div className="flex items-center gap-4">
          <RingProgress done={totalLogged} total={totalPlanned} />
          <div className="min-w-0 flex-1">
            <div
              className={`flex items-center gap-1.5 text-[15px] font-bold ${
                statusComplete ? "text-accent-text" : "text-text"
              }`}
            >
              {statusComplete && (
                <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-accent text-accent-contrast">
                  <IconCheck s={11} />
                </span>
              )}
              <span>{statusLine}</span>
            </div>
            <div className="mt-0.5 text-[13.5px] font-medium text-text-2">
              {left > 0
                ? `${left} sets left across ${day.exercises.length} exercises`
                : `All ${totalPlanned} sets logged`}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {muscleBreakdown.map(({ m, planned, done }) => {
                const met = done >= planned;
                return (
                  <span
                    key={m}
                    className={`rounded-full px-2 py-[3px] text-[11.5px] font-bold tabular-nums ${
                      met
                        ? "bg-accent-soft text-accent-text"
                        : "bg-surface-2 text-text-3"
                    }`}
                  >
                    {MUSCLE_LABELS[m]} {done}/{planned}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </Card>

      {/* Exercise cards */}
      <div className="flex flex-col gap-3">
        {day.exercises.map((item) => {
          const ex = getExercise(item.exerciseId);
          if (!ex) return null;
          const logs = todaysLogsForExercise(data, item.exerciseId);
          // Show at least the planned number of slots; allow extras beyond.
          const slots = Math.max(item.sets, logs.length);
          const advice = analyzeExercise(data, item.exerciseId);
          const ready =
            advice.status === "add-weight" && advice.suggestedWeight != null;
          const complete = logs.length >= item.sets;
          // Most recent log (any day) — shown on empty rows as "what to beat".
          const last = lastLogForExercise(data, item.exerciseId);
          const img = exerciseImage(item.exerciseId);
          const isUpNext = item.exerciseId === upNextId;
          const folded = complete && !expanded.has(item.exerciseId);
          // Only the up-next exercise lists every remaining set; the others
          // show just their next empty set so the screen stays short.
          const visibleSlots = isUpNext || complete ? slots : Math.min(slots, logs.length + 1);
          const topSet = logs.reduce<SetLog | null>(
            (best, l) => (!best || l.weight * l.reps > best.weight * best.reps ? l : best),
            null,
          );

          if (folded) {
            return (
              <button
                key={item.exerciseId}
                type="button"
                onClick={() => toggleExpanded(item.exerciseId)}
                className="press flex w-full items-center gap-3 rounded-card border border-border bg-surface px-3.5 py-2.5 text-left shadow-card"
                aria-label={`${ex.name}, done. Show sets`}
              >
                {img && <DemoThumb start={img.start} alt="" size={40} className="opacity-80" />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14.5px] font-extrabold text-text">
                    {ex.name}
                  </span>
                  {topSet && (
                    <span className="block text-[12.5px] font-semibold tabular-nums text-text-3">
                      Best {formatWeight(topSet.weight)} {data.unit} × {topSet.reps}
                    </span>
                  )}
                </span>
                <span className="inline-flex shrink-0 items-center gap-[5px] text-[13px] font-extrabold tabular-nums text-accent-text">
                  <span className="flex h-[17px] w-[17px] items-center justify-center rounded-full bg-accent text-accent-contrast">
                    <IconCheck s={10} />
                  </span>
                  {logs.length}/{item.sets}
                </span>
                <span className="shrink-0 rotate-90 text-text-3">
                  <IconChevron s={14} />
                </span>
              </button>
            );
          }

          return (
            <Card
              key={item.exerciseId}
              className={isUpNext ? "border-accent ring-1 ring-accent" : ""}
            >
              {isUpNext && (
                <div className="mb-2.5 inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-[3px] text-[11px] font-extrabold uppercase tracking-[0.06em] text-accent-text">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                  {logs.length === 0 ? "Up next" : "In progress"}
                </div>
              )}
              <div className="flex items-start justify-between gap-3">
                {img && (
                  <DemoThumb
                    start={img.start}
                    end={isUpNext ? img.end : undefined}
                    alt={`${ex.name} demo`}
                    size={isUpNext ? 64 : 52}
                  />
                )}
                <div className="min-w-0 flex-1">
                  <h2 className="text-[17.5px] font-extrabold tracking-[-0.01em]">
                    {ex.name}
                  </h2>
                  <p className="mt-1 text-[13.5px] font-medium text-text-2">
                    {MUSCLE_LABELS[ex.primaryMuscle]} · {ex.repRange.min}–
                    {ex.repRange.max} reps · {ex.targetRIR} RIR
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  {complete ? (
                    <button
                      type="button"
                      onClick={() => toggleExpanded(item.exerciseId)}
                      className="inline-flex items-center gap-[5px] text-[13.5px] font-extrabold tabular-nums text-accent-text"
                      aria-label="Fold this exercise"
                    >
                      <span className="flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-full bg-accent text-accent-contrast">
                        <IconCheck s={10} />
                      </span>
                      {logs.length}/{item.sets}
                    </button>
                  ) : (
                    <span className="text-[13.5px] font-extrabold tabular-nums text-text-2">
                      {logs.length}/{item.sets}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setSwapId(item.exerciseId)}
                    className="flex items-center gap-1.5 text-[12.5px] font-bold text-text-3 active:opacity-70"
                  >
                    <IconSwap s={15} /> Swap
                  </button>
                </div>
              </div>

              {ready && !complete && (
                <button
                  type="button"
                  onClick={() =>
                    setSheet({
                      exerciseId: item.exerciseId,
                      setNumber: logs.length + 1,
                      initial: {
                        weight: advice.suggestedWeight!,
                        reps: ex.repRange.min,
                        rir: ex.targetRIR,
                      },
                    })
                  }
                  className="press mt-3 flex w-full items-center gap-2.5 rounded-input bg-accent-soft px-3 py-2.5 text-left"
                >
                  <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-accent text-accent-contrast">
                    <IconArrowUp s={15} />
                  </span>
                  <span className="flex-1 text-[13.5px] font-medium text-accent-text">
                    Add weight — log{" "}
                    <b className="font-bold">
                      {formatWeight(advice.suggestedWeight!)} {data.unit}
                    </b>{" "}
                    today
                  </span>
                  <span className="flex shrink-0 text-accent-text">
                    <IconChevron s={15} />
                  </span>
                </button>
              )}

              <div className="mt-3 flex flex-col gap-2">
                {Array.from({ length: visibleSlots }).map((_, i) => {
                  const log = logs[i];
                  const setNumber = i + 1;
                  if (log) {
                    return (
                      <button
                        key={log.id}
                        type="button"
                        onClick={() => openEdit(log, setNumber)}
                        className="press flex w-full items-center justify-between rounded-row border border-border bg-surface-2 px-3.5 py-3 text-left"
                      >
                        <span className="flex items-baseline gap-3">
                          <span className="w-[34px] text-[12.5px] font-bold text-text-3">
                            Set {setNumber}
                          </span>
                          <span className="text-[19px] font-extrabold tabular-nums text-text">
                            {formatWeight(log.weight)}
                            <span className="text-[13px] font-semibold text-text-3">
                              {" "}
                              {data.unit}
                            </span>{" "}
                            × {log.reps}
                          </span>
                        </span>
                        <span className="rounded-full bg-accent-soft px-2 py-[3px] text-xs font-extrabold tabular-nums text-accent-text">
                          {log.rir} RIR
                        </span>
                      </button>
                    );
                  }
                  return (
                    <button
                      key={`empty-${i}`}
                      type="button"
                      onClick={() => openAdd(item.exerciseId, setNumber)}
                      className="press flex w-full items-center gap-2.5 rounded-row border-[1.5px] border-dashed border-border-strong px-3.5 py-3 text-left"
                    >
                      <span className="shrink-0 text-[13.5px] font-bold text-text-2">
                        Set {setNumber}
                      </span>
                      {last && (
                        <span className="min-w-0 flex-1 truncate text-[13px] font-semibold tabular-nums text-text-3">
                          Last {formatWeight(last.weight)} {data.unit} ×{" "}
                          {last.reps}
                        </span>
                      )}
                      <span
                        className={`flex shrink-0 items-center gap-1.5 text-[13px] font-bold text-accent-text ${
                          last ? "" : "ml-auto"
                        }`}
                      >
                        Log <IconChevron s={14} />
                      </span>
                    </button>
                  );
                })}

                {visibleSlots < slots && (
                  <p className="px-1 text-[12.5px] font-semibold text-text-3">
                    {slots - visibleSlots} more {slots - visibleSlots === 1 ? "set" : "sets"} after this
                  </p>
                )}

                {/* Add an extra set beyond the plan. */}
                {visibleSlots >= slots && (
                <button
                  type="button"
                  onClick={() => openAdd(item.exerciseId, slots + 1)}
                  className="flex w-full items-center justify-center gap-1.5 pb-0.5 pt-1.5 text-[13.5px] font-bold text-text-3 active:opacity-70"
                >
                  <IconPlus s={15} /> Add set
                </button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Finish the workout: stamps a session record. Reads as a celebratory
          complete when every set is in, an end-early option mid-session, or a
          finished state once today's session has been closed out. */}
      {(totalLogged > 0 || finishedSession) && (
        <button
          type="button"
          onClick={handleFinish}
          className={`mt-4 flex h-[54px] w-full items-center justify-center gap-2 rounded-btn text-base font-bold transition-transform active:scale-[0.99] ${
            finishedSession
              ? "border border-accent bg-accent-soft text-accent-text"
              : sessionComplete
                ? "border border-accent bg-accent text-accent-contrast shadow-card"
                : "border border-border bg-surface text-text-2"
          }`}
        >
          {finishedSession ? (
            <>
              <IconCheck s={18} /> Workout finished · view recap
            </>
          ) : sessionComplete ? (
            <>
              <IconTrophy s={19} /> Finish workout
            </>
          ) : (
            "End workout early"
          )}
        </button>
      )}

      {sheet && sheetExercise && (
        <SetLogSheet
          exercise={sheetExercise}
          setNumber={sheet.setNumber}
          unit={data.unit}
          step={weightStep(data.unit)}
          fineStep={fineWeightStep(data.unit)}
          initial={sheet.initial}
          isEditing={Boolean(sheet.editingId)}
          onSave={handleSave}
          onDelete={handleDelete}
          onClose={() => setSheet(null)}
        />
      )}

      {swapExercise && (
        <SwapSheet
          current={swapExercise}
          sets={swapSets}
          onSwap={handleSwap}
          onSetsChange={handleSetsChange}
          onClose={() => setSwapId(null)}
        />
      )}

      {showComplete && (
        <WorkoutCompleteSheet
          complete={sessionComplete}
          dayLabel={day.label}
          setsLogged={todaysLogs.length}
          volume={sessionVolume}
          unit={data.unit}
          musclesTrained={musclesTrained}
          onViewProgress={() => {
            setShowComplete(false);
            router.push("/progression");
          }}
          onClose={() => setShowComplete(false)}
        />
      )}
    </div>
  );
}

// Pre-ski program nudge: today's ski session and any pending morning knee check.
function SkiTodayCard() {
  const { data } = useAppData();
  const router = useRouter();
  const program = data.ski!;
  const today = toDateKey(new Date());
  const i = dayIndexFor(program, today);
  if (i < 0 || i >= PROGRAM_DAYS) return null;
  const kind = program.schedule[i];
  const done = Boolean(sessionOn(program, today));
  const morning = pendingMorningCheck(program, today);
  if (kind === "rest" && !morning) return null;
  return (
    <button
      type="button"
      onClick={() => router.push(morning || kind === "rest" ? "/ski" : `/ski/day/${i}`)}
      className="press mb-3.5 flex w-full items-center gap-3 rounded-card border border-border bg-surface px-4 py-3 text-left shadow-card"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] font-bold uppercase tracking-[0.05em] text-accent-text">
          Pre-ski · week {Math.floor(i / 7) + 1}
        </span>
        <span className="block text-[15px] font-extrabold text-text">
          {morning
            ? "Rate your knee this morning"
            : `${DAY_KIND_LABELS[kind]}${done ? " · done ✓" : ""}`}
        </span>
      </span>
      <IconChevron s={15} />
    </button>
  );
}

// Snore training nudge: today's sessions and the streak at stake.
function SnoreTodayCard() {
  const { data } = useAppData();
  const router = useRouter();
  const program = data.snore!;
  const s = computeStreak(program, toDateKey(new Date()));
  const left = s.todayGoal - s.todayCount;
  return (
    <button
      type="button"
      onClick={() => router.push(s.todayDone ? "/snore" : "/snore/session")}
      className="press mb-3.5 flex w-full items-center gap-3 rounded-card border border-border bg-surface px-4 py-3 text-left shadow-card"
    >
      <span
        className={`flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-full ${
          s.todayDone ? "bg-streak/15 text-streak" : "bg-surface-3 text-text-3"
        }`}
      >
        <FlameGlyph s={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] font-bold uppercase tracking-[0.05em] text-accent-text">
          Snore training · {s.current}{"-\u2060"}day streak
        </span>
        <span
          className={`block text-[15px] font-extrabold ${
            s.atRisk ? "text-streak" : "text-text"
          }`}
        >
          {s.todayDone
            ? s.todayGoal === 1
              ? "Today’s session done ✓"
              : "Both sessions done ✓"
            : `${s.todayCount} of ${s.todayGoal} today · ${left === 1 ? "1 session" : `${left} sessions`} to go`}
        </span>
      </span>
      <IconChevron s={15} />
    </button>
  );
}
