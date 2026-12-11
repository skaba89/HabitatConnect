"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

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
  WorkflowTimeline,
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
import { apiFetch } from "@/lib/api";
import { useSessionToken } from "@/hooks/use-session-token";

type Application = {
  id: string;
  reference: string;
  status: string;
  eligibility_status: string;
  desired_region: string | null;
};

type Evaluation = {
  id: string;
  result: string;
  human_decision: string | null;
  details: { rule_code: string; passed: boolean | null; message: string }[];
};

export default function InstructorEligibilityPage() {
  const token = useSessionToken();
  const [apps, setApps] = useState<Application[]>([]);
  const [lastEval, setLastEval] = useState<Evaluation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (accessToken: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<Application[]>("/api/v1/applications/inbox", {
        token: accessToken,
      });
      startTransition(() => {
        setApps(data);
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

  async function evaluate(applicationId: string) {
    if (!token) return;
    try {
      const ev = await apiFetch<Evaluation>("/api/v1/eligibility/evaluate", {
        method: "POST",
        token,
        body: JSON.stringify({ application_id: applicationId }),
      });
      setLastEval(ev);
      toast.success(`Proposition moteur: ${ev.result}`);
      await load(token);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    }
  }

  async function confirm(human_decision: "confirmed_eligible" | "confirmed_ineligible") {
    if (!token || !lastEval) return;
    try {
      const ev = await apiFetch<Evaluation>(
        `/api/v1/eligibility/evaluations/${lastEval.id}/human-decision`,
        {
          method: "POST",
          token,
          body: JSON.stringify({
            human_decision,
            human_notes: "Décision humaine de démonstration",
          }),
        },
      );
      setLastEval(ev);
      toast.success("Décision humaine enregistrée");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    }
  }

  return (
    <AppShell title="Éligibilité">
      <SectionReveal>
        <PageHeader
          eyebrow="Instruction"
          title="Éligibilité versionnée"
          description="Le moteur produit une proposition uniquement. Toute décision finale exige une validation humaine explicite."
        />
      </SectionReveal>

      <div className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
        <SectionReveal delayMs={40}>
          <SectionPanel>
            {loading && <LoadingState />}
            {!loading && error && (
              <ErrorState description={error} onRetry={() => token && void load(token)} />
            )}
            {!loading && !error && apps.length === 0 && (
              <EmptyState
                title="Aucun dossier à évaluer"
                description="Soumettez des demandes depuis l'espace citoyen pour alimenter cette file."
              />
            )}
            {!loading && !error && apps.length > 0 && (
              <DataTableShell>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Référence</TableHead>
                      <TableHead>Région</TableHead>
                      <TableHead>Éligibilité</TableHead>
                      <TableHead />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {apps.map((app) => (
                      <TableRow key={app.id}>
                        <TableCell className="font-medium">{app.reference}</TableCell>
                        <TableCell>{app.desired_region}</TableCell>
                        <TableCell>
                          <StatusPill status={app.eligibility_status} />
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => evaluate(app.id)}
                          >
                            Évaluer
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </DataTableShell>
            )}
          </SectionPanel>
        </SectionReveal>

        <div className="space-y-6">
          <SectionReveal delayMs={80}>
            <SectionPanel>
              <h3 className="mb-3 font-heading text-base font-semibold">
                Chaîne de décision
              </h3>
              <WorkflowTimeline
                steps={[
                  {
                    id: "1",
                    label: "Règles versionnées",
                    detail: "Jeu de règles actif de l'organisation",
                    state: "done",
                  },
                  {
                    id: "2",
                    label: "Proposition moteur",
                    detail: lastEval
                      ? `Résultat: ${lastEval.result}`
                      : "En attente d'évaluation",
                    state: lastEval ? "done" : "current",
                  },
                  {
                    id: "3",
                    label: "Validation humaine",
                    detail: lastEval?.human_decision || "Décision instructeur requise",
                    state: lastEval?.human_decision
                      ? "done"
                      : lastEval
                        ? "current"
                        : "todo",
                  },
                ]}
              />
            </SectionPanel>
          </SectionReveal>

          {lastEval && (
            <SectionReveal delayMs={120}>
              <SectionPanel>
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <h3 className="font-heading text-lg font-semibold">
                    Dernière évaluation
                  </h3>
                  <StatusPill status={lastEval.result} />
                </div>
                <ul className="space-y-2 text-sm">
                  {lastEval.details.map((d) => (
                    <li
                      key={d.rule_code}
                      className="rounded-lg border border-border/70 px-3 py-2"
                    >
                      <span className="font-medium">{d.rule_code}</span>
                      <span className="text-muted-foreground">
                        {" "}
                        · {String(d.passed)} — {d.message}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button onClick={() => confirm("confirmed_eligible")}>
                    Confirmer éligible
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => confirm("confirmed_ineligible")}
                  >
                    Confirmer non éligible
                  </Button>
                </div>
                {lastEval.human_decision && (
                  <p className="mt-3 text-sm text-brand">
                    Décision humaine: {lastEval.human_decision}
                  </p>
                )}
              </SectionPanel>
            </SectionReveal>
          )}
        </div>
      </div>
    </AppShell>
  );
}
