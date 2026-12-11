"use client";

import { useMemo, useState } from "react";
import { ScrollText } from "lucide-react";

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
import { listLandRegistry } from "@/lib/api";

const NAV = [
  { href: "/foncier", label: "Parcelles" },
  { href: "/foncier/carte", label: "Carte SIG" },
  { href: "/foncier/registre", label: "Registre foncier" },
  { href: "/foncier/rattachement", label: "Rattachement programme" },
];

const RECORD_LABEL: Record<string, string> = {
  title: "Titre",
  mutation: "Mutation",
  survey: "Bornage",
  encumbrance: "Charge",
  other: "Autre",
};

export default function LandRegistryPage() {
  const { items, loading, error, unavailable, refresh } =
    useSoftList(listLandRegistry);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (r) =>
        r.reference.toLowerCase().includes(q) ||
        r.holder_name.toLowerCase().includes(q) ||
        r.record_type.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q),
    );
  }, [items, query]);

  return (
    <AppShell title="Registre foncier">
      <SectionReveal>
        <PageHeader
          eyebrow="Foncier"
          title="Registre foncier"
          description="Titres, mutations et charges — /api/v1/immobilier/land-registry."
        />
      </SectionReveal>
      <SpaceNav items={NAV} />

      <SectionReveal delayMs={50}>
        <SectionPanel>
          <FilterBar
            query={query}
            onQueryChange={setQuery}
            placeholder="Référence, titulaire, type…"
          />
          {loading && <LoadingState />}
          {!loading && error && <ErrorState description={error} onRetry={refresh} />}
          {!loading && !error && (unavailable || filtered.length === 0) && (
            <EmptyState
              icon={ScrollText}
              title={
                unavailable ? "API registre indisponible" : "Aucun enregistrement"
              }
              description={
                unavailable
                  ? "L'endpoint /api/v1/immobilier/land-registry n'est pas encore disponible."
                  : "Aucun enregistrement ne correspond à ce filtre."
              }
            />
          )}
          {!loading && !error && !unavailable && filtered.length > 0 && (
            <DataTableShell>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Référence</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Titulaire</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Statut</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">{r.reference}</TableCell>
                      <TableCell>
                        {RECORD_LABEL[r.record_type] || r.record_type}
                      </TableCell>
                      <TableCell>{r.holder_name}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {new Date(r.recorded_on).toLocaleDateString("fr-FR")}
                      </TableCell>
                      <TableCell>
                        <StatusPill status={r.status} />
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
