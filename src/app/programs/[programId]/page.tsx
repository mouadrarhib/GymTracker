"use client";

import { FormEvent, use, useState } from "react";
import { useRouter } from "next/navigation";
import { useRequireAuth } from "@/lib/hooks/useRequireAuth";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import {
  addProgramDay,
  deleteProgramDay,
  getProgramDays,
  getProgramExercises,
  getPrograms,
  reorderProgramDays,
} from "@/lib/data/programs";
import type { Program, ProgramDay } from "@/lib/types";
import { PageHeader } from "@/components/layout/PageHeader";
import { BackLink } from "@/components/layout/BackLink";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";

export default function ProgramDetailPage({ params }: { params: Promise<{ programId: string }> }) {
  const { programId } = use(params);
  const router = useRouter();
  const { loading, user } = useRequireAuth();
  const { data: program } = useAsyncData<Program | null>(
    () =>
      user
        ? getPrograms(user.id).then((programs) => programs.find((p) => p.id === programId) ?? null)
        : Promise.resolve(null),
    [user, programId],
    null
  );
  const { data: days, refresh } = useAsyncData<ProgramDay[]>(() => getProgramDays(programId), [programId], []);
  const [creating, setCreating] = useState(false);
  const [label, setLabel] = useState("");

  async function handleAddDay(e: FormEvent) {
    e.preventDefault();
    if (!label.trim()) return;
    await addProgramDay(programId, label.trim());
    setLabel("");
    setCreating(false);
    refresh();
  }

  async function handleDelete(dayId: string) {
    if (!window.confirm("Delete this training day and all its exercises?")) return;
    await deleteProgramDay(dayId);
    refresh();
  }

  async function move(dayId: string, direction: -1 | 1) {
    const idx = days.findIndex((d) => d.id === dayId);
    const swapWith = idx + direction;
    if (swapWith < 0 || swapWith >= days.length) return;
    const next = [...days];
    [next[idx], next[swapWith]] = [next[swapWith], next[idx]];
    await reorderProgramDays(programId, next.map((d) => d.id));
    refresh();
  }

  if (loading || !user) return null;
  if (!program) {
    return (
      <div className="mx-auto max-w-md px-5 pb-10 pt-6">
        <BackLink href="/programs" label="Back to programs" />
        <p className="text-sm text-text-secondary">Program not found.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-5 pb-10 pt-6">
      <BackLink href="/programs" label="Back to programs" />
      <PageHeader
        title={program.name}
        subtitle="Training days"
        action={
          !creating && (
            <Button size="sm" onClick={() => setCreating(true)}>
              Add day
            </Button>
          )
        }
      />

      {creating && (
        <Card className="mb-4 p-4">
          <form onSubmit={handleAddDay} className="flex gap-2">
            <Input
              autoFocus
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Upper"
            />
            <Button type="submit">Add</Button>
          </form>
        </Card>
      )}

      {days.length === 0 && !creating ? (
        <div className="rounded-xl border border-dashed border-border-strong p-8 text-center">
          <p className="text-sm text-text-secondary">No training days yet.</p>
          <Button className="mt-4" onClick={() => setCreating(true)}>
            Add your first day
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {days.map((day, idx) => (
            <DayRow
              key={day.id}
              day={day}
              onOpen={() => router.push(`/programs/${programId}/days/${day.id}`)}
              onStart={() => router.push(`/workout/${day.id}`)}
              onDelete={() => handleDelete(day.id)}
              onMoveUp={idx > 0 ? () => move(day.id, -1) : undefined}
              onMoveDown={idx < days.length - 1 ? () => move(day.id, 1) : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function DayRow({
  day,
  onOpen,
  onStart,
  onDelete,
  onMoveUp,
  onMoveDown,
}: {
  day: ProgramDay;
  onOpen: () => void;
  onStart: () => void;
  onDelete: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}) {
  const { data: exerciseCount } = useAsyncData(
    () => getProgramExercises(day.id).then((e) => e.length),
    [day.id],
    0
  );

  return (
    <Card className="flex items-center gap-2 p-3">
      <div className="flex flex-col">
        <button
          onClick={onMoveUp}
          disabled={!onMoveUp}
          className="text-text-muted disabled:opacity-20 hover:text-text-primary"
          aria-label="Move up"
        >
          <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
            <path d="M6 15l6-6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button
          onClick={onMoveDown}
          disabled={!onMoveDown}
          className="text-text-muted disabled:opacity-20 hover:text-text-primary"
          aria-label="Move down"
        >
          <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
            <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <button onClick={onOpen} className="min-w-0 flex-1 text-left">
        <p className="font-semibold text-text-primary">{day.label}</p>
        <p className="mt-0.5 text-xs text-text-secondary">
          {exerciseCount} exercise{exerciseCount === 1 ? "" : "s"}
        </p>
      </button>

      <button
        onClick={onStart}
        aria-label="Start workout"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-accent-ink"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 translate-x-px">
          <path d="M8 5v14l11-7-11-7Z" />
        </svg>
      </button>

      <button onClick={onDelete} aria-label="Delete day" className="text-text-muted hover:text-danger">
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
    </Card>
  );
}
