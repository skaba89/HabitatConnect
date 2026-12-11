"use client";

import { useMemo, useState } from "react";
import { Building } from "lucide-react";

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
  { href: "/patrimoine", label: "Synthèse" },
  { href: "/patrimoine/logements", label: "Stock logements" },
  { href: "/patrimoine/attributions", label: "Attributions" },
];

export default function HeritageUnitsPage() {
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
    <AppShell title="Stock logements">
      <SectionReveal>
        <PageHeader
          eyebrow="Patrimoine"
          title="Stock de logements"
          description="Inventaire des unités — vacantes, réservées, attribuées ou occupées."
        />
      </SectionReveal>
      <SpaceNav items={NAV} />

      <SectionReveal delayMs={50}>
        <SectionPanel>
          <FilterBar
            query={query}
            onQueryChange={setQuery}
            placeholder="Code, programme, typologie…"
            filters={
              <select
                className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filtrer par statut"
              >
                <option value="all">Tous les statuts</option>
                <option value="vacant">Vacant</option>
                <option value="available">Disponible</option>
                <option value="reserved">Réservé</option>
                <option value="attributed">Attribué</option>
                <option value="occupied">Occupé</option>
              </select>
            }
          />
          {loading && <LoadingState />}
          {!loading && error && <ErrorState description={error} onRetry={refresh} />}
          {!loading && !error && (unavailable || filtered.length === 0) && (
            <EmptyState
              icon={Building}
              title={unavailable ? "API logements indisponible" : "Aucun logement"}
              description={
                unavailable
                  ? "L'endpoint /api/v1/units n'est pas encore disponible."
                  : "Aucun logement ne correspond à ce filtre."
              }
            />
          )}
          {!loading && !error && !unavailable && filtered.length > 0 && (
            <DataTableShell>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Programme</TableHead>
                    <TableHead>Typologie</TableHead>
                    <TableHead>Parcelle</TableHead>
                    <TableHead>Statut</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell className="font-medium">{u.code}</TableCell>
                      <TableCell>{u.program_name || "—"}</TableCell>
                      <TableCell>{u.typology || "—"}</TableCell>
                      <TableCell>{u.parcel_ref || "—"}</TableCell>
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
