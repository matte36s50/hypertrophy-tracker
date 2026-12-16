"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { IconCheck, IconPause, IconPlay } from "@/components/icons";
import type { SnoreStep } from "@/lib/snore/exercises";

// Short tones for the pacer. Created on the first tap (browsers only allow
// audio after a user gesture).
let audioCtx: AudioContext | null = null;
function tone(freq: number, ms: number, vol = 0.18) {
  try {
    if (!audioCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctx) return;
      audioCtx = new Ctx();
    }
    const ctx = audioCtx;
    void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = freq;
    const t = ctx.currentTime;
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + ms / 1000);
    osc.start(t);
    osc.stop(t + ms / 1000);
  } catch {
    /* ignore audio failures */
  }
}
export const tick = () => tone(660, 90, 0.12);
export const chime = () => {
  tone(784, 160);
  setTimeout(() => tone(1047, 260), 140);
};

// Where a step's pacer is at, from its running time.
export function pacerState(step: SnoreStep, ms: number) {
  if (step.kind === "reps") {
    const beat = step.paceSec * 1000;
    const done = Math.min(step.count, Math.floor(ms / beat));
    return { done, finished: done >= step.count, phase: "reps" as const, left: 0 };
  }
  const hold = (step.holdSec ?? 5) * 1000;
  const rest = (step.restSec ?? 3) * 1000;
  const cycle = hold + rest;
  // The last hold needs no rest after it.
  const total = step.count * cycle - rest;
  if (ms >= total) {
    return { done: step.count, finished: true, phase: "rest" as const, left: 0 };
  }
  const within = ms % cycle;
  const holding = within < hold;
  return {
    done: Math.floor(ms / cycle) + (holding ? 0 : 1),
    finished: false,
    phase: holding ? ("hold" as const) : ("rest" as const),
    left: Math.ceil(((holding ? hold : cycle) - within) / 1000),
  };
}

// Counts reps (or timed holds) for one step. Tap to start and pause; the ring
// pulses on every beat, with an optional tick. "Done" lets you move on early.
export function Pacer({
  step,
  sound,
  onFinish,
}: {
  step: SnoreStep;
  sound: boolean;
  onFinish: () => void;
}) {
  const [running, setRunning] = useState(false);
  const [acc, setAcc] = useState(0); // ms banked before the current run
  const [now, setNow] = useState(0);
  const startedAt = useRef<number | null>(null);
  const lastBeat = useRef("");

  const elapsed = acc + (running && startedAt.current ? now - startedAt.current : 0);
  const st = pacerState(step, elapsed);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 80);
    return () => clearInterval(id);
  }, [running]);

  // Sounds on each beat / phase change, and stop when finished.
  const beatKey = `${st.done}-${st.phase}`;
  useEffect(() => {
    if (!running || beatKey === lastBeat.current) return;
    lastBeat.current = beatKey;
    if (st.finished) {
      setAcc(elapsed);
      startedAt.current = null;
      setRunning(false);
      if (sound) chime();
      return;
    }
    if (sound && (st.done > 0 || st.phase !== "reps")) tick();
    // elapsed changes every frame; only the beat matters here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [beatKey, running, sound]);

  const toggle = useCallback(() => {
    if (running) {
      // Read the run length now: the updater runs later, after the ref is cleared.
      const ran = startedAt.current ? Date.now() - startedAt.current : 0;
      setAcc((a) => a + ran);
      startedAt.current = null;
      setRunning(false);
    } else {
      if (sound) tone(440, 1, 0.001); // unlock audio on this tap
      startedAt.current = Date.now();
      setNow(Date.now());
      lastBeat.current = `${st.done}-${st.phase}`;
      setRunning(true);
    }
  }, [running, sound, st.done, st.phase]);

  const pct = st.done / step.count;
  const size = 196;
  const r = (size - 16) / 2;
  const circ = 2 * Math.PI * r;
  const label =
    step.kind === "hold"
      ? st.finished
        ? "All holds done"
        : !running && elapsed === 0
          ? `${step.count} holds of ${step.holdSec} s`
          : st.phase === "hold"
            ? `Hold · ${st.left}`
            : `Relax · ${st.left}`
      : st.finished
        ? "All reps done"
        : `of ${step.count} reps`;

  return (
    <div className="flex flex-col items-center">
      <button
        type="button"
        onClick={st.finished ? onFinish : toggle}
        className="press relative rounded-full"
        style={{ width: size, height: size }}
        aria-label={st.finished ? "Next exercise" : running ? "Pause" : "Start"}
      >
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" className="stroke-surface-3" strokeWidth={12} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            className={st.finished ? "stroke-accent" : "stroke-streak"}
            strokeWidth={12}
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={circ * (1 - pct)}
            style={{ transition: "stroke-dashoffset .25s ease" }}
          />
        </svg>
        <span
          key={beatKey}
          className={`absolute inset-[22px] flex flex-col items-center justify-center rounded-full bg-surface-2 ${
            running ? "beat-pulse" : ""
          }`}
        >
          {st.finished ? (
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent text-accent-contrast">
              <IconCheck s={30} />
            </span>
          ) : (
            <span className="text-[46px] font-extrabold leading-none tabular-nums text-text">
              {st.done}
            </span>
          )}
          <span className="mt-1.5 text-[12.5px] font-bold text-text-3">{label}</span>
          {!st.finished && (
            <span className="mt-2 text-text-2">
              {running ? <IconPause s={20} /> : <IconPlay s={20} />}
            </span>
          )}
        </span>
      </button>
      {!st.finished && (
        <p className="mt-3 text-center text-[12.5px] font-semibold text-text-3">
          {running
            ? step.kind === "reps"
              ? "Follow the beat, or go at your own steady pace."
              : "Hold while it counts down, relax on “Relax”."
            : elapsed === 0
              ? "Tap the circle to start."
              : "Paused. Tap to carry on."}
        </p>
      )}
    </div>
  );
}
