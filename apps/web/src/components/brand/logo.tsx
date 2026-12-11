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
    <div className={cn("flex min-w-0 items-center gap-2.5 sm:gap-3", className)}>
      <div
        className={cn(
          "relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[10px] sm:h-10 sm:w-10",
          inverted ? "bg-white/10 ring-1 ring-white/20" : "bg-brand-deep",
        )}
        aria-hidden
      >
        <svg viewBox="0 0 40 40" className="h-5 w-5" fill="none">
          <path
            d="M8 28V13l12-7 12 7v15"
            stroke={inverted ? "#fff" : "#d1c6ff"}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M15 28V19h10v9"
            stroke={inverted ? "#d1c6ff" : "#fff"}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Accent or DSIG — même langage que le « I » du mark */}
          <path d="M18 12.5 L22 10 V15 L18 17.5 Z" fill="#e5ac32" />
        </svg>
      </div>
      {!compact && (
        <div className="min-w-0 leading-none">
          <div
            className={cn(
              "text-[1.15rem] font-extrabold tracking-[-0.04em] sm:text-[1.25rem]",
              inverted ? "text-white" : "text-brand-deep dark:text-foreground",
            )}
          >
            HabitaLink{" "}
            <span className={inverted ? "text-lavender" : "text-brand"}>360</span>
          </div>
          <div
            className={cn(
              "mt-1.5 hidden text-[0.62rem] font-bold uppercase tracking-[0.16em] sm:block",
              inverted ? "text-white/50" : "text-muted-foreground",
            )}
          >
            DSIG Consulting
          </div>
        </div>
      )}
    </div>
  );
}
