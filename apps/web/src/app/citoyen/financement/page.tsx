"use client";

import { startTransition, useEffect, useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api";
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

  async function refresh(accessToken: string) {
    const [a, l, b] = await Promise.all([
      apiFetch<HousingApp[]>("/api/v1/applications/mine", { token: accessToken }),
      apiFetch<Loan[]>("/api/v1/lending/loans/mine", { token: accessToken }),
      apiFetch<Bank[]>("/api/v1/lending/banks", { token: accessToken }),
    ]);
    startTransition(() => {
      setApps(a);
      setLoans(l);
      setBanks(b);
      if (!housingId && a[0]) setHousingId(a[0].id);
      if (!bankId && b[0]) setBankId(b[0].id);
    });
  }

  useEffect(() => {
    if (!token) return;
    void (async () => {
      try {
        await refresh(token);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Erreur");
      }
    })();
    // Intentional: load once per token change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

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
      <div className="grid gap-8 lg:grid-cols-2">
        <form
          onSubmit={submitLoan}
          className="space-y-4 rounded-2xl border border-border bg-white/80 p-6"
        >
          <p className="text-sm text-muted-foreground">
            SaaS DSIG — parcours de financement institutionnel. Les barèmes
            restent des hypothèses jusqu&apos;à validation métier.
          </p>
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
          <Button type="submit" disabled={!housingId}>
            Soumettre la demande de prêt
          </Button>
        </form>
        <div className="space-y-3 rounded-2xl border border-border bg-white/80 p-6">
          <h2 className="font-heading text-lg font-semibold">Mes dossiers prêt</h2>
          {loans.map((l) => (
            <div key={l.id} className="rounded-xl border border-border/80 p-4 text-sm">
              <div className="font-medium">{l.reference}</div>
              <div className="text-muted-foreground">
                {l.status} · {l.requested_principal_gnf} GNF · {l.requested_term_months} mois
              </div>
            </div>
          ))}
          {loans.length === 0 && (
            <p className="text-sm text-muted-foreground">Aucun financement.</p>
          )}
        </div>
      </div>
    </AppShell>
  );
}
