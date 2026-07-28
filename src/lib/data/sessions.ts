import { generateId, readTable, writeTable } from "../storage";
import type { ProgramExercise, Session, SessionSet } from "../types";

export function getSessions(userId: string): Session[] {
  return readTable<Session>("sessions").filter((s) => s.userId === userId);
}

export function getSessionHistory(userId: string): Session[] {
  return getSessions(userId)
    .filter((s) => s.status === "finished")
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export function getSession(sessionId: string): Session | undefined {
  return readTable<Session>("sessions").find((s) => s.id === sessionId);
}

export function getActiveSession(userId: string, programDayId: string): Session | null {
  const sessions = readTable<Session>("sessions");
  return (
    sessions.find(
      (s) => s.userId === userId && s.programDayId === programDayId && s.status === "in_progress"
    ) ?? null
  );
}

export function startSession(userId: string, programDayId: string): Session {
  const existing = getActiveSession(userId, programDayId);
  if (existing) return existing;
  const session: Session = {
    id: generateId(),
    userId,
    programDayId,
    date: new Date().toISOString(),
    status: "in_progress",
  };
  writeTable("sessions", [...readTable<Session>("sessions"), session]);
  return session;
}

export function getSessionSets(sessionId: string): SessionSet[] {
  return readTable<SessionSet>("sessionSets")
    .filter((s) => s.sessionId === sessionId)
    .sort((a, b) => a.setNumber - b.setNumber);
}

// Debounced autosave draft — upserts weight/reps for a single set without
// requiring the whole workout to finish first.
export function saveSet(
  sessionId: string,
  programExerciseId: string,
  setNumber: number,
  weight: number,
  reps: number
): SessionSet {
  const all = readTable<SessionSet>("sessionSets");
  const idx = all.findIndex(
    (s) => s.sessionId === sessionId && s.programExerciseId === programExerciseId && s.setNumber === setNumber
  );
  const updatedAt = new Date().toISOString();
  if (idx >= 0) {
    const updated: SessionSet = { ...all[idx], weight, reps, confirmed: false, updatedAt };
    const next = [...all];
    next[idx] = updated;
    writeTable("sessionSets", next);
    return updated;
  }
  const created: SessionSet = {
    id: generateId(),
    sessionId,
    programExerciseId,
    setNumber,
    weight,
    reps,
    confirmed: false,
    updatedAt,
  };
  writeTable("sessionSets", [...all, created]);
  return created;
}

// "Save exercise" — commits the current draft values for every set under
// this exercise so they're marked as confirmed rather than an in-flight draft.
export function confirmExercise(sessionId: string, programExerciseId: string): void {
  const all = readTable<SessionSet>("sessionSets");
  writeTable(
    "sessionSets",
    all.map((s) =>
      s.sessionId === sessionId && s.programExerciseId === programExerciseId
        ? { ...s, confirmed: true }
        : s
    )
  );
}

export function finishSession(sessionId: string): void {
  const sessions = readTable<Session>("sessions");
  writeTable(
    "sessions",
    sessions.map((s) =>
      s.id === sessionId ? { ...s, status: "finished" as const, finishedAt: new Date().toISOString() } : s
    )
  );
}

// Last logged numbers for a given exercise (by exerciseId), used as a
// reference target on the session logging card.
export function getLastLoggedSets(userId: string, exerciseId: string): SessionSet[] | null {
  const programExercises = readTable<ProgramExercise>("programExercises");
  const matchingIds = new Set(
    programExercises.filter((pe) => pe.exerciseId === exerciseId).map((pe) => pe.id)
  );
  if (matchingIds.size === 0) return null;

  const sets = readTable<SessionSet>("sessionSets");
  const finishedSessions = getSessions(userId)
    .filter((s) => s.status === "finished")
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  for (const session of finishedSessions) {
    const sessionSets = sets
      .filter((s) => s.sessionId === session.id && matchingIds.has(s.programExerciseId))
      .sort((a, b) => a.setNumber - b.setNumber);
    if (sessionSets.length > 0) return sessionSets;
  }
  return null;
}
