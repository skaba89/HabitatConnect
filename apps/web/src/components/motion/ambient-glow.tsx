import { cn } from "@/lib/utils";

export function AmbientGlow({
  className,
  tone = "gold",
}: {
  className?: string;
  tone?: "gold" | "brand";
}) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute rounded-full blur-3xl animate-soft-ambient",
        tone === "gold" ? "bg-gold/35" : "bg-brand/40",
        className,
      )}
    />
  );
}
