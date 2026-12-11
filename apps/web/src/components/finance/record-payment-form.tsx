"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  formatGnf,
  recordPayment,
  type PaymentChannel,
  type PaymentRecording,
} from "@/lib/api";

import { CHANNEL_OPTIONS, channelLabel, todayIsoDate } from "./labels";

/** Remount with `key={defaultAgreementId}` when the parent selection changes. */
export function RecordPaymentForm({
  token,
  defaultAgreementId = "",
  onRecorded,
}: {
  token: string;
  defaultAgreementId?: string;
  onRecorded?: (payment: PaymentRecording) => void;
}) {
  const [agreementId, setAgreementId] = useState(defaultAgreementId);
  const [amount, setAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(todayIsoDate());
  const [channel, setChannel] = useState<PaymentChannel>("cash");
  const [externalRef, setExternalRef] = useState("");
  const [notes, setNotes] = useState("");
  const [allocate, setAllocate] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!agreementId.trim()) {
      toast.error("Identifiant de convention requis");
      return;
    }
    const normalized = amount.replace(/\s/g, "").replace(",", ".");
    if (!normalized || Number(normalized) <= 0) {
      toast.error("Montant GNF invalide");
      return;
    }
    setSubmitting(true);
    try {
      const payment = await recordPayment(token, {
        loan_agreement_id: agreementId.trim(),
        amount_gnf: Number(normalized).toFixed(2),
        payment_date: paymentDate,
        channel,
        external_reference: externalRef.trim() || null,
        notes: notes.trim() || null,
        allocate,
      });
      toast.success(
        `Paiement enregistré — ${formatGnf(payment.amount_gnf)} (${channelLabel(payment.channel)})`,
      );
      setAmount("");
      setExternalRef("");
      setNotes("");
      onRecorded?.(payment);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec enregistrement");
    } finally {
      setSubmitting(false);
    }
  }

  const preview = amount.replace(/\s/g, "").replace(",", ".");
  const previewOk = preview !== "" && !Number.isNaN(Number(preview)) && Number(preview) > 0;

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="pay-agreement">Convention de prêt (UUID)</Label>
        <Input
          id="pay-agreement"
          value={agreementId}
          onChange={(e) => setAgreementId(e.target.value)}
          placeholder="Identifiant loan_agreement_id"
          required
          className="font-mono text-xs"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="pay-amount">Montant (GNF)</Label>
          <Input
            id="pay-amount"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="ex. 2500000.00"
            required
          />
          <p className="text-xs text-muted-foreground">
            Affichage : {previewOk ? formatGnf(preview) : "—"}
          </p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pay-date">Date de paiement</Label>
          <Input
            id="pay-date"
            type="date"
            value={paymentDate}
            onChange={(e) => setPaymentDate(e.target.value)}
            required
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="pay-channel">Canal</Label>
          <select
            id="pay-channel"
            value={channel}
            onChange={(e) => setChannel(e.target.value as PaymentChannel)}
            className="flex h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {CHANNEL_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {channelLabel(c)}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pay-ref">Référence externe</Label>
          <Input
            id="pay-ref"
            value={externalRef}
            onChange={(e) => setExternalRef(e.target.value)}
            placeholder="Reçu, USSD, virement…"
            maxLength={128}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="pay-notes">Notes (optionnel)</Label>
        <Textarea
          id="pay-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="Contexte de l'encaissement"
        />
      </div>

      <label className="flex items-center gap-2 text-sm text-muted-foreground">
        <input
          type="checkbox"
          checked={allocate}
          onChange={(e) => setAllocate(e.target.checked)}
          className="size-4 rounded border-input"
        />
        Allouer automatiquement (intérêts puis capital, échéance la plus ancienne)
      </label>

      <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
        {submitting ? "Enregistrement…" : "Enregistrer le paiement"}
      </Button>
    </form>
  );
}
