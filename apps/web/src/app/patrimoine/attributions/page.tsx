"use client";

import { useMemo, useState } from "react";
import { UserCheck } from "lucide-react";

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
  SpaceNav,
  StatusPill,
  WorkflowTimeline,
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
import { listAttributions } from "@/lib/api";

const NAV = [
  { href: "/patrimoine", label: "Synthèse" },
  { href: "/patrimoine/logements", label: "Stock logements" },
  { href: "/patrimoine/attributions", label: "Attributions" },
];

export default function HeritageAttributionsPage() {
  const { items, loading, error, unavailable, refresh } =
    useSoftList(listAttributions);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (a) =>
        (a.unit_code || "").toLowerCase().includes(q) ||
        (a.citizen_name || "").toLowerCase().includes(q) ||
        (a.program_name || "").toLowerCase().includes(q) ||
        a.status.toLowerCase().includes(q),
    );
  }, [items, query]);

  return (
    <AppShell title="Attributions">
      <SectionReveal>
        <PageHeader
          eyebrow="Patrimoine"
          title="Logements attribués"
          description="Suivi des attributions — aucune automatisation d'attribution sans validation humaine."
        />
      </SectionReveal>
      <SpaceNav items={NAV} />

      <div className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        <SectionReveal delayMs={40}>
          <SectionPanel>
            <FilterBar
              query={query}
              onQueryChange={setQuery}
              placeholder="Logement, bénéficiaire, programme…"
            />
            {loading && <LoadingState />}
            {!loading && error && (
              <ErrorState description={error} onRetry={refresh} />
            )}
            {!loading && !error && (unavailable || filtered.length === 0) && (
              <EmptyState
                icon={UserCheck}
                title={
                  unavailable ? "API attributions indisponible" : "Aucune attribution"
                }
                description={
                  unavailable
                    ? "L'endpoint /api/v1/attributions n'est pas encore disponible."
                    : "Aucune attribution ne correspond à ce filtre."
                }
              />
            )}
            {!loading && !error && !unavailable && filtered.length > 0 && (
              <DataTableShell>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Logement</TableHead>
                      <TableHead>Bénéficiaire</TableHead>
                      <TableHead>Programme</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Statut</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((a) => (
                      <TableRow key={a.id}>
                        <TableCell className="font-medium">
                          {a.unit_code || a.unit_id}
                          {a.typology ? (
                            <div className="text-xs text-muted-foreground">
                              {a.typology}
                            </div>
                          ) : null}
                        </TableCell>
                        <TableCell>{a.citizen_name || "—"}</TableCell>
                        <TableCell>{a.program_name || "—"}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {a.attributed_at
                            ? new Date(a.attributed_at).toLocaleDateString("fr-FR")
                            : "—"}
                        </TableCell>
                        <TableCell>
                          <StatusPill status={a.status} />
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
              Circuit d&apos;attribution
            </h3>
            <WorkflowTimeline
              steps={[
                {
                  id: "1",
                  label: "Éligibilité confirmée",
                  detail: "Décision humaine d'instruction",
                  state: "done",
                },
                {
                  id: "2",
                  label: "Proposition de lot",
                  detail: "Appariement patrimoine",
                  state: "current",
                },
                {
                  id: "3",
                  label: "Attribution validée",
                  detail: "Signature et occupation",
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
