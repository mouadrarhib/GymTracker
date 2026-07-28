"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useRequireAuth } from "@/lib/hooks/useRequireAuth";
import { useLocalData } from "@/lib/hooks/useLocalData";
import { getProgramDay, getProgramExercises } from "@/lib/data/programs";
import { finishSession, getActiveSession, startSession } from "@/lib/data/sessions";
import type { ProgramDay, ProgramExercise, Session } from "@/lib/types";
import { PageHeader } from "@/components/layout/PageHeader";
import { BackLink } from "@/components/layout/BackLink";
import { Button } from "@/components/ui/Button";
import { ExerciseLogCard } from "@/components/workout/ExerciseLogCard";

export default function WorkoutPage({ params }: { params: Promise<{ dayId: string }> }) {
  const { dayId } = use(params);
  const router = useRouter();
  const { loading, user, profile } = useRequireAuth();
  const day = useLocalData<ProgramDay | null>(() => getProgramDay(dayId) ?? null, null);
  const items = useLocalData<ProgramExercise[]>(() => getProgramExercises(dayId), []);
  const [finishing, setFinishing] = useState(false);

  // Ensures an in-progress session exists for this day. This is an
  // imperative write (idempotent — startSession resumes an existing
  // in_progress session), not a state mirror, so it belongs in an effect;
  // the session itself is read back reactively below.
  useEffect(() => {
    if (!user) return;
    startSession(user.id, dayId);
  }, [user, dayId]);

  const session = useLocalData<Session | null>(
    () => (user ? getActiveSession(user.id, dayId) : null),
    null
  );
  const sessionId = session?.id ?? null;

  function handleFinish() {
    if (!sessionId) return;
    finishSession(sessionId);
    setFinishing(true);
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
