"use client";

import { useMemo, useState } from "react";
import { ShieldCheck } from "lucide-react";

import { AdminNav, RolesOverview, listAdminRoles } from "@/components/admin";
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

export default function AdminRolesPage() {
  const { items, loading, error, unavailable, refresh } = useSoftList(listAdminRoles);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (role) =>
        role.code.toLowerCase().includes(q) ||
        role.name.toLowerCase().includes(q) ||
        (role.description || "").toLowerCase().includes(q) ||
        role.permissions.toLowerCase().includes(q),
    );
  }, [items, query]);

  return (
    <AppShell title="Rôles">
      <SectionReveal>
        <PageHeader
          eyebrow="Administration"
          title="Rôles & permissions"
          description="Catalogue RBAC de l'organisation — codes, permissions déclarées et effectifs assignés."
        />
      </SectionReveal>
      <AdminNav />

      <SectionReveal delayMs={50}>
        <SectionPanel>
          {loading && <LoadingState label="Chargement des rôles…" />}
          {!loading && error && (
            <ErrorState description={error} onRetry={() => void refresh()} />
          )}
          {!loading && !error && unavailable && (
            <EmptyState
              icon={ShieldCheck}
              title="API rôles indisponible"
              description="L'endpoint /api/v1/admin/roles n'est pas encore disponible."
            />
          )}
          {!loading && !error && !unavailable && (
            <>
              <FilterBar
                query={query}
                onQueryChange={setQuery}
                placeholder="Code, libellé, permission…"
              />
              <RolesOverview items={filtered} />
            </>
          )}
        </SectionPanel>
      </SectionReveal>
    </AppShell>
  );
}
