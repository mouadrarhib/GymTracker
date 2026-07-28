interface TooltipPayloadItem {
  value?: number;
}

export function ChartTooltip({
  active,
  payload,
  label,
  valueSuffix = "",
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
  valueSuffix?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border-strong bg-bg-raised px-3 py-2 text-xs shadow-lg">
      <p className="text-text-muted">{label}</p>
      <p className="mt-0.5 font-semibold tabular-nums text-text-primary">
        {(payload[0].value ?? 0).toLocaleString()}
        {valueSuffix}
      </p>
    </div>
  );
}

export function EmptyChartState({ message = "Not enough data yet" }: { message?: string }) {
  return (
    <div className="flex h-[220px] items-center justify-center rounded-lg border border-dashed border-border-strong">
      <p className="text-xs text-text-muted">{message}</p>
    </div>
  );
}
