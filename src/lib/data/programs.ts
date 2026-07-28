import { createClient } from "@/lib/supabase/client";
import type { Program, ProgramDay, ProgramExercise } from "../types";

function mapProgram(row: { id: string; user_id: string; name: string; created_at: string }): Program {
  return { id: row.id, userId: row.user_id, name: row.name, createdAt: row.created_at };
}

function mapDay(row: { id: string; program_id: string; label: string; order: number }): ProgramDay {
  return { id: row.id, programId: row.program_id, label: row.label, order: row.order };
}

function mapExercise(row: {
  id: string;
  program_day_id: string;
  exercise_id: string;
  recommended_sets: number;
  recommended_reps_low: number;
  recommended_reps_high: number;
  order: number;
}): ProgramExercise {
  return {
    id: row.id,
    programDayId: row.program_day_id,
    exerciseId: row.exercise_id,
    recommendedSets: row.recommended_sets,
    recommendedRepsLow: row.recommended_reps_low,
    recommendedRepsHigh: row.recommended_reps_high,
    order: row.order,
  };
}

export async function getPrograms(userId: string): Promise<Program[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("programs")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data.map(mapProgram);
}

export async function createProgram(userId: string, name: string): Promise<Program> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("programs")
    .insert({ user_id: userId, name })
    .select("*")
    .single();
  if (error || !data) throw error ?? new Error("Failed to create program");
  return mapProgram(data);
}

export async function renameProgram(programId: string, name: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("programs").update({ name }).eq("id", programId);
  if (error) throw error;
}

export async function getProgramDays(programId: string): Promise<ProgramDay[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("program_days")
    .select("*")
    .eq("program_id", programId)
    .order("order", { ascending: true });
  if (error) throw error;
  return data.map(mapDay);
}

export async function getProgramDay(dayId: string): Promise<ProgramDay | undefined> {
  const supabase = createClient();
  const { data, error } = await supabase.from("program_days").select("*").eq("id", dayId).maybeSingle();
  if (error || !data) return undefined;
  return mapDay(data);
}

export async function addProgramDay(programId: string, label: string): Promise<ProgramDay> {
  const supabase = createClient();
  const { count } = await supabase
    .from("program_days")
    .select("*", { count: "exact", head: true })
    .eq("program_id", programId);
  const { data, error } = await supabase
    .from("program_days")
    .insert({ program_id: programId, label, order: count ?? 0 })
    .select("*")
    .single();
  if (error || !data) throw error ?? new Error("Failed to add day");
  return mapDay(data);
}

export async function renameProgramDay(dayId: string, label: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("program_days").update({ label }).eq("id", dayId);
  if (error) throw error;
}

export async function reorderProgramDays(_programId: string, orderedDayIds: string[]): Promise<void> {
  const supabase = createClient();
  await Promise.all(
    orderedDayIds.map((id, order) => supabase.from("program_days").update({ order }).eq("id", id))
  );
}

export async function deleteProgramDay(dayId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("program_days").delete().eq("id", dayId);
  if (error) throw error;
}

export async function getProgramExercises(programDayId: string): Promise<ProgramExercise[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("program_exercises")
    .select("*")
    .eq("program_day_id", programDayId)
    .order("order", { ascending: true });
  if (error) throw error;
  return data.map(mapExercise);
}

export async function getProgramExercise(id: string): Promise<ProgramExercise | undefined> {
  const supabase = createClient();
  const { data, error } = await supabase.from("program_exercises").select("*").eq("id", id).maybeSingle();
  if (error || !data) return undefined;
  return mapExercise(data);
}

export async function addProgramExercise(
  programDayId: string,
  exerciseId: string,
  recommendedSets: number,
  recommendedRepsLow: number,
  recommendedRepsHigh: number
): Promise<ProgramExercise> {
  const supabase = createClient();
  const { count } = await supabase
    .from("program_exercises")
    .select("*", { count: "exact", head: true })
    .eq("program_day_id", programDayId);
  const { data, error } = await supabase
    .from("program_exercises")
    .insert({
      program_day_id: programDayId,
      exercise_id: exerciseId,
      recommended_sets: recommendedSets,
      recommended_reps_low: recommendedRepsLow,
      recommended_reps_high: recommendedRepsHigh,
      order: count ?? 0,
    })
    .select("*")
    .single();
  if (error || !data) throw error ?? new Error("Failed to add exercise");
  return mapExercise(data);
}

export async function updateProgramExercise(
  id: string,
  patch: Partial<Pick<ProgramExercise, "recommendedSets" | "recommendedRepsLow" | "recommendedRepsHigh">>
): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("program_exercises")
    .update({
      recommended_sets: patch.recommendedSets,
      recommended_reps_low: patch.recommendedRepsLow,
      recommended_reps_high: patch.recommendedRepsHigh,
    })
    .eq("id", id);
  if (error) throw error;
}

export async function removeProgramExercise(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("program_exercises").delete().eq("id", id);
  if (error) throw error;
}

export async function reorderProgramExercises(_programDayId: string, orderedIds: string[]): Promise<void> {
  const supabase = createClient();
  await Promise.all(
    orderedIds.map((id, order) => supabase.from("program_exercises").update({ order }).eq("id", id))
  );
}
