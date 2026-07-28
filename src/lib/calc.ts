import type { ActivityLevel, Goal, Sex } from "./types";

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  very_active: 1.725,
};

export function calculateBmr(sex: Sex, weightKg: number, heightCm: number, age: number): number {
  // Mifflin-St Jeor
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return Math.round(sex === "male" ? base + 5 : base - 161);
}

export function calculateTdee(bmr: number, activityLevel: ActivityLevel): number {
  return Math.round(bmr * ACTIVITY_MULTIPLIERS[activityLevel]);
}

export function calculateCalorieTarget(tdee: number, goal: Goal): number {
  switch (goal) {
    case "fat_loss":
      return Math.round(tdee - 500);
    case "muscle_gain":
      return Math.round(tdee + 300);
    case "recomposition":
      return Math.round(tdee - 150);
    case "maintenance":
    default:
      return tdee;
  }
}

export function calculateProteinTargetG(weightKg: number, goal: Goal): number {
  // g per kg bodyweight — higher for goals that depend on preserving/building muscle
  const perKg = goal === "maintenance" ? 1.6 : 2.0;
  return Math.round(weightKg * perKg);
}

export interface Targets {
  bmr: number;
  tdee: number;
  calorieTarget: number;
  proteinTargetG: number;
}

export function calculateTargets(
  sex: Sex,
  weightKg: number,
  heightCm: number,
  age: number,
  activityLevel: ActivityLevel,
  goal: Goal
): Targets {
  const bmr = calculateBmr(sex, weightKg, heightCm, age);
  const tdee = calculateTdee(bmr, activityLevel);
  return {
    bmr,
    tdee,
    calorieTarget: calculateCalorieTarget(tdee, goal),
    proteinTargetG: calculateProteinTargetG(weightKg, goal),
  };
}
