"use client";

import { useMemo, useState } from "react";
import { Layers } from "lucide-react";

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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useSoftList } from "@/hooks/use-soft-list";
import { listUnits } from "@/lib/api";

const NAV = [
  { href: "/promoteur", label: "Programmes" },
  { href: "/promoteur/lots", label: "Avancement lots" },
  { href: "/promoteur/documents", label: "Documents chantier" },
];

export default function PromoterLotsPage() {
  const { items, loading, error, unavailable, refresh } = useSoftList(listUnits);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((u) => {
      const matchesQuery =
        !q ||
        u.code.toLowerCase().includes(q) ||
        (u.program_name || "").toLowerCase().includes(q) ||
        (u.typology || "").toLowerCase().includes(q);
      const matchesStatus = statusFilter === "all" || u.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [items, query, statusFilter]);

  return (
    <AppShell title="Avancement des lots">
      <SectionReveal>
        <PageHeader
          eyebrow="Promoteur"
          title="Avancement des lots"
          description="Suivi unitaire des logements / lots rattachés aux programmes."
        />
      </SectionReveal>
      <SpaceNav items={NAV} />

      <SectionReveal delayMs={50}>
        <SectionPanel>
          <FilterBar
            query={query}
            onQueryChange={setQuery}
            placeholder="Code lot, programme, typologie…"
            filters={
              <select
                className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filtrer par statut"
              >
                <option value="all">Tous les statuts</option>
                <option value="planning">Planification</option>
                <option value="construction">Chantier</option>
                <option value="available">Disponible</option>
                <option value="reserved">Réservé</option>
                <option value="attributed">Attribué</option>
              </select>
            }
          />
          {loading && <LoadingState />}
          {!loading && error && <ErrorState description={error} onRetry={refresh} />}
          {!loading && !error && (unavailable || filtered.length === 0) && (
            <EmptyState
              icon={Layers}
              title={unavailable ? "API lots indisponible" : "Aucun lot"}
              description={
                unavailable
                  ? "L'endpoint /api/v1/units n'est pas encore fusionné. Affichage vide volontaire."
                  : "Aucun lot ne correspond à ce filtre."
              }
            />
          )}
          {!loading && !error && !unavailable && filtered.length > 0 && (
            <DataTableShell>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Lot</TableHead>
                    <TableHead>Programme</TableHead>
                    <TableHead>Typologie</TableHead>
                    <TableHead>Étage</TableHead>
                    <TableHead>Statut</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell className="font-medium">{u.code}</TableCell>
                      <TableCell>{u.program_name || "—"}</TableCell>
                      <TableCell>{u.typology || "—"}</TableCell>
                      <TableCell>{u.floor ?? "—"}</TableCell>
                      <TableCell>
                        <StatusPill status={u.status} />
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
