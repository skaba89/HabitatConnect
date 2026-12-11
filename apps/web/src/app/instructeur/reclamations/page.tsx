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

type Claim = {
  id: string;
  subject: string;
  claim_type: string;
  status: string;
};

export default function InstructorClaimsPage() {
  const token = useSessionToken();
  const [claims, setClaims] = useState<Claim[]>([]);

  async function refresh(accessToken: string) {
    const data = await apiFetch<Claim[]>("/api/v1/claims/inbox", { token: accessToken });
    startTransition(() => setClaims(data));
  }

  useEffect(() => {
    if (!token) return;
    void refresh(token).catch((e) => toast.error(e.message));
  }, [token]);

  async function resolve(id: string) {
    if (!token) return;
    await apiFetch(`/api/v1/claims/${id}`, {
      method: "PATCH",
      token,
      body: JSON.stringify({
        status: "resolved",
        resolution_notes: "Traité en démonstration",
      }),
    });
    toast.success("Réclamation mise à jour");
    await refresh(token);
  }

  return (
    <AppShell title="Réclamations">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Objet</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Statut</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {claims.map((c) => (
            <TableRow key={c.id}>
              <TableCell>{c.subject}</TableCell>
              <TableCell>{c.claim_type}</TableCell>
              <TableCell>{c.status}</TableCell>
              <TableCell>
                {c.status !== "resolved" && (
                  <Button size="sm" variant="outline" onClick={() => resolve(c.id)}>
                    Résoudre
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </AppShell>
  );
}
