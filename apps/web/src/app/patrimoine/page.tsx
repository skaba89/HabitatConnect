"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Home } from "lucide-react";

import { AppShell } from "@/components/layout/app-shell";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  SectionPanel,
  SectionReveal,
  SpaceNav,
  StatusPill,
} from "@/components/spaces";
import { Button } from "@/components/ui/button";
import { useSoftList } from "@/hooks/use-soft-list";
import { listAttributions, listUnits } from "@/lib/api";

const NAV = [
  { href: "/patrimoine", label: "Synthèse" },
  { href: "/patrimoine/logements", label: "Stock logements" },
  { href: "/patrimoine/attributions", label: "Attributions" },
];

export default function HeritageHomePage() {
  const units = useSoftList(listUnits);
  const attributions = useSoftList(listAttributions);

  const loading = units.loading || attributions.loading;
  const error = units.error || attributions.error;
  const unavailable = units.unavailable && attributions.unavailable;

  const synthesis = useMemo(() => {
    const byStatus: Record<string, number> = {};
    for (const u of units.items) {
      byStatus[u.status] = (byStatus[u.status] || 0) + 1;
    }
    return {
      totalUnits: units.items.length,
      attributed: attributions.items.length,
      vacant: byStatus.vacant || byStatus.available || 0,
      occupied: byStatus.occupied || byStatus.attributed || 0,
      byStatus,
    };
  }, [units.items, attributions.items]);

  function retry() {
    void units.refresh();
    void attributions.refresh();
  }

  return (
    <AppShell title="Espace patrimoine">
      <SectionReveal>
        <PageHeader
          eyebrow="Patrimoine · DSIG"
          title="Synthèse du parc"
          description="Vue consolidée des logements en stock et des attributions. Données optionnelles tant que l'API immobilier n'est pas fusionnée."
          actions={
            <Button variant="outline" render={<Link href="/patrimoine/logements" />}>
              Voir le stock
            </Button>
          }
        />
      </SectionReveal>
      <SpaceNav items={NAV} />

      <SectionReveal delayMs={50}>
        <SectionPanel>
          {loading && <LoadingState rows={3} />}
          {!loading && error && <ErrorState description={error} onRetry={retry} />}
          {!loading && !error && unavailable && (
            <EmptyState
              icon={Home}
              title="API patrimoine indisponible"
              description="Les endpoints /api/v1/units et /api/v1/attributions ne sont pas encore déployés. L'espace reste prêt pour l'intégration."
            />
          )}
          {!loading && !error && !unavailable && (
            <div className="space-y-8">
              <div className="grid gap-6 sm:grid-cols-3">
                <Metric
                  label="Logements en stock"
                  value={synthesis.totalUnits}
                  hint="Unités connues du parc"
                />
                <Metric
                  label="Attributions"
                  value={synthesis.attributed}
                  hint="Dossiers d'attribution"
                />
                <Metric
                  label="Disponibles / vacants"
                  value={synthesis.vacant}
                  hint={`${synthesis.occupied} occupés ou attribués`}
                />
              </div>

              {Object.keys(synthesis.byStatus).length > 0 ? (
                <div>
                  <h3 className="mb-3 font-heading text-base font-semibold">
                    Répartition par statut
                  </h3>
                  <ul className="divide-y divide-border/70">
                    {Object.entries(synthesis.byStatus).map(([status, count]) => (
                      <li
                        key={status}
                        className="flex items-center justify-between gap-3 py-2.5"
                      >
                        <StatusPill status={status} />
                        <span className="font-heading text-lg font-semibold tabular-nums">
                          {count}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <EmptyState
                  title="Stock vide"
                  description="Aucun logement ni attribution n'a encore été synchronisé."
                />
              )}
            </div>
          )}
        </SectionPanel>
      </SectionReveal>
    </AppShell>
  );
}

function Metric({
  label,
  value,
  hint,
}: {
  label: string;
  value: number;
  hint: string;
}) {
  return (
    <div className="border-l-2 border-gold/50 pl-4">
      <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </div>
      <div className="mt-2 font-heading text-3xl font-semibold text-brand-deep">
        {value}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}
