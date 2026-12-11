"use client";

import { useMemo, useState } from "react";
import { Users } from "lucide-react";

import { AdminNav, UsersTable, listAdminUsers } from "@/components/admin";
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

export default function AdminUtilisateursPage() {
  const { items, loading, error, unavailable, refresh } = useSoftList(listAdminUsers);
  const [query, setQuery] = useState("");
  const [spaceFilter, setSpaceFilter] = useState("all");

  const spaces = useMemo(() => {
    const set = new Set(items.map((u) => u.space));
    return Array.from(set).sort();
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((u) => {
      const matchesQuery =
        !q ||
        u.full_name.toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        (u.phone || "").toLowerCase().includes(q) ||
        (u.organization_code || "").toLowerCase().includes(q) ||
        u.roles.some((r) => r.toLowerCase().includes(q));
      const matchesSpace = spaceFilter === "all" || u.space === spaceFilter;
      return matchesQuery && matchesSpace;
    });
  }, [items, query, spaceFilter]);

  return (
    <AppShell title="Utilisateurs">
      <SectionReveal>
        <PageHeader
          eyebrow="Administration"
          title="Utilisateurs"
          description="Comptes, espaces métier et rôles assignés — lecture ops pour l'organisation courante."
        />
      </SectionReveal>
      <AdminNav />

      <SectionReveal delayMs={50}>
        <SectionPanel>
          {loading && <LoadingState label="Chargement des utilisateurs…" />}
          {!loading && error && (
            <ErrorState description={error} onRetry={() => void refresh()} />
          )}
          {!loading && !error && unavailable && (
            <EmptyState
              icon={Users}
              title="API utilisateurs indisponible"
              description="L'endpoint /api/v1/admin/users n'est pas encore disponible."
            />
          )}
          {!loading && !error && !unavailable && (
            <>
              <FilterBar
                query={query}
                onQueryChange={setQuery}
                placeholder="Nom, e-mail, rôle…"
                filters={
                  <select
                    className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
                    value={spaceFilter}
                    onChange={(e) => setSpaceFilter(e.target.value)}
                    aria-label="Filtrer par espace"
                  >
                    <option value="all">Tous les espaces</option>
                    {spaces.map((space) => (
                      <option key={space} value={space}>
                        {space}
                      </option>
                    ))}
                  </select>
                }
              />
              <UsersTable items={filtered} />
            </>
          )}
        </SectionPanel>
      </SectionReveal>
    </AppShell>
  );
}
