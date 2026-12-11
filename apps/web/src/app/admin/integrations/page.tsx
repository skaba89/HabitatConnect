"use client";

import { startTransition, useCallback, useEffect, useState } from "react";

import {
  AdminNav,
  IntegrationHealthPanel,
  listIntegrations,
  type IntegrationsResponse,
} from "@/components/admin";
import { AppShell } from "@/components/layout/app-shell";
import {
  ErrorState,
  LoadingState,
  PageHeader,
  SectionPanel,
  SectionReveal,
} from "@/components/spaces";
import { useSessionToken } from "@/hooks/use-session-token";

const EMPTY: IntegrationsResponse = {
  integrations: [],
  live_master_enabled: false,
};

export default function AdminIntegrationsPage() {
  const token = useSessionToken();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [data, setData] = useState<IntegrationsResponse>(EMPTY);

  const load = useCallback(async (accessToken: string) => {
    const result = await listIntegrations(accessToken);
    startTransition(() => {
      setData(result.data);
      setUnavailable(result.unavailable);
      setError(result.error);
      setLoading(false);
    });
  }, []);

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
  }, [token, load]);

  function retry() {
    if (!token) return;
    setLoading(true);
    setError(null);
    void load(token);
  }

  return (
    <AppShell title="Intégrations">
      <SectionReveal>
        <PageHeader
          eyebrow="Administration"
          title="Santé des intégrations"
          description="Registre soft-fetch de /api/v1/integrations — stubs uniquement, aucun adaptateur présenté comme connexion live réelle."
        />
      </SectionReveal>
      <AdminNav />

      <SectionReveal delayMs={50}>
        <SectionPanel>
          {loading && (
            <LoadingState label="Chargement du registre d'intégrations…" />
          )}
          {!loading && error && (
            <ErrorState description={error} onRetry={retry} />
          )}
          {!loading && !error && (
            <IntegrationHealthPanel data={data} unavailable={unavailable} />
          )}
        </SectionPanel>
      </SectionReveal>
    </AppShell>
  );
}
