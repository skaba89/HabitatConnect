import { cn } from "@/lib/utils";

export type DistItem = {
  key: string;
  label: string;
  count: number;
  tone?: "brand" | "gold" | "deep" | "muted" | "danger";
};

const TONE_CLASS: Record<NonNullable<DistItem["tone"]>, string> = {
  brand: "bg-brand",
  gold: "bg-gold",
  deep: "bg-brand-deep",
  muted: "bg-muted-foreground/45",
  danger: "bg-destructive",
};

/** Horizontal distribution — denser than KPI pills, no card chrome. */
export function DistributionBars({
  items,
  className,
  emptyLabel = "Aucune répartition à afficher",
}: {
  items: DistItem[];
  className?: string;
  emptyLabel?: string;
}) {
  const max = Math.max(0, ...items.map((i) => i.count));
  if (!items.length || max === 0) {
    return (
      <p className="text-sm text-muted-foreground" role="status">
        {emptyLabel}
      </p>
    );
  }

  return (
    <ul className={cn("space-y-3", className)} role="list">
      {items.map((item, index) => {
        const pct = max ? Math.round((100 * item.count) / max) : 0;
        return (
          <li key={item.key} className="grid grid-cols-[7.5rem_1fr_2.5rem] items-center gap-3">
            <span className="truncate text-xs font-medium text-muted-foreground">
              {item.label}
            </span>
            <div className="h-2 overflow-hidden rounded-full bg-secondary">
              <div
                className={cn(
                  "h-full rounded-full transition-[width] duration-700 ease-out",
                  TONE_CLASS[item.tone || "brand"],
                )}
                style={{
                  width: `${pct}%`,
                  transitionDelay: `${index * 40}ms`,
                }}
              />
            </div>
            <span className="text-right font-heading text-sm font-semibold tabular-nums text-brand-deep">
              {item.count}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
