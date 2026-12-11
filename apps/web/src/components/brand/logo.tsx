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
      {/* Mark libre — pas de cadre carré */}
      <svg
        viewBox="0 0 40 40"
        className="h-9 w-9 shrink-0 sm:h-10 sm:w-10"
        fill="none"
        aria-hidden
      >
        <path
          d="M6 29V12.5L20 5l14 7.5V29"
          stroke={inverted ? "#c8ebe0" : "#1f6b52"}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M14 29V18.5h12V29"
          stroke={inverted ? "#ffffff" : "#0c1f1c"}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M17.5 12.2 L22.5 9.2 V14.2 L17.5 17.2 Z"
          fill="#e5ac32"
        />
      </svg>
      {!compact && (
        <div className="min-w-0 leading-none">
          <div
            className={cn(
              "text-[1.15rem] font-extrabold tracking-[-0.04em] sm:text-[1.25rem]",
              inverted ? "text-white" : "text-brand-deep dark:text-foreground",
            )}
          >
            HabitaLink{" "}
            <span className={inverted ? "text-mint" : "text-brand"}>360</span>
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
