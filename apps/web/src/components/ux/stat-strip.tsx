import { cn } from "@/lib/utils";

export type StatItem = {
  label: string;
  value: string;
  hint?: string;
};

/** Compact KPI strip for institutional dashboards — use sparingly outside heroes. */
export function StatStrip({
  items,
  className,
}: {
  items: StatItem[];
  className?: string;
}) {
  if (!items.length) return null;

  return (
    <dl
      className={cn(
        "grid gap-px overflow-hidden rounded-xl border border-border/80 bg-border/80 sm:grid-cols-2 lg:grid-cols-4",
        className,
      )}
    >
      {items.map((item) => (
        <div
          key={item.label}
          className="bg-white/90 px-4 py-3.5 dark:bg-card/90"
        >
          <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            {item.label}
          </dt>
          <dd className="mt-1.5 font-heading text-xl font-semibold tracking-tight text-brand-deep dark:text-foreground">
            {item.value}
          </dd>
          {item.hint ? (
            <p className="mt-1 text-xs text-muted-foreground">{item.hint}</p>
          ) : null}
        </div>
      ))}
    </dl>
  );
}
