"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

export type SpaceNavItem = { href: string; label: string };

export function SpaceNav({ items }: { items: SpaceNavItem[] }) {
  const pathname = usePathname();
  return (
    <nav
      className="mb-6 flex gap-1 overflow-x-auto rounded-xl border border-border/70 bg-white/70 p-1 dark:bg-card/50"
      aria-label="Sous-navigation de l'espace"
    >
      {items.map((item) => {
        const active =
          pathname === item.href ||
          (item.href !== items[0]?.href && pathname.startsWith(`${item.href}/`));
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "shrink-0 rounded-lg px-3 py-2 text-sm transition-colors",
              active
                ? "bg-brand-deep text-white shadow-sm"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
