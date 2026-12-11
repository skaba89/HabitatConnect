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
import { listParcels, listPrograms } from "@/lib/api";

const NAV = [
  { href: "/foncier", label: "Parcelles" },
  { href: "/foncier/carte", label: "Carte SIG" },
  { href: "/foncier/registre", label: "Registre foncier" },
  { href: "/foncier/rattachement", label: "Rattachement programme" },
];

export default function LandAttachmentPage() {
  const parcels = useSoftList(listParcels);
  const programs = useSoftList(listPrograms);
  const [query, setQuery] = useState("");

  const programMap = useMemo(() => {
    const map = new Map<string, { code: string; name: string }>();
    for (const p of programs.items) {
      map.set(p.id, { code: p.code, name: p.name });
    }
    return map;
  }, [programs.items]);

  const linked = useMemo(() => {
    const q = query.trim().toLowerCase();
    return parcels.items.filter((p) => {
      const prog = programMap.get(p.housing_program_id);
      if (!prog && !p.housing_program_id) return false;
      if (!q) return true;
      return (
        p.cadastral_ref.toLowerCase().includes(q) ||
        (prog?.name || "").toLowerCase().includes(q) ||
        (prog?.code || "").toLowerCase().includes(q)
      );
    });
  }, [parcels.items, query, programMap]);

  return (
    <AppShell title="Rattachement programme">
      <SectionReveal>
        <PageHeader
          eyebrow="Foncier"
          title="Rattachement aux programmes"
          description="Chaque parcelle est liée à un programme immobilier (housing_program_id)."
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
            {parcels.loading && <LoadingState />}
            {!parcels.loading && parcels.error && (
              <ErrorState description={parcels.error} onRetry={parcels.refresh} />
            )}
            {!parcels.loading &&
              !parcels.error &&
              (parcels.unavailable || linked.length === 0) && (
                <EmptyState
                  icon={Link2}
                  title={
                    parcels.unavailable
                      ? "API parcelles indisponible"
                      : "Aucun rattachement"
                  }
                  description={
                    parcels.unavailable
                      ? "Impossible de lister les rattachements tant que /api/v1/immobilier/parcels n'est pas déployé."
                      : "Aucune parcelle rattachée pour ce filtre."
                  }
                />
              )}
            {!parcels.loading &&
              !parcels.error &&
              !parcels.unavailable &&
              linked.length > 0 && (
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
                      {linked.map((p) => {
                        const prog = programMap.get(p.housing_program_id);
                        return (
                          <TableRow key={p.id}>
                            <TableCell className="font-medium">
                              {p.cadastral_ref}
                            </TableCell>
                            <TableCell>
                              <div>{prog?.name || "—"}</div>
                              {prog?.code ? (
                                <div className="text-xs text-muted-foreground">
                                  {prog.code}
                                </div>
                              ) : null}
                            </TableCell>
                            <TableCell>
                              <StatusPill status={p.status} />
                            </TableCell>
                          </TableRow>
                        );
                      })}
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
                  detail: "Sécurisation / titre / litige",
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
