"use client";

import Link from "next/link";
import { startTransition, useEffect, useState } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import { useSessionToken } from "@/hooks/use-session-token";

type Application = {
  id: string;
  reference: string;
  status: string;
  desired_region: string | null;
  eligibility_status: string;
  is_submitted: boolean;
};

export default function CitizenHomePage() {
  const token = useSessionToken();
  const [apps, setApps] = useState<Application[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    void (async () => {
      try {
        const data = await apiFetch<Application[]>("/api/v1/applications/mine", {
          token,
        });
        if (cancelled) return;
        startTransition(() => {
          setApps(data);
          setLoading(false);
        });
      } catch (e) {
        if (cancelled) return;
        startTransition(() => {
          setError(e instanceof Error ? e.message : "Erreur");
          setLoading(false);
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <AppShell title="Espace citoyen">
      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-2xl border border-border bg-white/80 p-6 shadow-sm">
          <h2 className="font-heading text-xl font-semibold">Vos démarches</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Suivez vos demandes de logement et préparez votre simulation
            financière.
          </p>
          <div className="mt-6 space-y-3">
            {loading && <p className="text-sm text-muted-foreground">Chargement…</p>}
            {error && <p className="text-sm text-destructive">{error}</p>}
            {!loading && !error && apps.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Aucune demande pour le moment.
              </p>
            )}
            {apps.map((app) => (
              <div
                key={app.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/80 px-4 py-3"
              >
                <div>
                  <div className="font-medium">{app.reference}</div>
                  <div className="text-xs text-muted-foreground">
                    {app.desired_region || "Région non précisée"}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Badge variant="secondary">{app.status}</Badge>
                  <Badge variant="outline">{app.eligibility_status}</Badge>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button render={<Link href="/citoyen/demandes" />}>Gérer mes demandes</Button>
            <Button variant="outline" render={<Link href="/citoyen/simulation" />}>
              Simuler un financement
            </Button>
          </div>
        </section>
        <aside className="rounded-2xl border border-border bg-[linear-gradient(165deg,#102B29,#24775A)] p-6 text-white">
          <h3 className="font-heading text-lg font-semibold">Rappel</h3>
          <p className="mt-3 text-sm text-white/80">
            Cet environnement utilise exclusivement des données synthétiques.
            Les procédures internes d&apos;une agence publique réelle doivent
            être validées institutionnellement avant tout déploiement métier.
          </p>
        </aside>
      </div>
    </AppShell>
  );
}
