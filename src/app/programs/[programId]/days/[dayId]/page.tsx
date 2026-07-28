"use client";

import { use, useState } from "react";
import { useRequireAuth } from "@/lib/hooks/useRequireAuth";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import {
  addProgramExercise,
  getProgramDay,
  getProgramExercises,
  removeProgramExercise,
  reorderProgramExercises,
  renameProgramDay,
  updateProgramExercise,
} from "@/lib/data/programs";
import { getExerciseById } from "@/lib/data/exercises";
import { recommendSetsReps } from "@/lib/recommend";
import { mediaUrl } from "@/lib/media";
import { titleCase } from "@/lib/format";
import type { Exercise, ProgramExercise } from "@/lib/types";
import { PageHeader } from "@/components/layout/PageHeader";
import { BackLink } from "@/components/layout/BackLink";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { ExerciseBrowser } from "@/components/exercises/ExerciseBrowser";
import { Badge } from "@/components/ui/Chip";

export default function DayEditorPage({
  params,
}: {
  params: Promise<{ programId: string; dayId: string }>;
}) {
  const { programId, dayId } = use(params);
  const { loading, profile } = useRequireAuth();
  const { data: day, refresh: refreshDay } = useAsyncData(() => getProgramDay(dayId), [dayId], undefined);
  const { data: items, refresh: refreshItems } = useAsyncData<ProgramExercise[]>(
    () => getProgramExercises(dayId),
    [dayId],
    []
  );
  const [pickerOpen, setPickerOpen] = useState(false);

  async function handlePick(exercise: Exercise) {
    if (!profile) return;
    const rec = recommendSetsReps(exercise, profile.goal);
    await addProgramExercise(dayId, exercise.id, rec.sets, rec.repsLow, rec.repsHigh);
    setPickerOpen(false);
    refreshItems();
  }

  async function move(id: string, direction: -1 | 1) {
    const idx = items.findIndex((i) => i.id === id);
    const swapWith = idx + direction;
    if (swapWith < 0 || swapWith >= items.length) return;
    const next = [...items];
    [next[idx], next[swapWith]] = [next[swapWith], next[idx]];
    await reorderProgramExercises(dayId, next.map((i) => i.id));
    refreshItems();
  }

  async function handleRename(label: string) {
    await renameProgramDay(dayId, label);
    refreshDay();
  }

  if (loading || !profile) return null;
  if (!day) {
    return (
      <div className="mx-auto max-w-md px-5 pb-10 pt-6">
        <p className="text-sm text-text-secondary">Day not found.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-5 pb-10 pt-6">
      <BackLink href={`/programs/${programId}`} label="Back to program" />
      <PageHeader
        title={day.label}
        subtitle="Exercises for this day"
        action={<Button size="sm" onClick={() => setPickerOpen(true)}>Add exercise</Button>}
      />

      <DayLabelEditor label={day.label} onSave={handleRename} />

      {items.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-border-strong p-8 text-center">
          <p className="text-sm text-text-secondary">No exercises yet.</p>
          <Button className="mt-4" onClick={() => setPickerOpen(true)}>
            Pick an exercise
          </Button>
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-2">
          {items.map((item, idx) => (
            <ProgramExerciseRow
              key={item.id}
              item={item}
              onChange={async (patch) => {
                await updateProgramExercise(item.id, patch);
                refreshItems();
              }}
              onRemove={async () => {
                await removeProgramExercise(item.id);
                refreshItems();
              }}
              onMoveUp={idx > 0 ? () => move(item.id, -1) : undefined}
              onMoveDown={idx < items.length - 1 ? () => move(item.id, 1) : undefined}
              showCaution={profile.backInjuryFlag}
            />
          ))}
        </div>
      )}

      <Sheet open={pickerOpen} onClose={() => setPickerOpen(false)} title="Add exercise">
        <ExerciseBrowser backInjuryFlag={profile.backInjuryFlag} onPick={handlePick} />
      </Sheet>
    </div>
  );
}

function DayLabelEditor({ label, onSave }: { label: string; onSave: (label: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(label);

  if (!editing) {
    return (
      <button
        onClick={() => {
          setValue(label);
          setEditing(true);
        }}
        className="text-xs font-semibold uppercase tracking-wide text-text-muted hover:text-accent"
      >
        Rename day
      </button>
    );
  }

  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim()) onSave(value.trim());
        setEditing(false);
      }}
    >
      <input
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => setEditing(false)}
        className="h-9 flex-1 rounded-lg border border-border-strong bg-bg-raised px-3 text-sm outline-none focus:border-accent"
      />
      <Button size="sm" type="submit">
        Save
      </Button>
    </form>
  );
}

function ProgramExerciseRow({
  item,
  onChange,
  onRemove,
  onMoveUp,
  onMoveDown,
  showCaution,
}: {
  item: ProgramExercise;
  onChange: (patch: Partial<Pick<ProgramExercise, "recommendedSets" | "recommendedRepsLow" | "recommendedRepsHigh">>) => void;
  onRemove: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  showCaution: boolean;
}) {
  const exercise = getExerciseById(item.exerciseId);
  if (!exercise) return null;

  return (
    <Card className="p-3">
      <div className="flex items-center gap-3">
        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-bg-raised">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mediaUrl(exercise.gifUrl)} alt={exercise.name} loading="lazy" className="h-full w-full object-cover" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold capitalize text-text-primary">{exercise.name}</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            <Badge>{titleCase(exercise.muscleGroup)}</Badge>
            {showCaution && !exercise.backSafe && <Badge tone="caution">Use caution</Badge>}
          </div>
        </div>
        <div className="flex flex-col items-center">
          <button onClick={onMoveUp} disabled={!onMoveUp} className="text-text-muted disabled:opacity-20 hover:text-text-primary" aria-label="Move up">
            <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
              <path d="M6 15l6-6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button onClick={onMoveDown} disabled={!onMoveDown} className="text-text-muted disabled:opacity-20 hover:text-text-primary" aria-label="Move down">
            <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
              <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <NumberField label="Sets" value={item.recommendedSets} onChange={(v) => onChange({ recommendedSets: v })} />
        <NumberField
          label="Reps low"
          value={item.recommendedRepsLow}
          onChange={(v) => onChange({ recommendedRepsLow: v })}
        />
        <NumberField
          label="Reps high"
          value={item.recommendedRepsHigh}
          onChange={(v) => onChange({ recommendedRepsHigh: v })}
        />
        <button onClick={onRemove} aria-label="Remove exercise" className="ml-auto text-text-muted hover:text-danger">
          <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
            <path
              d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m-9 0 1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </Card>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="flex flex-col items-center gap-1">
      <span className="text-[9px] font-semibold uppercase tracking-wide text-text-muted">{label}</span>
      <input
        type="number"
        min={0}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="no-spinner h-9 w-14 rounded-lg border border-border-strong bg-bg-raised text-center text-sm tabular-nums outline-none focus:border-accent"
      />
    </label>
  );
}
