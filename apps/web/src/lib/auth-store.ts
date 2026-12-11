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
    case "promoter":
    case "promoteur":
      return "/promoteur";
    case "land_officer":
    case "foncier":
      return "/foncier";
    case "asset_manager":
    case "patrimoine":
      return "/patrimoine";
    case "director":
      return "/direction";
    case "admin":
    case "superadmin":
      return "/admin";
    default:
      return "/citoyen";
  }
}

const SPACE_LABELS: Record<string, string> = {
  citizen: "Citoyen",
  instructor: "Instructeur",
  finance_officer: "Finance",
  bank_partner: "Banque",
  promoter: "Promoteur",
  promoteur: "Promoteur",
  land_officer: "Foncier",
  foncier: "Foncier",
  asset_manager: "Patrimoine",
  patrimoine: "Patrimoine",
  director: "Direction",
  admin: "Administration",
  superadmin: "Superadmin",
};

export function spaceLabel(space: string): string {
  return SPACE_LABELS[space] ?? space;
}
