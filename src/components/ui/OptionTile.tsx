export function OptionTile({
  selected,
  label,
  hint,
  onClick,
}: {
  selected: boolean;
  label: string;
  hint: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg border p-3 text-left transition-colors ${
        selected ? "border-accent bg-accent/10" : "border-border-strong bg-bg-raised hover:border-accent/40"
      }`}
    >
      <p className={`text-sm font-semibold ${selected ? "text-accent" : "text-text-primary"}`}>{label}</p>
      <p className="mt-0.5 text-[11px] text-text-secondary">{hint}</p>
    </button>
  );
}
