"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useRequireAuth } from "@/lib/hooks/useRequireAuth";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { createProgram, getProgramDays, getPrograms } from "@/lib/data/programs";
import type { Program } from "@/lib/types";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";

export default function ProgramsPage() {
  const router = useRouter();
  const { loading, user } = useRequireAuth();
  const { data: programs } = useAsyncData<Program[]>(
    () => (user ? getPrograms(user.id) : Promise.resolve([])),
    [user],
    []
  );
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!user || !name.trim()) return;
    setSubmitting(true);
    const program = await createProgram(user.id, name.trim());
    setSubmitting(false);
    setName("");
    setCreating(false);
    router.push(`/programs/${program.id}`);
  }

  if (loading || !user) return null;

  return (
    <div className="mx-auto max-w-md px-5 pb-10 pt-6">
      <PageHeader
        title="Programs"
        subtitle="Build your weekly split"
        action={
          !creating && (
            <Button size="sm" onClick={() => setCreating(true)}>
              New
            </Button>
          )
        }
      />

      {creating && (
        <Card className="mb-4 p-4">
          <form onSubmit={handleCreate} className="flex gap-2">
            <Input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Push Pull Legs"
            />
            <Button type="submit" size="md" disabled={submitting}>
              Create
            </Button>
          </form>
        </Card>
      )}

      {programs.length === 0 && !creating ? (
        <div className="rounded-xl border border-dashed border-border-strong p-8 text-center">
          <p className="text-sm text-text-secondary">No programs yet. Build your first split.</p>
          <Button className="mt-4" onClick={() => setCreating(true)}>
            Create a program
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {programs.map((program) => (
            <ProgramRow key={program.id} program={program} onClick={() => router.push(`/programs/${program.id}`)} />
          ))}
        </div>
      )}
    </div>
  );
}

function ProgramRow({ program, onClick }: { program: Program; onClick: () => void }) {
  const { data: dayCount } = useAsyncData(() => getProgramDays(program.id).then((d) => d.length), [program.id], 0);

  return (
    <button onClick={onClick} className="w-full text-left">
      <Card className="flex items-center justify-between p-4">
        <div>
          <p className="font-semibold text-text-primary">{program.name}</p>
          <p className="mt-0.5 text-xs text-text-secondary">
            {dayCount} training day{dayCount === 1 ? "" : "s"}
          </p>
        </div>
        <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4 text-text-muted">
          <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Card>
    </button>
  );
}
