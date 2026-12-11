"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  logCollectionAction,
  type CollectionAction,
  type CollectionActionType,
} from "@/lib/api";

import {
  ACTION_TYPE_OPTIONS,
  actionTypeLabel,
  todayIsoDate,
} from "./labels";

export function LogActionForm({
  token,
  caseId,
  onLogged,
}: {
  token: string;
  caseId: string;
  onLogged?: (action: CollectionAction) => void;
}) {
  const [actionType, setActionType] =
    useState<CollectionActionType>("reminder_logged");
  const [details, setDetails] = useState("");
  const [promiseAmount, setPromiseAmount] = useState("");
  const [promiseDue, setPromiseDue] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const showPromise = actionType === "promise_to_pay";

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const body = {
        action_type: actionType,
        details: details.trim() || null,
        next_follow_up_at: followUp ? new Date(followUp).toISOString() : null,
        promise_amount_gnf:
          showPromise && promiseAmount
            ? Number(promiseAmount.replace(",", ".")).toFixed(2)
            : null,
        promise_due_date: showPromise && promiseDue ? promiseDue : null,
      };
      const action = await logCollectionAction(token, caseId, body);
      toast.success(`Action enregistrée — ${actionTypeLabel(action.action_type)}`);
      setDetails("");
      setPromiseAmount("");
      setPromiseDue("");
      setFollowUp("");
      onLogged?.(action);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec journalisation");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="action-type">Type d&apos;action humaine</Label>
        <select
          id="action-type"
          value={actionType}
          onChange={(e) =>
            setActionType(e.target.value as CollectionActionType)
          }
          className="flex h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {ACTION_TYPE_OPTIONS.map((t) => (
            <option key={t} value={t}>
              {actionTypeLabel(t)}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="action-details">Détails</Label>
        <Textarea
          id="action-details"
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          rows={2}
          placeholder="Compte-rendu factuel — décision humaine, pas d'automatisation"
        />
      </div>

      {showPromise ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="promise-amount">Montant promis (GNF)</Label>
            <Input
              id="promise-amount"
              inputMode="decimal"
              value={promiseAmount}
              onChange={(e) => setPromiseAmount(e.target.value)}
              placeholder="ex. 1500000.00"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="promise-due">Échéance promise</Label>
            <Input
              id="promise-due"
              type="date"
              value={promiseDue || todayIsoDate()}
              onChange={(e) => setPromiseDue(e.target.value)}
            />
          </div>
        </div>
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="follow-up">Prochain suivi (optionnel)</Label>
        <Input
          id="follow-up"
          type="datetime-local"
          value={followUp}
          onChange={(e) => setFollowUp(e.target.value)}
        />
      </div>

      <Button type="submit" size="sm" disabled={submitting}>
        {submitting ? "Journalisation…" : "Journaliser l'action"}
      </Button>
    </form>
  );
}
