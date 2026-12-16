"use client";

import { useRef, useState } from "react";
import type { SkiDayKind, SkiProgram } from "@/lib/ski/types";
import {
  PROGRAM_DAYS,
  dateForIndex,
  fromDateKey,
  sessionOn,
  strengthConflicts,
} from "@/lib/ski/program";
import { DAY_KIND_LABELS, DAY_KIND_SHORT } from "@/lib/ski/sessions";

// Colour per session type: the cell is tinted when planned and filled solid
// once done. Strength = green, power / conditioning = blue, endurance = amber.
type Tone = "strength" | "power" | "endurance" | "warmup" | "rest";
function toneFor(kind: SkiDayKind): Tone {
  if (kind === "s1" || kind === "s2" || kind === "s3") return "strength";
  if (kind === "pc1" || kind === "pc2") return "power";
  if (kind === "endurance") return "endurance";
  if (kind === "warmup-only") return "warmup";
  return "rest";
}
const TONE: Record<Tone, { planned: string; done: string; dot: string; label: string }> = {
  strength: {
    planned: "border-ski-strength/40 bg-ski-strength/15 text-text",
    done: "border-ski-strength bg-ski-strength text-white",
    dot: "bg-ski-strength",
    label: "Strength",
  },
  power: {
    planned: "border-ski-power/40 bg-ski-power/15 text-text",
    done: "border-ski-power bg-ski-power text-white",
    dot: "bg-ski-power",
    label: "Power / conditioning",
  },
  endurance: {
    planned: "border-ski-endurance/40 bg-ski-endurance/15 text-text",
    done: "border-ski-endurance bg-ski-endurance text-white",
    dot: "bg-ski-endurance",
    label: "Endurance",
  },
  warmup: {
    planned: "border-border-strong bg-surface text-text",
    done: "border-text-3 bg-text-3 text-white",
    dot: "bg-text-3",
    label: "Warm-up only",
  },
  rest: {
    planned: "border-dashed border-border bg-transparent text-text-3",
    done: "border-dashed border-border bg-transparent text-text-3",
    dot: "border border-dashed border-text-3 bg-transparent",
    label: "Rest",
  },
};
const WEEKDAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];

// 6-week grid (one row per program week). In `rearrange` mode, sessions on
// upcoming days can be dragged onto another day — or tapped, then tapped
// again on the target — to swap them. Touch scrolling is only blocked while
// rearranging.
export function SkiCalendar({
  program,
  todayIndex,
  rearrange = false,
  onOpenDay,
  onMove,
}: {
  program: SkiProgram;
  todayIndex: number;
  rearrange?: boolean;
  onOpenDay?: (index: number) => void;
  onMove?: (from: number, to: number) => void;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);
  const dragFrom = useRef<number | null>(null);
  const conflicts = new Set(strengthConflicts(program.schedule).flat());

  const movable = (i: number) =>
    i >= todayIndex && !sessionOn(program, dateForIndex(program, i));

  function indexAt(x: number, y: number): number | null {
    const el = document.elementFromPoint(x, y)?.closest("[data-day]");
    return el ? Number(el.getAttribute("data-day")) : null;
  }

  function release(i: number, x: number, y: number) {
    const from = dragFrom.current;
    dragFrom.current = null;
    setDragOver(null);
    if (!rearrange) {
      onOpenDay?.(i);
      return;
    }
    const target = indexAt(x, y);
    if (from !== null && target !== null && target !== from && movable(target)) {
      onMove?.(from, target);
      setSelected(null);
      return;
    }
    // Tap-to-move: first tap selects, second tap on another day swaps.
    if (selected === null) {
      if (movable(i)) setSelected(i);
    } else if (selected === i) {
      setSelected(null);
    } else if (movable(i)) {
      onMove?.(selected, i);
      setSelected(null);
    }
  }

  return (
    <div>
      <div className="mb-1.5 grid grid-cols-[30px_repeat(7,1fr)] gap-1 text-center text-[10.5px] font-bold uppercase text-text-3">
        <span />
        {Array.from({ length: 7 }, (_, d) => (
          <span key={d}>
            {WEEKDAY_LETTERS[fromDateKey(dateForIndex(program, d)).getDay()]}
          </span>
        ))}
      </div>
      <div className="flex flex-col gap-1">
        {Array.from({ length: PROGRAM_DAYS / 7 }, (_, w) => (
          <div key={w} className="grid grid-cols-[30px_repeat(7,1fr)] gap-1">
            <span className="flex items-center text-[11px] font-bold text-text-3">
              W{w + 1}
            </span>
            {Array.from({ length: 7 }, (_, d) => {
              const i = w * 7 + d;
              const kind = program.schedule[i];
              const date = dateForIndex(program, i);
              const done = Boolean(sessionOn(program, date));
              const past = i < todayIndex;
              const isToday = i === todayIndex;
              const tone = TONE[toneFor(kind)];
              const conflict = conflicts.has(i);
              const sel = selected === i;
              return (
                <button
                  key={i}
                  type="button"
                  data-day={i}
                  aria-label={`${DAY_KIND_LABELS[kind]}, ${fromDateKey(date).toDateString()}${done ? ", done" : ""}`}
                  onPointerDown={(e) => {
                    if (rearrange && movable(i)) {
                      dragFrom.current = i;
                      e.currentTarget.releasePointerCapture?.(e.pointerId);
                    }
                  }}
                  onPointerMove={(e) => {
                    if (dragFrom.current !== null) setDragOver(indexAt(e.clientX, e.clientY));
                  }}
                  onPointerUp={(e) => release(i, e.clientX, e.clientY)}
                  style={{ touchAction: rearrange ? "none" : "auto" }}
                  className={`relative flex h-[54px] flex-col items-center justify-center rounded-[10px] border text-center leading-tight ${
                    conflict
                      ? "border-bad bg-bad/10 text-text"
                      : sel || dragOver === i
                        ? "border-accent bg-accent-soft text-text"
                        : done
                          ? tone.done
                          : tone.planned
                  } ${isToday ? "ring-2 ring-accent ring-offset-2 ring-offset-bg" : ""} ${
                    past && !done ? "opacity-50" : ""
                  } ${rearrange && !movable(i) ? "opacity-40" : ""}`}
                >
                  <span
                    className={`text-[10px] font-semibold ${done ? "opacity-80" : "text-text-3"}`}
                  >
                    {fromDateKey(date).getDate()}
                  </span>
                  <span className="text-[11.5px] font-extrabold">
                    {kind === "rest" ? "–" : DAY_KIND_SHORT[kind]}
                  </span>
                  {done && <span className="text-[9px] font-bold">✓</span>}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Key */}
      <div className="mt-3 flex flex-wrap gap-x-3.5 gap-y-1.5">
        {(["strength", "power", "endurance", "warmup", "rest"] as const).map((t) => (
          <span key={t} className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-text-2">
            <span className={`h-2.5 w-2.5 rounded-[3px] ${TONE[t].dot}`} />
            {TONE[t].label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-text-2">
          <span className="flex h-2.5 w-2.5 items-center justify-center rounded-[3px] bg-text-3 text-[7px] font-black text-white">
            ✓
          </span>
          Solid = done
        </span>
      </div>
    </div>
  );
}
