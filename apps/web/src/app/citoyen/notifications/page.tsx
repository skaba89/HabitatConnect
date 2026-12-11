"use client";

import { startTransition, useEffect, useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/app-shell";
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

  async function refresh(accessToken: string) {
    const data = await apiFetch<Notif[]>("/api/v1/notifications/mine", {
      token: accessToken,
    });
    startTransition(() => setItems(data));
  }

  useEffect(() => {
    if (!token) return;
    void refresh(token).catch((e) => toast.error(e.message));
  }, [token]);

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
      <div className="space-y-3">
        {items.map((n) => (
          <div
            key={n.id}
            className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-border bg-white/80 p-4"
          >
            <div>
              <div className="font-medium">{n.title}</div>
              <p className="mt-1 text-sm text-muted-foreground">{n.body}</p>
              <div className="mt-2 text-xs text-muted-foreground">
                {n.channel} · {n.status}
                {n.is_read ? " · lu" : " · non lu"}
              </div>
            </div>
            {!n.is_read && (
              <Button size="sm" variant="outline" onClick={() => markRead(n.id)}>
                Marquer lu
              </Button>
            )}
          </div>
        ))}
        {items.length === 0 && (
          <p className="text-sm text-muted-foreground">Aucune notification.</p>
        )}
      </div>
    </AppShell>
  );
}
