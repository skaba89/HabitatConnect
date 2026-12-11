import { cn } from "@/lib/utils";

export function LoadingState({
  label = "Chargement…",
  className,
  rows = 4,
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
          className="h-11 animate-pulse rounded-lg bg-secondary/80"
          style={{ opacity: 1 - i * 0.12 }}
        />
      ))}
    </div>
  );
}
