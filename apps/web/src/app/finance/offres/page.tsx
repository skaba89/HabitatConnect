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

type Offer = {
  id: string;
  reference: string;
  version: number;
  status: string;
  loan_application_id: string;
  principal_gnf: string;
  annual_rate_percent: string;
  term_months: number;
  monthly_payment_gnf: string;
  total_cost_gnf: string;
  valid_until: string | null;
};

type Loan = { id: string; reference: string };

export default function OffersPage() {
  const token = useSessionToken();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loanId, setLoanId] = useState("");
  const [principal, setPrincipal] = useState("135000000");
  const [rate, setRate] = useState("6.5");
  const [term, setTerm] = useState("240");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async (accessToken: string) => {
    setLoading(true);
    setError(null);
    try {
      const [o, l] = await Promise.all([
        apiFetch<Offer[]>("/api/v1/commission/offers", { token: accessToken }),
        apiFetch<Loan[]>("/api/v1/lending/loans/inbox", { token: accessToken }),
      ]);
      startTransition(() => {
        setOffers(o);
        setLoans(l);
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

  async function createOffer(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !loanId) return;
    try {
      await apiFetch("/api/v1/commission/offers", {
        method: "POST",
        token,
        body: JSON.stringify({
          loan_application_id: loanId,
          principal_gnf: Number(principal).toFixed(2),
          annual_rate_percent: Number(rate).toFixed(4),
          term_months: Number(term),
          conditions_text:
            "Paramètres configurables — validation institutionnelle AGUIFIL requise avant production",
        }),
      });
      toast.success("Offre proposée");
      await refresh(token);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Création refusée");
    }
  }

  return (
    <AppShell title="Offres de financement">
      <SectionReveal>
        <PageHeader
          eyebrow="V76 · Finance"
          title="Offres de financement"
          description="Propositions versionnées, échéanciers Decimal et acceptation ou refus tracés."
        />
      </SectionReveal>

      <SectionPanel className="mt-8">
        <form onSubmit={createOffer} className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-2">
            <Label htmlFor="loan">Demande</Label>
            <select
              id="loan"
              className="h-11 w-full rounded-xl border border-border bg-background px-3"
              value={loanId}
              onChange={(e) => setLoanId(e.target.value)}
              required
            >
              {loans.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.reference}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="principal">Principal (GNF)</Label>
            <Input
              id="principal"
              value={principal}
              onChange={(e) => setPrincipal(e.target.value)}
              className="h-11 rounded-xl"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rate">Taux annuel %</Label>
            <Input
              id="rate"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              className="h-11 rounded-xl"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="term">Durée (mois)</Label>
            <Input
              id="term"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              className="h-11 rounded-xl"
              required
            />
          </div>
          <div className="md:col-span-2 lg:col-span-4">
            <Button type="submit" className="h-11">
              Émettre l’offre
            </Button>
          </div>
        </form>
      </SectionPanel>

      {loading ? <LoadingState className="mt-8" label="Chargement des offres…" /> : null}
      {error ? (
        <ErrorState className="mt-8" title="Erreur" description={error} />
      ) : null}
      {!loading && !error && offers.length === 0 ? (
        <EmptyState
          className="mt-8"
          title="Aucune offre"
          description="Émettez une proposition après décision de commission."
        />
      ) : null}

      {offers.length > 0 ? (
        <SectionPanel className="mt-8">
          <ul className="space-y-4 text-sm">
            {offers.map((o) => (
              <li key={o.id} className="border-t border-border pt-3 first:border-0 first:pt-0">
                <p className="font-heading font-bold text-brand-deep">
                  {o.reference} · v{o.version} · {o.status}
                </p>
                <p className="mt-1 text-muted-foreground">
                  Principal {formatGnf(o.principal_gnf)} · Mensualité{" "}
                  {formatGnf(o.monthly_payment_gnf)} · Coût total {formatGnf(o.total_cost_gnf)} ·{" "}
                  {o.term_months} mois · {o.annual_rate_percent}%
                </p>
              </li>
            ))}
          </ul>
        </SectionPanel>
      ) : null}
    </AppShell>
  );
}
