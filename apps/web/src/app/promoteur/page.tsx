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
        p.commune.toLowerCase().includes(q) ||
        p.status.toLowerCase().includes(q) ||
        (p.promoter_name || "").toLowerCase().includes(q),
    );
  }, [items, query]);

  return (
    <AppShell title="Espace promoteur">
      <SectionReveal>
        <PageHeader
          eyebrow="Immobilier · DSIG"
          title="Programmes immobiliers"
          description="Pilotage des programmes et lots. Soft-fetch sur /api/v1/immobilier/programs — empty state si l'API n'est pas encore fusionnée."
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
            placeholder="Code, nom, commune, promoteur…"
          />
          {loading && <LoadingState />}
          {!loading && error && <ErrorState description={error} onRetry={refresh} />}
          {!loading && !error && (unavailable || filtered.length === 0) && (
            <EmptyState
              icon={Building2}
              title={unavailable ? "API programmes indisponible" : "Aucun programme"}
              description={
                unavailable
                  ? "L'endpoint /api/v1/immobilier/programs n'est pas encore disponible."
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
            <TableHead>Lots prévus</TableHead>
            <TableHead>Promoteur</TableHead>
            <TableHead>Statut</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {programs.map((p) => (
            <TableRow key={p.id}>
              <TableCell>
                <div className="font-medium">{p.name}</div>
                <div className="text-xs text-muted-foreground">{p.code}</div>
              </TableCell>
              <TableCell>
                {p.region} / {p.commune}
              </TableCell>
              <TableCell className="tabular-nums">{p.planned_units}</TableCell>
              <TableCell>{p.promoter_name || "—"}</TableCell>
              <TableCell>
                <StatusPill status={p.status} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </DataTableShell>
  );
}
