// Demo photos for the lifting library, keyed by exercise id.
//
// Images come from free-exercise-db (github.com/yuhonas/free-exercise-db,
// released under the Unlicense) and are stored locally under
// public/exercise-images/<datasetId>/{0,1}.jpg, resized to 640px wide.
// 0.jpg is the start position, 1.jpg the end position.
//
// "similar" marks a stand-in photo of a close variation (for example a
// dumbbell lateral raise shown for the machine version).

export interface ExerciseImage {
  start: string;
  end: string;
  match: "exact" | "similar";
}

const DATASET: Record<string, [datasetId: string, match: "exact" | "similar"]> = {
  "incline-db-press": ["Incline_Dumbbell_Press", "exact"],
  "machine-chest-press": ["Machine_Bench_Press", "exact"],
  "barbell-bench-press": ["Barbell_Bench_Press_-_Medium_Grip", "exact"],
  "pec-deck": ["Butterfly", "exact"],
  "db-shoulder-press": ["Dumbbell_Shoulder_Press", "exact"],
  "cable-lateral-raise": ["Cable_Seated_Lateral_Raise", "similar"],
  "db-lateral-raise": ["Side_Lateral_Raise", "exact"],
  "machine-lateral-raise": ["Side_Lateral_Raise", "similar"],
  "reverse-pec-deck": ["Reverse_Machine_Flyes", "exact"],
  "cable-rear-delt-fly": ["Cable_Rear_Delt_Fly", "exact"],
  "cable-pushdown": ["Triceps_Pushdown", "exact"],
  "overhead-cable-ext": ["Cable_Rope_Overhead_Triceps_Extension", "exact"],
  "skull-crushers": ["EZ-Bar_Skullcrusher", "exact"],
  "dips": ["Dips_-_Triceps_Version", "exact"],
  "close-grip-bench-press": ["Close-Grip_Barbell_Bench_Press", "exact"],
  "lat-pulldown": ["Wide-Grip_Lat_Pulldown", "exact"],
  "chest-supported-row": ["Dumbbell_Incline_Row", "exact"],
  "pull-ups": ["Pullups", "exact"],
  "straight-arm-pulldown": ["Straight-Arm_Pulldown", "exact"],
  "db-pullover": ["Bent-Arm_Dumbbell_Pullover", "exact"],
  "barbell-row": ["Bent_Over_Barbell_Row", "exact"],
  "incline-db-curl": ["Incline_Dumbbell_Curl", "exact"],
  "cable-curl": ["Standing_Biceps_Cable_Curl", "exact"],
  "ez-bar-curl": ["EZ-Bar_Curl", "exact"],
  "hammer-curl": ["Hammer_Curls", "exact"],
  "preacher-curl": ["Machine_Preacher_Curls", "exact"],
  "hack-squat": ["Hack_Squat", "exact"],
  "leg-press": ["Leg_Press", "exact"],
  "barbell-squat": ["Barbell_Full_Squat", "exact"],
  "leg-extension": ["Leg_Extensions", "exact"],
  "seated-leg-curl": ["Seated_Leg_Curl", "exact"],
  "romanian-deadlift": ["Romanian_Deadlift", "exact"],
  "lying-leg-curl": ["Lying_Leg_Curls", "exact"],
  "hip-thrust": ["Barbell_Hip_Thrust", "exact"],
  "cable-kickback": ["One-Legged_Cable_Kickback", "exact"],
  "standing-calf-raise": ["Standing_Calf_Raises", "exact"],
  "seated-calf-raise": ["Seated_Calf_Raise", "exact"],
};

export function exerciseImage(exerciseId: string): ExerciseImage | undefined {
  const entry = DATASET[exerciseId];
  if (!entry) return undefined;
  const [id, match] = entry;
  return {
    start: `/exercise-images/${id}/0.jpg`,
    end: `/exercise-images/${id}/1.jpg`,
    match,
  };
}
