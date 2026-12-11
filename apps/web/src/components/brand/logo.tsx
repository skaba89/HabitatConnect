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
        className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[linear-gradient(145deg,#102B29_0%,#24775A_68%,#D8BB79_130%)] text-[10px] font-semibold tracking-[0.02em] text-white shadow-[0_8px_20px_-12px_rgba(16,43,41,0.65)] sm:h-10 sm:w-10 sm:text-[11px]"
        aria-hidden
      >
        <span className="relative z-10">H360</span>
        <span className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.28),transparent_55%)]" />
      </div>
      {!compact && (
        <div className="min-w-0 leading-tight">
          <div
            className={cn(
              "font-heading text-base font-semibold tracking-tight sm:text-lg",
              inverted ? "text-white" : "text-brand-deep dark:text-foreground",
            )}
          >
            HabitaLink{" "}
            <span className={inverted ? "text-gold" : "text-brand"}>360</span>
          </div>
          <div
            className={cn(
              "hidden max-w-[18rem] text-[11px] leading-snug sm:block",
              inverted ? "text-white/70" : "text-muted-foreground",
            )}
          >
            Le logement accessible. Le financement maîtrisé.
          </div>
        </div>
      )}
    </div>
  );
}
