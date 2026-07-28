"use client";

import { useRequireAuth } from "@/lib/hooks/useRequireAuth";
import { ExerciseBrowser } from "@/components/exercises/ExerciseBrowser";
import { PageHeader } from "@/components/layout/PageHeader";

export default function ExercisesPage() {
  const { loading, profile } = useRequireAuth();
  if (loading || !profile) return null;

  return (
    <div className="mx-auto max-w-md px-5 pb-10 pt-6">
      <PageHeader title="Exercise library" subtitle="Browse and filter the full dataset" />
      <ExerciseBrowser backInjuryFlag={profile.backInjuryFlag} />
    </div>
  );
}
