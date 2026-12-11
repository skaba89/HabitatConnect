"use client";

import { SpaceNav } from "@/components/spaces";

export const ADMIN_NAV = [
  { href: "/admin", label: "Synthèse" },
  { href: "/admin/organisations", label: "Organisations" },
  { href: "/admin/utilisateurs", label: "Utilisateurs" },
  { href: "/admin/roles", label: "Rôles" },
  { href: "/admin/integrations", label: "Intégrations" },
];

export function AdminNav() {
  return <SpaceNav items={ADMIN_NAV} />;
}
