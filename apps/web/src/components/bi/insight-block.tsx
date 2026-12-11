import { cn } from "@/lib/utils";

/** One-job narrative block: headline insight + supporting line. */
export function InsightBlock({
  eyebrow,
  title,
  narrative,
  actions,
  children,
  className,
}: {
  eyebrow?: string;
  title: string;
  narrative?: string;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-5", className)}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          {eyebrow ? (
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-brand">
              {eyebrow}
            </p>
          ) : null}
          <h3 className="font-heading text-lg font-semibold tracking-tight text-brand-deep">
            {title}
          </h3>
          {narrative ? (
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {narrative}
            </p>
          ) : null}
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
      </div>
      {children}
    </div>
  );
}
