"use client";

import { startTransition, useEffect, useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/app-shell";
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

  async function refresh(accessToken: string) {
    const data = await apiFetch<Claim[]>("/api/v1/claims/mine", { token: accessToken });
    startTransition(() => setClaims(data));
  }

  useEffect(() => {
    if (!token) return;
    void refresh(token).catch((e) => toast.error(e.message));
  }, [token]);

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
      <div className="grid gap-8 lg:grid-cols-2">
        <form
          onSubmit={onSubmit}
          className="space-y-4 rounded-2xl border border-border bg-white/80 p-6"
        >
          <div className="space-y-2">
            <Label>Type</Label>
            <Input value={claimType} onChange={(e) => setClaimType(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Objet</Label>
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label>Message</Label>
            <Textarea value={body} onChange={(e) => setBody(e.target.value)} required />
          </div>
          <Button type="submit" disabled={loading}>
            {loading ? "Envoi…" : "Déposer"}
          </Button>
        </form>
        <div className="space-y-3 rounded-2xl border border-border bg-white/80 p-6">
          {claims.map((c) => (
            <div key={c.id} className="rounded-xl border border-border/80 p-4">
              <div className="font-medium">{c.subject}</div>
              <div className="text-xs text-muted-foreground">
                {c.claim_type} · {c.status}
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{c.body}</p>
            </div>
          ))}
          {claims.length === 0 && (
            <p className="text-sm text-muted-foreground">Aucune réclamation.</p>
          )}
        </div>
      </div>
    </AppShell>
  );
}
