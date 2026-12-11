"use client";

import { useMemo, useState } from "react";
import { Scale } from "lucide-react";

import {
  ExportCsvButton,
  InsightBlock,
  KpiFocus,
  PipelineStages,
} from "@/components/bi";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useSoftList } from "@/hooks/use-soft-list";
import { formatDays, listAttributions } from "@/lib/api";

import { DirectionNav } from "../_components/direction-nav";
import { useDirectionCockpit } from "../_hooks/use-direction-cockpit";
import { useNowMs } from "../_hooks/use-now-ms";

export default function DirectionAttributionsPage() {
  const cockpit = useDirectionCockpit();
  const attributions = useSoftList(listAttributions);
  const [query, setQuery] = useState("");
  const nowMs = useNowMs();

  const loading = cockpit.loading || attributions.loading;
  const error = cockpit.error || attributions.error;

  const enriched = useMemo(
    () =>
      attributions.items.map((row) => {
        const proposed = new Date(row.proposed_at).getTime();
        const decided = row.decided_at ? new Date(row.decided_at).getTime() : null;
        const end =
          decided && !Number.isNaN(decided)
            ? decided
            : nowMs || proposed;
        const waitDays = Number.isNaN(proposed)
          ? 0
          : Math.floor(Math.max(0, (end - proposed) / 86400000));
        return { ...row, wait_days: waitDays };
      }),
    [attributions.items, nowMs],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return enriched;
    return enriched.filter(
      (row) =>
        row.reference.toLowerCase().includes(q) ||
        row.status.toLowerCase().includes(q) ||
        row.housing_unit_id.toLowerCase().includes(q),
    );
  }, [enriched, query]);

  const attr = cockpit.data?.attributions;

  function retry() {
    cockpit.refresh();
    void attributions.refresh();
  }

  return (
    <AppShell title="Attributions direction">
      <SectionReveal>
        <PageHeader
          eyebrow="Pilotage · Attributions"
          title="Attributions — contrôle humain"
          description="File des propositions d'attribution. Toute décision finale reste humaine (HITL)."
          actions={
            <ExportCsvButton
              filename="habitalink-attributions"
              rows={filtered}
              columns={[
                { key: "reference", header: "Référence", value: (r) => r.reference },
                { key: "status", header: "Statut", value: (r) => r.status },
                {
                  key: "unit",
                  header: "Logement",
                  value: (r) => r.housing_unit_id,
                },
                {
                  key: "citizen",
                  header: "Citoyen",
                  value: (r) => r.citizen_profile_id,
                },
                {
                  key: "proposed",
                  header: "Proposée le",
                  value: (r) => new Date(r.proposed_at).toLocaleString("fr-FR"),
                },
                {
                  key: "decided",
                  header: "Décidée le",
                  value: (r) =>
                    r.decided_at
                      ? new Date(r.decided_at).toLocaleString("fr-FR")
                      : "",
                },
                { key: "wait", header: "Délai (j)", value: (r) => r.wait_days },
              ]}
            />
          }
        />
      </SectionReveal>
      <DirectionNav />

      <SectionReveal delayMs={40}>
        <SectionPanel>
          {loading && <LoadingState rows={4} />}
          {!loading && error && <ErrorState description={error} onRetry={retry} />}
          {!loading && !error && attributions.unavailable && (
            <EmptyState
              icon={Scale}
              title="API attributions indisponible"
              description="L'endpoint immobilier /attributions n'est pas encore déployé."
            />
          )}
          {!loading && !error && !attributions.unavailable && (
            <div className="space-y-8">
              <InsightBlock
                title="Pipeline HITL"
                narrative="Les propositions en attente nécessitent une décision direction / tutelle."
              >
                <PipelineStages
                  className="mb-6"
                  stages={[
                    {
                      key: "proposed",
                      label: "Proposées",
                      count: attr?.proposed ?? 0,
                    },
                    {
                      key: "approved",
                      label: "Approuvées",
                      count: attr?.approved ?? 0,
                    },
                    {
                      key: "rejected",
                      label: "Refusées",
                      count: attr?.rejected ?? 0,
                    },
                  ]}
                />
                <KpiFocus
                  items={[
                    {
                      label: "En attente",
                      value: attr?.pending_decision ?? 0,
                      emphasis:
                        (attr?.pending_decision ?? 0) > 0 ? "warning" : "positive",
                    },
                    {
                      label: "Délai moyen de décision",
                      value: formatDays(attr?.avg_decision_days ?? null),
                    },
                    {
                      label: "Total propositions",
                      value: attr?.total ?? attributions.items.length,
                    },
                  ]}
                />
              </InsightBlock>

              <FilterBar
                query={query}
                onQueryChange={setQuery}
                placeholder="Référence, statut, identifiant logement…"
              />

              {filtered.length === 0 ? (
                <EmptyState
                  title="Aucune attribution"
                  description="Aucune proposition ne correspond à ces filtres."
                />
              ) : (
                <DataTableShell>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Référence</TableHead>
                        <TableHead>Statut</TableHead>
                        <TableHead>Proposée le</TableHead>
                        <TableHead>Décidée le</TableHead>
                        <TableHead className="text-right">Délai</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.map((row) => (
                        <TableRow key={row.id}>
                          <TableCell className="font-medium">{row.reference}</TableCell>
                          <TableCell>
                            <StatusPill status={row.status} />
                          </TableCell>
                          <TableCell>
                            {new Date(row.proposed_at).toLocaleString("fr-FR")}
                          </TableCell>
                          <TableCell>
                            {row.decided_at
                              ? new Date(row.decided_at).toLocaleString("fr-FR")
                              : "—"}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {row.wait_days} j
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </DataTableShell>
              )}
            </div>
          )}
        </SectionPanel>
      </SectionReveal>
    </AppShell>
  );
}
