"use client";

import { startTransition, useCallback, useEffect, useMemo, useState } from "react";

import { AppShell } from "@/components/layout/app-shell";
import {
  DataTableShell,
  EmptyState,
  ErrorState,
  FilterBar,
  LoadingState,
  PageHeader,
  SectionPanel,
  SectionReveal,
} from "@/components/spaces";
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

type AuditRow = {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  created_at: string;
};

export default function AuditPage() {
  const token = useSessionToken();
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const load = useCallback(async (accessToken: string) => {
    try {
      const data = await apiFetch<AuditRow[]>("/api/v1/admin/audit", {
        token: accessToken,
      });
      startTransition(() => {
        setRows(data);
        setError(null);
        setLoading(false);
      });
    } catch (e) {
      startTransition(() => {
        setError(e instanceof Error ? e.message : "Erreur");
        setLoading(false);
      });
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    void load(token);
  }, [token, load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (row) =>
        row.action.toLowerCase().includes(q) ||
        row.entity_type.toLowerCase().includes(q) ||
        (row.entity_id || "").toLowerCase().includes(q),
    );
  }, [rows, query]);

  return (
    <AppShell title="Journal d'audit">
      <SectionReveal>
        <PageHeader
          eyebrow="Pilotage"
          title="Journal d'audit"
          description="Traçabilité des actions sensibles — lecture seule pour la direction."
        />
      </SectionReveal>

      <SectionReveal delayMs={50}>
        <SectionPanel>
          <FilterBar
            query={query}
            onQueryChange={setQuery}
            placeholder="Action, entité, identifiant…"
          />
          {loading && <LoadingState />}
          {!loading && error && (
            <ErrorState
              description={error}
              onRetry={() => {
                setLoading(true);
                if (token) void load(token);
              }}
            />
          )}
          {!loading && !error && filtered.length === 0 && (
            <EmptyState
              title="Aucun événement"
              description="Le journal d'audit est vide pour ces filtres."
            />
          )}
          {!loading && !error && filtered.length > 0 && (
            <DataTableShell>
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
                  {filtered.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>
                        {new Date(row.created_at).toLocaleString("fr-FR")}
                      </TableCell>
                      <TableCell className="font-medium">{row.action}</TableCell>
                      <TableCell>{row.entity_type}</TableCell>
                      <TableCell className="font-mono text-xs">
                        {row.entity_id || "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </DataTableShell>
          )}
        </SectionPanel>
      </SectionReveal>
    </AppShell>
  );
}
