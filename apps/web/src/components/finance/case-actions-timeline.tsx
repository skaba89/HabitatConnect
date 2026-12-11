import { formatGnf } from "@/lib/api";
import type { CollectionAction } from "@/lib/api";

import { actionTypeLabel, formatDateTime, formatShortDate } from "./labels";

export function CaseActionsTimeline({
  actions,
}: {
  actions: CollectionAction[];
}) {
  if (actions.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Aucune action humaine journalisée pour ce dossier.
      </p>
    );
  }

  return (
    <ol className="space-y-0">
      {actions.map((action, index) => {
        const isLast = index === actions.length - 1;
        return (
          <li key={action.id} className="relative flex gap-3 pb-4 last:pb-0">
            {!isLast ? (
              <span
                className="absolute top-7 left-[11px] h-[calc(100%-0.75rem)] w-px bg-border"
                aria-hidden
              />
            ) : null}
            <span
              className="relative z-[1] mt-1.5 size-6 shrink-0 rounded-full border border-brand/30 bg-brand/10"
              aria-hidden
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-medium text-foreground">
                  {actionTypeLabel(action.action_type)}
                </p>
                <time className="text-[11px] text-muted-foreground">
                  {formatDateTime(action.performed_at)}
                </time>
              </div>
              {action.details ? (
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  {action.details}
                </p>
              ) : null}
              {action.promise_amount_gnf ? (
                <p className="mt-1 text-xs text-brand-deep">
                  Promesse {formatGnf(action.promise_amount_gnf)}
                  {action.promise_due_date
                    ? ` · échéance ${formatShortDate(action.promise_due_date)}`
                    : ""}
                </p>
              ) : null}
              {action.next_follow_up_at ? (
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Suivi prévu {formatDateTime(action.next_follow_up_at)}
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
