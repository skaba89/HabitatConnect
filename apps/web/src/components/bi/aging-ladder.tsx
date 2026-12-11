import { cn } from "@/lib/utils";

export type AgingBucket = {
  key: string;
  label: string;
  count: number;
};

/** SLA aging ladder — visual pressure without a chart library. */
export function AgingLadder({
  buckets,
  className,
  highlightFromIndex = 2,
}: {
  buckets: AgingBucket[];
  className?: string;
  /** Buckets at/after this index use warning/danger emphasis. */
  highlightFromIndex?: number;
}) {
  const total = buckets.reduce((s, b) => s + b.count, 0);

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex h-3 overflow-hidden rounded-full bg-secondary">
        {buckets.map((bucket, i) => {
          if (!bucket.count || !total) return null;
          const width = `${(100 * bucket.count) / total}%`;
          const tone =
            i < highlightFromIndex
              ? i === 0
                ? "bg-brand"
                : "bg-[color-mix(in_srgb,var(--brand)_70%,var(--gold))]"
              : i === highlightFromIndex
                ? "bg-gold"
                : "bg-destructive/80";
          return (
            <div
              key={bucket.key}
              className={cn("h-full transition-[width] duration-700", tone)}
              style={{ width, transitionDelay: `${i * 50}ms` }}
              title={`${bucket.label}: ${bucket.count}`}
            />
          );
        })}
      </div>
      <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {buckets.map((bucket, i) => (
          <div key={bucket.key} className="min-w-0">
            <dt
              className={cn(
                "text-[11px] font-medium uppercase tracking-[0.12em]",
                i >= highlightFromIndex ? "text-destructive/80" : "text-muted-foreground",
              )}
            >
              {bucket.label}
            </dt>
            <dd className="mt-0.5 font-heading text-lg font-semibold tabular-nums text-brand-deep">
              {bucket.count}
            </dd>
          </div>
        ))}
      </dl>
      {total === 0 ? (
        <p className="text-sm text-muted-foreground">Aucun dossier ouvert à classer.</p>
      ) : null}
    </div>
  );
}
