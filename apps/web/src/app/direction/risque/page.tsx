"use client";

import { ShieldAlert } from "lucide-react";

import { ExportCsvButton, InsightBlock, KpiFocus } from "@/components/bi";
import { AppShell } from "@/components/layout/app-shell";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  SectionPanel,
  SectionReveal,
} from "@/components/spaces";
import { formatGnf } from "@/lib/api";

import { DirectionNav } from "../_components/direction-nav";
import { useDirectionCockpit } from "../_hooks/use-direction-cockpit";

export default function DirectionRiskPage() {
  const {
    collections,
    collectionsUnavailable,
    loading,
    error,
    refresh,
    data,
  } = useDirectionCockpit();

  const exportRows =
    !collectionsUnavailable && collections
      ? [
          {
            metric: "Échéances en retard",
            value: String(collections.overdue_count),
          },
          {
            metric: "Encours impayé (GNF)",
            value: String(collections.overdue_amount_gnf),
          },
          {
            metric: "Dossiers à risque",
            value: String(collections.at_risk_count ?? ""),
          },
        ]
      : [];

  return (
    <AppShell title="Risque impayés">
      <SectionReveal>
        <PageHeader
          eyebrow="Pilotage · Risque"
          title="Risque impayés & recouvrement"
          description="Indicateurs de recouvrement pour la tutelle. Le module collections est livré par un chantier API séparé — affichage gracieux si absent."
          actions={
            <ExportCsvButton
              filename="habitalink-risque-impayes"
              rows={exportRows}
              disabled={collectionsUnavailable || !collections}
              columns={[
                { key: "metric", header: "Indicateur", value: (r) => r.metric },
                { key: "value", header: "Valeur", value: (r) => r.value },
              ]}
            />
          }
        />
      </SectionReveal>
      <DirectionNav />

      <SectionReveal delayMs={40}>
        <SectionPanel>
          {loading && <LoadingState rows={3} />}
          {!loading && error && (
            <ErrorState description={error} onRetry={refresh} />
          )}
          {!loading && !error && (collectionsUnavailable || !collections) && (
            <EmptyState
              icon={ShieldAlert}
              title="Module recouvrement non branché"
              description={
                data?.collections.message ||
                "L'endpoint /api/v1/collections/summary n'est pas encore disponible. Dès son déploiement, cette vue exposera retards, encours et dossiers à risque."
              }
            />
          )}
          {!loading && !error && !collectionsUnavailable && collections && (
            <InsightBlock
              title="Exposition actuelle"
              narrative="Synthèse prudente des échéances en souffrance — à croiser avec le comité de recouvrement."
            >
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
                    emphasis:
                      (collections.at_risk_count ?? 0) > 0 ? "warning" : "default",
                  },
                ]}
              />
            </InsightBlock>
          )}
        </SectionPanel>
      </SectionReveal>
    </AppShell>
  );
}
