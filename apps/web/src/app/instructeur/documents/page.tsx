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

type Doc = {
  id: string;
  title: string;
  doc_type: string;
  status: string;
  original_filename: string;
};

export default function InstructorDocumentsPage() {
  const token = useSessionToken();
  const [docs, setDocs] = useState<Doc[]>([]);

  async function refresh(accessToken: string) {
    const data = await apiFetch<Doc[]>("/api/v1/documents/inbox", { token: accessToken });
    startTransition(() => setDocs(data));
  }

  useEffect(() => {
    if (!token) return;
    void refresh(token).catch((e) => toast.error(e.message));
  }, [token]);

  async function review(id: string, status: "accepted" | "rejected") {
    if (!token) return;
    try {
      await apiFetch(`/api/v1/documents/${id}/review`, {
        method: "POST",
        token,
        body: JSON.stringify({
          status,
          review_notes: status === "accepted" ? "Accepté après contrôle humain" : "Pièce non conforme",
        }),
      });
      toast.success("Revue enregistrée");
      await refresh(token);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    }
  }

  return (
    <AppShell title="GED / revue KYC">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Titre</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Statut</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {docs.map((d) => (
            <TableRow key={d.id}>
              <TableCell>{d.title}</TableCell>
              <TableCell>{d.doc_type}</TableCell>
              <TableCell>{d.status}</TableCell>
              <TableCell className="space-x-2">
                <Button size="sm" variant="outline" onClick={() => review(d.id, "accepted")}>
                  Accepter
                </Button>
                <Button size="sm" variant="ghost" onClick={() => review(d.id, "rejected")}>
                  Rejeter
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </AppShell>
  );
}
