// Generic localStorage-backed table access. Every "table" is an array of
// rows under its own namespaced key, mirroring how the same reads/writes
// will map onto Supabase queries in Version 2.

const PREFIX = "platelog:";

export type TableName =
  | "users"
  | "profiles"
  | "programs"
  | "programDays"
  | "programExercises"
  | "sessions"
  | "sessionSets"
  | "weighIns";

export function generateId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export function readTable<T>(name: TableName): T[] {
  if (typeof window === "undefined") return [];
  const raw = window.localStorage.getItem(PREFIX + name);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as T[];
  } catch {
    return [];
  }
}

export function writeTable<T>(name: TableName, rows: T[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PREFIX + name, JSON.stringify(rows));
  notifyChange();
}

export function readValue<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(PREFIX + key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function writeValue<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  notifyChange();
}

export function removeValue(key: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(PREFIX + key);
  notifyChange();
}

// Every write above calls this so `useLocalData` (a useSyncExternalStore
// wrapper) can re-render components that read the store, without each page
// having to mirror localStorage into its own state via an effect. Tracked as
// a plain version counter (not the data itself) so the snapshot value
// useSyncExternalStore compares is a stable primitive, never a freshly
// allocated array/object.
const listeners = new Set<() => void>();
let version = 0;

export function subscribeToChanges(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getStorageVersion(): number {
  return version;
}

function notifyChange(): void {
  version++;
  listeners.forEach((listener) => listener());
}
