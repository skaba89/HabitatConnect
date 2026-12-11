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
  bank_partner_id: string | null;
};
type Bank = { id: string; name: string };
type Agreement = {
  reference: string;
  monthly_payment_gnf: string;
  principal_gnf: string;
  schedule: { installment_number: number; payment_gnf: string; remaining_balance_gnf: string }[];
};

export default function FinancePortfolioPage() {
  const token = useSessionToken();
  const [loans, setLoans] = useState<Loan[]>([]);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [agreement, setAgreement] = useState<Agreement | null>(null);

  async function refresh(accessToken: string) {
    const [l, b] = await Promise.all([
      apiFetch<Loan[]>("/api/v1/lending/loans/inbox", { token: accessToken }),
      apiFetch<Bank[]>("/api/v1/lending/banks", { token: accessToken }),
    ]);
    startTransition(() => {
      setLoans(l);
      setBanks(b);
    });
  }

  useEffect(() => {
    if (!token) return;
    void refresh(token).catch((e) => toast.error(e.message));
  }, [token]);

  async function makeAgreement(loanId: string) {
    if (!token) return;
    const ag = await apiFetch<Agreement>(`/api/v1/lending/loans/${loanId}/agreement`, {
      method: "POST",
      token,
    });
    setAgreement(ag);
    toast.success(`Échéancier généré (${ag.schedule.length} échéances)`);
    await refresh(token);
  }

  async function sendBank(loanId: string, bankId: string | null) {
    if (!token || !bankId) {
      toast.error("Banque requise");
      return;
    }
    await apiFetch(`/api/v1/lending/loans/${loanId}/transfer-bank`, {
      method: "POST",
      token,
      body: JSON.stringify({ bank_partner_id: bankId }),
    });
    toast.success("Dossier transmis à la banque");
    await refresh(token);
  }

  return (
    <AppShell title="Portefeuille de financements">
      <p className="mb-4 text-sm text-muted-foreground">
        Espace finance DSIG — génération d&apos;échéanciers Decimal et transmission
        bancaire. Aucune décision de crédit autonome.
      </p>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Référence</TableHead>
            <TableHead>Principal</TableHead>
            <TableHead>Statut</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loans.map((loan) => (
            <TableRow key={loan.id}>
              <TableCell>{loan.reference}</TableCell>
              <TableCell>{loan.requested_principal_gnf} GNF</TableCell>
              <TableCell>{loan.status}</TableCell>
              <TableCell className="space-x-2">
                <Button size="sm" variant="outline" onClick={() => makeAgreement(loan.id)}>
                  Échéancier
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    sendBank(loan.id, loan.bank_partner_id || banks[0]?.id || null)
                  }
                >
                  Transmettre banque
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {agreement && (
        <div className="mt-8 rounded-2xl border border-border bg-white/80 p-6">
          <h2 className="font-heading text-lg font-semibold">
            Accord {agreement.reference}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Principal {agreement.principal_gnf} GNF · mensualité indicative{" "}
            {agreement.monthly_payment_gnf} GNF
          </p>
          <div className="mt-4 max-h-64 overflow-auto text-xs">
            {agreement.schedule.slice(0, 12).map((s) => (
              <div key={s.installment_number} className="flex justify-between border-b py-1">
                <span>#{s.installment_number}</span>
                <span>{s.payment_gnf} GNF</span>
                <span>solde {s.remaining_balance_gnf}</span>
              </div>
            ))}
            {agreement.schedule.length > 12 && (
              <p className="mt-2 text-muted-foreground">
                … {agreement.schedule.length - 12} échéances supplémentaires
              </p>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
