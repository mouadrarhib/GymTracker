"use client";

import { useMemo } from "react";
import { useRequireAuth } from "@/lib/hooks/useRequireAuth";
import { useLocalData } from "@/lib/hooks/useLocalData";
import { getSessionHistory, getSessionSets } from "@/lib/data/sessions";
import { getProgramDay } from "@/lib/data/programs";
import type { Session } from "@/lib/types";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";

export default function HistoryPage() {
  const { loading, user } = useRequireAuth();
  const sessions = useLocalData<Session[]>(() => (user ? getSessionHistory(user.id) : []), []);

  if (loading || !user) return null;

  return (
    <div className="mx-auto max-w-md px-5 pb-10 pt-6">
      <PageHeader title="History" subtitle="Finished sessions" />

      {sessions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border-strong p-8 text-center">
          <p className="text-sm text-text-secondary">No finished sessions yet. Log a workout to see it here.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {sessions.map((session) => (
            <SessionRow key={session.id} session={session} />
          ))}
        </div>
      )}
    </div>
  );
}

function SessionRow({ session }: { session: Session }) {
  const day = useMemo(() => getProgramDay(session.programDayId), [session.programDayId]);
  const summary = useMemo(() => {
    const sets = getSessionSets(session.id).filter((s) => s.reps > 0);
    const volume = sets.reduce((sum, s) => sum + s.weight * s.reps, 0);
    return { setCount: sets.length, volume: Math.round(volume) };
  }, [session.id]);

  return (
    <Card className="flex items-center justify-between p-4">
      <div>
        <p className="font-semibold text-text-primary">{day?.label ?? "Workout"}</p>
        <p className="mt-0.5 text-xs text-text-secondary">
          {new Date(session.date).toLocaleDateString(undefined, {
            weekday: "short",
            month: "short",
            day: "numeric",
          })}
        </p>
      </div>
      <div className="text-right">
        <p className="text-sm font-semibold tabular-nums text-accent">{summary.volume.toLocaleString()} kg</p>
        <p className="text-xs text-text-muted">
          {summary.setCount} set{summary.setCount === 1 ? "" : "s"}
        </p>
      </div>
    </Card>
  );
}
