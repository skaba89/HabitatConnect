"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Building2 } from "lucide-react";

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
import { useSoftList } from "@/hooks/use-soft-list";
import { listPrograms, type HousingProgram } from "@/lib/api";

const NAV = [
  { href: "/promoteur", label: "Programmes" },
  { href: "/promoteur/lots", label: "Avancement lots" },
  { href: "/promoteur/documents", label: "Documents chantier" },
];

export default function PromoterHomePage() {
  const { items, loading, error, unavailable, refresh } = useSoftList(listPrograms);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        (p.commune || "").toLowerCase().includes(q) ||
        p.status.toLowerCase().includes(q),
    );
  }, [items, query]);

  return (
    <AppShell title="Espace promoteur">
      <SectionReveal>
        <PageHeader
          eyebrow="Immobilier · DSIG"
          title="Programmes immobiliers"
          description="Pilotage des programmes, avancement des lots et documents de chantier. API mock-friendly — états vides si le backend immobilier n'est pas encore déployé."
          actions={
            <Button variant="outline" render={<Link href="/promoteur/lots" />}>
              Voir les lots
            </Button>
          }
        />
      </SectionReveal>
      <SpaceNav items={NAV} />

      <SectionReveal delayMs={50}>
        <SectionPanel>
          <FilterBar
            query={query}
            onQueryChange={setQuery}
            placeholder="Code, nom, commune, statut…"
          />
          {loading && <LoadingState />}
          {!loading && error && <ErrorState description={error} onRetry={refresh} />}
          {!loading && !error && (unavailable || filtered.length === 0) && (
            <EmptyState
              icon={Building2}
              title={
                unavailable
                  ? "API programmes indisponible"
                  : "Aucun programme"
              }
              description={
                unavailable
                  ? "L'endpoint /api/v1/programs n'est pas encore disponible. L'interface reste prête pour l'intégration FastAPI."
                  : "Aucun programme ne correspond à ce filtre."
              }
            />
          )}
          {!loading && !error && !unavailable && filtered.length > 0 && (
            <ProgramsTable programs={filtered} />
          )}
        </SectionPanel>
      </SectionReveal>
    </AppShell>
  );
}

function ProgramsTable({ programs }: { programs: HousingProgram[] }) {
  return (
    <DataTableShell>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Programme</TableHead>
            <TableHead>Localisation</TableHead>
            <TableHead>Lots</TableHead>
            <TableHead>Avancement</TableHead>
            <TableHead>Statut</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {programs.map((p) => {
            const progress =
              p.progress_percent ??
              (p.lots_total
                ? Math.round(((p.lots_completed || 0) / p.lots_total) * 100)
                : 0);
            return (
              <TableRow key={p.id}>
                <TableCell>
                  <div className="font-medium">{p.name}</div>
                  <div className="text-xs text-muted-foreground">{p.code}</div>
                </TableCell>
                <TableCell>
                  {[p.region, p.commune].filter(Boolean).join(" / ") || "—"}
                </TableCell>
                <TableCell>
                  {p.lots_completed ?? 0}/{p.lots_total ?? "—"}
                </TableCell>
                <TableCell>
                  <div className="flex min-w-[7rem] items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-brand"
                        style={{ width: `${Math.min(100, progress)}%` }}
                      />
                    </div>
                    <span className="text-xs text-muted-foreground">{progress}%</span>
                  </div>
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
  );
}
