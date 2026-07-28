import { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

export function Chip({ className, active, ...props }: ChipProps) {
  return (
    <button
      type="button"
      className={cn(
        "shrink-0 rounded-full border px-3.5 h-8 text-xs font-semibold uppercase tracking-wide transition-colors",
        active
          ? "border-accent bg-accent text-accent-ink"
          : "border-border-strong bg-bg-raised text-text-secondary hover:text-text-primary hover:border-accent/50",
        className
      )}
      {...props}
    />
  );
}

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: "neutral" | "caution" | "accent" | "good";
  className?: string;
}) {
  const toneClasses = {
    neutral: "bg-bg-raised text-text-secondary border-border-strong",
    caution: "bg-caution-bg text-caution border-caution/30",
    accent: "bg-accent/15 text-accent border-accent/30",
    good: "bg-good/15 text-good border-good/30",
  }[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide",
        toneClasses,
        className
      )}
    >
      {children}
    </span>
  );
}
