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
} from "@/components/spaces";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiFetch } from "@/lib/api";
import { loadSession } from "@/lib/auth-store";
import { useSessionToken } from "@/hooks/use-session-token";

type Application = {
  id: string;
  reference: string;
  status: string;
  desired_typology: string | null;
  desired_region: string | null;
  desired_commune: string | null;
  requested_amount_gnf: string | null;
  is_submitted: boolean;
};

export default function CitizenApplicationsPage() {
  const token = useSessionToken();
  const [apps, setApps] = useState<Application[]>([]);
  const [typology, setTypology] = useState("T3");
  const [region, setRegion] = useState("Conakry");
  const [commune, setCommune] = useState("Sonfonia");
  const [amount, setAmount] = useState("250000000");
  const [loading, setLoading] = useState(false);
  const [listLoading, setListLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const refresh = useCallback(async (accessToken: string) => {
    setListLoading(true);
    setError(null);
    try {
      const data = await apiFetch<Application[]>("/api/v1/applications/mine", {
        token: accessToken,
      });
      startTransition(() => {
        setApps(data);
        setListLoading(false);
      });
    } catch (e) {
      startTransition(() => {
        setError(e instanceof Error ? e.message : "Erreur");
        setListLoading(false);
      });
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    void refresh(token);
  }, [token, refresh]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return apps;
    return apps.filter(
      (a) =>
        a.reference.toLowerCase().includes(q) ||
        (a.desired_region || "").toLowerCase().includes(q) ||
        (a.desired_commune || "").toLowerCase().includes(q) ||
        a.status.toLowerCase().includes(q),
    );
  }, [apps, query]);

  async function createApp(e: React.FormEvent) {
    e.preventDefault();
    const session = loadSession();
    if (!session) return;
    setLoading(true);
    try {
      await apiFetch("/api/v1/applications", {
        method: "POST",
        token: session.access_token,
        body: JSON.stringify({
          desired_typology: typology,
          desired_region: region,
          desired_commune: commune,
          requested_amount_gnf: amount,
        }),
      });
      toast.success("Demande créée");
      await refresh(session.access_token);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }

  async function submitApp(id: string) {
    const session = loadSession();
    if (!session) return;
    try {
      await apiFetch(`/api/v1/applications/${id}/submit`, {
        method: "POST",
        token: session.access_token,
      });
      toast.success("Demande soumise");
      await refresh(session.access_token);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    }
  }

  return (
    <AppShell title="Mes demandes de logement">
      <SectionReveal>
        <PageHeader
          eyebrow="Citoyen"
          title="Demandes de logement"
          description="Créez un brouillon, précisez la localisation souhaitée, puis soumettez pour instruction."
        />
      </SectionReveal>

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <SectionReveal delayMs={40}>
          <SectionPanel>
            <h3 className="mb-4 font-heading text-lg font-semibold">Nouvelle demande</h3>
            <form onSubmit={createApp} className="space-y-4">
              <div className="space-y-2">
                <Label>Typologie</Label>
                <Input value={typology} onChange={(e) => setTypology(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Région</Label>
                <Input value={region} onChange={(e) => setRegion(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Commune / site</Label>
                <Input value={commune} onChange={(e) => setCommune(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Montant demandé (GNF)</Label>
                <Input value={amount} onChange={(e) => setAmount(e.target.value)} />
              </div>
              <Button type="submit" disabled={loading}>
                {loading ? "Création…" : "Enregistrer le brouillon"}
              </Button>
            </form>
          </SectionPanel>
        </SectionReveal>

        <SectionReveal delayMs={90}>
          <SectionPanel>
            <h3 className="mb-4 font-heading text-lg font-semibold">Historique</h3>
            <FilterBar
              query={query}
              onQueryChange={setQuery}
              placeholder="Filtrer par référence, lieu, statut…"
            />
            {listLoading && <LoadingState />}
            {!listLoading && error && (
              <ErrorState
                description={error}
                onRetry={() => token && void refresh(token)}
              />
            )}
            {!listLoading && !error && filtered.length === 0 && (
              <EmptyState
                title="Aucune demande"
                description={
                  query
                    ? "Aucun résultat pour ce filtre."
                    : "Vos brouillons et demandes soumises apparaîtront ici."
                }
              />
            )}
            {!listLoading && !error && filtered.length > 0 && (
              <DataTableShell>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Référence</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead>Localisation</TableHead>
                      <TableHead />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((app) => (
                      <TableRow key={app.id}>
                        <TableCell className="font-medium">{app.reference}</TableCell>
                        <TableCell>
                          <StatusPill status={app.status} />
                        </TableCell>
                        <TableCell>
                          {app.desired_region} / {app.desired_commune}
                        </TableCell>
                        <TableCell className="text-right">
                          {!app.is_submitted && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => submitApp(app.id)}
                            >
                              Soumettre
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </DataTableShell>
            )}
          </SectionPanel>
        </SectionReveal>
      </div>
    </AppShell>
  );
}
