"use client";

import { startTransition, useCallback, useEffect, useState } from "react";

import type { SoftResult } from "@/lib/api";
import { useSessionToken } from "@/hooks/use-session-token";

export function useSoftList<T>(
  fetcher: (token: string) => Promise<SoftResult<T[]>>,
) {
  const token = useSessionToken();
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  const refresh = useCallback(async () => {
    if (!token) return;
    const result = await fetcher(token);
    startTransition(() => {
      setItems(result.data);
      setUnavailable(result.unavailable);
      setError(result.error);
      setLoading(false);
    });
  }, [token, fetcher]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    void (async () => {
      const result = await fetcher(token);
      if (cancelled) return;
      startTransition(() => {
        setItems(result.data);
        setUnavailable(result.unavailable);
        setError(result.error);
        setLoading(false);
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [token, fetcher]);

  const retry = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    await refresh();
  }, [token, refresh]);

  return { token, items, loading, error, unavailable, refresh: retry };
}
