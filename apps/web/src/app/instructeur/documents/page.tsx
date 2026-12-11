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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const refresh = useCallback(async (accessToken: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<Doc[]>("/api/v1/documents/inbox", {
        token: accessToken,
      });
      startTransition(() => {
        setDocs(data);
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
    if (!q) return docs;
    return docs.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.doc_type.toLowerCase().includes(q) ||
        d.status.toLowerCase().includes(q),
    );
  }, [docs, query]);

  async function review(id: string, status: "accepted" | "rejected") {
    if (!token) return;
    try {
      await apiFetch(`/api/v1/documents/${id}/review`, {
        method: "POST",
        token,
        body: JSON.stringify({
          status,
          review_notes:
            status === "accepted"
              ? "Accepté après contrôle humain"
              : "Pièce non conforme",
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
      <SectionReveal>
        <PageHeader
          eyebrow="Instruction"
          title="GED / revue KYC"
          description="Contrôle humain des pièces déposées. Aucune acceptation automatique définitive."
        />
      </SectionReveal>

      <SectionReveal delayMs={50}>
        <SectionPanel>
          <FilterBar
            query={query}
            onQueryChange={setQuery}
            placeholder="Titre, type, statut…"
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
              title="Aucune pièce en attente"
              description="Les documents soumis par les citoyens apparaîtront dans cette file."
            />
          )}
          {!loading && !error && filtered.length > 0 && (
            <DataTableShell>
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
                  {filtered.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell className="font-medium">{d.title}</TableCell>
                      <TableCell>{d.doc_type}</TableCell>
                      <TableCell>
                        <StatusPill status={d.status} />
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => review(d.id, "accepted")}
                          >
                            Accepter
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => review(d.id, "rejected")}
                          >
                            Rejeter
                          </Button>
                        </div>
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
