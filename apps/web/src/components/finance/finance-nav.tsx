"use client";

import { SpaceNav } from "@/components/spaces";

import { FINANCE_NAV } from "./labels";

export function FinanceNav() {
  return <SpaceNav items={[...FINANCE_NAV]} />;
}
