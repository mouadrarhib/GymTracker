import { Card } from "./Card";

export function StatCard({
  label,
  value,
  unit,
  wide,
}: {
  label: string;
  value: number;
  unit: string;
  wide?: boolean;
}) {
  return (
    <Card className={`p-4 ${wide ? "col-span-2" : ""}`}>
      <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">{label}</p>
      <p className="mt-1 font-display text-3xl font-bold tabular-nums text-text-primary">
        {value.toLocaleString()}
        <span className="ml-1 text-sm font-medium text-text-secondary">{unit}</span>
      </p>
    </Card>
  );
}
