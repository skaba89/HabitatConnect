import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import { caseStatusLabel } from "./labels";

const TONE: Record<string, string> = {
  open: "border-gold/40 bg-[color-mix(in_srgb,var(--gold)_22%,white)] text-brand-deep",
  in_progress: "border-brand/25 bg-brand/10 text-brand",
  promised: "border-brand-deep/20 bg-brand-deep/5 text-brand-deep",
  escalated: "border-destructive/25 bg-destructive/10 text-destructive",
  resolved: "border-brand/25 bg-brand/10 text-brand",
  written_off: "border-border bg-secondary text-secondary-foreground",
};

export function CaseStatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const key = status.toLowerCase();
  return (
    <Badge
      variant="outline"
      className={cn(
        "rounded-md font-medium",
        TONE[key] || "border-border bg-secondary text-secondary-foreground",
        className,
      )}
    >
      {caseStatusLabel(status)}
    </Badge>
  );
}
