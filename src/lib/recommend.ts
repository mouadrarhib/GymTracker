import type { Exercise, Goal } from "./types";

export type MovementType = "compound" | "isolation";

const COMPOUND_KEYWORDS = [
  /squat/i,
  /deadlift/i,
  /press/i,
  /\brow\b/i,
  /pull-?up/i,
  /chin-?up/i,
  /lunge/i,
  /clean/i,
  /snatch/i,
  /\bdip\b/i,
  /thrust/i,
];

export function classifyMovement(exercise: Exercise): MovementType {
  return COMPOUND_KEYWORDS.some((re) => re.test(exercise.name)) ? "compound" : "isolation";
}

export interface RepRecommendation {
  sets: number;
  repsLow: number;
  repsHigh: number;
  restSeconds: number;
}

// Compound-lift ranges by goal. "recomposition" leans on a strength-style
// rep range (low reps, long rest) since preserving/building strength while
// diet drives body-composition change is the standard recomp approach —
// the other three goals map directly onto the strength/hypertrophy/endurance
// continuum the app's onboarding describes.
const GOAL_RANGES: Record<Goal, RepRecommendation> = {
  recomposition: { sets: 4, repsLow: 4, repsHigh: 6, restSeconds: 150 },
  muscle_gain: { sets: 4, repsLow: 8, repsHigh: 12, restSeconds: 90 },
  fat_loss: { sets: 3, repsLow: 12, repsHigh: 20, restSeconds: 45 },
  maintenance: { sets: 3, repsLow: 8, repsHigh: 12, restSeconds: 90 },
};

// Isolation/accessory movements default to higher reps regardless of goal.
const ISOLATION_RANGE: RepRecommendation = { sets: 3, repsLow: 12, repsHigh: 15, restSeconds: 45 };

export function recommendSetsReps(exercise: Exercise, goal: Goal): RepRecommendation {
  if (classifyMovement(exercise) === "isolation") return ISOLATION_RANGE;
  return GOAL_RANGES[goal];
}
