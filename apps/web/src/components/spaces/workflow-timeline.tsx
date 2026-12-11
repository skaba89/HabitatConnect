import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

export type WorkflowStep = {
  id: string;
  label: string;
  detail?: string;
  state: "done" | "current" | "todo";
};

export function WorkflowTimeline({
  steps,
  className,
}: {
  steps: WorkflowStep[];
  className?: string;
}) {
  return (
    <ol className={cn("space-y-0", className)}>
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        return (
          <li key={step.id} className="relative flex gap-3 pb-5 last:pb-0">
            {!isLast ? (
              <span
                className="absolute top-8 left-[15px] h-[calc(100%-1.25rem)] w-px bg-border"
                aria-hidden
              />
            ) : null}
            <span
              className={cn(
                "relative z-[1] mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                step.state === "done" && "border-brand bg-brand text-white",
                step.state === "current" &&
                  "border-gold bg-[color-mix(in_srgb,var(--gold)_35%,white)] text-brand-deep",
                step.state === "todo" && "border-border bg-secondary text-muted-foreground",
              )}
            >
              {step.state === "done" ? <Check className="h-3.5 w-3.5" /> : index + 1}
            </span>
            <div className="min-w-0 pt-1">
              <div className="text-sm font-medium text-foreground">{step.label}</div>
              {step.detail ? (
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  {step.detail}
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
