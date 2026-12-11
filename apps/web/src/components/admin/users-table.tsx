"use client";

import { Users } from "lucide-react";

import type { AdminUser } from "@/components/admin/admin-api";
import { spaceLabel } from "@/lib/auth-store";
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

function formatLogin(value?: string | null) {
  if (!value) return "—";
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      dateStyle: "short",
      timeStyle: "short",
      timeZone: "Africa/Conakry",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

export function UsersTable({ items }: { items: AdminUser[] }) {
  if (items.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title="Aucun utilisateur"
        description="Aucun compte n'est visible pour cette organisation."
      />
    );
  }

  return (
    <DataTableShell>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nom</TableHead>
            <TableHead>Coordonnées</TableHead>
            <TableHead>Organisation</TableHead>
            <TableHead>Espace</TableHead>
            <TableHead>Rôles</TableHead>
            <TableHead>Statut</TableHead>
            <TableHead>Dernière connexion</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((u) => (
            <TableRow key={u.id}>
              <TableCell>
                <div className="font-medium text-brand-deep">{u.full_name}</div>
                {u.is_superadmin ? (
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Superadmin
                  </p>
                ) : null}
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">
                <div>{u.email || "—"}</div>
                <div className="text-xs">{u.phone || ""}</div>
              </TableCell>
              <TableCell className="text-sm">
                <div>{u.organization_code || "—"}</div>
                <div className="text-xs text-muted-foreground">
                  {u.organization_name || ""}
                </div>
              </TableCell>
              <TableCell>{spaceLabel(u.space)}</TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-1">
                  {(u.roles.length ? u.roles : ["—"]).map((role) => (
                    <span
                      key={`${u.id}-${role}`}
                      className="rounded-md border border-border/80 bg-secondary/50 px-1.5 py-0.5 text-[11px] text-foreground/80"
                    >
                      {role}
                    </span>
                  ))}
                </div>
              </TableCell>
              <TableCell>
                <StatusPill status={u.is_active ? "active" : "suspended"} />
              </TableCell>
              <TableCell className="text-sm text-muted-foreground tabular-nums">
                {formatLogin(u.last_login_at)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </DataTableShell>
  );
}
