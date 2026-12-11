"use client";

import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api";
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

function formatGnf(value: string) {
  const n = Number(value);
  if (Number.isNaN(n)) return value;
  return new Intl.NumberFormat("fr-GN", {
    style: "currency",
    currency: "GNF",
    maximumFractionDigits: 0,
  }).format(n);
}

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
      <div className="grid gap-8 lg:grid-cols-2">
        <form
          onSubmit={onSubmit}
          className="space-y-4 rounded-2xl border border-border bg-white/80 p-6"
        >
          <p className="text-sm text-muted-foreground">
            Calcul d&apos;annuité constante en Decimal (jamais en float). Les
            paramètres tarifaires réels restent à valider institutionnellement.
          </p>
          <div className="space-y-2">
            <Label>Prix du logement (GNF)</Label>
            <Input value={principal} onChange={(e) => setPrincipal(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Apport (GNF)</Label>
            <Input value={down} onChange={(e) => setDown(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Taux annuel (%)</Label>
            <Input value={rate} onChange={(e) => setRate(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Durée (mois)</Label>
            <Input value={months} onChange={(e) => setMonths(e.target.value)} />
          </div>
          <Button type="submit" disabled={loading}>
            {loading ? "Calcul…" : "Calculer"}
          </Button>
        </form>

        <div className="rounded-2xl border border-border bg-white/80 p-6">
          <h2 className="font-heading text-lg font-semibold">Résultat</h2>
          {!result && (
            <p className="mt-4 text-sm text-muted-foreground">
              Aucune simulation pour l&apos;instant.
            </p>
          )}
          {result && (
            <dl className="mt-6 space-y-4 text-sm">
              <div className="flex justify-between border-b border-border pb-2">
                <dt>Montant financé</dt>
                <dd className="font-medium">{formatGnf(result.financed_amount_gnf)}</dd>
              </div>
              <div className="flex justify-between border-b border-border pb-2">
                <dt>Mensualité</dt>
                <dd className="font-semibold text-brand">
                  {formatGnf(result.monthly_payment_gnf)}
                </dd>
              </div>
              <div className="flex justify-between border-b border-border pb-2">
                <dt>Intérêts totaux</dt>
                <dd className="font-medium">{formatGnf(result.total_interest_gnf)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Remboursement total</dt>
                <dd className="font-medium">{formatGnf(result.total_repayment_gnf)}</dd>
              </div>
            </dl>
          )}
        </div>
      </div>
    </AppShell>
  );
}
