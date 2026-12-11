"use client";

import Link from "next/link";
import { useEffect, useState, startTransition } from "react";
import { Building2, Cable, ShieldCheck, Users } from "lucide-react";

import {
  AdminMetric,
  AdminNav,
  fetchAdminDashboard,
  listAdminOrgs,
  listAdminRoles,
  listAdminUsers,
  listIntegrations,
  type AdminDashboard,
} from "@/components/admin";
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
import { useSessionToken } from "@/hooks/use-session-token";

export default function AdminHomePage() {
  const token = useSessionToken();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dashboard, setDashboard] = useState<AdminDashboard | null>(null);
  const [orgCount, setOrgCount] = useState(0);
  const [userCount, setUserCount] = useState(0);
  const [roleCount, setRoleCount] = useState(0);
  const [integrationCount, setIntegrationCount] = useState(0);
  const [integrationsUnavailable, setIntegrationsUnavailable] = useState(false);

  async function load(accessToken: string) {
    const [dash, orgs, users, roles, integrations] = await Promise.all([
      fetchAdminDashboard(accessToken),
      listAdminOrgs(accessToken),
      listAdminUsers(accessToken),
      listAdminRoles(accessToken),
      listIntegrations(accessToken),
    ]);

    const firstError =
      dash.error || orgs.error || users.error || roles.error || null;

    startTransition(() => {
      setDashboard(dash.data);
      setOrgCount(orgs.data.length || dash.data?.organizations || 0);
      setUserCount(users.data.length || dash.data?.users || 0);
      setRoleCount(roles.data.length);
      setIntegrationCount(integrations.data.integrations?.length || 0);
      setIntegrationsUnavailable(integrations.unavailable);
      setError(firstError);
      setLoading(false);
    });
  }

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    void (async () => {
      await load(token);
      if (cancelled) return;
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  function retry() {
    if (!token) return;
    setLoading(true);
    setError(null);
    void load(token);
  }

  return (
    <AppShell title="Console d'administration">
      <SectionReveal>
        <PageHeader
          eyebrow="Administration · HabitaLink 360"
          title="Synthèse ops multi-org"
          description="Vue institutionnelle des organisations, comptes, rôles et santé des intégrations — données de démonstration, sans revendication d'intégration live."
          actions={
            <Button
              variant="outline"
              render={<Link href="/admin/integrations" />}
            >
              Santé intégrations
            </Button>
          }
        />
      </SectionReveal>
      <AdminNav />

      <SectionReveal delayMs={50}>
        <SectionPanel>
          {loading && <LoadingState label="Chargement de la synthèse admin…" rows={4} />}
          {!loading && error && (
            <ErrorState description={error} onRetry={retry} />
          )}
          {!loading && !error && !dashboard && (
            <EmptyState
              icon={Building2}
              title="Tableau de bord indisponible"
              description="L'API admin n'a pas renvoyé de synthèse. Réessayez ou vérifiez le déploiement."
              action={
                <Button variant="outline" onClick={retry}>
                  Réessayer
                </Button>
              }
            />
          )}
          {!loading && !error && dashboard && (
            <div className="space-y-8">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <AdminMetric
                  label="Organisations"
                  value={orgCount || dashboard.organizations}
                  hint="Instances SaaS visibles"
                />
                <AdminMetric
                  label="Utilisateurs"
                  value={userCount || dashboard.users}
                  hint={`${dashboard.citizens} profils citoyens (org courante)`}
                />
                <AdminMetric
                  label="Demandes"
                  value={dashboard.applications}
                  hint={`${dashboard.submitted_applications} soumises`}
                />
                <AdminMetric
                  label="Événements d'audit"
                  value={dashboard.audit_events}
                  hint="Journal org courante"
                />
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <QuickLink
                  href="/admin/organisations"
                  icon={Building2}
                  title="Organisations"
                  detail={`${orgCount || dashboard.organizations} fiche(s)`}
                />
                <QuickLink
                  href="/admin/utilisateurs"
                  icon={Users}
                  title="Utilisateurs"
                  detail={`${userCount || dashboard.users} compte(s)`}
                />
                <QuickLink
                  href="/admin/roles"
                  icon={ShieldCheck}
                  title="Rôles"
                  detail={
                    roleCount
                      ? `${roleCount} rôle(s) définis`
                      : "Catalogue RBAC org"
                  }
                />
              </div>

              <div className="rounded-xl border border-dashed border-border/80 bg-white/50 px-4 py-4 dark:bg-card/40">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-brand">
                    <Cable className="h-4 w-4" aria-hidden />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground">
                      Intégrations
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {integrationsUnavailable
                        ? "Registre /api/v1/integrations non déployé — panneau soft-empty."
                        : `${integrationCount} adaptateur(s) dans le registre (stubs, live désactivé par défaut).`}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    render={<Link href="/admin/integrations" />}
                  >
                    Ouvrir
                  </Button>
                </div>
              </div>
            </div>
          )}
        </SectionPanel>
      </SectionReveal>
    </AppShell>
  );
}

function QuickLink({
  href,
  icon: Icon,
  title,
  detail,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  detail: string;
}) {
  return (
    <Link
      href={href}
      className="group rounded-xl border border-border/70 bg-secondary/25 px-4 py-4 transition-colors hover:border-brand/30 hover:bg-brand/[0.04]"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-deep/10 text-brand-deep transition-colors group-hover:bg-brand-deep group-hover:text-white">
          <Icon className="h-4 w-4" aria-hidden />
        </div>
        <div>
          <p className="text-sm font-medium text-brand-deep">{title}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{detail}</p>
        </div>
      </div>
    </Link>
  );
}
