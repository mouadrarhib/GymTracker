"use client";

import { useMemo, useState } from "react";
import { getEquipmentList, getMuscleGroups, searchExercises } from "@/lib/data/exercises";
import { titleCase } from "@/lib/format";
import { ExerciseCard } from "./ExerciseCard";
import { Chip } from "@/components/ui/Chip";
import { Input, Select } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import type { Exercise } from "@/lib/types";

const PAGE_SIZE = 30;

export function ExerciseBrowser({
  backInjuryFlag,
  onPick,
}: {
  backInjuryFlag: boolean;
  onPick?: (exercise: Exercise) => void;
}) {
  const [query, setQuery] = useState("");
  const [muscleGroup, setMuscleGroup] = useState<string | null>(null);
  const [equipment, setEquipment] = useState("");
  const [hideCaution, setHideCaution] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const muscleGroups = useMemo(() => getMuscleGroups(), []);
  const equipmentList = useMemo(() => getEquipmentList(), []);

  const results = useMemo(() => {
    let matches = searchExercises({
      query,
      muscleGroup: muscleGroup ?? undefined,
      equipment: equipment || undefined,
    });
    if (backInjuryFlag && hideCaution) {
      matches = matches.filter((e) => e.backSafe);
    }
    return matches;
  }, [query, muscleGroup, equipment, backInjuryFlag, hideCaution]);

  const visible = results.slice(0, visibleCount);

  return (
    <div>
      <Input
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setVisibleCount(PAGE_SIZE);
        }}
        placeholder="Search exercises..."
        className="mb-3"
      />

      <div className="mb-3 -mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
        <Chip
          active={muscleGroup === null}
          onClick={() => {
            setMuscleGroup(null);
            setVisibleCount(PAGE_SIZE);
          }}
        >
          All
        </Chip>
        {muscleGroups.map((mg) => (
          <Chip
            key={mg}
            active={muscleGroup === mg}
            onClick={() => {
              setMuscleGroup(muscleGroup === mg ? null : mg);
              setVisibleCount(PAGE_SIZE);
            }}
          >
            {titleCase(mg)}
          </Chip>
        ))}
      </div>

      <div className="mb-4 flex gap-2">
        <Select
          value={equipment}
          onChange={(e) => {
            setEquipment(e.target.value);
            setVisibleCount(PAGE_SIZE);
          }}
          className="flex-1"
        >
          <option value="">All equipment</option>
          {equipmentList.map((eq) => (
            <option key={eq} value={eq}>
              {titleCase(eq)}
            </option>
          ))}
        </Select>
        {backInjuryFlag && (
          <Chip active={hideCaution} onClick={() => setHideCaution((v) => !v)} className="whitespace-nowrap">
            Hide caution
          </Chip>
        )}
      </div>

      <p className="mb-3 text-xs text-text-muted">
        {results.length} exercise{results.length === 1 ? "" : "s"}
      </p>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border-strong p-8 text-center">
          <p className="text-sm text-text-secondary">No exercises match those filters.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {visible.map((exercise) => (
            <ExerciseCard
              key={exercise.id}
              exercise={exercise}
              showCaution={backInjuryFlag}
              onClick={onPick ? () => onPick(exercise) : undefined}
            />
          ))}
        </div>
      )}

      {visibleCount < results.length && (
        <Button
          variant="secondary"
          className="mt-4 w-full"
          onClick={() => setVisibleCount((v) => v + PAGE_SIZE)}
        >
          Load more
        </Button>
      )}
    </div>
  );
}
