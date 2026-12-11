"use client";

import { startTransition, useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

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
  requested_term_months: number;
};

export default function BankPortalPage() {
  const token = useSessionToken();
  const [cases, setCases] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const refresh = useCallback(async (accessToken: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<Loan[]>("/api/v1/lending/bank/cases", {
        token: accessToken,
      });
      startTransition(() => {
        setCases(data);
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
    if (!q) return cases;
    return cases.filter(
      (c) =>
        c.reference.toLowerCase().includes(q) || c.status.toLowerCase().includes(q),
    );
  }, [cases, query]);

  async function decide(id: string, decision: "approved" | "rejected") {
    if (!token) return;
    try {
      await apiFetch(`/api/v1/lending/bank/cases/${id}/decision`, {
        method: "POST",
        token,
        body: JSON.stringify({
          decision,
          notes: decision === "approved" ? "Accord de principe démo" : "Refus démo",
        }),
      });
      toast.success("Décision bancaire enregistrée");
      await refresh(token);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    }
  }

  return (
    <AppShell title="Portail banque partenaire">
      <SectionReveal>
        <PageHeader
          eyebrow="Partenaire financier"
          title="Dossiers transmis"
          description="Espace sécurisé partenaires — données synthétiques. Les connecteurs bancaires réels restent des adaptateurs jusqu'aux conventions signées."
        />
      </SectionReveal>

      <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
        <SectionReveal delayMs={40}>
          <SectionPanel>
            <FilterBar
              query={query}
              onQueryChange={setQuery}
              placeholder="Référence ou statut…"
            />
            {loading && <LoadingState />}
            {!loading && error && (
              <ErrorState
                description={error}
                onRetry={() => token && void refresh(token)}
              />
            )}
            {!loading && !error && filtered.length === 0 && (
              <EmptyState
                title="Aucun dossier transmis"
                description="Les dossiers envoyés par l'espace finance apparaîtront ici pour décision."
              />
            )}
            {!loading && !error && filtered.length > 0 && (
              <DataTableShell>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Référence</TableHead>
                      <TableHead>Montant</TableHead>
                      <TableHead>Durée</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead>Décision</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell className="font-medium">{c.reference}</TableCell>
                        <TableCell>{formatGnf(c.requested_principal_gnf)}</TableCell>
                        <TableCell>{c.requested_term_months} mois</TableCell>
                        <TableCell>
                          <StatusPill status={c.status} />
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => decide(c.id, "approved")}
                            >
                              Approuver
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => decide(c.id, "rejected")}
                            >
                              Refuser
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </DataTableShell>
            )}
          </SectionPanel>
        </SectionReveal>

        <SectionReveal delayMs={100}>
          <SectionPanel>
            <h3 className="mb-4 font-heading text-base font-semibold">
              Circuit partenaire
            </h3>
            <WorkflowTimeline
              steps={[
                {
                  id: "1",
                  label: "Réception sécurisée",
                  detail: "Dossier chiffré transmis par HabitaLink",
                  state: "done",
                },
                {
                  id: "2",
                  label: "Analyse crédit",
                  detail: "Processus interne banque (hors plateforme)",
                  state: "current",
                },
                {
                  id: "3",
                  label: "Accord de principe",
                  detail: "Décision enregistrée dans HabitaLink",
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
