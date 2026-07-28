import rawExercises from "@/data/exercises.json";
import type { Exercise } from "../types";

const exercises = rawExercises as Exercise[];

export function getAllExercises(): Exercise[] {
  return exercises;
}

export function getExerciseById(id: string): Exercise | undefined {
  return exercises.find((e) => e.id === id);
}

export interface ExerciseFilters {
  query?: string;
  muscleGroup?: string;
  equipment?: string;
}

export function searchExercises(filters: ExerciseFilters): Exercise[] {
  const q = filters.query?.trim().toLowerCase();
  return exercises.filter((e) => {
    if (q && !e.name.toLowerCase().includes(q)) return false;
    if (filters.muscleGroup && e.muscleGroup !== filters.muscleGroup) return false;
    if (filters.equipment && e.equipment !== filters.equipment) return false;
    return true;
  });
}

export function getMuscleGroups(): string[] {
  return [...new Set(exercises.map((e) => e.muscleGroup))].sort();
}

export function getEquipmentList(): string[] {
  return [...new Set(exercises.map((e) => e.equipment))].sort();
}
