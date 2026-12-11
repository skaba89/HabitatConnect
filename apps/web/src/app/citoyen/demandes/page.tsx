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
import { apiFetch } from "@/lib/api";
import { loadSession } from "@/lib/auth-store";
import { useSessionToken } from "@/hooks/use-session-token";

type Application = {
  id: string;
  reference: string;
  status: string;
  desired_typology: string | null;
  desired_region: string | null;
  desired_commune: string | null;
  requested_amount_gnf: string | null;
  is_submitted: boolean;
};

export default function CitizenApplicationsPage() {
  const [apps, setApps] = useState<Application[]>([]);
  const [typology, setTypology] = useState("T3");
  const [region, setRegion] = useState("Conakry");
  const [commune, setCommune] = useState("Sonfonia");
  const [amount, setAmount] = useState("250000000");
  const [loading, setLoading] = useState(false);

  async function refresh(accessToken: string) {
    const data = await apiFetch<Application[]>("/api/v1/applications/mine", {
      token: accessToken,
    });
    startTransition(() => setApps(data));
  }

  const token = useSessionToken();

  useEffect(() => {
    if (!token) return;
    void refresh(token).catch((e) => toast.error(e.message));
  }, [token]);

  async function createApp(e: React.FormEvent) {
    e.preventDefault();
    const session = loadSession();
    if (!session) return;
    setLoading(true);
    try {
      await apiFetch("/api/v1/applications", {
        method: "POST",
        token: session.access_token,
        body: JSON.stringify({
          desired_typology: typology,
          desired_region: region,
          desired_commune: commune,
          requested_amount_gnf: amount,
        }),
      });
      toast.success("Demande créée");
      await refresh(session.access_token);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }

  async function submitApp(id: string) {
    const session = loadSession();
    if (!session) return;
    try {
      await apiFetch(`/api/v1/applications/${id}/submit`, {
        method: "POST",
        token: session.access_token,
      });
      toast.success("Demande soumise");
      await refresh(session.access_token);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    }
  }

  return (
    <AppShell title="Mes demandes de logement">
      <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <form
          onSubmit={createApp}
          className="space-y-4 rounded-2xl border border-border bg-white/80 p-6"
        >
          <h2 className="font-heading text-lg font-semibold">Nouvelle demande</h2>
          <div className="space-y-2">
            <Label>Typologie</Label>
            <Input value={typology} onChange={(e) => setTypology(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Région</Label>
            <Input value={region} onChange={(e) => setRegion(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Commune / site</Label>
            <Input value={commune} onChange={(e) => setCommune(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Montant demandé (GNF)</Label>
            <Input value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <Button type="submit" disabled={loading}>
            {loading ? "Création…" : "Enregistrer le brouillon"}
          </Button>
        </form>

        <div className="rounded-2xl border border-border bg-white/80 p-6">
          <h2 className="mb-4 font-heading text-lg font-semibold">Historique</h2>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Référence</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>Localisation</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {apps.map((app) => (
                <TableRow key={app.id}>
                  <TableCell className="font-medium">{app.reference}</TableCell>
                  <TableCell>{app.status}</TableCell>
                  <TableCell>
                    {app.desired_region} / {app.desired_commune}
                  </TableCell>
                  <TableCell>
                    {!app.is_submitted && (
                      <Button size="sm" variant="outline" onClick={() => submitApp(app.id)}>
                        Soumettre
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {apps.length === 0 && (
            <p className="mt-4 text-sm text-muted-foreground">Aucune demande.</p>
          )}
        </div>
      </div>
    </AppShell>
  );
}
