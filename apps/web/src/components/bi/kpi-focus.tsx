import { cn } from "@/lib/utils";

export type KpiFocusItem = {
  label: string;
  value: string | number;
  hint?: string;
  emphasis?: "default" | "warning" | "critical" | "positive";
};

const EMPHASIS: Record<NonNullable<KpiFocusItem["emphasis"]>, string> = {
  default: "border-brand/35",
  warning: "border-gold",
  critical: "border-destructive/60",
  positive: "border-brand",
};

/**
 * Sparse executive KPIs — left-rule composition, not a pill wall.
 * Cap at 3–4 items per viewport section.
 */
export function KpiFocus({
  items,
  className,
}: {
  items: KpiFocusItem[];
  className?: string;
}) {
  if (!items.length) return null;

  return (
    <div
      className={cn(
        "grid gap-6",
        items.length >= 4 ? "sm:grid-cols-2 xl:grid-cols-4" : "sm:grid-cols-3",
        className,
      )}
    >
      {items.map((item) => (
        <div
          key={item.label}
          className={cn("border-l-2 pl-4", EMPHASIS[item.emphasis || "default"])}
        >
          <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            {item.label}
          </div>
          <div className="mt-2 font-heading text-3xl font-semibold tabular-nums tracking-tight text-brand-deep">
            {item.value}
          </div>
          {item.hint ? (
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{item.hint}</p>
          ) : null}
        </div>
      ))}
    </div>
  );
}
