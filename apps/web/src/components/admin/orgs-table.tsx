"use client";

import { Building2 } from "lucide-react";

import type { AdminOrg } from "@/components/admin/admin-api";
import {
  DataTableShell,
  EmptyState,
  StatusPill,
} from "@/components/spaces";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function OrgsTable({ items }: { items: AdminOrg[] }) {
  if (items.length === 0) {
    return (
      <EmptyState
        icon={Building2}
        title="Aucune organisation"
        description="Aucune organisation n'est encore enregistrée sur cette instance."
      />
    );
  }

  return (
    <DataTableShell>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Code</TableHead>
            <TableHead>Nom</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Pays</TableHead>
            <TableHead>Statut</TableHead>
            <TableHead className="text-right">Utilisateurs</TableHead>
            <TableHead className="text-right">Citoyens</TableHead>
            <TableHead className="text-right">Demandes</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((org) => (
            <TableRow key={org.id}>
              <TableCell className="font-medium text-brand-deep">{org.code}</TableCell>
              <TableCell>{org.name}</TableCell>
              <TableCell className="text-muted-foreground">{org.kind}</TableCell>
              <TableCell>{org.country_code}</TableCell>
              <TableCell>
                <StatusPill status={org.is_active ? "active" : "suspended"} />
              </TableCell>
              <TableCell className="text-right tabular-nums">{org.users}</TableCell>
              <TableCell className="text-right tabular-nums">{org.citizens}</TableCell>
              <TableCell className="text-right tabular-nums">
                {org.submitted}
                <span className="text-muted-foreground">/{org.applications}</span>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </DataTableShell>
  );
}
