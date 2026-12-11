"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import Link from "next/link";

import { AppShell } from "@/components/layout/app-shell";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  SectionPanel,
  SectionReveal,
} from "@/components/spaces";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import { useSessionToken } from "@/hooks/use-session-token";

type Stats = {
  organizations: number;
  users: number;
  citizens: number;
  applications: number;
  submitted_applications: number;
  audit_events: number;
};

export default function DirectionDashboardPage() {
  const token = useSessionToken();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (accessToken: string) => {
    try {
      const data = await apiFetch<Stats>("/api/v1/admin/dashboard", {
        token: accessToken,
      });
      startTransition(() => {
        setStats(data);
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

  const focusMetrics = stats
    ? [
        {
          label: "Demandes soumises",
          value: stats.submitted_applications,
          hint: `sur ${stats.applications} dossiers au total`,
        },
        {
          label: "Citoyens suivis",
          value: stats.citizens,
          hint: `${stats.users} utilisateurs dans l'organisation`,
        },
        {
          label: "Événements d'audit",
          value: stats.audit_events,
          hint: "Traçabilité des actions sensibles",
        },
      ]
    : [];

  return (
    <AppShell title="Cockpit direction">
      <SectionReveal>
        <PageHeader
          eyebrow="Pilotage"
          title="Cockpit direction"
          description="Indicateurs synthétiques de l'organisation de démonstration. Non représentatifs d'une production institutionnelle."
          actions={
            <Button variant="outline" render={<Link href="/direction/audit" />}>
              Journal d&apos;audit
            </Button>
          }
        />
      </SectionReveal>

      <SectionReveal delayMs={50}>
        <SectionPanel>
          {loading && <LoadingState rows={3} />}
          {!loading && error && (
            <ErrorState
              description={error}
              onRetry={() => {
                setLoading(true);
                if (token) void load(token);
              }}
            />
          )}
          {!loading && !error && !stats && (
            <EmptyState
              title="Pas d'indicateurs"
              description="Le tableau de bord direction n'a renvoyé aucune donnée."
            />
          )}
          {!loading && !error && stats && (
            <div className="grid gap-6 lg:grid-cols-3">
              {focusMetrics.map((metric) => (
                <div key={metric.label} className="border-l-2 border-brand/40 pl-4">
                  <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                    {metric.label}
                  </div>
                  <div className="mt-2 font-heading text-3xl font-semibold text-brand-deep">
                    {metric.value}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{metric.hint}</p>
                </div>
              ))}
            </div>
          )}
        </SectionPanel>
      </SectionReveal>
    </AppShell>
  );
}
