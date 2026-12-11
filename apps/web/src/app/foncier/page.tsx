"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { MapPinned } from "lucide-react";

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
import { listParcels } from "@/lib/api";

const NAV = [
  { href: "/foncier", label: "Parcelles" },
  { href: "/foncier/rattachement", label: "Rattachement programme" },
];

export default function LandHomePage() {
  const { items, loading, error, unavailable, refresh } = useSoftList(listParcels);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((p) => {
      const matchesQuery =
        !q ||
        p.cadastral_ref.toLowerCase().includes(q) ||
        (p.commune || "").toLowerCase().includes(q) ||
        (p.program_name || "").toLowerCase().includes(q);
      const matchesStatus = statusFilter === "all" || p.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [items, query, statusFilter]);

  return (
    <AppShell title="Espace foncier">
      <SectionReveal>
        <PageHeader
          eyebrow="Foncier · DSIG"
          title="Parcelles et statut foncier"
          description="Inventaire cadastral synthétique, sécurisation et rattachement aux programmes immobiliers."
          actions={
            <Button variant="outline" render={<Link href="/foncier/rattachement" />}>
              Rattachements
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
            placeholder="Réf. cadastrale, commune, programme…"
            filters={
              <select
                className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filtrer par statut foncier"
              >
                <option value="all">Tous les statuts</option>
                <option value="secured">Sécurisé</option>
                <option value="pending">En instruction</option>
                <option value="litigious">Litigieux</option>
                <option value="available">Disponible</option>
              </select>
            }
          />
          {loading && <LoadingState />}
          {!loading && error && <ErrorState description={error} onRetry={refresh} />}
          {!loading && !error && (unavailable || filtered.length === 0) && (
            <EmptyState
              icon={MapPinned}
              title={unavailable ? "API parcelles indisponible" : "Aucune parcelle"}
              description={
                unavailable
                  ? "L'endpoint /api/v1/parcels n'est pas encore disponible. Interface prête pour l'intégration."
                  : "Aucune parcelle ne correspond à ce filtre."
              }
            />
          )}
          {!loading && !error && !unavailable && filtered.length > 0 && (
            <DataTableShell>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Réf. cadastrale</TableHead>
                    <TableHead>Localisation</TableHead>
                    <TableHead>Surface</TableHead>
                    <TableHead>Programme</TableHead>
                    <TableHead>Statut</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">{p.cadastral_ref}</TableCell>
                      <TableCell>
                        {[p.region, p.commune].filter(Boolean).join(" / ") || "—"}
                      </TableCell>
                      <TableCell>
                        {p.area_m2 != null ? `${p.area_m2.toLocaleString("fr-FR")} m²` : "—"}
                      </TableCell>
                      <TableCell>
                        {p.program_code || p.program_name || (
                          <span className="text-muted-foreground">Non rattaché</span>
                        )}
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
    </AppShell>
  );
}
