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
import { apiFetch } from "@/lib/api";
import { useSessionToken } from "@/hooks/use-session-token";

type Application = {
  id: string;
  reference: string;
  status: string;
  desired_region: string | null;
  desired_commune: string | null;
  eligibility_status: string;
};

export default function InstructorInboxPage() {
  const token = useSessionToken();
  const [apps, setApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const refresh = useCallback(async (accessToken: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<Application[]>("/api/v1/applications/inbox", {
        token: accessToken,
      });
      startTransition(() => {
        setApps(data);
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
    return apps.filter((app) => {
      const matchesQuery =
        !q ||
        app.reference.toLowerCase().includes(q) ||
        (app.desired_region || "").toLowerCase().includes(q) ||
        (app.desired_commune || "").toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "all" || app.eligibility_status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [apps, query, statusFilter]);

  async function setEligibility(id: string, status: string) {
    if (!token) return;
    try {
      await apiFetch(`/api/v1/applications/${id}`, {
        method: "PATCH",
        token,
        body: JSON.stringify({
          status: "under_review",
          eligibility_status: status,
          eligibility_notes:
            status === "eligible"
              ? "Éligibilité préliminaire — validation humaine requise"
              : "Dossier incomplet ou non conforme — hypothèse métier",
        }),
      });
      toast.success("Décision enregistrée");
      await refresh(token);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    }
  }

  return (
    <AppShell title="File d'instruction">
      <SectionReveal>
        <PageHeader
          eyebrow="Instruction"
          title="File d'instruction"
          description="Aucune décision d'attribution automatique. Les statuts d'éligibilité sont des propositions soumises à validation humaine."
        />
      </SectionReveal>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_0.6fr]">
        <SectionReveal delayMs={40}>
          <SectionPanel>
            <FilterBar
              query={query}
              onQueryChange={setQuery}
              placeholder="Référence, région, commune…"
              filters={
                <select
                  className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filtrer par éligibilité"
                >
                  <option value="all">Toutes éligibilités</option>
                  <option value="pending">En attente</option>
                  <option value="eligible">Éligible</option>
                  <option value="ineligible">Non éligible</option>
                </select>
              }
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
                title="File vide"
                description="Aucune demande soumise ne correspond à ces filtres."
              />
            )}
            {!loading && !error && filtered.length > 0 && (
              <DataTableShell>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Référence</TableHead>
                      <TableHead>Localisation</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead>Éligibilité</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((app) => (
                      <TableRow key={app.id}>
                        <TableCell className="font-medium">{app.reference}</TableCell>
                        <TableCell>
                          {app.desired_region} / {app.desired_commune}
                        </TableCell>
                        <TableCell>
                          <StatusPill status={app.status} />
                        </TableCell>
                        <TableCell>
                          <StatusPill status={app.eligibility_status} />
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setEligibility(app.id, "eligible")}
                            >
                              Éligible
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setEligibility(app.id, "ineligible")}
                            >
                              Non éligible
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
              Workflow d&apos;instruction
            </h3>
            <WorkflowTimeline
              steps={[
                {
                  id: "1",
                  label: "Réception dossier",
                  detail: "Demande soumise par le citoyen",
                  state: "done",
                },
                {
                  id: "2",
                  label: "Contrôle documentaire",
                  detail: "Revue GED / KYC",
                  state: "current",
                },
                {
                  id: "3",
                  label: "Proposition d'éligibilité",
                  detail: "Moteur + décision humaine",
                  state: "todo",
                },
                {
                  id: "4",
                  label: "Transmission finance",
                  detail: "Si parcours prêt ouvert",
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
