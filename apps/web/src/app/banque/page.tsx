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

type Loan = {
  id: string;
  reference: string;
  status: string;
  requested_principal_gnf: string;
  requested_term_months: number;
};

export default function BankPortalPage() {
  const token = useSessionToken();
  const [cases, setCases] = useState<Loan[]>([]);

  async function refresh(accessToken: string) {
    const data = await apiFetch<Loan[]>("/api/v1/lending/bank/cases", {
      token: accessToken,
    });
    startTransition(() => setCases(data));
  }

  useEffect(() => {
    if (!token) return;
    void refresh(token).catch((e) => toast.error(e.message));
  }, [token]);

  async function decide(id: string, decision: "approved" | "rejected") {
    if (!token) return;
    await apiFetch(`/api/v1/lending/bank/cases/${id}/decision`, {
      method: "POST",
      token,
      body: JSON.stringify({
        decision,
        notes: decision === "approved" ? "Accord de principe démo" : "Refus démo",
      }),
    });
    toast.success("Décision bancaire enregistrée");
    await refresh(token);
  }

  return (
    <AppShell title="Portail banque partenaire">
      <p className="mb-4 text-sm text-muted-foreground">
        Espace sécurisé partenaires financiers — données synthétiques. Les
        connecteurs bancaires réels restent des adaptateurs jusqu&apos;aux
        conventions signées.
      </p>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Référence</TableHead>
            <TableHead>Montant</TableHead>
            <TableHead>Durée</TableHead>
            <TableHead>Statut</TableHead>
            <TableHead>Décision</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {cases.map((c) => (
            <TableRow key={c.id}>
              <TableCell>{c.reference}</TableCell>
              <TableCell>{c.requested_principal_gnf} GNF</TableCell>
              <TableCell>{c.requested_term_months} mois</TableCell>
              <TableCell>{c.status}</TableCell>
              <TableCell className="space-x-2">
                <Button size="sm" variant="outline" onClick={() => decide(c.id, "approved")}>
                  Approuver
                </Button>
                <Button size="sm" variant="ghost" onClick={() => decide(c.id, "rejected")}>
                  Refuser
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {cases.length === 0 && (
        <p className="mt-4 text-sm text-muted-foreground">
          Aucun dossier transmis pour le moment.
        </p>
      )}
    </AppShell>
  );
}
