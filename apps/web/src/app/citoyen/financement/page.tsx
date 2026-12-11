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
  StatusPill,
  WorkflowTimeline,
} from "@/components/spaces";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch, formatGnf } from "@/lib/api";
import { useSessionToken } from "@/hooks/use-session-token";

type HousingApp = { id: string; reference: string; status: string };
type Loan = {
  id: string;
  reference: string;
  status: string;
  requested_principal_gnf: string;
  requested_term_months: number;
};
type Bank = { id: string; code: string; name: string };

export default function CitizenFinancingPage() {
  const token = useSessionToken();
  const [apps, setApps] = useState<HousingApp[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [housingId, setHousingId] = useState("");
  const [principal, setPrincipal] = useState("200000000");
  const [term, setTerm] = useState("240");
  const [rate, setRate] = useState("7.5");
  const [down, setDown] = useState("20000000");
  const [bankId, setBankId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async (accessToken: string) => {
    setLoading(true);
    setError(null);
    try {
      const [a, l, b] = await Promise.all([
        apiFetch<HousingApp[]>("/api/v1/applications/mine", { token: accessToken }),
        apiFetch<Loan[]>("/api/v1/lending/loans/mine", { token: accessToken }),
        apiFetch<Bank[]>("/api/v1/lending/banks", { token: accessToken }),
      ]);
      startTransition(() => {
        setApps(a);
        setLoans(l);
        setBanks(b);
        setHousingId((prev) => prev || a[0]?.id || "");
        setBankId((prev) => prev || b[0]?.id || "");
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

  async function submitLoan(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !housingId) return;
    try {
      await apiFetch("/api/v1/lending/loans", {
        method: "POST",
        token,
        body: JSON.stringify({
          housing_application_id: housingId,
          requested_principal_gnf: principal,
          requested_term_months: Number(term),
          annual_rate_percent: rate,
          down_payment_gnf: down,
          bank_partner_id: bankId || null,
          purpose: "Accession logement social (démo)",
        }),
      });
      toast.success("Demande de financement créée");
      await refresh(token);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    }
  }

  return (
    <AppShell title="Demande de financement">
      <SectionReveal>
        <PageHeader
          eyebrow="Citoyen · Finance"
          title="Demande de financement"
          description="Parcours SaaS DSIG — les barèmes restent des hypothèses jusqu'à validation métier institutionnelle."
        />
      </SectionReveal>

      {loading && <LoadingState rows={5} />}
      {!loading && error && (
        <ErrorState description={error} onRetry={() => token && void refresh(token)} />
      )}

      {!loading && !error && (
        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <SectionReveal delayMs={40}>
            <SectionPanel>
              <form onSubmit={submitLoan} className="space-y-4">
                <div className="space-y-2">
                  <Label>Demande de logement</Label>
                  <select
                    className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    value={housingId}
                    onChange={(e) => setHousingId(e.target.value)}
                  >
                    {apps.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.reference} ({a.status})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Banque partenaire souhaitée</Label>
                  <select
                    className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    value={bankId}
                    onChange={(e) => setBankId(e.target.value)}
                  >
                    {banks.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Principal (GNF)</Label>
                    <Input value={principal} onChange={(e) => setPrincipal(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>Apport (GNF)</Label>
                    <Input value={down} onChange={(e) => setDown(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>Durée (mois)</Label>
                    <Input value={term} onChange={(e) => setTerm(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>Taux annuel (%)</Label>
                    <Input value={rate} onChange={(e) => setRate(e.target.value)} />
                  </div>
                </div>
                <Button type="submit" disabled={!housingId}>
                  Soumettre la demande de prêt
                </Button>
              </form>
            </SectionPanel>
          </SectionReveal>

          <div className="space-y-6">
            <SectionReveal delayMs={80}>
              <SectionPanel>
                <h3 className="mb-4 font-heading text-lg font-semibold">Mes dossiers prêt</h3>
                {loans.length === 0 ? (
                  <EmptyState
                    title="Aucun financement"
                    description="Soumettez une demande liée à un dossier de logement pour démarrer l'instruction financière."
                  />
                ) : (
                  <ul className="divide-y divide-border/70">
                    {loans.map((l) => (
                      <li
                        key={l.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                      >
                        <div>
                          <div className="font-medium">{l.reference}</div>
                          <div className="text-xs text-muted-foreground">
                            {formatGnf(l.requested_principal_gnf)} · {l.requested_term_months}{" "}
                            mois
                          </div>
                        </div>
                        <StatusPill status={l.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </SectionPanel>
            </SectionReveal>
            <SectionReveal delayMs={120}>
              <SectionPanel>
                <h3 className="mb-3 font-heading text-base font-semibold">
                  Chaîne de traitement
                </h3>
                <WorkflowTimeline
                  steps={[
                    {
                      id: "a",
                      label: "Dépôt citoyen",
                      detail: "Demande liée au dossier logement",
                      state: loans.length ? "done" : "current",
                    },
                    {
                      id: "b",
                      label: "Instruction finance",
                      detail: "Échéancier et fonds de garantie",
                      state: loans.length ? "current" : "todo",
                    },
                    {
                      id: "c",
                      label: "Banque partenaire",
                      detail: "Décision d'accord de principe",
                      state: "todo",
                    },
                  ]}
                />
              </SectionPanel>
            </SectionReveal>
          </div>
        </div>
      )}
    </AppShell>
  );
}
