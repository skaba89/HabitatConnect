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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { API_BASE } from "@/lib/api";
import { useSessionToken } from "@/hooks/use-session-token";

type Doc = {
  id: string;
  title: string;
  doc_type: string;
  status: string;
  original_filename: string;
  created_at: string;
};

export default function CitizenDocumentsPage() {
  const token = useSessionToken();
  const [docs, setDocs] = useState<Doc[]>([]);
  const [title, setTitle] = useState("Pièce d'identité");
  const [docType, setDocType] = useState("kyc_id");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [listLoading, setListLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const refresh = useCallback(async (accessToken: string) => {
    setListLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/v1/documents/mine`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error(await res.text());
      const data = (await res.json()) as Doc[];
      startTransition(() => {
        setDocs(data);
        setListLoading(false);
      });
    } catch (e) {
      startTransition(() => {
        setError(e instanceof Error ? e.message : "Erreur");
        setListLoading(false);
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

  async function onUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !file) return;
    setLoading(true);
    try {
      const body = new FormData();
      body.append("doc_type", docType);
      body.append("title", title);
      body.append("file", file);
      const res = await fetch(`${API_BASE}/api/v1/documents/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Échec du téléversement");
      }
      toast.success("Document téléversé");
      setFile(null);
      await refresh(token);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell title="Documents et KYC">
      <SectionReveal>
        <PageHeader
          eyebrow="Citoyen"
          title="Documents et KYC"
          description="Téléversez vos pièces (PDF/JPEG/PNG). Les documents KYC passent en revue humaine — aucune validation automatique définitive."
        />
      </SectionReveal>

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <SectionReveal delayMs={40}>
          <SectionPanel>
            <form onSubmit={onUpload} className="space-y-4">
              <div className="space-y-2">
                <Label>Type</Label>
                <Input value={docType} onChange={(e) => setDocType(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Titre</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Fichier</Label>
                <Input
                  type="file"
                  accept=".pdf,image/png,image/jpeg,image/webp"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </div>
              <Button type="submit" disabled={loading || !file}>
                {loading ? "Envoi…" : "Téléverser"}
              </Button>
            </form>
          </SectionPanel>
        </SectionReveal>

        <SectionReveal delayMs={90}>
          <SectionPanel>
            <FilterBar
              query={query}
              onQueryChange={setQuery}
              placeholder="Filtrer les documents…"
            />
            {listLoading && <LoadingState />}
            {!listLoading && error && (
              <ErrorState
                description={error}
                onRetry={() => token && void refresh(token)}
              />
            )}
            {!listLoading && !error && filtered.length === 0 && (
              <EmptyState
                title="Aucun document"
                description="Déposez vos pièces d'identité et justificatifs pour accélérer l'instruction."
              />
            )}
            {!listLoading && !error && filtered.length > 0 && (
              <DataTableShell>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Titre</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Statut</TableHead>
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
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </DataTableShell>
            )}
          </SectionPanel>
        </SectionReveal>
      </div>
    </AppShell>
  );
}
