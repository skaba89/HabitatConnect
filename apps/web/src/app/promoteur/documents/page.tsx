"use client";

import { useMemo, useState } from "react";
import { FolderOpen } from "lucide-react";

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
import { listProgramDocuments } from "@/lib/api";

const NAV = [
  { href: "/promoteur", label: "Programmes" },
  { href: "/promoteur/lots", label: "Avancement lots" },
  { href: "/promoteur/documents", label: "Documents chantier" },
];

export default function PromoterDocumentsPage() {
  const { items, loading, error, unavailable, refresh } =
    useSoftList(listProgramDocuments);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.doc_type.toLowerCase().includes(q) ||
        (d.program_name || "").toLowerCase().includes(q),
    );
  }, [items, query]);

  return (
    <AppShell title="Documents chantier">
      <SectionReveal>
        <PageHeader
          eyebrow="Promoteur"
          title="Documents de chantier"
          description="Plans, PV, autorisations et pièces rattachées aux programmes."
        />
      </SectionReveal>
      <SpaceNav items={NAV} />

      <SectionReveal delayMs={50}>
        <SectionPanel>
          <FilterBar
            query={query}
            onQueryChange={setQuery}
            placeholder="Titre, type, programme…"
          />
          {loading && <LoadingState />}
          {!loading && error && <ErrorState description={error} onRetry={refresh} />}
          {!loading && !error && (unavailable || filtered.length === 0) && (
            <EmptyState
              icon={FolderOpen}
              title={
                unavailable ? "API documents chantier indisponible" : "Aucun document"
              }
              description={
                unavailable
                  ? "L'endpoint /api/v1/programs/documents n'est pas encore disponible."
                  : "Aucun document ne correspond à ce filtre."
              }
            />
          )}
          {!loading && !error && !unavailable && filtered.length > 0 && (
            <DataTableShell>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Titre</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Programme</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead>Déposé</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell className="font-medium">{d.title}</TableCell>
                      <TableCell>{d.doc_type}</TableCell>
                      <TableCell>{d.program_name || "—"}</TableCell>
                      <TableCell>
                        <StatusPill status={d.status} />
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {d.uploaded_at
                          ? new Date(d.uploaded_at).toLocaleDateString("fr-FR")
                          : "—"}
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
