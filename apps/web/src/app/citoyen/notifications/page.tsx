"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import { Bell } from "lucide-react";

import { AppShell } from "@/components/layout/app-shell";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  SectionPanel,
  SectionReveal,
  StatusPill,
} from "@/components/spaces";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import { useSessionToken } from "@/hooks/use-session-token";

type Notif = {
  id: string;
  title: string;
  body: string;
  status: string;
  is_read: boolean;
  channel: string;
  created_at: string;
};

export default function CitizenNotificationsPage() {
  const token = useSessionToken();
  const [items, setItems] = useState<Notif[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async (accessToken: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<Notif[]>("/api/v1/notifications/mine", {
        token: accessToken,
      });
      startTransition(() => {
        setItems(data);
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
    void refresh(token);
  }, [token, refresh]);

  async function markRead(id: string) {
    if (!token) return;
    await apiFetch(`/api/v1/notifications/${id}/read`, {
      method: "POST",
      token,
    });
    await refresh(token);
  }

  return (
    <AppShell title="Notifications">
      <SectionReveal>
        <PageHeader
          eyebrow="Citoyen"
          title="Notifications"
          description="Alertes de parcours, relances documentaires et décisions d'instruction."
        />
      </SectionReveal>

      <SectionReveal delayMs={50}>
        <SectionPanel>
          {loading && <LoadingState />}
          {!loading && error && (
            <ErrorState
              description={error}
              onRetry={() => token && void refresh(token)}
            />
          )}
          {!loading && !error && items.length === 0 && (
            <EmptyState
              icon={Bell}
              title="Aucune notification"
              description="Les mises à jour de vos dossiers apparaîtront ici."
            />
          )}
          {!loading && !error && items.length > 0 && (
            <ul className="divide-y divide-border/70">
              {items.map((n) => (
                <li
                  key={n.id}
                  className="flex flex-wrap items-start justify-between gap-3 py-4 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{n.title}</span>
                      {!n.is_read && <StatusPill status="pending" />}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{n.body}</p>
                    <div className="mt-2 text-xs text-muted-foreground">
                      {n.channel} · {n.status}
                    </div>
                  </div>
                  {!n.is_read && (
                    <Button size="sm" variant="outline" onClick={() => markRead(n.id)}>
                      Marquer lu
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </SectionPanel>
      </SectionReveal>
    </AppShell>
  );
}
