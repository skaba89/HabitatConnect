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
  desired_region: string | null;
  desired_commune: string | null;
  eligibility_status: string;
};

export default function InstructorInboxPage() {
  const token = useSessionToken();
  const [apps, setApps] = useState<Application[]>([]);

  async function refresh(accessToken: string) {
    const data = await apiFetch<Application[]>("/api/v1/applications/inbox", {
      token: accessToken,
    });
    startTransition(() => setApps(data));
  }

  useEffect(() => {
    if (!token) return;
    void refresh(token).catch((e) => toast.error(e.message));
  }, [token]);

  async function setEligibility(id: string, status: string) {
    if (!token) return;
    try {
      await apiFetch(`/api/v1/applications/${id}`, {
        method: "PATCH",
        token,
        body: JSON.stringify({
          status: "under_review",
          eligibility_status: status,
          eligibility_notes:
            status === "eligible"
              ? "Éligibilité préliminaire — validation humaine requise"
              : "Dossier incomplet ou non conforme — hypothèse métier",
        }),
      });
      toast.success("Décision enregistrée");
      await refresh(token);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    }
  }

  return (
    <AppShell title="File d'instruction">
      <div className="rounded-2xl border border-border bg-white/80 p-6">
        <p className="mb-4 text-sm text-muted-foreground">
          Aucune décision d&apos;attribution automatique. Les statuts
          d&apos;éligibilité sont des propositions d&apos;instruction soumises
          à validation humaine.
        </p>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Référence</TableHead>
              <TableHead>Localisation</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead>Éligibilité</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {apps.map((app) => (
              <TableRow key={app.id}>
                <TableCell className="font-medium">{app.reference}</TableCell>
                <TableCell>
                  {app.desired_region} / {app.desired_commune}
                </TableCell>
                <TableCell>{app.status}</TableCell>
                <TableCell>{app.eligibility_status}</TableCell>
                <TableCell className="space-x-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEligibility(app.id, "eligible")}
                  >
                    Éligible
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setEligibility(app.id, "ineligible")}
                  >
                    Non éligible
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {apps.length === 0 && (
          <p className="mt-4 text-sm text-muted-foreground">
            Aucune demande soumise dans la file.
          </p>
        )}
      </div>
    </AppShell>
  );
}
