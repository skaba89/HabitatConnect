"use client";

import { Cable, RadioTower } from "lucide-react";

import type {
  IntegrationItem,
  IntegrationsResponse,
} from "@/components/admin/admin-api";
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

function statusForIntegration(item: IntegrationItem) {
  if (item.live_enabled) return "active";
  const key = item.status.toLowerCase();
  if (key.includes("stub") || key.includes("ready") || key === "configured") {
    return "pending";
  }
  if (key.includes("error") || key.includes("down")) return "rejected";
  if (key.includes("disabled") || key.includes("off")) return "suspended";
  return key || "pending";
}

export function IntegrationHealthPanel({
  data,
  unavailable,
}: {
  data: IntegrationsResponse;
  unavailable?: boolean;
}) {
  if (unavailable) {
    return (
      <EmptyState
        icon={Cable}
        title="Registre d'intégrations indisponible"
        description="L'endpoint /api/v1/integrations n'est pas encore déployé sur cette instance. Le panneau reste prêt — aucun adaptateur n'est présenté comme live."
      />
    );
  }

  const items = data.integrations || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-xl border border-border/70 bg-secondary/30 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg bg-brand-deep/10 text-brand-deep">
            <RadioTower className="h-4 w-4" aria-hidden />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">
              Santé des adaptateurs
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              {data.disclaimer ||
                "Adaptateurs stub — zero réseau live par défaut. Aucun mock ne doit être présenté comme intégration réelle."}
            </p>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
            Live master
          </p>
          <p className="mt-1 text-sm font-medium text-brand-deep">
            {data.live_master_enabled ? "Activé" : "Désactivé"}
          </p>
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Cable}
          title="Aucun adaptateur enregistré"
          description="Le registre est vide. Les contrats d'interopérabilité seront visibles ici dès qu'ils seront déployés."
        />
      ) : (
        <DataTableShell>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Adaptateur</TableHead>
                <TableHead>Catégorie</TableHead>
                <TableHead>Protocole</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>Live</TableHead>
                <TableHead>Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <div className="font-medium text-brand-deep">{item.name}</div>
                    <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                      {item.id}
                    </p>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {item.category}
                  </TableCell>
                  <TableCell className="text-sm">{item.protocol}</TableCell>
                  <TableCell>
                    <StatusPill status={statusForIntegration(item)} />
                  </TableCell>
                  <TableCell>
                    <StatusPill
                      status={item.live_enabled ? "active" : "suspended"}
                    />
                  </TableCell>
                  <TableCell className="max-w-xs text-xs leading-relaxed text-muted-foreground">
                    {item.notes || "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DataTableShell>
      )}
    </div>
  );
}
