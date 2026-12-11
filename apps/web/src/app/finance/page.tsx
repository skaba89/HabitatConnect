"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/app-shell";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiFetch } from "@/lib/api";
import { loadSession } from "@/lib/auth-store";

type Simulation = {
  id: string | null;
  principal_gnf: string;
  monthly_payment_gnf: string;
  term_months: number;
  annual_rate_percent: string;
  created_at: string | null;
};

export default function FinancePage() {
  const [rows, setRows] = useState<Simulation[]>([]);

  useEffect(() => {
    const session = loadSession();
    if (!session) return;
    apiFetch<Simulation[]>("/api/v1/finance/simulations/mine", {
      token: session.access_token,
    })
      .then(setRows)
      .catch((e) => toast.error(e.message));
  }, []);

  return (
    <AppShell title="Espace finance">
      <div className="rounded-2xl border border-border bg-white/80 p-6">
        <p className="mb-4 text-sm text-muted-foreground">
          Simulations enregistrées pour l&apos;utilisateur connecté.
        </p>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Principal</TableHead>
              <TableHead>Taux</TableHead>
              <TableHead>Durée</TableHead>
              <TableHead>Mensualité</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id || `${row.created_at}-${row.principal_gnf}`}>
                <TableCell>
                  {row.created_at
                    ? new Date(row.created_at).toLocaleString("fr-FR")
                    : "—"}
                </TableCell>
                <TableCell>{row.principal_gnf} GNF</TableCell>
                <TableCell>{row.annual_rate_percent} %</TableCell>
                <TableCell>{row.term_months} mois</TableCell>
                <TableCell>{row.monthly_payment_gnf} GNF</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </AppShell>
  );
}
