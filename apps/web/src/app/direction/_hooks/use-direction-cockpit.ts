"use client";

import { startTransition, useCallback, useEffect, useState } from "react";

import { useSessionToken } from "@/hooks/use-session-token";
import {
  apiFetch,
  type CollectionsSummary,
  type DirectionCockpit,
  fetchCollectionsSummary,
  fetchDirectionCockpit,
  listAttributions,
  listPrograms,
  listUnits,
} from "@/lib/api";

type ApplicationRow = {
  id: string;
  reference: string;
  status: string;
  eligibility_status: string;
  desired_region: string | null;
  desired_commune: string | null;
  created_at: string;
  updated_at: string;
  is_submitted: boolean;
};

function ageDays(iso: string | null | undefined): number {
  if (!iso) return 0;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return 0;
  return Math.max(0, (Date.now() - t) / 86400000);
}

function bucketAge(days: number): string {
  if (days <= 7) return "0-7 j";
  if (days <= 15) return "8-15 j";
  if (days <= 30) return "16-30 j";
  return "> 30 j";
}

function countMap(
  entries: string[],
  labels: Record<string, string> = {},
): { key: string; label: string; count: number }[] {
  const map: Record<string, number> = {};
  for (const e of entries) map[e] = (map[e] || 0) + 1;
  return Object.entries(map).map(([key, count]) => ({
    key,
    label: labels[key] || key.replaceAll("_", " "),
    count,
  }));
}

function buildFallback(input: {
  programs: Awaited<ReturnType<typeof listPrograms>>["data"];
  units: Awaited<ReturnType<typeof listUnits>>["data"];
  attributions: Awaited<ReturnType<typeof listAttributions>>["data"];
  apps: ApplicationRow[];
  org?: {
    users: number;
    citizens: number;
    applications: number;
    submitted_applications: number;
    audit_events: number;
  };
}): DirectionCockpit {
  const unitStatus = countMap(input.units.map((u) => u.status));
  const byUnit = Object.fromEntries(unitStatus.map((b) => [b.key, b.count]));
  const available = byUnit.available || 0;
  const reserved = byUnit.reserved || 0;
  const attributed = (byUnit.attributed || 0) + (byUnit.occupied || 0);
  const denom = available + reserved + attributed;

  const submitted = input.apps.filter((a) => a.is_submitted);
  const open = submitted.filter(
    (a) => !["approved", "rejected", "archived", "completed"].includes(a.status),
  );
  const agingKeys = ["0-7 j", "8-15 j", "16-30 j", "> 30 j"] as const;
  const agingCounts: Record<string, number> = Object.fromEntries(
    agingKeys.map((k) => [k, 0]),
  );
  const ages: number[] = [];
  for (const app of open) {
    const d = ageDays(app.updated_at || app.created_at);
    ages.push(d);
    agingCounts[bucketAge(d)] += 1;
  }
  ages.sort((a, b) => a - b);
  const median =
    ages.length === 0
      ? null
      : ages.length % 2
        ? ages[(ages.length - 1) / 2]
        : (ages[ages.length / 2 - 1] + ages[ages.length / 2]) / 2;

  const attrStatus = countMap(input.attributions.map((a) => a.status), {
    proposed: "Proposée",
    approved: "Approuvée",
    rejected: "Refusée",
  });
  const attrMap = Object.fromEntries(attrStatus.map((b) => [b.key, b.count]));

  return {
    generated_at: new Date().toISOString(),
    org: input.org || {
      users: 0,
      citizens: 0,
      applications: input.apps.length,
      submitted_applications: submitted.length,
      audit_events: 0,
    },
    portfolio: {
      programs_total: input.programs.length,
      programs_active: input.programs.filter((p) => p.status === "active").length,
      planned_units: input.programs.reduce((s, p) => s + (p.planned_units || 0), 0),
      units_total: input.units.length,
      units_by_status: unitStatus,
      available_units: available,
      reserved_units: reserved,
      attributed_units: attributed,
      occupancy_pct: denom ? Math.round((1000 * attributed) / denom) / 10 : null,
    },
    instruction: {
      submitted_total: submitted.length,
      by_status: countMap(submitted.map((a) => a.status)),
      by_eligibility: countMap(submitted.map((a) => a.eligibility_status)),
      aging: agingKeys.map((k) => ({ key: k, label: k, count: agingCounts[k] })),
      sla_over_15d: ages.filter((d) => d > 15).length,
      median_age_days: median === null ? null : Math.round(median * 10) / 10,
      oldest_open_days: ages.length ? Math.floor(Math.max(...ages)) : null,
    },
    attributions: {
      total: input.attributions.length,
      proposed: attrMap.proposed || 0,
      approved: attrMap.approved || 0,
      rejected: attrMap.rejected || 0,
      pending_decision: attrMap.proposed || 0,
      by_status: attrStatus,
      avg_decision_days: null,
    },
    collections: {
      available: false,
      overdue_count: null,
      overdue_amount_gnf: null,
      message:
        "Module recouvrement non branché — risque impayés indisponible pour l'instant.",
    },
  };
}

export function useDirectionCockpit() {
  const token = useSessionToken();
  const [data, setData] = useState<DirectionCockpit | null>(null);
  const [collections, setCollections] = useState<CollectionsSummary | null>(null);
  const [collectionsUnavailable, setCollectionsUnavailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<"analytics" | "fallback" | null>(null);

  const load = useCallback(async (accessToken: string) => {
    setLoading(true);
    setError(null);

    const [cockpit, collectionsRes] = await Promise.all([
      fetchDirectionCockpit(accessToken),
      fetchCollectionsSummary(accessToken),
    ]);

    startTransition(() => {
      setCollectionsUnavailable(collectionsRes.unavailable || !collectionsRes.data);
      setCollections(collectionsRes.data);
    });

    if (cockpit.data && !cockpit.unavailable && !cockpit.error) {
      startTransition(() => {
        setData(cockpit.data);
        setSource("analytics");
        setLoading(false);
        setError(null);
      });
      return;
    }

    try {
      const [programs, units, attributions, inbox, admin] = await Promise.all([
        listPrograms(accessToken),
        listUnits(accessToken),
        listAttributions(accessToken),
        apiFetch<ApplicationRow[]>("/api/v1/applications/inbox", {
          token: accessToken,
        }).catch(() => [] as ApplicationRow[]),
        apiFetch<{
          users: number;
          citizens: number;
          applications: number;
          submitted_applications: number;
          audit_events: number;
        }>("/api/v1/admin/dashboard", { token: accessToken }).catch(() => null),
      ]);

      if (programs.error || units.error || attributions.error) {
        throw new Error(
          programs.error || units.error || attributions.error || "Erreur agrégation",
        );
      }

      const fallback = buildFallback({
        programs: programs.data,
        units: units.data,
        attributions: attributions.data,
        apps: inbox,
        org: admin || undefined,
      });

      startTransition(() => {
        setData(fallback);
        setSource("fallback");
        setLoading(false);
        setError(null);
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

  const refresh = useCallback(() => {
    if (!token) return;
    void load(token);
  }, [token, load]);

  return {
    token,
    data,
    collections,
    collectionsUnavailable,
    loading,
    error,
    source,
    refresh,
  };
}
