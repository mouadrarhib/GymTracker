"use client";

import { useMemo, useState } from "react";
import type { ProgramExercise } from "@/lib/types";
import { getExerciseById } from "@/lib/data/exercises";
import { confirmExercise, getLastLoggedSets, getSessionSets, saveSet } from "@/lib/data/sessions";
import { useDebouncedCallback } from "@/lib/hooks/useDebouncedCallback";
import { mediaUrl } from "@/lib/media";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Chip";
import { Button } from "@/components/ui/Button";

interface SetRow {
  setNumber: number;
  weight: string;
  reps: string;
}

export function ExerciseLogCard({
  sessionId,
  userId,
  item,
  showCaution,
}: {
  sessionId: string;
  userId: string;
  item: ProgramExercise;
  showCaution: boolean;
}) {
  const exercise = getExerciseById(item.exerciseId);

  // Lazy-init from storage instead of an effect: this card only ever mounts
  // once its parent's session/day data has already loaded (post-hydration),
  // so reading localStorage in the initializer is safe and gives every set
  // row a stable starting draft that the inputs then own locally.
  const [rows, setRows] = useState<SetRow[]>(() => {
    const existing = getSessionSets(sessionId).filter((s) => s.programExerciseId === item.id);
    if (existing.length > 0) {
      return existing.map((s) => ({
        setNumber: s.setNumber,
        weight: s.weight ? String(s.weight) : "",
        reps: s.reps ? String(s.reps) : "",
      }));
    }
    return Array.from({ length: item.recommendedSets }, (_, i) => ({ setNumber: i + 1, weight: "", reps: "" }));
  });
  const [confirmed, setConfirmed] = useState(() => {
    const existing = getSessionSets(sessionId).filter((s) => s.programExerciseId === item.id);
    return existing.length > 0 && existing.every((s) => s.confirmed);
  });
  const [savedPulse, setSavedPulse] = useState(false);

  const lastLogged = useMemo(
    () => (exercise ? getLastLoggedSets(userId, exercise.id) : null),
    [exercise, userId]
  );

  const debouncedSave = useDebouncedCallback((setNumber: number, weight: number, reps: number) => {
    saveSet(sessionId, item.id, setNumber, weight, reps);
  }, 500);

  function updateRow(setNumber: number, field: "weight" | "reps", value: string) {
    const current = rows.find((r) => r.setNumber === setNumber);
    const weight = field === "weight" ? Number(value) || 0 : Number(current?.weight) || 0;
    const reps = field === "reps" ? Number(value) || 0 : Number(current?.reps) || 0;
    setRows((prev) => prev.map((r) => (r.setNumber === setNumber ? { ...r, [field]: value } : r)));
    setConfirmed(false);
    debouncedSave(setNumber, weight, reps);
  }

  function addSet() {
    setRows((prev) => [...prev, { setNumber: prev.length + 1, weight: "", reps: "" }]);
  }

  function handleSaveExercise() {
    rows.forEach((r) => {
      saveSet(sessionId, item.id, r.setNumber, Number(r.weight) || 0, Number(r.reps) || 0);
    });
    confirmExercise(sessionId, item.id);
    setConfirmed(true);
    setSavedPulse(true);
    setTimeout(() => setSavedPulse(false), 1200);
  }

  if (!exercise) return null;

  return (
    <Card className={confirmed ? "border-good/40 p-4" : "p-4"}>
      <div className="flex items-center gap-3">
        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-bg-raised">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mediaUrl(exercise.gifUrl)} alt={exercise.name} loading="lazy" className="h-full w-full object-cover" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold capitalize text-text-primary">{exercise.name}</p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <Badge>
              {item.recommendedSets}×{item.recommendedRepsLow}-{item.recommendedRepsHigh}
            </Badge>
            {showCaution && !exercise.backSafe && <Badge tone="caution">Use caution</Badge>}
            {confirmed && <Badge tone="good">Saved</Badge>}
          </div>
        </div>
      </div>

      {lastLogged && lastLogged.length > 0 && (
        <p className="mt-2 text-xs text-text-muted">
          Last: {lastLogged.map((s) => `${s.weight}kg × ${s.reps}`).join(", ")}
        </p>
      )}

      <div className="mt-3 flex flex-col gap-2">
        <div className="grid grid-cols-[1.75rem_1fr_1fr] gap-2 text-[10px] font-semibold uppercase tracking-wide text-text-muted">
          <span />
          <span>Weight (kg)</span>
          <span>Reps</span>
        </div>
        {rows.map((row) => {
          const reference = lastLogged?.[row.setNumber - 1];
          return (
            <div key={row.setNumber} className="grid grid-cols-[1.75rem_1fr_1fr] items-center gap-2">
              <span className="text-sm font-semibold tabular-nums text-text-secondary">{row.setNumber}</span>
              <input
                type="number"
                inputMode="decimal"
                placeholder={reference ? String(reference.weight) : "0"}
                value={row.weight}
                onChange={(e) => updateRow(row.setNumber, "weight", e.target.value)}
                className="no-spinner h-11 w-full min-w-0 rounded-lg border border-border-strong bg-bg-raised text-center text-sm tabular-nums outline-none focus:border-accent"
              />
              <input
                type="number"
                inputMode="numeric"
                placeholder={reference ? String(reference.reps) : "0"}
                value={row.reps}
                onChange={(e) => updateRow(row.setNumber, "reps", e.target.value)}
                className="no-spinner h-11 w-full min-w-0 rounded-lg border border-border-strong bg-bg-raised text-center text-sm tabular-nums outline-none focus:border-accent"
              />
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex items-center gap-2">
        <button
          onClick={addSet}
          type="button"
          className="text-xs font-semibold uppercase tracking-wide text-text-muted hover:text-accent"
        >
          + Add set
        </button>
        <Button
          size="sm"
          className="ml-auto"
          variant={confirmed ? "secondary" : "primary"}
          onClick={handleSaveExercise}
        >
          {savedPulse ? "Saved" : "Save exercise"}
        </Button>
      </div>
    </Card>
  );
}
