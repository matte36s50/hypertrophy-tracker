"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAppData } from "@/components/DataProvider";
import { IconChevDown, IconSnowflake, IconX } from "@/components/icons";
import { Pacer, chime } from "@/components/snore/Pacer";
import { StreakFlame, TodayChips } from "@/components/snore/StreakParts";
import { toDateKey } from "@/lib/ski/program";
import { sessionSteps } from "@/lib/snore/exercises";
import {
  LEVEL_LABELS,
  MILESTONES,
  computeStreak,
  dayIndex,
  rateLastNight,
  ratingOn,
  recordSnoreSession,
  type StreakSummary,
} from "@/lib/snore/program";
import type { SnoreLevel } from "@/lib/snore/types";

const SOUND_KEY = "hypertrophy-tracker:snore-sound";

// A guided session: one exercise at a time, Duolingo-lesson style, then a
// celebration that shows what it did to the streak.
export default function SnoreSessionPage() {
  const { data, update, ready } = useAppData();
  const router = useRouter();
  const program = data.snore;
  const [today] = useState(() => toDateKey(new Date()));
  const steps = useMemo(
    () => (program ? sessionSteps(dayIndex(program, today)) : []),
    [program, today],
  );
  const [index, setIndex] = useState(0);
  const [showTrial, setShowTrial] = useState(false);
  const [sound, setSound] = useState(true);
  const [result, setResult] = useState<{ before: StreakSummary; after: StreakSummary } | null>(null);

  useEffect(() => {
    setSound(localStorage.getItem(SOUND_KEY) !== "off");
  }, []);
  const toggleSound = () => {
    setSound((s) => {
      localStorage.setItem(SOUND_KEY, s ? "off" : "on");
      return !s;
    });
  };

  // Keep the screen on during a session where the browser allows it.
  const wake = useRef<{ release: () => Promise<void> } | null>(null);
  useEffect(() => {
    const nav = navigator as Navigator & {
      wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> };
    };
    nav.wakeLock
      ?.request("screen")
      .then((l) => (wake.current = l))
      .catch(() => {});
    return () => {
      void wake.current?.release().catch(() => {});
    };
  }, []);

  // No program yet: the Snore tab is where you start one.
  useEffect(() => {
    if (ready && !program) router.replace("/snore");
  }, [ready, program, router]);

  if (!ready || !program) {
    return <p className="mt-6 text-center text-xs text-text-3">Loading…</p>;
  }

  if (result) {
    return <Celebration before={result.before} after={result.after} />;
  }

  const step = steps[index];
  const last = index === steps.length - 1;

  const next = () => {
    setShowTrial(false);
    if (!last) {
      setIndex((i) => i + 1);
      return;
    }
    // Last step: record the session and show the streak screen.
    const now = new Date();
    const before = computeStreak(program, toDateKey(now));
    const nextData = recordSnoreSession(data, now);
    const after = computeStreak(nextData.snore!, toDateKey(now));
    update(nextData);
    if (sound) chime();
    setResult({ before, after });
  };

  const leave = () => {
    if (
      index === 0 ||
      window.confirm("Leave this session? It won’t count toward today.")
    ) {
      router.push("/snore");
    }
  };

  return (
    <div className="flex min-h-full flex-col">
      {/* Top bar: close, progress through the steps, sound */}
      <div className="mb-5 flex items-center gap-3">
        <button
          type="button"
          onClick={leave}
          className="press -ml-1 flex h-9 w-9 items-center justify-center rounded-full text-text-2"
          aria-label="Leave session"
        >
          <IconX s={22} />
        </button>
        <div className="h-3.5 flex-1 overflow-hidden rounded-full bg-surface-3">
          <div
            className="h-full rounded-full bg-streak transition-[width] duration-300"
            style={{ width: `${(index / steps.length) * 100}%` }}
          />
        </div>
        <button
          type="button"
          onClick={toggleSound}
          className="press rounded-chip border border-border bg-surface px-2.5 py-1.5 text-[12px] font-bold text-text-2"
          aria-pressed={sound}
        >
          {sound ? "Sound on" : "Sound off"}
        </button>
      </div>

      <div className="text-[12.5px] font-bold uppercase tracking-[0.06em] text-accent-text">
        {step.area} · {index + 1} of {steps.length}
      </div>
      <h1 className="mt-1 text-[28px] font-extrabold leading-tight tracking-[-0.02em]">
        {step.name}
      </h1>

      <ol className="mt-3 space-y-1.5">
        {step.how.map((line, i) => (
          <li key={i} className="flex gap-2.5 text-[15px] font-medium leading-snug text-text">
            <span className="mt-[1px] flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface-3 text-[11px] font-extrabold text-text-2">
              {i + 1}
            </span>
            {line}
          </li>
        ))}
      </ol>

      <div className="my-6">
        <Pacer key={step.id + index} step={step} sound={sound} onFinish={next} />
      </div>

      <button
        type="button"
        onClick={next}
        className="press flex h-[52px] w-full items-center justify-center rounded-btn border border-accent bg-accent text-base font-extrabold text-accent-contrast"
      >
        {last ? "Finish session" : "Done, next exercise"}
      </button>

      <div className="mt-4 rounded-row border border-border bg-surface-2 px-3.5 py-3">
        <p className="text-[13px] font-semibold leading-snug text-text-2">{step.why}</p>
        <button
          type="button"
          onClick={() => setShowTrial((v) => !v)}
          className="mt-1.5 flex items-center gap-1 text-[12.5px] font-bold text-accent-text"
          aria-expanded={showTrial}
        >
          From the trial
          <span className={showTrial ? "rotate-180" : ""}>
            <IconChevDown s={14} />
          </span>
        </button>
        {showTrial && (
          <p className="mt-1.5 text-[12.5px] font-medium leading-snug text-text-3">
            {step.trial}
          </p>
        )}
      </div>
    </div>
  );
}

const CONFETTI = ["rgb(var(--c-streak))", "rgb(var(--c-accent))", "#f5c518", "rgb(var(--c-freeze))"];

function Celebration({
  before,
  after,
}: {
  before: StreakSummary;
  after: StreakSummary;
}) {
  const { data } = useAppData();
  const router = useRouter();
  const program = data.snore!;
  const today = toDateKey(new Date());
  const extended = after.todayDone && !before.todayDone;
  const milestone = extended && MILESTONES.includes(after.current) ? after.current : null;
  const freezeEarned = after.freezes > before.freezes;
  const rated = ratingOn(program, today);
  // Ask about last night once a day, after the first session.
  const [askRating] = useState(() => after.todayCount === 1 && !rated);

  const extra = before.todayDone;
  const title = extended
    ? after.current === 1
      ? "Streak started!"
      : "Streak extended!"
    : extra
      ? "Extra practice done!"
      : "Session done!";
  const subtitle = extra
    ? "Today’s streak was already safe. Extra practice still counts for your muscles."
    : extended
    ? after.current === 1
      ? "Day one done. Come back tomorrow for two sessions to keep it going."
      : "Both sessions done today. See you tomorrow morning."
    : after.current > 0
      ? `One more session today keeps your ${after.current}-day streak going.`
      : "One more session today starts your streak.";

  return (
    <div className="relative flex min-h-full flex-col items-center pt-6 text-center">
      {extended && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-0 overflow-visible">
          {Array.from({ length: 22 }).map((_, i) => (
            <span
              key={i}
              className="absolute top-0 animate-confetti rounded-[2px]"
              style={{
                left: `${(i * 47) % 100}%`,
                width: 7 + (i % 3) * 3,
                height: 7 + (i % 3) * 3,
                background: CONFETTI[i % CONFETTI.length],
                animationDelay: `${(i % 6) * 0.12}s`,
                animationDuration: `${1.1 + (i % 5) * 0.18}s`,
              }}
            />
          ))}
        </div>
      )}

      <div className="animate-popIn">
        <StreakFlame lit={after.todayDone} size={96} />
      </div>
      <div className="mt-1 text-[64px] font-extrabold leading-none tabular-nums text-text">
        {after.current}
      </div>
      <div className={`text-[15px] font-extrabold ${after.todayDone ? "text-streak" : "text-text-3"}`}>
        day streak
      </div>

      <h1 className="mt-5 text-[26px] font-extrabold tracking-[-0.01em]">{title}</h1>
      <p className="mx-auto mt-1.5 max-w-[310px] text-[14.5px] font-medium leading-snug text-text-2">
        {subtitle}
      </p>

      {(milestone || freezeEarned) && (
        <div className="mt-4 flex w-full flex-col gap-2">
          {milestone && (
            <div className="animate-popIn rounded-row border border-streak/40 bg-streak/10 px-4 py-3 text-[14px] font-extrabold text-streak">
              {milestone === 84
                ? "12 weeks: you’ve matched the length of the trial!"
                : `${milestone}-day milestone reached!`}
            </div>
          )}
          {freezeEarned && (
            <div className="flex items-center justify-center gap-2 rounded-row border border-freeze/40 bg-freeze/10 px-4 py-3 text-[14px] font-extrabold text-freeze">
              <IconSnowflake s={18} /> You earned a streak freeze
            </div>
          )}
        </div>
      )}

      <div className="mt-5 w-full">
        <TodayChips program={program} summary={after} today={today} />
      </div>

      {askRating && <RateNight />}

      <button
        type="button"
        onClick={() => router.push("/snore")}
        className="press mt-6 flex h-[52px] w-full items-center justify-center rounded-btn border border-accent bg-accent text-base font-extrabold text-accent-contrast"
      >
        Continue
      </button>
      <button
        type="button"
        onClick={() => router.push("/")}
        className="press mt-2.5 flex h-[46px] w-full items-center justify-center rounded-btn border border-border bg-surface-2 text-[15px] font-bold text-text"
      >
        Back to Today
      </button>
    </div>
  );
}

// "How was last night?" — one tap, optional.
function RateNight() {
  const { data, update } = useAppData();
  const today = toDateKey(new Date());
  const current = data.snore ? ratingOn(data.snore, today) : null;
  const levels: SnoreLevel[] = [0, 1, 2, 3];
  return (
    <div className="mt-5 w-full rounded-card border border-border bg-surface p-4 text-left shadow-card">
      <div className="text-[15px] font-extrabold text-text">How was your snoring last night?</div>
      <p className="mt-0.5 text-[12.5px] font-medium leading-snug text-text-3">
        Ask your partner or check a snore-recording app. Tracking this shows whether the exercises are working.
      </p>
      <div className="mt-3 grid grid-cols-4 gap-1.5">
        {levels.map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => update((d) => rateLastNight(d, today, l))}
            className={`press rounded-chip border px-1 py-2.5 text-[12.5px] font-extrabold ${
              current?.level === l
                ? "border-accent bg-accent text-accent-contrast"
                : "border-border bg-surface-2 text-text"
            }`}
          >
            {LEVEL_LABELS[l]}
          </button>
        ))}
      </div>
      {current && (
        <p className="mt-2 text-[12px] font-semibold text-accent-text">Saved. Thanks!</p>
      )}
    </div>
  );
}
