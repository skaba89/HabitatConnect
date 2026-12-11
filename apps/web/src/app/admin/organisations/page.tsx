"use client";

import { useMemo, useState } from "react";
import { Building2 } from "lucide-react";

import { AdminNav, OrgsTable, listAdminOrgs } from "@/components/admin";
import { AppShell } from "@/components/layout/app-shell";
import {
  EmptyState,
  ErrorState,
  FilterBar,
  LoadingState,
  PageHeader,
  SectionPanel,
  SectionReveal,
} from "@/components/spaces";
import { useSoftList } from "@/hooks/use-soft-list";

export default function AdminOrganisationsPage() {
  const { items, loading, error, unavailable, refresh } = useSoftList(listAdminOrgs);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (org) =>
        org.code.toLowerCase().includes(q) ||
        org.name.toLowerCase().includes(q) ||
        org.kind.toLowerCase().includes(q),
    );
  }, [items, query]);

  return (
    <AppShell title="Organisations">
      <SectionReveal>
        <PageHeader
          eyebrow="Administration"
          title="Organisations"
          description="Vue multi-tenant des organisations HabitaLink — codes, effectifs et volume de demandes."
        />
      </SectionReveal>
      <AdminNav />

      <SectionReveal delayMs={50}>
        <SectionPanel>
          {loading && <LoadingState label="Chargement des organisations…" />}
          {!loading && error && (
            <ErrorState description={error} onRetry={() => void refresh()} />
          )}
          {!loading && !error && unavailable && (
            <EmptyState
              icon={Building2}
              title="API organisations indisponible"
              description="L'endpoint /api/v1/admin/organizations n'est pas encore disponible."
            />
          )}
          {!loading && !error && !unavailable && (
            <>
              <FilterBar
                query={query}
                onQueryChange={setQuery}
                placeholder="Code, nom, type…"
              />
              <OrgsTable items={filtered} />
            </>
          )}
        </SectionPanel>
      </SectionReveal>
    </AppShell>
  );
}
