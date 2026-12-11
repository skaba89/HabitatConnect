"use client";

import { useMemo, useState } from "react";
import { Link2 } from "lucide-react";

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
import { listParcels } from "@/lib/api";

const NAV = [
  { href: "/foncier", label: "Parcelles" },
  { href: "/foncier/rattachement", label: "Rattachement programme" },
];

export default function LandAttachmentPage() {
  const { items, loading, error, unavailable, refresh } = useSoftList(listParcels);
  const [query, setQuery] = useState("");

  const linked = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((p) => {
      const hasLink = Boolean(p.program_id || p.program_code || p.program_name);
      if (!hasLink) return false;
      if (!q) return true;
      return (
        p.cadastral_ref.toLowerCase().includes(q) ||
        (p.program_name || "").toLowerCase().includes(q) ||
        (p.program_code || "").toLowerCase().includes(q)
      );
    });
  }, [items, query]);

  const unlinkedCount = items.filter(
    (p) => !(p.program_id || p.program_code || p.program_name),
  ).length;

  return (
    <AppShell title="Rattachement programme">
      <SectionReveal>
        <PageHeader
          eyebrow="Foncier"
          title="Rattachement aux programmes"
          description="Vue des parcelles déjà liées à un programme immobilier. Le rattachement écrit sera branché lorsque l'API foncière sera disponible."
        />
      </SectionReveal>
      <SpaceNav items={NAV} />

      <div className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
        <SectionReveal delayMs={40}>
          <SectionPanel>
            <FilterBar
              query={query}
              onQueryChange={setQuery}
              placeholder="Parcelle ou programme…"
            />
            {loading && <LoadingState />}
            {!loading && error && (
              <ErrorState description={error} onRetry={refresh} />
            )}
            {!loading && !error && (unavailable || linked.length === 0) && (
              <EmptyState
                icon={Link2}
                title={
                  unavailable
                    ? "API parcelles indisponible"
                    : "Aucun rattachement"
                }
                description={
                  unavailable
                    ? "Impossible de lister les rattachements tant que /api/v1/parcels n'est pas déployé."
                    : unlinkedCount > 0
                      ? `${unlinkedCount} parcelle(s) sans programme — aucun lien actif pour ce filtre.`
                      : "Aucun rattachement parcelle ↔ programme pour le moment."
                }
              />
            )}
            {!loading && !error && !unavailable && linked.length > 0 && (
              <DataTableShell>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Parcelle</TableHead>
                      <TableHead>Programme</TableHead>
                      <TableHead>Statut foncier</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {linked.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="font-medium">{p.cadastral_ref}</TableCell>
                        <TableCell>
                          <div>{p.program_name || "—"}</div>
                          {p.program_code ? (
                            <div className="text-xs text-muted-foreground">
                              {p.program_code}
                            </div>
                          ) : null}
                        </TableCell>
                        <TableCell>
                          <StatusPill status={p.status} />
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
              Circuit de sécurisation
            </h3>
            <WorkflowTimeline
              steps={[
                {
                  id: "1",
                  label: "Identification cadastrale",
                  detail: "Référencement parcelle",
                  state: "done",
                },
                {
                  id: "2",
                  label: "Instruction foncière",
                  detail: "Statut et litiges",
                  state: "current",
                },
                {
                  id: "3",
                  label: "Rattachement programme",
                  detail: "Lien opérationnel promoteur",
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
