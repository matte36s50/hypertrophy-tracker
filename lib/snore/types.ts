// Data for the anti-snoring exercise program (the Snore tab).

// One finished guided session. A day's goal is two of these.
export interface SnoreSession {
  id: string;
  // Local calendar day it counts toward (YYYY-MM-DD).
  date: string;
  // ISO timestamp of when it was finished.
  finishedAt: string;
}

// How loud last night's snoring was, as reported the next morning (by a
// partner or a snore-recording app). 0 = quiet … 3 = very loud.
export type SnoreLevel = 0 | 1 | 2 | 3;

export interface SnoreRating {
  // The morning the rating was given (it describes the night before).
  date: string;
  level: SnoreLevel;
}

export interface SnoreProgram {
  // Day the program was started (YYYY-MM-DD). Week numbers count from here.
  startedOn: string;
  sessions: SnoreSession[];
  ratings: SnoreRating[];
  // Times for the calendar reminders, as "HH:MM" (24h).
  reminders: { first: string; second: string };
}
