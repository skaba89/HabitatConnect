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

type AuditRow = {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  created_at: string;
};

export default function AuditPage() {
  const [rows, setRows] = useState<AuditRow[]>([]);

  useEffect(() => {
    const session = loadSession();
    if (!session) return;
    apiFetch<AuditRow[]>("/api/v1/admin/audit", { token: session.access_token })
      .then(setRows)
      .catch((e) => toast.error(e.message));
  }, []);

  return (
    <AppShell title="Journal d'audit">
      <div className="rounded-2xl border border-border bg-white/80 p-6">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Entité</TableHead>
              <TableHead>Identifiant</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell>{new Date(row.created_at).toLocaleString("fr-FR")}</TableCell>
                <TableCell>{row.action}</TableCell>
                <TableCell>{row.entity_type}</TableCell>
                <TableCell className="font-mono text-xs">{row.entity_id}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </AppShell>
  );
}
