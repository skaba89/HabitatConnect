"use client";

import {
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  AgingLadder,
  DistributionBars,
  ExportCsvButton,
  InsightBlock,
  KpiFocus,
} from "@/components/bi";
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
import { useSessionToken } from "@/hooks/use-session-token";
import { apiFetch, formatDays } from "@/lib/api";

import { DirectionNav } from "../_components/direction-nav";
import { useDirectionCockpit } from "../_hooks/use-direction-cockpit";
import { useNowMs } from "../_hooks/use-now-ms";

type ApplicationRow = {
  id: string;
  reference: string;
  status: string;
  eligibility_status: string;
  desired_region: string | null;
  desired_commune: string | null;
  created_at: string;
  updated_at: string;
  is_submitted: boolean;
};

function ageDays(iso: string, nowMs: number): number {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return 0;
  return Math.max(0, (nowMs - t) / 86400000);
}

export default function DirectionInstructionPage() {
  const token = useSessionToken();
  const cockpit = useDirectionCockpit();
  const [rows, setRows] = useState<ApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const nowMs = useNowMs();

  const load = useCallback(async (accessToken: string) => {
    try {
      const data = await apiFetch<ApplicationRow[]>("/api/v1/applications/inbox", {
        token: accessToken,
      });
      startTransition(() => {
        setRows(data);
        setError(null);
        setLoading(false);
      });
    } catch (e) {
      startTransition(() => {
        setError(e instanceof Error ? e.message : "Erreur");
        setLoading(false);
      });
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    void load(token);
  }, [token, load]);

  const enriched = useMemo(
    () =>
      rows.map((row) => {
        const stamp = row.updated_at || row.created_at;
        const days = Math.floor(
          ageDays(stamp, nowMs || new Date(stamp).getTime()),
        );
        return { ...row, age_days: days, sla_breach: days > 15 };
      }),
    [rows, nowMs],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return enriched;
    return enriched.filter(
      (row) =>
        row.reference.toLowerCase().includes(q) ||
        (row.desired_region || "").toLowerCase().includes(q) ||
        (row.desired_commune || "").toLowerCase().includes(q) ||
        row.status.toLowerCase().includes(q),
    );
  }, [enriched, query]);

  const instruction = cockpit.data?.instruction;
  const busy = loading || cockpit.loading;
  const err = error || cockpit.error;

  function retry() {
    setLoading(true);
    cockpit.refresh();
    if (token) void load(token);
  }

  return (
    <AppShell title="Instruction SLA">
      <SectionReveal>
        <PageHeader
          eyebrow="Pilotage · Instruction"
          title="SLA de la file d'instruction"
          description="Ancienneté et éligibilité des dossiers soumis — priorité aux dossiers hors délai."
          actions={
            <ExportCsvButton
              filename="habitalink-instruction-sla"
              rows={filtered}
              columns={[
                { key: "reference", header: "Référence", value: (r) => r.reference },
                { key: "status", header: "Statut", value: (r) => r.status },
                {
                  key: "eligibility",
                  header: "Éligibilité",
                  value: (r) => r.eligibility_status,
                },
                {
                  key: "region",
                  header: "Région",
                  value: (r) => r.desired_region || "",
                },
                {
                  key: "commune",
                  header: "Commune",
                  value: (r) => r.desired_commune || "",
                },
                { key: "age", header: "Âge (j)", value: (r) => r.age_days },
                {
                  key: "sla",
                  header: "Hors SLA",
                  value: (r) => (r.sla_breach ? "oui" : "non"),
                },
                {
                  key: "updated",
                  header: "Dernière activité",
                  value: (r) =>
                    new Date(r.updated_at || r.created_at).toLocaleString("fr-FR"),
                },
              ]}
            />
          }
        />
      </SectionReveal>
      <DirectionNav />

      <SectionReveal delayMs={40}>
        <SectionPanel>
          {busy && <LoadingState rows={4} />}
          {!busy && err && <ErrorState description={err} onRetry={retry} />}
          {!busy && !err && (
            <div className="space-y-8">
              <InsightBlock
                title="Pression SLA"
                narrative="Les dossiers ouverts depuis plus de 15 jours sont signalés pour arbitrage."
              >
                <KpiFocus
                  className="mb-6"
                  items={[
                    {
                      label: "Soumis",
                      value: instruction?.submitted_total ?? rows.length,
                    },
                    {
                      label: "Âge médian",
                      value: formatDays(instruction?.median_age_days ?? null),
                    },
                    {
                      label: "Hors SLA",
                      value: instruction?.sla_over_15d ?? 0,
                      emphasis:
                        (instruction?.sla_over_15d ?? 0) > 0 ? "critical" : "positive",
                    },
                  ]}
                />
                <div className="grid gap-8 lg:grid-cols-2">
                  <AgingLadder buckets={instruction?.aging || []} />
                  <DistributionBars
                    items={(instruction?.by_eligibility || []).map((b) => ({
                      ...b,
                      tone:
                        b.key === "eligible" || b.key === "confirmed_eligible"
                          ? "brand"
                          : b.key === "ineligible" || b.key === "confirmed_ineligible"
                            ? "danger"
                            : "gold",
                    }))}
                    emptyLabel="Aucune répartition d'éligibilité."
                  />
                </div>
              </InsightBlock>

              <FilterBar
                query={query}
                onQueryChange={setQuery}
                placeholder="Référence, région, commune, statut…"
              />

              {filtered.length === 0 ? (
                <EmptyState
                  title="File vide"
                  description="Aucune demande soumise ne correspond à ces filtres."
                />
              ) : (
                <DataTableShell>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Référence</TableHead>
                        <TableHead>Localisation</TableHead>
                        <TableHead>Statut</TableHead>
                        <TableHead>Éligibilité</TableHead>
                        <TableHead className="text-right">Âge</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.map((row) => (
                        <TableRow
                          key={row.id}
                          className={row.sla_breach ? "bg-destructive/[0.03]" : undefined}
                        >
                          <TableCell className="font-medium">{row.reference}</TableCell>
                          <TableCell>
                            {row.desired_commune || "—"}
                            {row.desired_region ? (
                              <span className="text-muted-foreground">
                                {" "}
                                · {row.desired_region}
                              </span>
                            ) : null}
                          </TableCell>
                          <TableCell>
                            <StatusPill status={row.status} />
                          </TableCell>
                          <TableCell>
                            <StatusPill status={row.eligibility_status} />
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            <span
                              className={
                                row.sla_breach
                                  ? "font-semibold text-destructive"
                                  : undefined
                              }
                            >
                              {row.age_days} j
                            </span>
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
