import { createClient } from "@/lib/supabase/client";
import type { ProgramDay, Session, SessionSet, SessionStatus } from "./types";

export type DateRange = "week" | "month" | "all";
export type VolumeMetric = "volume" | "sets";

function rangeStartDate(range: DateRange): Date | null {
  if (range === "all") return null;
  const now = new Date();
  const start = new Date(now);
  if (range === "week") start.setDate(now.getDate() - 7);
  if (range === "month") start.setMonth(now.getMonth() - 1);
  return start;
}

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

async function getFinishedSessions(
  userId: string,
  range: DateRange,
  programDayId?: string | null
): Promise<Session[]> {
  const supabase = createClient();
  let query = supabase.from("sessions").select("*").eq("user_id", userId).eq("status", "finished");
  if (programDayId) query = query.eq("program_day_id", programDayId);
  const start = rangeStartDate(range);
  if (start) query = query.gte("date", start.toISOString());
  const { data, error } = await query;
  if (error) throw error;
  return data.map(mapSession);
}

async function getSetsForSessions(sessionIds: string[]): Promise<SessionSet[]> {
  if (sessionIds.length === 0) return [];
  const supabase = createClient();
  const { data, error } = await supabase.from("session_sets").select("*").in("session_id", sessionIds);
  if (error) throw error;
  return data.map(mapSet);
}

function sessionMetric(sets: SessionSet[], metric: VolumeMetric): number {
  const logged = sets.filter((s) => s.reps > 0);
  if (metric === "sets") return logged.length;
  return logged.reduce((sum, s) => sum + s.weight * s.reps, 0);
}

export interface ChartPoint {
  x: string;
  y: number;
}

function weekLabel(date: Date): string {
  const start = new Date(date);
  start.setDate(start.getDate() - start.getDay());
  return start.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function monthLabel(date: Date): string {
  return date.toLocaleDateString(undefined, { month: "short", year: "2-digit" });
}

function startOfWeek(date: Date): Date {
  const d = new Date(date);
  d.setDate(d.getDate() - d.getDay());
  d.setHours(0, 0, 0, 0);
  return d;
}

export async function getVolumeByPeriod(
  userId: string,
  bucket: "week" | "month",
  metric: VolumeMetric,
  range: DateRange,
  programDayId: string | null
): Promise<ChartPoint[]> {
  const sessions = await getFinishedSessions(userId, range, programDayId);
  const sets = await getSetsForSessions(sessions.map((s) => s.id));
  const setsBySession = new Map<string, SessionSet[]>();
  for (const set of sets) {
    const list = setsBySession.get(set.sessionId) ?? [];
    list.push(set);
    setsBySession.set(set.sessionId, list);
  }

  const buckets = new Map<string, { order: number; value: number }>();
  for (const session of sessions) {
    const date = new Date(session.date);
    const key = bucket === "week" ? weekLabel(date) : monthLabel(date);
    const order =
      bucket === "week" ? startOfWeek(date).getTime() : new Date(date.getFullYear(), date.getMonth(), 1).getTime();
    const value = sessionMetric(setsBySession.get(session.id) ?? [], metric);
    const existing = buckets.get(key);
    buckets.set(key, { order, value: (existing?.value ?? 0) + value });
  }

  return [...buckets.entries()]
    .sort((a, b) => a[1].order - b[1].order)
    .map(([x, { value }]) => ({ x, y: Math.round(value) }));
}

export async function getLoggedExerciseIds(userId: string): Promise<Set<string>> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("session_sets")
    .select("program_exercises(exercise_id), sessions!inner(status, user_id)")
    .eq("sessions.status", "finished")
    .eq("sessions.user_id", userId);
  if (error) throw error;

  const exerciseIds = new Set<string>();
  for (const row of data) {
    const exerciseId = row.program_exercises?.exercise_id;
    if (exerciseId) exerciseIds.add(exerciseId);
  }
  return exerciseIds;
}

export async function getExerciseProgression(
  userId: string,
  exerciseId: string,
  range: DateRange
): Promise<ChartPoint[]> {
  const supabase = createClient();
  const { data: peRows, error: peError } = await supabase
    .from("program_exercises")
    .select("id")
    .eq("exercise_id", exerciseId);
  if (peError) throw peError;
  const peIds = new Set((peRows ?? []).map((r) => r.id));
  if (peIds.size === 0) return [];

  const sessions = (await getFinishedSessions(userId, range)).sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );
  const sets = await getSetsForSessions(sessions.map((s) => s.id));
  const setsBySession = new Map<string, SessionSet[]>();
  for (const set of sets) {
    const list = setsBySession.get(set.sessionId) ?? [];
    list.push(set);
    setsBySession.set(set.sessionId, list);
  }

  const points: ChartPoint[] = [];
  for (const session of sessions) {
    const sessionSets = (setsBySession.get(session.id) ?? []).filter(
      (s) => peIds.has(s.programExerciseId) && s.reps > 0
    );
    if (sessionSets.length === 0) continue;
    const topWeight = Math.max(...sessionSets.map((s) => s.weight));
    points.push({
      x: new Date(session.date).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      y: topWeight,
    });
  }
  return points;
}

export async function getLoggedProgramDays(userId: string): Promise<ProgramDay[]> {
  const sessions = await getFinishedSessions(userId, "all");
  const dayIds = [...new Set(sessions.map((s) => s.programDayId))];
  if (dayIds.length === 0) return [];

  const supabase = createClient();
  const { data, error } = await supabase.from("program_days").select("*").in("id", dayIds);
  if (error) throw error;
  return data.map((row) => ({ id: row.id, programId: row.program_id, label: row.label, order: row.order }));
}
