"use client";

import { startTransition, useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { FinanceNav } from "@/components/finance";
import { AppShell } from "@/components/layout/app-shell";
import {
  DataTableShell,
  EmptyState,
  ErrorState,
  FilterBar,
  LoadingState,
  PageHeader,
  SectionPanel,
  SectionReveal,
  StatusPill,
  WorkflowTimeline,
} from "@/components/spaces";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiFetch, formatGnf } from "@/lib/api";
import { useSessionToken } from "@/hooks/use-session-token";

type Loan = {
  id: string;
  reference: string;
  status: string;
  requested_principal_gnf: string;
  bank_partner_id: string | null;
};
type Bank = { id: string; name: string };
type Agreement = {
  reference: string;
  monthly_payment_gnf: string;
  principal_gnf: string;
  schedule: {
    installment_number: number;
    payment_gnf: string;
    remaining_balance_gnf: string;
  }[];
};

export default function FinancePortfolioPage() {
  const token = useSessionToken();
  const [loans, setLoans] = useState<Loan[]>([]);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [agreement, setAgreement] = useState<Agreement | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const refresh = useCallback(async (accessToken: string) => {
    setLoading(true);
    setError(null);
    try {
      const [l, b] = await Promise.all([
        apiFetch<Loan[]>("/api/v1/lending/loans/inbox", { token: accessToken }),
        apiFetch<Bank[]>("/api/v1/lending/banks", { token: accessToken }),
      ]);
      startTransition(() => {
        setLoans(l);
        setBanks(b);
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return loans;
    return loans.filter(
      (l) =>
        l.reference.toLowerCase().includes(q) || l.status.toLowerCase().includes(q),
    );
  }, [loans, query]);

  async function makeAgreement(loanId: string) {
    if (!token) return;
    try {
      const ag = await apiFetch<Agreement>(
        `/api/v1/lending/loans/${loanId}/agreement`,
        { method: "POST", token },
      );
      setAgreement(ag);
      toast.success(`Échéancier généré (${ag.schedule.length} échéances)`);
      await refresh(token);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    }
  }

  async function sendBank(loanId: string, bankId: string | null) {
    if (!token || !bankId) {
      toast.error("Banque requise");
      return;
    }
    try {
      await apiFetch(`/api/v1/lending/loans/${loanId}/transfer-bank`, {
        method: "POST",
        token,
        body: JSON.stringify({ bank_partner_id: bankId }),
      });
      toast.success("Dossier transmis à la banque");
      await refresh(token);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    }
  }

  return (
    <AppShell title="Portefeuille de financements">
      <SectionReveal>
        <PageHeader
          eyebrow="Finance DSIG"
          title="Portefeuille de prêts"
          description="Génération d'échéanciers Decimal et transmission bancaire. Aucune décision de crédit autonome."
        />
      </SectionReveal>

      <FinanceNav />

      <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
        <SectionReveal delayMs={40}>
          <SectionPanel>
            <FilterBar
              query={query}
              onQueryChange={setQuery}
              placeholder="Référence ou statut…"
            />
            {loading && <LoadingState rows={5} />}
            {!loading && error && (
              <ErrorState
                description={error}
                onRetry={() => token && void refresh(token)}
              />
            )}
            {!loading && !error && filtered.length === 0 && (
              <EmptyState
                title="Aucun dossier prêt"
                description="Les demandes de financement soumises par les citoyens apparaîtront ici."
              />
            )}
            {!loading && !error && filtered.length > 0 && (
              <DataTableShell>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Référence</TableHead>
                      <TableHead>Principal</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((loan) => (
                      <TableRow key={loan.id}>
                        <TableCell className="font-medium">{loan.reference}</TableCell>
                        <TableCell>
                          {formatGnf(loan.requested_principal_gnf)}
                        </TableCell>
                        <TableCell>
                          <StatusPill status={loan.status} />
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => makeAgreement(loan.id)}
                            >
                              Échéancier
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                sendBank(
                                  loan.id,
                                  loan.bank_partner_id || banks[0]?.id || null,
                                )
                              }
                            >
                              Transmettre banque
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </DataTableShell>
            )}

            {agreement && (
              <div className="mt-6 rounded-xl border border-border/80 bg-secondary/40 p-4">
                <h3 className="font-heading text-base font-semibold">
                  Accord {agreement.reference}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Principal {formatGnf(agreement.principal_gnf)} · mensualité indicative{" "}
                  {formatGnf(agreement.monthly_payment_gnf)}
                </p>
                <div className="mt-3 max-h-56 overflow-auto text-xs">
                  {agreement.schedule.slice(0, 12).map((s) => (
                    <div
                      key={s.installment_number}
                      className="flex justify-between border-b border-border/60 py-1.5"
                    >
                      <span>#{s.installment_number}</span>
                      <span>{formatGnf(s.payment_gnf)}</span>
                      <span className="text-muted-foreground">
                        solde {formatGnf(s.remaining_balance_gnf)}
                      </span>
                    </div>
                  ))}
                  {agreement.schedule.length > 12 && (
                    <p className="mt-2 text-muted-foreground">
                      … {agreement.schedule.length - 12} échéances supplémentaires
                    </p>
                  )}
                </div>
              </div>
            )}
          </SectionPanel>
        </SectionReveal>

        <SectionReveal delayMs={100}>
          <SectionPanel>
            <h3 className="mb-4 font-heading text-base font-semibold">
              Workflow finance
            </h3>
            <WorkflowTimeline
              steps={[
                {
                  id: "1",
                  label: "Réception dossier",
                  detail: "Demande citoyen liée au logement",
                  state: "done",
                },
                {
                  id: "2",
                  label: "Échéancier Decimal",
                  detail: "Annuité constante, montants exacts",
                  state: agreement ? "done" : "current",
                },
                {
                  id: "3",
                  label: "Garantie (optionnelle)",
                  detail: "Réservation sous plafond",
                  state: "todo",
                },
                {
                  id: "4",
                  label: "Transmission banque",
                  detail: "Accord de principe partenaire",
                  state: "todo",
                },
              ]}
            />
          </SectionPanel>
        </SectionReveal>
      </div>
    </AppShell>
  );
}
