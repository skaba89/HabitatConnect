"use client";

import { startTransition, useEffect, useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/app-shell";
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

  useEffect(() => {
    if (!token) return;
    void apiFetch<Application[]>("/api/v1/applications/inbox", { token })
      .then((data) => startTransition(() => setApps(data)))
      .catch((e) => toast.error(e.message));
  }, [token]);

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
      const refreshed = await apiFetch<Application[]>("/api/v1/applications/inbox", {
        token,
      });
      startTransition(() => setApps(refreshed));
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
      <p className="mb-4 text-sm text-muted-foreground">
        Le moteur produit une proposition uniquement. Toute décision finale
        exige une validation humaine explicite.
      </p>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Référence</TableHead>
            <TableHead>Région</TableHead>
            <TableHead>Éligibilité</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {apps.map((app) => (
            <TableRow key={app.id}>
              <TableCell>{app.reference}</TableCell>
              <TableCell>{app.desired_region}</TableCell>
              <TableCell>{app.eligibility_status}</TableCell>
              <TableCell>
                <Button size="sm" variant="outline" onClick={() => evaluate(app.id)}>
                  Évaluer
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {lastEval && (
        <div className="mt-8 rounded-2xl border border-border bg-white/80 p-6">
          <h2 className="font-heading text-lg font-semibold">
            Dernière évaluation — {lastEval.result}
          </h2>
          <ul className="mt-4 space-y-2 text-sm">
            {lastEval.details.map((d) => (
              <li key={d.rule_code}>
                {d.rule_code}: {String(d.passed)} — {d.message}
              </li>
            ))}
          </ul>
          <div className="mt-4 flex gap-2">
            <Button onClick={() => confirm("confirmed_eligible")}>
              Confirmer éligible
            </Button>
            <Button variant="outline" onClick={() => confirm("confirmed_ineligible")}>
              Confirmer non éligible
            </Button>
          </div>
          {lastEval.human_decision && (
            <p className="mt-3 text-sm text-brand">
              Décision humaine: {lastEval.human_decision}
            </p>
          )}
        </div>
      )}
    </AppShell>
  );
}
