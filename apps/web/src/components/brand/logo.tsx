import { cn } from "@/lib/utils";

export function HabitaLinkLogo({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div
        className="flex h-10 w-10 items-center justify-center rounded-xl bg-[linear-gradient(145deg,#102B29_0%,#24775A_70%,#D8BB79_140%)] text-sm font-semibold tracking-tight text-white shadow-sm"
        aria-hidden
      >
        H360
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="font-heading text-lg font-semibold tracking-tight text-brand-deep dark:text-foreground">
            HabitaLink <span className="text-brand">360</span>
          </div>
          <div className="text-xs text-muted-foreground">
            Le logement accessible. Le financement maîtrisé.
          </div>
        </div>
      )}
    </div>
  );
}
