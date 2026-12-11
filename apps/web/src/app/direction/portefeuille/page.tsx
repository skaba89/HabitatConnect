"use client";

import { useMemo } from "react";
import { Home } from "lucide-react";

import { DistributionBars, ExportCsvButton, InsightBlock, KpiFocus } from "@/components/bi";
import { AppShell } from "@/components/layout/app-shell";
import {
  DataTableShell,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  SectionPanel,
  SectionReveal,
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
import { formatPct, listPrograms, listUnits } from "@/lib/api";

import { DirectionNav } from "../_components/direction-nav";
import { useDirectionCockpit } from "../_hooks/use-direction-cockpit";

export default function DirectionPortfolioPage() {
  const cockpit = useDirectionCockpit();
  const programs = useSoftList(listPrograms);
  const units = useSoftList(listUnits);

  const loading = cockpit.loading || programs.loading || units.loading;
  const error = cockpit.error || programs.error || units.error;

  const programRows = useMemo(() => {
    const unitByProgram: Record<string, number> = {};
    for (const u of units.items) {
      unitByProgram[u.housing_program_id] =
        (unitByProgram[u.housing_program_id] || 0) + 1;
    }
    return programs.items.map((p) => ({
      ...p,
      units_tracked: unitByProgram[p.id] || 0,
    }));
  }, [programs.items, units.items]);

  function retry() {
    cockpit.refresh();
    void programs.refresh();
    void units.refresh();
  }

  const portfolio = cockpit.data?.portfolio;

  return (
    <AppShell title="Portefeuille direction">
      <SectionReveal>
        <PageHeader
          eyebrow="Pilotage · Portefeuille"
          title="Portefeuille programmes & stock"
          description="Vue tutelle des opérations immobilières et de la répartition des logements."
          actions={
            <ExportCsvButton
              filename="habitalink-portefeuille-programmes"
              rows={programRows}
              columns={[
                { key: "code", header: "Code", value: (r) => r.code },
                { key: "name", header: "Programme", value: (r) => r.name },
                { key: "commune", header: "Commune", value: (r) => r.commune },
                { key: "region", header: "Région", value: (r) => r.region },
                { key: "status", header: "Statut", value: (r) => r.status },
                {
                  key: "planned",
                  header: "Unités planifiées",
                  value: (r) => r.planned_units,
                },
                {
                  key: "tracked",
                  header: "Unités suivies",
                  value: (r) => r.units_tracked,
                },
              ]}
            />
          }
        />
      </SectionReveal>
      <DirectionNav />

      <SectionReveal delayMs={40}>
        <SectionPanel>
          {loading && <LoadingState rows={4} />}
          {!loading && error && <ErrorState description={error} onRetry={retry} />}
          {!loading && !error && programs.unavailable && units.unavailable && (
            <EmptyState
              icon={Home}
              title="API immobilier indisponible"
              description="Les endpoints programmes / logements ne sont pas encore déployés."
            />
          )}
          {!loading && !error && !(programs.unavailable && units.unavailable) && (
            <div className="space-y-8">
              <InsightBlock
                title="Synthèse stock"
                narrative="Occupation calculée sur les unités disponibles, réservées et attribuées."
              >
                <div className="grid gap-8 lg:grid-cols-2">
                  <KpiFocus
                    items={[
                      {
                        label: "Programmes actifs",
                        value: portfolio?.programs_active ?? 0,
                        hint: `${portfolio?.programs_total ?? programs.items.length} au total`,
                      },
                      {
                        label: "Logements suivis",
                        value: portfolio?.units_total ?? units.items.length,
                        hint: `${portfolio?.planned_units ?? 0} planifiés`,
                      },
                      {
                        label: "Occupation",
                        value: formatPct(portfolio?.occupancy_pct),
                        hint: `${portfolio?.attributed_units ?? 0} attribués`,
                      },
                    ]}
                  />
                  <DistributionBars
                    items={(portfolio?.units_by_status || []).map((b) => ({
                      ...b,
                      tone:
                        b.key === "available"
                          ? "brand"
                          : b.key === "reserved"
                            ? "gold"
                            : "deep",
                    }))}
                  />
                </div>
              </InsightBlock>

              {programRows.length === 0 ? (
                <EmptyState
                  title="Aucun programme"
                  description="Le portefeuille ne contient pas encore de programme immobilier."
                />
              ) : (
                <DataTableShell>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Code</TableHead>
                        <TableHead>Programme</TableHead>
                        <TableHead>Localisation</TableHead>
                        <TableHead>Statut</TableHead>
                        <TableHead className="text-right">Planifié</TableHead>
                        <TableHead className="text-right">Suivi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {programRows.map((row) => (
                        <TableRow key={row.id}>
                          <TableCell className="font-mono text-xs">{row.code}</TableCell>
                          <TableCell className="font-medium">{row.name}</TableCell>
                          <TableCell>
                            {row.commune}
                            <span className="text-muted-foreground"> · {row.region}</span>
                          </TableCell>
                          <TableCell>
                            <StatusPill status={row.status} />
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {row.planned_units}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {row.units_tracked}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </DataTableShell>
              )}
            </div>
          )}
        </SectionPanel>
      </SectionReveal>
    </AppShell>
  );
}
