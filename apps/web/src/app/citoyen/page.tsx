"use client";

import Link from "next/link";
import { startTransition, useCallback, useEffect, useState } from "react";
import { ArrowRight, FileText, Wallet } from "lucide-react";

import { AppShell } from "@/components/layout/app-shell";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  SectionPanel,
  SectionReveal,
  StatusPill,
  WorkflowTimeline,
} from "@/components/spaces";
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

  const load = useCallback(async (accessToken: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<Application[]>("/api/v1/applications/mine", {
        token: accessToken,
      });
      startTransition(() => {
        setApps(data);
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

  const latest = apps[0];

  return (
    <AppShell title="Espace citoyen">
      <SectionReveal>
        <PageHeader
          eyebrow="Parcours citoyen · DSIG"
          title="Vos démarches logement"
          description="Suivez vos demandes, préparez le financement et déposez vos pièces. Données synthétiques de démonstration."
          actions={
            <>
              <Button render={<Link href="/citoyen/demandes" />}>
                Gérer mes demandes
              </Button>
              <Button variant="outline" render={<Link href="/citoyen/simulation" />}>
                Simuler un financement
              </Button>
            </>
          }
        />
      </SectionReveal>

      <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        <SectionReveal delayMs={60}>
          <SectionPanel>
            <div className="mb-5 flex items-center justify-between gap-3">
              <h3 className="font-heading text-lg font-semibold">Demandes en cours</h3>
              <Button
                variant="ghost"
                size="sm"
                render={<Link href="/citoyen/demandes" />}
              >
                Tout voir
                <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            </div>

            {loading && <LoadingState label="Chargement des demandes…" />}
            {!loading && error && (
              <ErrorState
                title="Impossible de charger vos demandes"
                description={error}
                onRetry={() => token && void load(token)}
              />
            )}
            {!loading && !error && apps.length === 0 && (
              <EmptyState
                icon={FileText}
                title="Aucune demande pour le moment"
                description="Créez une demande de logement pour démarrer votre parcours d'accession."
                action={
                  <Button render={<Link href="/citoyen/demandes" />}>
                    Créer une demande
                  </Button>
                }
              />
            )}
            {!loading && !error && apps.length > 0 && (
              <ul className="divide-y divide-border/70">
                {apps.slice(0, 5).map((app) => (
                  <li
                    key={app.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-foreground">{app.reference}</div>
                      <div className="text-xs text-muted-foreground">
                        {app.desired_region || "Région non précisée"}
                        {app.is_submitted ? " · Soumise" : " · Brouillon"}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <StatusPill status={app.status} />
                      <StatusPill status={app.eligibility_status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </SectionPanel>
        </SectionReveal>

        <SectionReveal delayMs={120}>
          <SectionPanel className="bg-[linear-gradient(165deg,#102B29_0%,#1a4a40_55%,#24775A_100%)] text-white shadow-none">
            <h3 className="font-heading text-lg font-semibold">Étapes du parcours</h3>
            <p className="mt-1 text-sm text-white/70">
              Vision institutionnelle HabitaLink 360 — validation humaine à chaque étape clé.
            </p>
            <div className="mt-5 [&_li_span.absolute]:bg-white/20 [&_p]:text-white/65 [&_div.text-sm]:text-white">
              <WorkflowTimeline
                steps={[
                  {
                    id: "1",
                    label: "Profil & KYC",
                    detail: "Pièces d'identité et situation socio-économique",
                    state: "done",
                  },
                  {
                    id: "2",
                    label: "Demande de logement",
                    detail: latest
                      ? `Réf. ${latest.reference}`
                      : "Créer votre première demande",
                    state: latest ? "current" : "todo",
                  },
                  {
                    id: "3",
                    label: "Financement",
                    detail: "Simulation puis dossier de prêt",
                    state: "todo",
                  },
                  {
                    id: "4",
                    label: "Instruction",
                    detail: "Éligibilité et revue documentaire",
                    state: "todo",
                  },
                ]}
              />
            </div>
            <Button
              className="mt-2 w-full border-white/20 bg-white/10 text-white hover:bg-white/20"
              variant="outline"
              render={<Link href="/citoyen/financement" />}
            >
              <Wallet className="mr-2 h-4 w-4" />
              Ouvrir le financement
            </Button>
          </SectionPanel>
        </SectionReveal>
      </div>
    </AppShell>
  );
}
