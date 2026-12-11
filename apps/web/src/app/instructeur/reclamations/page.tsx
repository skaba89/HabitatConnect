"use client";

import { startTransition, useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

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
  StatusPill,
} from "@/components/spaces";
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const refresh = useCallback(async (accessToken: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<Claim[]>("/api/v1/claims/inbox", {
        token: accessToken,
      });
      startTransition(() => {
        setClaims(data);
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
    void refresh(token);
  }, [token, refresh]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return claims;
    return claims.filter(
      (c) =>
        c.subject.toLowerCase().includes(q) ||
        c.claim_type.toLowerCase().includes(q) ||
        c.status.toLowerCase().includes(q),
    );
  }, [claims, query]);

  async function resolve(id: string) {
    if (!token) return;
    try {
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
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    }
  }

  return (
    <AppShell title="Réclamations">
      <SectionReveal>
        <PageHeader
          eyebrow="Instruction"
          title="File des réclamations"
          description="Traitement humain des recours et demandes d'information."
        />
      </SectionReveal>

      <SectionReveal delayMs={50}>
        <SectionPanel>
          <FilterBar
            query={query}
            onQueryChange={setQuery}
            placeholder="Objet, type, statut…"
          />
          {loading && <LoadingState />}
          {!loading && error && (
            <ErrorState
              description={error}
              onRetry={() => token && void refresh(token)}
            />
          )}
          {!loading && !error && filtered.length === 0 && (
            <EmptyState
              title="Aucune réclamation"
              description="La file est vide pour les filtres sélectionnés."
            />
          )}
          {!loading && !error && filtered.length > 0 && (
            <DataTableShell>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Objet</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-medium">{c.subject}</TableCell>
                      <TableCell>{c.claim_type}</TableCell>
                      <TableCell>
                        <StatusPill status={c.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        {c.status !== "resolved" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => resolve(c.id)}
                          >
                            Résoudre
                          </Button>
                        )}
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
