"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { MapIcon, MapPinned } from "lucide-react";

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
import { formatArea, listParcels, listPrograms } from "@/lib/api";

const NAV = [
  { href: "/foncier", label: "Parcelles" },
  { href: "/foncier/carte", label: "Carte SIG" },
  { href: "/foncier/registre", label: "Registre foncier" },
  { href: "/foncier/rattachement", label: "Rattachement programme" },
];

function LandHomeContent() {
  const searchParams = useSearchParams();
  const initialRef = searchParams.get("ref") || "";

  const parcels = useSoftList(listParcels);
  const programs = useSoftList(listPrograms);
  const [query, setQuery] = useState(initialRef);
  const [statusFilter, setStatusFilter] = useState("all");
  const [communeFilter, setCommuneFilter] = useState("all");

  const programMap = useMemo(() => {
    const map = new Map<string, { code: string; name: string }>();
    for (const p of programs.items) {
      map.set(p.id, { code: p.code, name: p.name });
    }
    return map;
  }, [programs.items]);

  const communes = useMemo(() => {
    const set = new Set<string>();
    for (const p of parcels.items) {
      if (p.commune) set.add(p.commune);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "fr"));
  }, [parcels.items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return parcels.items.filter((p) => {
      const prog = programMap.get(p.housing_program_id);
      const matchesQuery =
        !q ||
        p.cadastral_ref.toLowerCase().includes(q) ||
        p.commune.toLowerCase().includes(q) ||
        (p.quartier || "").toLowerCase().includes(q) ||
        (prog?.name || "").toLowerCase().includes(q) ||
        (prog?.code || "").toLowerCase().includes(q);
      const matchesStatus = statusFilter === "all" || p.status === statusFilter;
      const matchesCommune =
        communeFilter === "all" || p.commune === communeFilter;
      return matchesQuery && matchesStatus && matchesCommune;
    });
  }, [parcels.items, query, statusFilter, communeFilter, programMap]);

  const loading = parcels.loading;
  const error = parcels.error;
  const unavailable = parcels.unavailable;

  return (
    <AppShell title="Espace foncier">
      <SectionReveal>
        <PageHeader
          eyebrow="Foncier · DSIG"
          title="Parcelles et statut foncier"
          description="Inventaire cadastral et rattachement programmes — /api/v1/immobilier/parcels. La carte SIG offre la lecture territoriale."
          actions={
            <>
              <Button variant="default" render={<Link href="/foncier/carte" />}>
                <MapIcon className="h-4 w-4" />
                Carte SIG
              </Button>
              <Button variant="outline" render={<Link href="/foncier/registre" />}>
                Registre foncier
              </Button>
            </>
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
              <>
                <select
                  className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filtrer par statut foncier"
                >
                  <option value="all">Tous les statuts</option>
                  <option value="identified">Identifiée</option>
                  <option value="secured">Sécurisée</option>
                  <option value="titled">Titré</option>
                  <option value="disputed">Litigieuse</option>
                  <option value="released">Libérée</option>
                </select>
                <select
                  className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
                  value={communeFilter}
                  onChange={(e) => setCommuneFilter(e.target.value)}
                  aria-label="Filtrer par commune"
                >
                  <option value="all">Toutes les communes</option>
                  {communes.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </>
            }
          />
          {loading && <LoadingState />}
          {!loading && error && (
            <ErrorState description={error} onRetry={parcels.refresh} />
          )}
          {!loading && !error && (unavailable || filtered.length === 0) && (
            <EmptyState
              icon={MapPinned}
              title={unavailable ? "API parcelles indisponible" : "Aucune parcelle"}
              description={
                unavailable
                  ? "L'endpoint /api/v1/immobilier/parcels n'est pas encore disponible."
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
                    <TableHead>Titre</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead className="w-[1%] text-right">Carte</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((p) => {
                    const prog = programMap.get(p.housing_program_id);
                    return (
                      <TableRow key={p.id}>
                        <TableCell className="font-medium">{p.cadastral_ref}</TableCell>
                        <TableCell>
                          {p.commune}
                          {p.quartier ? ` · ${p.quartier}` : ""}
                        </TableCell>
                        <TableCell>{formatArea(p.area_m2)}</TableCell>
                        <TableCell>
                          {prog ? (
                            <>
                              <div>{prog.name}</div>
                              <div className="text-xs text-muted-foreground">
                                {prog.code}
                              </div>
                            </>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell>{p.title_number || "—"}</TableCell>
                        <TableCell>
                          <StatusPill status={p.status} />
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            render={
                              <Link
                                href={`/foncier/carte?parcel=${encodeURIComponent(p.id)}`}
                              />
                            }
                          >
                            Localiser
                          </Button>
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
    </AppShell>
  );
}

export default function LandHomePage() {
  return (
    <Suspense
      fallback={
        <AppShell title="Espace foncier">
          <LoadingState />
        </AppShell>
      }
    >
      <LandHomeContent />
    </Suspense>
  );
}
