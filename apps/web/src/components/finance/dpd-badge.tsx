import { cn } from "@/lib/utils";

/** Days Past Due — visual severity for collections officers. */
export function DpdBadge({
  dpd,
  className,
}: {
  dpd: number;
  className?: string;
}) {
  const tone =
    dpd <= 0
      ? "border-border bg-secondary text-muted-foreground"
      : dpd <= 30
        ? "border-gold/45 bg-[color-mix(in_srgb,var(--gold)_22%,white)] text-brand-deep"
        : dpd <= 90
          ? "border-amber-500/30 bg-amber-50 text-amber-950"
          : "border-destructive/30 bg-destructive/10 text-destructive";

  return (
    <span
      className={cn(
        "inline-flex min-w-[4.5rem] items-center justify-center rounded-md border px-2 py-0.5 font-mono text-xs font-semibold tabular-nums",
        tone,
        className,
      )}
      title={`${dpd} jour${dpd === 1 ? "" : "s"} de retard`}
    >
      {dpd} j
    </span>
  );
}
