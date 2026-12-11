"use client";

import type { TokenResponse } from "@/lib/api";

const KEY = "habitalink.session";

export function saveSession(session: TokenResponse) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(session));
}

export function loadSession(): TokenResponse | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as TokenResponse;
  } catch {
    return null;
  }
}

export function clearSession() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(KEY);
}

export function spaceHome(space: string): string {
  switch (space) {
    case "citizen":
      return "/citoyen";
    case "instructor":
      return "/instructeur";
    case "finance_officer":
      return "/finance";
    case "bank_partner":
      return "/banque";
    case "director":
    case "admin":
    case "superadmin":
      return "/direction";
    default:
      return "/citoyen";
  }
}
