import { cn } from "@/lib/utils";

export function LoadingState({
  label = "Chargement…",
  className,
  rows = 3,
}: {
  label?: string;
  className?: string;
  rows?: number;
}) {
  return (
    <div
      className={cn("space-y-3", className)}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-11 animate-shimmer rounded-lg bg-[linear-gradient(90deg,#e8efec_0%,#f5f8f7_45%,#e8efec_100%)] dark:bg-[linear-gradient(90deg,#163532_0%,#1f4540_45%,#163532_100%)]"
        />
      ))}
    </div>
  );
}
