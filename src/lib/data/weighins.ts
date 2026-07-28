import { generateId, readTable, writeTable } from "../storage";
import type { WeighIn } from "../types";

export function getWeighIns(userId: string): WeighIn[] {
  return readTable<WeighIn>("weighIns")
    .filter((w) => w.userId === userId)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

export function addWeighIn(userId: string, date: string, weightKg: number): WeighIn {
  const weighIn: WeighIn = { id: generateId(), userId, date, weightKg };
  writeTable("weighIns", [...readTable<WeighIn>("weighIns"), weighIn]);
  return weighIn;
}

export function deleteWeighIn(id: string): void {
  writeTable(
    "weighIns",
    readTable<WeighIn>("weighIns").filter((w) => w.id !== id)
  );
}
