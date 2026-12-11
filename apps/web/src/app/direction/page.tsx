"use client";

import Link from "next/link";

import {
  AgingLadder,
  DistributionBars,
  InsightBlock,
  KpiFocus,
  PipelineStages,
} from "@/components/bi";
import { AppShell } from "@/components/layout/app-shell";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  SectionPanel,
  SectionReveal,
} from "@/components/spaces";
import { Button } from "@/components/ui/button";
import { formatDays, formatGnf, formatPct } from "@/lib/api";

import { DirectionNav } from "./_components/direction-nav";
import { useDirectionCockpit } from "./_hooks/use-direction-cockpit";

export default function DirectionDashboardPage() {
  const {
    data,
    collections,
    collectionsUnavailable,
    loading,
    error,
    source,
    refresh,
  } = useDirectionCockpit();

  const generated =
    data?.generated_at != null
      ? new Date(data.generated_at).toLocaleString("fr-FR", {
          dateStyle: "medium",
          timeStyle: "short",
        })
      : null;

  return (
    <AppShell title="Cockpit direction">
      <SectionReveal>
        <PageHeader
          eyebrow="Pilotage · DSIG"
          title="Cockpit de direction"
          description="Lecture exécutive du cycle logement — portefeuille, SLA d'instruction, attributions HITL et risque impayés. Données de démonstration, non représentatives d'une production institutionnelle."
          actions={
            <Button variant="outline" size="sm" onClick={refresh}>
              Actualiser
            </Button>
          }
        />
      </SectionReveal>

      <DirectionNav />

      {loading && (
        <SectionReveal delayMs={40}>
          <SectionPanel>
            <LoadingState rows={4} />
          </SectionPanel>
        </SectionReveal>
      )}

      {!loading && error && (
        <SectionReveal delayMs={40}>
          <SectionPanel>
            <ErrorState description={error} onRetry={refresh} />
          </SectionPanel>
        </SectionReveal>
      )}

      {!loading && !error && !data && (
        <SectionReveal delayMs={40}>
          <SectionPanel>
            <EmptyState
              title="Pas d'indicateurs"
              description="Aucune donnée de pilotage n'est disponible pour cette organisation."
            />
          </SectionPanel>
        </SectionReveal>
      )}

      {!loading && !error && data && (
        <div className="space-y-6">
          <SectionReveal delayMs={40}>
            <SectionPanel>
              <InsightBlock
                eyebrow="Pulse organisation"
                title="Capacité de suivi"
                narrative={
                  generated
                    ? `Instantané au ${generated}${source === "fallback" ? " — agrégation locale des API métier." : " — service analytics."}`
                    : undefined
                }
              >
                <KpiFocus
                  items={[
                    {
                      label: "Demandes soumises",
                      value: data.org.submitted_applications,
                      hint: `sur ${data.org.applications} dossiers au total`,
                    },
                    {
                      label: "Citoyens suivis",
                      value: data.org.citizens,
                      hint: `${data.org.users} utilisateurs actifs`,
                    },
                    {
                      label: "Événements d'audit",
                      value: data.org.audit_events,
                      hint: "Traçabilité des actions sensibles",
                    },
                  ]}
                />
              </InsightBlock>
            </SectionPanel>
          </SectionReveal>

          <SectionReveal delayMs={80}>
            <SectionPanel>
              <InsightBlock
                eyebrow="Portefeuille"
                title="Stock et programmes"
                narrative="Répartition du parc logements et rythme d'occupation des unités suivies."
                actions={
                  <Button
                    variant="outline"
                    size="sm"
                    render={<Link href="/direction/portefeuille" />}
                  >
                    Détail portefeuille
                  </Button>
                }
              >
                <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
                  <KpiFocus
                    items={[
                      {
                        label: "Programmes actifs",
                        value: data.portfolio.programs_active,
                        hint: `${data.portfolio.programs_total} programmes · ${data.portfolio.planned_units} unités planifiées`,
                        emphasis: "positive",
                      },
                      {
                        label: "Logements en stock",
                        value: data.portfolio.units_total,
                        hint: `${data.portfolio.available_units} disponibles · ${data.portfolio.reserved_units} réservés`,
                      },
                      {
                        label: "Taux d'occupation",
                        value: formatPct(data.portfolio.occupancy_pct),
                        hint: `${data.portfolio.attributed_units} attribués / occupés`,
                        emphasis:
                          (data.portfolio.occupancy_pct ?? 0) > 70
                            ? "positive"
                            : "default",
                      },
                    ]}
                  />
                  <DistributionBars
                    items={data.portfolio.units_by_status.map((b) => ({
                      ...b,
                      tone:
                        b.key === "available"
                          ? "brand"
                          : b.key === "reserved"
                            ? "gold"
                            : b.key === "attributed" || b.key === "occupied"
                              ? "deep"
                              : "muted",
                    }))}
                    emptyLabel="Aucun logement dans le portefeuille."
                  />
                </div>
              </InsightBlock>
            </SectionPanel>
          </SectionReveal>

          <SectionReveal delayMs={120}>
            <SectionPanel>
              <InsightBlock
                eyebrow="Instruction"
                title="SLA des dossiers soumis"
                narrative="Ancienneté des dossiers encore ouverts — pression au-delà de 15 jours."
                actions={
                  <Button
                    variant="outline"
                    size="sm"
                    render={<Link href="/direction/instruction" />}
                  >
                    Détail SLA
                  </Button>
                }
              >
                <KpiFocus
                  className="mb-6"
                  items={[
                    {
                      label: "Dossiers soumis",
                      value: data.instruction.submitted_total,
                      hint: "File d'instruction tutelle",
                    },
                    {
                      label: "Âge médian",
                      value: formatDays(data.instruction.median_age_days),
                      hint:
                        data.instruction.oldest_open_days != null
                          ? `Plus ancien ouvert : ${data.instruction.oldest_open_days} j`
                          : "Aucun dossier ouvert",
                    },
                    {
                      label: "Hors SLA (> 15 j)",
                      value: data.instruction.sla_over_15d,
                      hint: "À prioriser en comité d'instruction",
                      emphasis:
                        data.instruction.sla_over_15d > 0 ? "critical" : "positive",
                    },
                  ]}
                />
                <AgingLadder buckets={data.instruction.aging} />
              </InsightBlock>
            </SectionPanel>
          </SectionReveal>

          <SectionReveal delayMs={160}>
            <SectionPanel>
              <InsightBlock
                eyebrow="Attributions"
                title="Décisions humaines en attente"
                narrative="Aucune attribution automatique — le stock « proposée » attend une validation direction."
                actions={
                  <Button
                    variant="outline"
                    size="sm"
                    render={<Link href="/direction/attributions" />}
                  >
                    Détail attributions
                  </Button>
                }
              >
                <PipelineStages
                  className="mb-6"
                  stages={[
                    {
                      key: "proposed",
                      label: "Proposées",
                      count: data.attributions.proposed,
                    },
                    {
                      key: "approved",
                      label: "Approuvées",
                      count: data.attributions.approved,
                    },
                    {
                      key: "rejected",
                      label: "Refusées",
                      count: data.attributions.rejected,
                    },
                  ]}
                />
                <KpiFocus
                  items={[
                    {
                      label: "En attente HITL",
                      value: data.attributions.pending_decision,
                      hint: `${data.attributions.total} propositions au total`,
                      emphasis:
                        data.attributions.pending_decision > 0 ? "warning" : "positive",
                    },
                    {
                      label: "Délai moyen de décision",
                      value: formatDays(data.attributions.avg_decision_days),
                      hint: "Entre proposition et décision enregistrée",
                    },
                  ]}
                />
              </InsightBlock>
            </SectionPanel>
          </SectionReveal>

          <SectionReveal delayMs={200}>
            <SectionPanel>
              <InsightBlock
                eyebrow="Risque"
                title="Impayés & recouvrement"
                narrative="Lecture prudente : le module collections est livré séparément."
                actions={
                  <Button
                    variant="outline"
                    size="sm"
                    render={<Link href="/direction/risque" />}
                  >
                    Vue risque
                  </Button>
                }
              >
                {collectionsUnavailable || !collections ? (
                  <EmptyState
                    title="Recouvrement non disponible"
                    description={
                      data.collections.message ||
                      "L'API collections n'est pas encore déployée. Le cockpit reste prêt à l'afficher dès branchement."
                    }
                  />
                ) : (
                  <KpiFocus
                    items={[
                      {
                        label: "Échéances en retard",
                        value: collections.overdue_count,
                        emphasis:
                          collections.overdue_count > 0 ? "critical" : "positive",
                      },
                      {
                        label: "Encours impayé",
                        value: formatGnf(collections.overdue_amount_gnf),
                        hint: collections.currency || "GNF",
                      },
                      {
                        label: "Dossiers à risque",
                        value: collections.at_risk_count ?? "—",
                      },
                    ]}
                  />
                )}
              </InsightBlock>
            </SectionPanel>
          </SectionReveal>
        </div>
      )}
    </AppShell>
  );
}
