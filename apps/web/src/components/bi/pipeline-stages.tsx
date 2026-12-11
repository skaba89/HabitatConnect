import { cn } from "@/lib/utils";

export type PipelineStage = {
  key: string;
  label: string;
  count: number;
};

/** Attribution / instruction pipeline — linear stages, not cards. */
export function PipelineStages({
  stages,
  className,
}: {
  stages: PipelineStage[];
  className?: string;
}) {
  const max = Math.max(1, ...stages.map((s) => s.count));

  return (
    <ol
      className={cn(
        "grid gap-0 overflow-hidden rounded-xl border border-border/70 sm:grid-cols-3",
        className,
      )}
    >
      {stages.map((stage, index) => {
        const intensity = stage.count / max;
        return (
          <li
            key={stage.key}
            className={cn(
              "relative border-border/70 bg-white/70 px-4 py-4 dark:bg-card/60",
              index > 0 && "border-t sm:border-t-0 sm:border-l",
            )}
          >
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 origin-left bg-brand transition-transform duration-700"
              style={{ transform: `scaleX(${0.15 + intensity * 0.85})` }}
              aria-hidden
            />
            <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
              {stage.label}
            </div>
            <div className="mt-2 font-heading text-2xl font-semibold tabular-nums text-brand-deep">
              {stage.count}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
