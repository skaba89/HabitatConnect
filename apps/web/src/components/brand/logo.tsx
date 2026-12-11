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
    <div className={cn("flex items-center gap-3", className)}>
      <div
        className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-[linear-gradient(145deg,#102B29_0%,#24775A_68%,#D8BB79_130%)] text-[11px] font-semibold tracking-[0.04em] text-white shadow-[0_8px_20px_-12px_rgba(16,43,41,0.65)]"
        aria-hidden
      >
        <span className="relative z-10">H360</span>
        <span className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.28),transparent_55%)]" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <div
            className={cn(
              "font-heading text-lg font-semibold tracking-tight",
              inverted ? "text-white" : "text-brand-deep dark:text-foreground",
            )}
          >
            HabitaLink{" "}
            <span className={inverted ? "text-gold" : "text-brand"}>360</span>
          </div>
          <div
            className={cn(
              "max-w-[18rem] text-[11px] leading-snug",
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
