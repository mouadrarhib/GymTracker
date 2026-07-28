// Data model — designed to map 1:1 onto SQL tables for the Supabase-backed
// Version 2. Keep every shape here explicit even though it's serialized into
// localStorage today.

export type Sex = "male" | "female";
export type ActivityLevel = "sedentary" | "light" | "moderate" | "very_active";
export type Goal = "muscle_gain" | "fat_loss" | "recomposition" | "maintenance";
export type SessionStatus = "in_progress" | "finished";

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string; // local-only mock auth, not real security
  createdAt: string;
}

export interface Profile {
  userId: string;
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
