"use client";

import { startTransition, useCallback, useEffect, useMemo, useState } from "react";

import { AppShell } from "@/components/layout/app-shell";
import {
  DataTableShell,
  EmptyState,
  ErrorState,
  FilterBar,
  LoadingState,
  PageHeader,
  SectionPanel,
  SectionReveal,
  StatusPill,
} from "@/components/spaces";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiFetch, formatGnf } from "@/lib/api";
import { useSessionToken } from "@/hooks/use-session-token";

type Profile = {
  id: string;
  employment_sector: string | null;
  employer_name: string | null;
  household_size: number;
  kyc_status: string;
  monthly_income_gnf: string | null;
};

export default function InstructorCitizensPage() {
  const token = useSessionToken();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const load = useCallback(async (accessToken: string) => {
    try {
      const data = await apiFetch<Profile[]>("/api/v1/citizens/profiles", {
        token: accessToken,
      });
      startTransition(() => {
        setProfiles(data);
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return profiles;
    return profiles.filter(
      (p) =>
        (p.employer_name || "").toLowerCase().includes(q) ||
        (p.employment_sector || "").toLowerCase().includes(q) ||
        p.kyc_status.toLowerCase().includes(q),
    );
  }, [profiles, query]);

  return (
    <AppShell title="Profils citoyens">
      <SectionReveal>
        <PageHeader
          eyebrow="Instruction"
          title="Profils citoyens"
          description="Vue synthétique des profils socio-économiques pour l'instruction."
        />
      </SectionReveal>

      <SectionReveal delayMs={50}>
        <SectionPanel>
          <FilterBar
            query={query}
            onQueryChange={setQuery}
            placeholder="Employeur, secteur, KYC…"
          />
          {loading && <LoadingState />}
          {!loading && error && (
            <ErrorState
              description={error}
              onRetry={() => {
                setLoading(true);
                if (token) void load(token);
              }}
            />
          )}
          {!loading && !error && filtered.length === 0 && (
            <EmptyState
              title="Aucun profil"
              description="Les profils citoyens de l'organisation apparaîtront ici."
            />
          )}
          {!loading && !error && filtered.length > 0 && (
            <DataTableShell>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Secteur</TableHead>
                    <TableHead>Employeur</TableHead>
                    <TableHead>Ménage</TableHead>
                    <TableHead>Revenu</TableHead>
                    <TableHead>KYC</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>{p.employment_sector || "—"}</TableCell>
                      <TableCell>{p.employer_name || "—"}</TableCell>
                      <TableCell>{p.household_size}</TableCell>
                      <TableCell>{formatGnf(p.monthly_income_gnf)}</TableCell>
                      <TableCell>
                        <StatusPill status={p.kyc_status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </DataTableShell>
          )}
        </SectionPanel>
      </SectionReveal>
    </AppShell>
  );
}
