import { cn } from "@/lib/utils";

export function DataTableShell({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-border/80 [&_[data-slot=table-container]]:overflow-x-auto",
        "[&_thead]:bg-secondary/60 [&_th]:h-11 [&_th]:px-3 [&_th]:text-[11px] [&_th]:font-semibold [&_th]:tracking-[0.06em] [&_th]:text-muted-foreground [&_th]:uppercase",
        "[&_td]:px-3 [&_td]:py-3 [&_tr:hover]:bg-brand/[0.03]",
        className,
      )}
    >
      {children}
    </div>
  );
}
