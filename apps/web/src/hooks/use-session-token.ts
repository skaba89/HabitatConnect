"use client";

import { useSyncExternalStore } from "react";

import { loadSession } from "@/lib/auth-store";

function subscribe() {
  return () => undefined;
}

export function useSessionToken(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => loadSession()?.access_token ?? null,
    () => null,
  );
}
