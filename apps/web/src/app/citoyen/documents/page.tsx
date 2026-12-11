"use client";

import { startTransition, useEffect, useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/app-shell";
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

  async function refresh(accessToken: string) {
    const res = await fetch("/api/v1/documents/mine", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) throw new Error(await res.text());
    const data = (await res.json()) as Doc[];
    startTransition(() => setDocs(data));
  }

  useEffect(() => {
    if (!token) return;
    void refresh(token).catch((e) => toast.error(e.message));
  }, [token]);

  async function onUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !file) return;
    setLoading(true);
    try {
      const body = new FormData();
      body.append("doc_type", docType);
      body.append("title", title);
      body.append("file", file);
      const res = await fetch("/api/v1/documents/upload", {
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
      <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <form
          onSubmit={onUpload}
          className="space-y-4 rounded-2xl border border-border bg-white/80 p-6"
        >
          <p className="text-sm text-muted-foreground">
            Téléversez vos pièces (PDF/JPEG/PNG). Les documents KYC passent en
            revue humaine — aucune validation automatique définitive.
          </p>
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

        <div className="rounded-2xl border border-border bg-white/80 p-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Titre</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Statut</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {docs.map((d) => (
                <TableRow key={d.id}>
                  <TableCell>{d.title}</TableCell>
                  <TableCell>{d.doc_type}</TableCell>
                  <TableCell>{d.status}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {docs.length === 0 && (
            <p className="mt-4 text-sm text-muted-foreground">Aucun document.</p>
          )}
        </div>
      </div>
    </AppShell>
  );
}
