import { createClient } from "@/lib/supabase/client";
import type { Session, SessionSet, SessionStatus } from "../types";

function mapSession(row: {
  id: string;
  user_id: string;
  program_day_id: string;
  date: string;
  status: string;
  finished_at: string | null;
}): Session {
  return {
    id: row.id,
    userId: row.user_id,
    programDayId: row.program_day_id,
    date: row.date,
    status: row.status as SessionStatus,
    finishedAt: row.finished_at ?? undefined,
  };
}

function mapSet(row: {
  id: string;
  session_id: string;
  program_exercise_id: string;
  set_number: number;
  weight: number;
  reps: number;
  confirmed: boolean;
  updated_at: string;
}): SessionSet {
  return {
    id: row.id,
    sessionId: row.session_id,
    programExerciseId: row.program_exercise_id,
    setNumber: row.set_number,
    weight: row.weight,
    reps: row.reps,
    confirmed: row.confirmed,
    updatedAt: row.updated_at,
  };
}

export async function getSessions(userId: string): Promise<Session[]> {
  const supabase = createClient();
  const { data, error } = await supabase.from("sessions").select("*").eq("user_id", userId);
  if (error) throw error;
  return data.map(mapSession);
}

export async function getSessionHistory(userId: string): Promise<Session[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("sessions")
    .select("*")
    .eq("user_id", userId)
    .eq("status", "finished")
    .order("date", { ascending: false });
  if (error) throw error;
  return data.map(mapSession);
}

export async function getSession(sessionId: string): Promise<Session | undefined> {
  const supabase = createClient();
  const { data, error } = await supabase.from("sessions").select("*").eq("id", sessionId).maybeSingle();
  if (error || !data) return undefined;
  return mapSession(data);
}

export async function getActiveSession(userId: string, programDayId: string): Promise<Session | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("sessions")
    .select("*")
    .eq("user_id", userId)
    .eq("program_day_id", programDayId)
    .eq("status", "in_progress")
    .maybeSingle();
  if (error || !data) return null;
  return mapSession(data);
}

export async function startSession(userId: string, programDayId: string): Promise<Session> {
  const existing = await getActiveSession(userId, programDayId);
  if (existing) return existing;

  const supabase = createClient();
  const { data, error } = await supabase
    .from("sessions")
    .insert({ user_id: userId, program_day_id: programDayId, status: "in_progress" })
    .select("*")
    .single();
  if (error || !data) throw error ?? new Error("Failed to start session");
  return mapSession(data);
}

export async function getSessionSets(sessionId: string): Promise<SessionSet[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("session_sets")
    .select("*")
    .eq("session_id", sessionId)
    .order("set_number", { ascending: true });
  if (error) throw error;
  return data.map(mapSet);
}

// Debounced autosave draft — upserts weight/reps for a single set without
// requiring the whole workout to finish first.
export async function saveSet(
  sessionId: string,
  programExerciseId: string,
  setNumber: number,
  weight: number,
  reps: number
): Promise<SessionSet> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("session_sets")
    .upsert(
      {
        session_id: sessionId,
        program_exercise_id: programExerciseId,
        set_number: setNumber,
        weight,
        reps,
        confirmed: false,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "session_id,program_exercise_id,set_number" }
    )
    .select("*")
    .single();
  if (error || !data) throw error ?? new Error("Failed to save set");
  return mapSet(data);
}

// "Save exercise" — commits the current draft values for every set under
// this exercise so they're marked as confirmed rather than an in-flight draft.
export async function confirmExercise(sessionId: string, programExerciseId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("session_sets")
    .update({ confirmed: true })
    .eq("session_id", sessionId)
    .eq("program_exercise_id", programExerciseId);
  if (error) throw error;
}

export async function finishSession(sessionId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("sessions")
    .update({ status: "finished", finished_at: new Date().toISOString() })
    .eq("id", sessionId);
  if (error) throw error;
}

// Last logged numbers for a given exercise (by exerciseId), used as a
// reference target on the session logging card.
export async function getLastLoggedSets(userId: string, exerciseId: string): Promise<SessionSet[] | null> {
  const supabase = createClient();

  const { data: peRows, error: peError } = await supabase
    .from("program_exercises")
    .select("id")
    .eq("exercise_id", exerciseId);
  if (peError || !peRows || peRows.length === 0) return null;
  const peIds = peRows.map((r) => r.id);

  const { data, error } = await supabase
    .from("session_sets")
    .select("*, sessions!inner(date, status, user_id)")
    .in("program_exercise_id", peIds)
    .eq("sessions.status", "finished")
    .eq("sessions.user_id", userId)
    .order("date", { referencedTable: "sessions", ascending: false });

  if (error || !data || data.length === 0) return null;

  const latestSessionId = data[0].session_id;
  return data
    .filter((row) => row.session_id === latestSessionId)
    .map(mapSet)
    .sort((a, b) => a.setNumber - b.setNumber);
}
