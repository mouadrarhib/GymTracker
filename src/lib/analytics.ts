import { readTable } from "./storage";
import { getSessions } from "./data/sessions";
import type { ProgramDay, ProgramExercise, Session, SessionSet } from "./types";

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

export function filterSessionsByRange(sessions: Session[], range: DateRange): Session[] {
  const start = rangeStartDate(range);
  if (!start) return sessions;
  return sessions.filter((s) => new Date(s.date) >= start);
}

function sessionSetsBySession(): Map<string, SessionSet[]> {
  const sets = readTable<SessionSet>("sessionSets");
  const map = new Map<string, SessionSet[]>();
  for (const set of sets) {
    const list = map.get(set.sessionId) ?? [];
    list.push(set);
    map.set(set.sessionId, list);
  }
  return map;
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

export function getVolumeByPeriod(
  userId: string,
  bucket: "week" | "month",
  metric: VolumeMetric,
  range: DateRange,
  programDayId: string | null
): ChartPoint[] {
  let sessions = getSessions(userId).filter((s) => s.status === "finished");
  if (programDayId) sessions = sessions.filter((s) => s.programDayId === programDayId);
  sessions = filterSessionsByRange(sessions, range);

  const setsBySession = sessionSetsBySession();
  const buckets = new Map<string, { order: number; value: number }>();

  for (const session of sessions) {
    const date = new Date(session.date);
    const key = bucket === "week" ? weekLabel(date) : monthLabel(date);
    const order = bucket === "week" ? startOfWeek(date).getTime() : new Date(date.getFullYear(), date.getMonth(), 1).getTime();
    const value = sessionMetric(setsBySession.get(session.id) ?? [], metric);
    const existing = buckets.get(key);
    buckets.set(key, { order, value: (existing?.value ?? 0) + value });
  }

  return [...buckets.entries()]
    .sort((a, b) => a[1].order - b[1].order)
    .map(([x, { value }]) => ({ x, y: Math.round(value) }));
}

function startOfWeek(date: Date): Date {
  const d = new Date(date);
  d.setDate(d.getDate() - d.getDay());
  d.setHours(0, 0, 0, 0);
  return d;
}

export function getLoggedExerciseIds(userId: string): Set<string> {
  const sessions = getSessions(userId).filter((s) => s.status === "finished");
  const sessionIds = new Set(sessions.map((s) => s.id));
  const sets = readTable<SessionSet>("sessionSets").filter((s) => sessionIds.has(s.sessionId));
  const programExercises = readTable<ProgramExercise>("programExercises");
  const peById = new Map(programExercises.map((pe) => [pe.id, pe]));
  const exerciseIds = new Set<string>();
  for (const set of sets) {
    const pe = peById.get(set.programExerciseId);
    if (pe) exerciseIds.add(pe.exerciseId);
  }
  return exerciseIds;
}

export function getExerciseProgression(userId: string, exerciseId: string, range: DateRange): ChartPoint[] {
  const programExercises = readTable<ProgramExercise>("programExercises").filter(
    (pe) => pe.exerciseId === exerciseId
  );
  const peIds = new Set(programExercises.map((pe) => pe.id));
  let sessions = getSessions(userId).filter((s) => s.status === "finished");
  sessions = filterSessionsByRange(sessions, range).sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  const setsBySession = sessionSetsBySession();
  const points: ChartPoint[] = [];
  for (const session of sessions) {
    const sets = (setsBySession.get(session.id) ?? []).filter((s) => peIds.has(s.programExerciseId) && s.reps > 0);
    if (sets.length === 0) continue;
    const topWeight = Math.max(...sets.map((s) => s.weight));
    points.push({
      x: new Date(session.date).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      y: topWeight,
    });
  }
  return points;
}

export function getLoggedProgramDays(userId: string): ProgramDay[] {
  const sessions = getSessions(userId).filter((s) => s.status === "finished");
  const dayIds = new Set(sessions.map((s) => s.programDayId));
  const days = readTable<ProgramDay>("programDays");
  return days.filter((d) => dayIds.has(d.id));
}
