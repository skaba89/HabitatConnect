"use client";

import { SpaceNav } from "@/components/spaces";

export const DIRECTION_NAV = [
  { href: "/direction", label: "Synthèse" },
  { href: "/direction/portefeuille", label: "Portefeuille" },
  { href: "/direction/instruction", label: "Instruction SLA" },
  { href: "/direction/commission", label: "Commission" },
  { href: "/direction/attributions", label: "Attributions" },
  { href: "/direction/risque", label: "Risque impayés" },
  { href: "/direction/audit", label: "Audit" },
];

export function DirectionNav() {
  return <SpaceNav items={DIRECTION_NAV} />;
}
