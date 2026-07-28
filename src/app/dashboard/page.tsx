"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useRequireAuth } from "@/lib/hooks/useRequireAuth";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { getPrograms } from "@/lib/data/programs";
import { addWeighIn, getWeighIns } from "@/lib/data/weighins";
import { getExerciseById } from "@/lib/data/exercises";
import type { WeighIn } from "@/lib/types";
import {
  type ChartPoint,
  type DateRange,
  type VolumeMetric,
  getExerciseProgression,
  getLoggedExerciseIds,
  getLoggedProgramDays,
  getVolumeByPeriod,
} from "@/lib/analytics";
import { titleCase } from "@/lib/format";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Input, Select } from "@/components/ui/Field";
import { StatCard } from "@/components/ui/StatCard";
import { VolumeBarChart } from "@/components/charts/VolumeBarChart";
import { LineTrendChart } from "@/components/charts/LineTrendChart";

const RANGE_OPTIONS: { value: DateRange; label: string }[] = [
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "all", label: "All-time" },
];

export default function DashboardPage() {
  const router = useRouter();
  const { loading, user, profile } = useRequireAuth();
  const { data: hasPrograms } = useAsyncData(
    () => (user ? getPrograms(user.id).then((p) => p.length > 0) : Promise.resolve(false)),
    [user],
    false
  );

  const [range, setRange] = useState<DateRange>("month");
  const [bucket, setBucket] = useState<"week" | "month">("week");
  const [metric, setMetric] = useState<VolumeMetric>("volume");
  const [dayTypeId, setDayTypeId] = useState<string>("");
  const [exerciseId, setExerciseId] = useState<string>("");

  const [weighInDate, setWeighInDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [weighInWeight, setWeighInWeight] = useState("");

  const { data: loggedDays } = useAsyncData(
    () => (user ? getLoggedProgramDays(user.id) : Promise.resolve([])),
    [user],
    []
  );
  const { data: loggedExerciseIds } = useAsyncData(
    () => (user ? getLoggedExerciseIds(user.id).then((set) => [...set]) : Promise.resolve([])),
    [user],
    [] as string[]
  );

  const { data: volumeData } = useAsyncData<ChartPoint[]>(
    () => (user ? getVolumeByPeriod(user.id, bucket, metric, range, dayTypeId || null) : Promise.resolve([])),
    [user, bucket, metric, range, dayTypeId],
    []
  );

  const { data: progressionData } = useAsyncData<ChartPoint[]>(
    () => (user && exerciseId ? getExerciseProgression(user.id, exerciseId, range) : Promise.resolve([])),
    [user, exerciseId, range],
    []
  );

  const { data: weighIns, refresh: refreshWeighIns } = useAsyncData<WeighIn[]>(
    () => (user ? getWeighIns(user.id) : Promise.resolve([])),
    [user],
    []
  );
  const weightTrend: ChartPoint[] = weighIns.map((w) => ({
    x: new Date(w.date).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
    y: w.weightKg,
  }));

  async function handleAddWeighIn(e: FormEvent) {
    e.preventDefault();
    if (!user || !weighInWeight) return;
    await addWeighIn(user.id, new Date(weighInDate).toISOString(), Number(weighInWeight));
    setWeighInWeight("");
    refreshWeighIns();
  }

  if (loading || !user || !profile) return null;

  return (
    <div className="mx-auto max-w-md px-5 pb-10 pt-6">
      <PageHeader title="Dashboard" subtitle={`Welcome back, ${profile.name.split(" ")[0]}`} />

      {!hasPrograms && (
        <Card className="mb-5 p-4">
          <p className="text-sm text-text-secondary">
            You haven&apos;t built a program yet. Add your first training day to start logging sessions.
          </p>
          <Button className="mt-3" size="sm" onClick={() => router.push("/programs")}>
            Build a program
          </Button>
        </Card>
      )}

      <div className="mb-5 grid grid-cols-2 gap-3">
        <StatCard label="Calorie target" value={profile.calorieTarget} unit="kcal" />
        <StatCard label="Protein target" value={profile.proteinTargetG} unit="g" />
      </div>

      <div className="mb-4 flex gap-2">
        {RANGE_OPTIONS.map((opt) => (
          <Chip key={opt.value} active={range === opt.value} onClick={() => setRange(opt.value)}>
            {opt.label}
          </Chip>
        ))}
      </div>

      <FieldRow>
        <Select value={dayTypeId} onChange={(e) => setDayTypeId(e.target.value)} className="flex-1">
          <option value="">All day types</option>
          {loggedDays.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label}
            </option>
          ))}
        </Select>
      </FieldRow>

      <Card className="mb-5 p-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-semibold text-text-primary">Training volume</p>
          <div className="flex gap-1.5">
            <Chip active={bucket === "week"} onClick={() => setBucket("week")} className="h-7 px-2.5 text-[10px]">
              Weekly
            </Chip>
            <Chip active={bucket === "month"} onClick={() => setBucket("month")} className="h-7 px-2.5 text-[10px]">
              Monthly
            </Chip>
          </div>
        </div>
        <div className="mb-3 flex gap-1.5">
          <Chip active={metric === "volume"} onClick={() => setMetric("volume")} className="h-7 px-2.5 text-[10px]">
            Volume (kg)
          </Chip>
          <Chip active={metric === "sets"} onClick={() => setMetric("sets")} className="h-7 px-2.5 text-[10px]">
            Sets
          </Chip>
        </div>
        <VolumeBarChart data={volumeData} valueSuffix={metric === "volume" ? " kg" : ""} />
      </Card>

      <Card className="mb-5 p-4">
        <p className="mb-3 text-sm font-semibold text-text-primary">Exercise progression</p>
        <Select value={exerciseId} onChange={(e) => setExerciseId(e.target.value)} className="mb-3">
          <option value="">Select an exercise you&apos;ve logged</option>
          {loggedExerciseIds.map((id) => {
            const ex = getExerciseById(id);
            if (!ex) return null;
            return (
              <option key={id} value={id}>
                {titleCase(ex.name)}
              </option>
            );
          })}
        </Select>
        {exerciseId ? (
          <LineTrendChart data={progressionData} valueSuffix=" kg" />
        ) : (
          <div className="flex h-[220px] items-center justify-center rounded-lg border border-dashed border-border-strong">
            <p className="text-xs text-text-muted">Pick an exercise to see its top-set progression</p>
          </div>
        )}
      </Card>

      <Card className="p-4">
        <p className="mb-3 text-sm font-semibold text-text-primary">Body weight trend</p>
        <LineTrendChart data={weightTrend} valueSuffix=" kg" />
        <form onSubmit={handleAddWeighIn} className="mt-4 flex gap-2">
          <Input
            type="date"
            value={weighInDate}
            onChange={(e) => setWeighInDate(e.target.value)}
            className="flex-1"
          />
          <Input
            type="number"
            step="0.1"
            placeholder="kg"
            value={weighInWeight}
            onChange={(e) => setWeighInWeight(e.target.value)}
            className="w-20"
          />
          <Button type="submit" size="md">
            Log
          </Button>
        </form>
      </Card>
    </div>
  );
}

function FieldRow({ children }: { children: React.ReactNode }) {
  return <div className="mb-5 flex gap-2">{children}</div>;
}
