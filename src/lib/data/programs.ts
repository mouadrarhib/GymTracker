import { generateId, readTable, writeTable } from "../storage";
import type { Program, ProgramDay, ProgramExercise } from "../types";

export function getPrograms(userId: string): Program[] {
  return readTable<Program>("programs").filter((p) => p.userId === userId);
}

export function createProgram(userId: string, name: string): Program {
  const program: Program = {
    id: generateId(),
    userId,
    name,
    createdAt: new Date().toISOString(),
  };
  writeTable("programs", [...readTable<Program>("programs"), program]);
  return program;
}

export function renameProgram(programId: string, name: string): void {
  const programs = readTable<Program>("programs");
  writeTable(
    "programs",
    programs.map((p) => (p.id === programId ? { ...p, name } : p))
  );
}

export function getProgramDays(programId: string): ProgramDay[] {
  return readTable<ProgramDay>("programDays")
    .filter((d) => d.programId === programId)
    .sort((a, b) => a.order - b.order);
}

export function getProgramDay(dayId: string): ProgramDay | undefined {
  return readTable<ProgramDay>("programDays").find((d) => d.id === dayId);
}

export function addProgramDay(programId: string, label: string): ProgramDay {
  const days = readTable<ProgramDay>("programDays");
  const order = days.filter((d) => d.programId === programId).length;
  const day: ProgramDay = { id: generateId(), programId, label, order };
  writeTable("programDays", [...days, day]);
  return day;
}

export function renameProgramDay(dayId: string, label: string): void {
  const days = readTable<ProgramDay>("programDays");
  writeTable(
    "programDays",
    days.map((d) => (d.id === dayId ? { ...d, label } : d))
  );
}

export function reorderProgramDays(programId: string, orderedDayIds: string[]): void {
  const days = readTable<ProgramDay>("programDays");
  const orderIndex = new Map(orderedDayIds.map((id, idx) => [id, idx]));
  writeTable(
    "programDays",
    days.map((d) =>
      d.programId === programId && orderIndex.has(d.id) ? { ...d, order: orderIndex.get(d.id)! } : d
    )
  );
}

export function deleteProgramDay(dayId: string): void {
  writeTable(
    "programDays",
    readTable<ProgramDay>("programDays").filter((d) => d.id !== dayId)
  );
  const exercises = readTable<ProgramExercise>("programExercises");
  writeTable(
    "programExercises",
    exercises.filter((e) => e.programDayId !== dayId)
  );
}

export function getProgramExercises(programDayId: string): ProgramExercise[] {
  return readTable<ProgramExercise>("programExercises")
    .filter((e) => e.programDayId === programDayId)
    .sort((a, b) => a.order - b.order);
}

export function getProgramExercise(id: string): ProgramExercise | undefined {
  return readTable<ProgramExercise>("programExercises").find((e) => e.id === id);
}

export function addProgramExercise(
  programDayId: string,
  exerciseId: string,
  recommendedSets: number,
  recommendedRepsLow: number,
  recommendedRepsHigh: number
): ProgramExercise {
  const all = readTable<ProgramExercise>("programExercises");
  const order = all.filter((e) => e.programDayId === programDayId).length;
  const programExercise: ProgramExercise = {
    id: generateId(),
    programDayId,
    exerciseId,
    recommendedSets,
    recommendedRepsLow,
    recommendedRepsHigh,
    order,
  };
  writeTable("programExercises", [...all, programExercise]);
  return programExercise;
}

export function updateProgramExercise(
  id: string,
  patch: Partial<Pick<ProgramExercise, "recommendedSets" | "recommendedRepsLow" | "recommendedRepsHigh">>
): void {
  const all = readTable<ProgramExercise>("programExercises");
  writeTable(
    "programExercises",
    all.map((e) => (e.id === id ? { ...e, ...patch } : e))
  );
}

export function removeProgramExercise(id: string): void {
  writeTable(
    "programExercises",
    readTable<ProgramExercise>("programExercises").filter((e) => e.id !== id)
  );
}

export function reorderProgramExercises(programDayId: string, orderedIds: string[]): void {
  const all = readTable<ProgramExercise>("programExercises");
  const orderIndex = new Map(orderedIds.map((id, idx) => [id, idx]));
  writeTable(
    "programExercises",
    all.map((e) =>
      e.programDayId === programDayId && orderIndex.has(e.id) ? { ...e, order: orderIndex.get(e.id)! } : e
    )
  );
}
