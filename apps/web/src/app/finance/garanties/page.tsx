"use client";

import { startTransition, useEffect, useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api";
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

  useEffect(() => {
    if (!token) return;
    void Promise.all([
      apiFetch<Fund[]>("/api/v1/lending/guarantee-funds", { token }),
      apiFetch<Loan[]>("/api/v1/lending/loans/inbox", { token }),
    ])
      .then(([f, l]) => {
        startTransition(() => {
          setFunds(f);
          setLoans(l);
          if (f[0]) setFundId(f[0].id);
          if (l[0]) setLoanId(l[0].id);
        });
      })
      .catch((e) => toast.error(e.message));
  }, [token]);

  async function reserve(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    try {
      const res = await apiFetch<{ available_gnf: string }>("/api/v1/lending/guarantees/reserve", {
        method: "POST",
        token,
        body: JSON.stringify({
          guarantee_fund_id: fundId,
          loan_application_id: loanId,
          amount_gnf: amount,
        }),
      });
      toast.success(`Réservé. Disponible restant: ${res.available_gnf} GNF`);
      const f = await apiFetch<Fund[]>("/api/v1/lending/guarantee-funds", { token });
      startTransition(() => setFunds(f));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    }
  }

  return (
    <AppShell title="Fonds de garantie">
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-3 rounded-2xl border border-border bg-white/80 p-6">
          {funds.map((f) => (
            <div key={f.id} className="rounded-xl border border-border/80 p-4 text-sm">
              <div className="font-medium">
                {f.name} ({f.code})
              </div>
              <div className="text-muted-foreground">
                Plafond {f.ceiling_gnf} · Engagé {f.committed_gnf} · Disponible{" "}
                {f.available_gnf} GNF
              </div>
            </div>
          ))}
        </div>
        <form
          onSubmit={reserve}
          className="space-y-4 rounded-2xl border border-border bg-white/80 p-6"
        >
          <p className="text-sm text-muted-foreground">
            Réservation sous plafond avec verrouillage transactionnel. Dépassement
            refusé (409).
          </p>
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
          <Button type="submit">Réserver la garantie</Button>
        </form>
      </div>
    </AppShell>
  );
}
