"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { FinanceNav } from "@/components/finance";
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

type Fund = {
  id: string;
  code: string;
  name: string;
  ceiling_gnf: string;
  committed_gnf: string;
  available_gnf: string;
};
type Loan = { id: string; reference: string };

export default function GuaranteesPage() {
  const token = useSessionToken();
  const [funds, setFunds] = useState<Fund[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [fundId, setFundId] = useState("");
  const [loanId, setLoanId] = useState("");
  const [amount, setAmount] = useState("50000000");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async (accessToken: string) => {
    setLoading(true);
    setError(null);
    try {
      const [f, l] = await Promise.all([
        apiFetch<Fund[]>("/api/v1/lending/guarantee-funds", { token: accessToken }),
        apiFetch<Loan[]>("/api/v1/lending/loans/inbox", { token: accessToken }),
      ]);
      startTransition(() => {
        setFunds(f);
        setLoans(l);
        setFundId((prev) => prev || f[0]?.id || "");
        setLoanId((prev) => prev || l[0]?.id || "");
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

  async function reserve(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    try {
      const res = await apiFetch<{ available_gnf: string }>(
        "/api/v1/lending/guarantees/reserve",
        {
          method: "POST",
          token,
          body: JSON.stringify({
            guarantee_fund_id: fundId,
            loan_application_id: loanId,
            amount_gnf: amount,
          }),
        },
      );
      toast.success(`Réservé. Disponible restant: ${formatGnf(res.available_gnf)}`);
      await refresh(token);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    }
  }

  return (
    <AppShell title="Fonds de garantie">
      <SectionReveal>
        <PageHeader
          eyebrow="Finance DSIG"
          title="Fonds de garantie"
          description="Réservation sous plafond avec verrouillage transactionnel. Dépassement refusé (409)."
        />
      </SectionReveal>

      <FinanceNav />

      {loading && <LoadingState rows={4} />}
      {!loading && error && (
        <ErrorState description={error} onRetry={() => token && void refresh(token)} />
      )}

      {!loading && !error && (
        <div className="grid gap-6 lg:grid-cols-2">
          <SectionReveal delayMs={40}>
            <SectionPanel>
              <h3 className="mb-4 font-heading text-lg font-semibold">Encours des fonds</h3>
              {funds.length === 0 ? (
                <EmptyState
                  title="Aucun fonds"
                  description="Les fonds de garantie de l'organisation apparaîtront ici."
                />
              ) : (
                <ul className="space-y-3">
                  {funds.map((f) => {
                    const ceiling = Number(f.ceiling_gnf) || 0;
                    const committed = Number(f.committed_gnf) || 0;
                    const pct =
                      ceiling > 0
                        ? Math.min(100, Math.round((committed / ceiling) * 100))
                        : 0;
                    return (
                      <li
                        key={f.id}
                        className="rounded-xl border border-border/80 p-4"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <div className="font-medium">
                            {f.name}{" "}
                            <span className="text-muted-foreground">({f.code})</span>
                          </div>
                          <div className="text-xs text-muted-foreground">{pct}% engagé</div>
                        </div>
                        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-secondary">
                          <div
                            className="h-full rounded-full bg-brand"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="mt-3 grid gap-1 text-xs text-muted-foreground sm:grid-cols-3">
                          <span>Plafond {formatGnf(f.ceiling_gnf)}</span>
                          <span>Engagé {formatGnf(f.committed_gnf)}</span>
                          <span>Dispo {formatGnf(f.available_gnf)}</span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </SectionPanel>
          </SectionReveal>

          <SectionReveal delayMs={90}>
            <SectionPanel>
              <h3 className="mb-4 font-heading text-lg font-semibold">
                Réserver une garantie
              </h3>
              <form onSubmit={reserve} className="space-y-4">
                <div className="space-y-2">
                  <Label>Fonds</Label>
                  <select
                    className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    value={fundId}
                    onChange={(e) => setFundId(e.target.value)}
                  >
                    {funds.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.code}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Dossier prêt</Label>
                  <select
                    className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    value={loanId}
                    onChange={(e) => setLoanId(e.target.value)}
                  >
                    {loans.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.reference}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Montant (GNF)</Label>
                  <Input value={amount} onChange={(e) => setAmount(e.target.value)} />
                </div>
                <Button type="submit" disabled={!fundId || !loanId}>
                  Réserver la garantie
                </Button>
              </form>
            </SectionPanel>
          </SectionReveal>
        </div>
      )}
    </AppShell>
  );
}
