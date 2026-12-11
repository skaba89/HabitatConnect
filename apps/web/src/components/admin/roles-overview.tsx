"use client";

import { ShieldCheck } from "lucide-react";

import type { AdminRole } from "@/components/admin/admin-api";
import {
  DataTableShell,
  EmptyState,
} from "@/components/spaces";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function parsePermissions(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.map(String);
    }
  } catch {
    /* ignore */
  }
  return raw ? [raw] : [];
}

export function RolesOverview({ items }: { items: AdminRole[] }) {
  if (items.length === 0) {
    return (
      <EmptyState
        icon={ShieldCheck}
        title="Aucun rôle"
        description="Aucun rôle n'est défini pour l'organisation courante."
      />
    );
  }

  return (
    <DataTableShell>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Code</TableHead>
            <TableHead>Libellé</TableHead>
            <TableHead>Permissions</TableHead>
            <TableHead className="text-right">Assignations</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((role) => {
            const perms = parsePermissions(role.permissions);
            return (
              <TableRow key={role.id}>
                <TableCell className="font-medium text-brand-deep">
                  {role.code}
                </TableCell>
                <TableCell>
                  <div>{role.name}</div>
                  {role.description ? (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {role.description}
                    </p>
                  ) : null}
                </TableCell>
                <TableCell>
                  <div className="flex max-w-md flex-wrap gap-1">
                    {perms.length === 0 ? (
                      <span className="text-sm text-muted-foreground">—</span>
                    ) : (
                      perms.slice(0, 8).map((p) => (
                        <span
                          key={`${role.id}-${p}`}
                          className="rounded-md border border-border/70 bg-white/70 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                        >
                          {p}
                        </span>
                      ))
                    )}
                    {perms.length > 8 ? (
                      <span className="text-[11px] text-muted-foreground">
                        +{perms.length - 8}
                      </span>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {role.assigned_users}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </DataTableShell>
  );
}
