// App-facing data model — mirrors the Supabase Postgres schema in
// supabase/migrations/*.sql. Auth identity (id, email) comes from Supabase
// Auth's own `auth.users`; everything else is one of these tables.

export type Sex = "male" | "female";
export type ActivityLevel = "sedentary" | "light" | "moderate" | "very_active";
export type Goal = "muscle_gain" | "fat_loss" | "recomposition" | "maintenance";
export type SessionStatus = "in_progress" | "finished";

export interface Profile {
  id: string; // = auth.users.id
  name: string;
  age: number;
  sex: Sex;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goal: Goal;
  injuryNotes: string;
  backInjuryFlag: boolean;
  bmr: number;
  tdee: number;
  calorieTarget: number;
  proteinTargetG: number;
  onboarded: boolean;
  updatedAt: string;
}

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: string;
  target: string;
  equipment: string;
  gifUrl: string;
  backSafe: boolean;
}

export interface Program {
  id: string;
  userId: string;
  name: string;
  createdAt: string;
}

export interface ProgramDay {
  id: string;
  programId: string;
  label: string;
  order: number;
}

export interface ProgramExercise {
  id: string;
  programDayId: string;
  exerciseId: string;
  recommendedSets: number;
  recommendedRepsLow: number;
  recommendedRepsHigh: number;
  order: number;
}

export interface Session {
  id: string;
  userId: string;
  programDayId: string;
  date: string;
  status: SessionStatus;
  finishedAt?: string;
}

export interface SessionSet {
  id: string;
  sessionId: string;
  programExerciseId: string;
  setNumber: number;
  weight: number;
  reps: number;
  confirmed: boolean;
  updatedAt: string;
}

export interface WeighIn {
  id: string;
  userId: string;
  date: string;
  weightKg: number;
}
