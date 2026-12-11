import { cn } from "@/lib/utils";

export function HabitaLinkLogo({
  className,
  compact = false,
  inverted = false,
}: {
  className?: string;
  compact?: boolean;
  inverted?: boolean;
}) {
  return (
    <div className={cn("flex min-w-0 items-center gap-3 sm:gap-3.5", className)}>
      <div
        className={cn(
          "relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden sm:h-11 sm:w-11",
          inverted ? "bg-gold/15 ring-1 ring-gold/40" : "bg-brand-deep ring-1 ring-brand-deep/20",
        )}
        aria-hidden
        style={{ borderRadius: "0.2rem" }}
      >
        <svg viewBox="0 0 40 40" className="h-[1.35rem] w-[1.35rem]" fill="none">
          <path
            d="M8 28V12l12-6 12 6v16"
            stroke={inverted ? "#C4A46A" : "#1F6B52"}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M14 28V18h12v10"
            stroke={inverted ? "#F7F5F0" : "#0C1F1C"}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="14" r="1.4" fill={inverted ? "#C4A46A" : "#C4A46A"} />
        </svg>
      </div>
      {!compact && (
        <div className="min-w-0 leading-none">
          <div
            className={cn(
              "font-heading text-[1.35rem] font-medium tracking-[-0.02em] sm:text-[1.5rem]",
              inverted ? "text-white" : "text-brand-deep dark:text-foreground",
            )}
          >
            HabitaLink{" "}
            <span className={inverted ? "text-gold" : "text-brand"}>360</span>
          </div>
          <div
            className={cn(
              "mt-1.5 hidden text-[0.65rem] font-medium uppercase tracking-[0.22em] sm:block",
              inverted ? "text-white/45" : "text-muted-foreground",
            )}
          >
            DSIG Consulting
          </div>
        </div>
      )}
    </div>
  );
}
