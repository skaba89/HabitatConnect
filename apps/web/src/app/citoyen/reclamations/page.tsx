"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/app-shell";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  SectionPanel,
  SectionReveal,
  StatusPill,
} from "@/components/spaces";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/api";
import { useSessionToken } from "@/hooks/use-session-token";

type Claim = {
  id: string;
  claim_type: string;
  subject: string;
  status: string;
  body: string;
  created_at: string;
};

export default function CitizenClaimsPage() {
  const token = useSessionToken();
  const [claims, setClaims] = useState<Claim[]>([]);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [claimType, setClaimType] = useState("information");
  const [loading, setLoading] = useState(false);
  const [listLoading, setListLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async (accessToken: string) => {
    setListLoading(true);
    setError(null);
    try {
      const data = await apiFetch<Claim[]>("/api/v1/claims/mine", { token: accessToken });
      startTransition(() => {
        setClaims(data);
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

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setLoading(true);
    try {
      await apiFetch("/api/v1/claims", {
        method: "POST",
        token,
        body: JSON.stringify({
          claim_type: claimType,
          subject,
          body,
        }),
      });
      toast.success("Réclamation enregistrée");
      setSubject("");
      setBody("");
      await refresh(token);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell title="Réclamations et recours">
      <SectionReveal>
        <PageHeader
          eyebrow="Citoyen"
          title="Réclamations et recours"
          description="Déposez une demande d'information ou un recours. Le suivi reste sous contrôle humain."
        />
      </SectionReveal>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionReveal delayMs={40}>
          <SectionPanel>
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Type</Label>
                <Input value={claimType} onChange={(e) => setClaimType(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Objet</Label>
                <Input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Message</Label>
                <Textarea value={body} onChange={(e) => setBody(e.target.value)} required />
              </div>
              <Button type="submit" disabled={loading}>
                {loading ? "Envoi…" : "Déposer"}
              </Button>
            </form>
          </SectionPanel>
        </SectionReveal>

        <SectionReveal delayMs={90}>
          <SectionPanel>
            {listLoading && <LoadingState />}
            {!listLoading && error && (
              <ErrorState
                description={error}
                onRetry={() => token && void refresh(token)}
              />
            )}
            {!listLoading && !error && claims.length === 0 && (
              <EmptyState
                title="Aucune réclamation"
                description="Vos échanges avec l'instruction apparaîtront ici."
              />
            )}
            {!listLoading && !error && claims.length > 0 && (
              <ul className="space-y-3">
                {claims.map((c) => (
                  <li key={c.id} className="rounded-xl border border-border/80 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="font-medium">{c.subject}</div>
                      <StatusPill status={c.status} />
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">{c.claim_type}</div>
                    <p className="mt-2 text-sm text-muted-foreground">{c.body}</p>
                  </li>
                ))}
              </ul>
            )}
          </SectionPanel>
        </SectionReveal>
      </div>
    </AppShell>
  );
}
