"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/app-shell";
import { apiFetch } from "@/lib/api";
import { loadSession } from "@/lib/auth-store";

type Stats = {
  organizations: number;
  users: number;
  citizens: number;
  applications: number;
  submitted_applications: number;
  audit_events: number;
};

export default function DirectionDashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    const session = loadSession();
    if (!session) return;
    apiFetch<Stats>("/api/v1/admin/dashboard", { token: session.access_token })
      .then(setStats)
      .catch((e) => toast.error(e.message));
  }, []);

  const cards = stats
    ? [
        { label: "Utilisateurs", value: stats.users },
        { label: "Citoyens", value: stats.citizens },
        { label: "Demandes", value: stats.applications },
        { label: "Soumises", value: stats.submitted_applications },
        { label: "Événements d'audit", value: stats.audit_events },
      ]
    : [];

  return (
    <AppShell title="Cockpit direction">
      <p className="mb-6 text-sm text-muted-foreground">
        Indicateurs synthétiques de l&apos;organisation de démonstration. Non
        représentatifs d&apos;une production institutionnelle.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-border bg-white/80 p-5 shadow-sm"
          >
            <div className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
              {card.label}
            </div>
            <div className="mt-3 font-heading text-3xl font-semibold text-brand-deep">
              {card.value}
            </div>
          </div>
        ))}
        {!stats && (
          <p className="text-sm text-muted-foreground">Chargement des indicateurs…</p>
        )}
      </div>
    </AppShell>
  );
}
