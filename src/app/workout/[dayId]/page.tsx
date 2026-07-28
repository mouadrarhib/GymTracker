"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { useRequireAuth } from "@/lib/hooks/useRequireAuth";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { getProgramDay, getProgramExercises } from "@/lib/data/programs";
import { finishSession, startSession } from "@/lib/data/sessions";
import type { ProgramExercise, Session } from "@/lib/types";
import { PageHeader } from "@/components/layout/PageHeader";
import { BackLink } from "@/components/layout/BackLink";
import { Button } from "@/components/ui/Button";
import { ExerciseLogCard } from "@/components/workout/ExerciseLogCard";

export default function WorkoutPage({ params }: { params: Promise<{ dayId: string }> }) {
  const { dayId } = use(params);
  const router = useRouter();
  const { loading, user, profile } = useRequireAuth();
  const { data: day } = useAsyncData(() => getProgramDay(dayId), [dayId], undefined);
  const { data: items } = useAsyncData<ProgramExercise[]>(() => getProgramExercises(dayId), [dayId], []);
  const [finishing, setFinishing] = useState(false);

  // startSession is idempotent (resumes an existing in_progress session, or
  // creates one) — fetching it directly is simpler than a separate
  // "ensure it exists" effect plus a reactive read.
  const { data: session } = useAsyncData<Session | null>(
    () => (user ? startSession(user.id, dayId) : Promise.resolve(null)),
    [user, dayId],
    null
  );
  const sessionId = session?.id ?? null;

  async function handleFinish() {
    if (!sessionId) return;
    setFinishing(true);
    await finishSession(sessionId);
    router.push("/history");
  }

  if (loading || !user || !profile) return null;
  if (!day) {
    return (
      <div className="mx-auto max-w-md px-5 pb-10 pt-6">
        <BackLink href="/programs" label="Back to programs" />
        <p className="text-sm text-text-secondary">Training day not found.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-5 pb-28 pt-6">
      <BackLink href={`/programs/${day.programId}`} label="Back to program" />
      <PageHeader title={day.label} subtitle="Log today's session" />

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border-strong p-8 text-center">
          <p className="text-sm text-text-secondary">This day has no exercises yet — add some from the program builder.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {sessionId &&
            items.map((item) => (
              <ExerciseLogCard
                key={item.id}
                sessionId={sessionId}
                userId={user.id}
                item={item}
                showCaution={profile.backInjuryFlag}
              />
            ))}
        </div>
      )}

      {items.length > 0 && (
        <div className="fixed inset-x-0 bottom-20 z-30 mx-auto max-w-md px-5">
          <Button size="lg" className="w-full shadow-lg" onClick={handleFinish} disabled={finishing}>
            Finish session
          </Button>
        </div>
      )}
    </div>
  );
}
