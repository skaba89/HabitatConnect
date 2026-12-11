"use client";

import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/app-shell";
import {
  EmptyState,
  PageHeader,
  SectionPanel,
  SectionReveal,
} from "@/components/spaces";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch, formatGnf } from "@/lib/api";
import { loadSession } from "@/lib/auth-store";

type Simulation = {
  id: string | null;
  principal_gnf: string;
  financed_amount_gnf: string;
  monthly_payment_gnf: string;
  total_interest_gnf: string;
  total_repayment_gnf: string;
  currency: string;
  term_months: number;
  annual_rate_percent: string;
};

export default function SimulationPage() {
  const [principal, setPrincipal] = useState("250000000");
  const [rate, setRate] = useState("7.5");
  const [months, setMonths] = useState("240");
  const [down, setDown] = useState("25000000");
  const [result, setResult] = useState<Simulation | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const session = loadSession();
    if (!session) return;
    setLoading(true);
    try {
      const data = await apiFetch<Simulation>("/api/v1/finance/simulations", {
        method: "POST",
        token: session.access_token,
        body: JSON.stringify({
          principal_gnf: principal,
          annual_rate_percent: rate,
          term_months: Number(months),
          down_payment_gnf: down,
        }),
      });
      setResult(data);
      toast.success("Simulation calculée et enregistrée");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur de calcul");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell title="Simulation financière">
      <SectionReveal>
        <PageHeader
          eyebrow="Finance indicative"
          title="Simulation d'annuité"
          description="Calcul en Decimal (jamais en float). Les paramètres tarifaires réels restent à valider institutionnellement."
        />
      </SectionReveal>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionReveal delayMs={40}>
          <SectionPanel>
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Prix du logement (GNF)</Label>
                <Input value={principal} onChange={(e) => setPrincipal(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Apport (GNF)</Label>
                <Input value={down} onChange={(e) => setDown(e.target.value)} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Taux annuel (%)</Label>
                  <Input value={rate} onChange={(e) => setRate(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Durée (mois)</Label>
                  <Input value={months} onChange={(e) => setMonths(e.target.value)} />
                </div>
              </div>
              <Button type="submit" disabled={loading}>
                {loading ? "Calcul…" : "Calculer"}
              </Button>
            </form>
          </SectionPanel>
        </SectionReveal>

        <SectionReveal delayMs={90}>
          <SectionPanel>
            <h3 className="font-heading text-lg font-semibold">Résultat</h3>
            {!result ? (
              <EmptyState
                className="mt-4 border-0 bg-transparent py-8"
                title="Aucune simulation pour l'instant"
                description="Renseignez le prix, l'apport et la durée pour obtenir une mensualité indicative."
              />
            ) : (
              <dl className="mt-6 space-y-4 text-sm">
                <div className="flex justify-between border-b border-border pb-2">
                  <dt className="text-muted-foreground">Montant financé</dt>
                  <dd className="font-medium">{formatGnf(result.financed_amount_gnf)}</dd>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <dt className="text-muted-foreground">Mensualité</dt>
                  <dd className="font-semibold text-brand">
                    {formatGnf(result.monthly_payment_gnf)}
                  </dd>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <dt className="text-muted-foreground">Intérêts totaux</dt>
                  <dd className="font-medium">{formatGnf(result.total_interest_gnf)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Remboursement total</dt>
                  <dd className="font-medium">{formatGnf(result.total_repayment_gnf)}</dd>
                </div>
              </dl>
            )}
          </SectionPanel>
        </SectionReveal>
      </div>
    </AppShell>
  );
}
