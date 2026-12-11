"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/app-shell";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  SectionPanel,
  SectionReveal,
} from "@/components/spaces";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch, formatGnf } from "@/lib/api";
import { useSessionToken } from "@/hooks/use-session-token";

type Disbursement = {
  id: string;
  reference: string;
  tranche_number: number;
  amount_gnf: string;
  status: string;
  prerequisites_met: boolean;
  loan_agreement_id: string;
};

export default function DisbursementsPage() {
  const token = useSessionToken();
  const [rows, setRows] = useState<Disbursement[]>([]);
  const [agreementId, setAgreementId] = useState("");
  const [amount, setAmount] = useState("50000000");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async (accessToken: string) => {
    setLoading(true);
    setError(null);
    try {
      const list = await apiFetch<Disbursement[]>("/api/v1/commission/disbursements", {
        token: accessToken,
      });
      startTransition(() => {
        setRows(list);
        setLoading(false);
      });
    } catch (e) {
      startTransition(() => {
        setError(e instanceof Error ? e.message : "Erreur");
        setLoading(false);
      });
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    void refresh(token);
  }, [token, refresh]);

  async function request(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !agreementId.trim()) return;
    try {
      await apiFetch("/api/v1/commission/disbursements", {
        method: "POST",
        token,
        body: JSON.stringify({
          loan_agreement_id: agreementId.trim(),
          amount_gnf: Number(amount).toFixed(2),
          tranche_number: rows.length + 1,
          prerequisites_met: true,
          prerequisites_notes: "Conditions préalables confirmées par l’agent",
        }),
      });
      toast.success("Demande de décaissement créée (en attente d’autorisation)");
      await refresh(token);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Création refusée");
    }
  }

  async function authorize(id: string) {
    if (!token) return;
    try {
      await apiFetch(`/api/v1/commission/disbursements/${id}/authorize`, {
        method: "POST",
        token,
      });
      toast.success("Autorisé (double contrôle)");
      await refresh(token);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Autorisation refusée");
    }
  }

  async function execute(id: string) {
    if (!token) return;
    try {
      await apiFetch(`/api/v1/commission/disbursements/${id}/execute`, {
        method: "POST",
        token,
      });
      toast.success("Décaissement exécuté");
      await refresh(token);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Exécution refusée");
    }
  }

  return (
    <AppShell title="Décaissements">
      <SectionReveal>
        <PageHeader
          eyebrow="V79 · Finance"
          title="Décaissements et engagements"
          description="Tranches, conditions préalables et séparation des responsabilités — aucune exécution hors autorisation."
        />
      </SectionReveal>

      <SectionPanel className="mt-8">
        <form onSubmit={request} className="flex flex-wrap items-end gap-3">
          <div className="space-y-2">
            <Label htmlFor="agreement">UUID contrat (loan_agreement)</Label>
            <Input
              id="agreement"
              value={agreementId}
              onChange={(e) => setAgreementId(e.target.value)}
              className="h-11 min-w-[18rem] rounded-xl"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="amount">Montant tranche (GNF)</Label>
            <Input
              id="amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="h-11 rounded-xl"
              required
            />
          </div>
          <Button type="submit" className="h-11">
            Demander
          </Button>
        </form>
      </SectionPanel>

      {loading ? <LoadingState className="mt-8" label="Chargement…" /> : null}
      {error ? (
        <ErrorState className="mt-8" title="Erreur" description={error} />
      ) : null}
      {!loading && !error && rows.length === 0 ? (
        <EmptyState
          className="mt-8"
          title="Aucun décaissement"
          description="Les tranches apparaissent après demande et double contrôle."
        />
      ) : null}

      {rows.length > 0 ? (
        <SectionPanel className="mt-8">
          <ul className="space-y-4 text-sm">
            {rows.map((row) => (
              <li key={row.id} className="border-t border-border pt-3 first:border-0 first:pt-0">
                <p className="font-heading font-bold text-brand-deep">
                  {row.reference} · tranche {row.tranche_number} · {row.status}
                </p>
                <p className="text-muted-foreground">
                  {formatGnf(row.amount_gnf)}
                  {row.prerequisites_met ? " · prérequis OK" : " · prérequis manquants"}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {row.status === "pending_approval" ? (
                    <Button type="button" variant="outline" onClick={() => void authorize(row.id)}>
                      Autoriser (direction)
                    </Button>
                  ) : null}
                  {row.status === "authorized" ? (
                    <Button type="button" onClick={() => void execute(row.id)}>
                      Exécuter
                    </Button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </SectionPanel>
      ) : null}
    </AppShell>
  );
}
