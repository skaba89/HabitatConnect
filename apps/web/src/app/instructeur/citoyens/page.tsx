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

type Profile = {
  id: string;
  employment_sector: string | null;
  employer_name: string | null;
  household_size: number;
  kyc_status: string;
  monthly_income_gnf: string | null;
};

export default function InstructorCitizensPage() {
  const [profiles, setProfiles] = useState<Profile[]>([]);

  useEffect(() => {
    const session = loadSession();
    if (!session) return;
    apiFetch<Profile[]>("/api/v1/citizens/profiles", { token: session.access_token })
      .then(setProfiles)
      .catch((e) => toast.error(e.message));
  }, []);

  return (
    <AppShell title="Profils citoyens">
      <div className="rounded-2xl border border-border bg-white/80 p-6">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Secteur</TableHead>
              <TableHead>Employeur</TableHead>
              <TableHead>Ménage</TableHead>
              <TableHead>Revenu GNF</TableHead>
              <TableHead>KYC</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {profiles.map((p) => (
              <TableRow key={p.id}>
                <TableCell>{p.employment_sector || "—"}</TableCell>
                <TableCell>{p.employer_name || "—"}</TableCell>
                <TableCell>{p.household_size}</TableCell>
                <TableCell>{p.monthly_income_gnf || "—"}</TableCell>
                <TableCell>{p.kyc_status}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </AppShell>
  );
}
