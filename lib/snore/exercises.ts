// The guided routine for the Snore tab.
//
// Source protocol: Ieto V, et al. "Effects of oropharyngeal exercises on
// snoring: a randomized trial." Chest 2015;148:683–691 (PubMed 25950418),
// itself a shortened version of Guimarães KC, et al., Am J Respir Crit Care Med
// 2009;179:962–966. The exercise wording and doses below are taken from Table 2
// of de Felício CM, et al. "Obstructive sleep apnea: focus on myofunctional
// therapy." Nat Sci Sleep 2018;10:271–286 (PMC6132228), which lists the
// protocols exercise by exercise; "Ieto" rows are its reference 39.
//
// The trial did 3 sessions a day at 20 repetitions (10 per side for the cheek).
// This app does 2 sessions a day, so each session does 30 (15 per side) to keep
// the daily total the same as the trial's. The pacer's beat is only a guide;
// the trial doesn't specify a tempo.

export type SnoreArea = "Soft palate" | "Tongue" | "Cheeks";

export interface SnoreStep {
  id: string;
  name: string;
  area: SnoreArea;
  // Short, plain-language instructions, one line each.
  how: string[];
  // What it's for, in one line.
  why: string;
  // The trial's own wording and dose, shown so it can be checked.
  trial: string;
  // "reps": a beat every `paceSec` until `count` reps are done.
  // "hold": hold for `holdSec`, rest `restSec`, `count` times.
  kind: "reps" | "hold";
  count: number;
  paceSec: number;
  holdSec?: number;
  restSec?: number;
}

// The silent palate lift starts "after gaining control and coordination of
// movement (~after 3–5 weeks)". The app adds it from day 29 (week 5).
export const PALATE_HOLD_UNLOCK_DAY = 28;

const PALATE_A: SnoreStep = {
  id: "palate-a",
  name: "Say “A”",
  area: "Soft palate",
  how: [
    "Open your mouth and say a short, strong “ah”.",
    "Feel the soft back part of the roof of your mouth and the uvula lift each time.",
    "Check in a mirror the first few times.",
  ],
  why: "Strengthens the soft palate, which vibrates when you snore.",
  trial:
    "“Elevate the soft palate and uvula while intermittently saying the vowel ‘A’”: 20 repetitions, 3 times a day.",
  kind: "reps",
  count: 30,
  paceSec: 1.5,
};

const PALATE_HOLD: SnoreStep = {
  id: "palate-hold",
  name: "Silent palate lift",
  area: "Soft palate",
  how: [
    "Lift your soft palate and uvula the same way as for “ah”, but make no sound.",
    "Hold it up for the countdown, then relax.",
  ],
  why: "Trains the same lift without your voice, once you can feel it.",
  trial:
    "“Elevate the soft palate and uvula without vocalization, after gaining control and coordination of movement (~after 3–5 weeks)”: hold 5 s, 3 times a day. The number of holds isn’t published; the app uses 5.",
  kind: "hold",
  count: 5,
  paceSec: 0,
  holdSec: 5,
  restSec: 3,
};

const TONGUE_SLIDE: SnoreStep = {
  id: "tongue-slide",
  name: "Tongue slide",
  area: "Tongue",
  how: [
    "Put the tip of your tongue on the roof of your mouth, just behind your top front teeth.",
    "Slide it backward along the roof as far as it goes.",
    "Bring it back to the front and repeat.",
  ],
  why: "Builds the muscles that hold your tongue up and forward.",
  trial:
    "“Place the tip of the tongue against the front of the palate and slide the tongue backward”: 20 repetitions, 3 times a day.",
  kind: "reps",
  count: 30,
  paceSec: 2,
};

const TONGUE_PRESS: SnoreStep = {
  id: "tongue-press",
  name: "Whole-tongue press",
  area: "Tongue",
  how: [
    "Suck your whole tongue up against the roof of your mouth.",
    "Press the entire tongue flat against it, then let go.",
  ],
  why: "Trains the tongue to rest high instead of falling back.",
  trial:
    "“Press the entire tongue upward against the palate” (Guimarães: “forced tongue sucking upward against the palate”): 20 repetitions, 3 times a day.",
  kind: "reps",
  count: 30,
  paceSec: 2,
};

const TONGUE_DOWN: SnoreStep = {
  id: "tongue-down",
  name: "Tongue-base push",
  area: "Tongue",
  how: [
    "Keep the tip of your tongue touching the back of your bottom front teeth.",
    "Push the back of your tongue down toward the floor of your mouth.",
    "Relax and repeat.",
  ],
  why: "Works the back of the tongue, the part that narrows the airway.",
  trial:
    "“Place the tongue tip in contact with the inferior incisive teeth and force its posterior region of the tongue downward”: 20 repetitions, 3 times a day.",
  kind: "reps",
  count: 30,
  paceSec: 2,
};

const cheek = (side: "right" | "left"): SnoreStep => ({
  id: `cheek-${side}`,
  name: `Cheek push (${side})`,
  area: "Cheeks",
  how: [
    `With a clean finger, press the inside of your ${side} cheek outward.`,
    "Push the cheek back in against your finger, then relax.",
  ],
  why: "Part of the trial routine. Reviewers note its effect on the airway is less clear.",
  trial:
    "“Recruitment of the buccinator muscle against the finger that is introduced into the oral cavity”: 10 repetitions each side, 3 times a day.",
  kind: "reps",
  count: 15,
  paceSec: 2,
});

// The steps of one session on a given program day (0 = start day).
export function sessionSteps(dayIndex: number): SnoreStep[] {
  return [
    PALATE_A,
    ...(dayIndex >= PALATE_HOLD_UNLOCK_DAY ? [PALATE_HOLD] : []),
    TONGUE_SLIDE,
    TONGUE_PRESS,
    TONGUE_DOWN,
    cheek("right"),
    cheek("left"),
  ];
}

export const ALL_STEPS: SnoreStep[] = sessionSteps(PALATE_HOLD_UNLOCK_DAY);

// Rough length of a step in seconds, for the "about N minutes" estimate.
export function stepSeconds(step: SnoreStep): number {
  return step.kind === "hold"
    ? step.count * ((step.holdSec ?? 0) + (step.restSec ?? 0))
    : step.count * step.paceSec;
}

export function sessionMinutes(dayIndex: number): number {
  const steps = sessionSteps(dayIndex);
  // Plus ~15 s per step to read it and get set.
  const secs = steps.reduce((t, s) => t + stepSeconds(s) + 15, 0);
  return Math.round(secs / 60);
}

// Habits the trial asked people to use at every meal (not part of a session).
export const MEALTIME_HABITS = [
  {
    title: "Chew on both sides",
    body: "Alternate sides as you chew instead of favouring one.",
  },
  {
    title: "Swallow with your tongue up",
    body: "Swallow with your tongue against the roof of your mouth and your teeth together, without squeezing your lips or cheeks.",
  },
];

export const SOURCES = [
  {
    label: "Ieto et al. 2015, Chest — randomized trial of these exercises for snoring",
    url: "https://pubmed.ncbi.nlm.nih.gov/25950418/",
  },
  {
    label: "Guimarães et al. 2009 — the original exercise protocol",
    url: "https://pubmed.ncbi.nlm.nih.gov/19234106/",
  },
  {
    label: "de Felício et al. 2018 — review listing each exercise and dose",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6132228/",
  },
  {
    label: "Camacho et al. 2018 — meta-analysis of exercises for snoring",
    url: "https://pubmed.ncbi.nlm.nih.gov/29275425/",
  },
  {
    label: "Cochrane review 2020 — myofunctional therapy for sleep apnoea",
    url: "https://www.cochranelibrary.com/cdsr/doi/10.1002/14651858.CD013449.pub2/full",
  },
];
