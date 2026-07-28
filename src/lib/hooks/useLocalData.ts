"use client";

import { useSyncExternalStore } from "react";
import { getStorageVersion, subscribeToChanges } from "@/lib/storage";

// localStorage doesn't exist during SSR, so the server-rendered HTML and the
// client's first hydration pass must agree on a placeholder value — that's
// exactly what useSyncExternalStore's getServerSnapshot is for. We track a
// version counter (bumped on every write) rather than the data itself,
// since useSyncExternalStore requires getSnapshot to return a stable
// reference between calls when nothing changed, and our query functions
// (getPrograms, getSessions, ...) allocate a fresh array on every call.
const SERVER_VERSION = -1;

function getServerVersion(): number {
  return SERVER_VERSION;
}

export function useStorageVersion(): number {
  return useSyncExternalStore(subscribeToChanges, getStorageVersion, getServerVersion);
}

// Reads localStorage-backed data as an external store: `compute` re-runs on
// every render after hydration and whenever any part of the app writes to
// the store; `fallback` is what renders during SSR and the hydration-
// matching pass, before the store has been read for real.
export function useLocalData<T>(compute: () => T, fallback: T): T {
  const version = useStorageVersion();
  if (version === SERVER_VERSION) return fallback;
  return compute();
}
