import { cn } from "@/lib/utils";

export function SectionPanel({
  children,
  className,
  padded = true,
}: {
  children: React.ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-border/80 bg-white/85 shadow-[0_1px_0_rgba(255,255,255,0.7)_inset,0_10px_28px_-20px_rgba(16,43,41,0.22)] dark:bg-card/70",
        padded && "p-5 md:p-6",
        className,
      )}
    >
      {children}
    </section>
  );
}
