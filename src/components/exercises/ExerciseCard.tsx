import { ReactNode } from "react";
import type { Exercise } from "@/lib/types";
import { mediaUrl } from "@/lib/media";
import { titleCase } from "@/lib/format";
import { Badge } from "@/components/ui/Chip";

export function ExerciseCard({
  exercise,
  showCaution,
  trailing,
  onClick,
}: {
  exercise: Exercise;
  showCaution?: boolean;
  trailing?: ReactNode;
  onClick?: () => void;
}) {
  const Wrapper = onClick ? "button" : "div";
  return (
    <Wrapper
      onClick={onClick}
      type={onClick ? "button" : undefined}
      className="flex w-full items-center gap-3 rounded-xl border border-border bg-bg-elevated p-3 text-left"
    >
      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-bg-raised">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={mediaUrl(exercise.gifUrl)}
          alt={exercise.name}
          loading="lazy"
          className="h-full w-full object-cover"
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold capitalize text-text-primary">{exercise.name}</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          <Badge>{titleCase(exercise.muscleGroup)}</Badge>
          <Badge>{titleCase(exercise.equipment)}</Badge>
          {showCaution && !exercise.backSafe && <Badge tone="caution">Use caution</Badge>}
        </div>
      </div>
      {trailing}
    </Wrapper>
  );
}
