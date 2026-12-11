"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell,
  Building2,
  FileText,
  FolderOpen,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  Calculator,
  MessageSquareWarning,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";

import { HabitaLinkLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { clearSession, loadSession, spaceHome } from "@/lib/auth-store";
import type { TokenResponse } from "@/lib/api";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

type NavItem = { href: string; label: string; icon: React.ComponentType<{ className?: string }> };

const NAV_BY_SPACE: Record<string, NavItem[]> = {
  citizen: [
    { href: "/citoyen", label: "Tableau de bord", icon: LayoutDashboard },
    { href: "/citoyen/demandes", label: "Mes demandes", icon: FileText },
    { href: "/citoyen/financement", label: "Financement", icon: Wallet },
    { href: "/citoyen/documents", label: "Documents / KYC", icon: FolderOpen },
    { href: "/citoyen/simulation", label: "Simulation", icon: Calculator },
    { href: "/citoyen/reclamations", label: "Réclamations", icon: MessageSquareWarning },
    { href: "/citoyen/notifications", label: "Notifications", icon: Bell },
    { href: "/citoyen/profil", label: "Mon profil", icon: Users },
  ],
  instructor: [
    { href: "/instructeur", label: "File d'instruction", icon: FileText },
    { href: "/instructeur/documents", label: "GED / KYC", icon: FolderOpen },
    { href: "/instructeur/eligibilite", label: "Éligibilité", icon: ShieldCheck },
    { href: "/instructeur/reclamations", label: "Réclamations", icon: MessageSquareWarning },
    { href: "/instructeur/citoyens", label: "Citoyens", icon: Users },
  ],
  finance_officer: [
    { href: "/finance", label: "Portefeuille prêts", icon: Wallet },
    { href: "/finance/garanties", label: "Fonds de garantie", icon: ShieldCheck },
    { href: "/finance/simulations", label: "Simulations", icon: Calculator },
  ],
  bank_partner: [
    { href: "/banque", label: "Dossiers transmis", icon: Landmark },
  ],
  director: [
    { href: "/direction", label: "Cockpit", icon: LayoutDashboard },
    { href: "/direction/audit", label: "Journal d'audit", icon: Building2 },
  ],
  admin: [
    { href: "/direction", label: "Cockpit", icon: LayoutDashboard },
    { href: "/direction/audit", label: "Journal d'audit", icon: Building2 },
  ],
};

export function AppShell({
  children,
  title,
}: {
  children: React.ReactNode;
  title: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [session] = useState<TokenResponse | null>(() => loadSession());

  useEffect(() => {
    if (!session) {
      router.replace("/connexion");
    }
  }, [router, session]);

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground">
        Chargement de la session…
      </div>
    );
  }

  const items =
    NAV_BY_SPACE[session.space] ||
    NAV_BY_SPACE[session.space === "superadmin" ? "admin" : "citizen"];

  function logout() {
    clearSession();
    router.push("/");
  }

  const Nav = (
    <nav className="flex flex-col gap-1 p-3">
      {items.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
              active
                ? "bg-sidebar-accent text-sidebar-primary"
                : "text-sidebar-foreground/85 hover:bg-sidebar-accent/70",
            )}
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-64 shrink-0 bg-sidebar text-sidebar-foreground md:flex md:flex-col">
        <div className="border-b border-sidebar-border p-4">
          <Link href={spaceHome(session.space)}>
            <HabitaLinkLogo className="[&_.text-brand-deep]:text-white [&_.text-muted-foreground]:text-white/70" />
          </Link>
        </div>
        {Nav}
        <div className="mt-auto border-t border-sidebar-border p-4 text-xs text-white/60">
          Espace {session.space} — données synthétiques
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border/70 bg-white/80 px-4 py-3 backdrop-blur dark:bg-card/80">
          <div className="flex items-center gap-3">
            <Sheet>
              <SheetTrigger className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-background md:hidden">
                <Menu className="h-4 w-4" />
              </SheetTrigger>
              <SheetContent side="left" className="bg-sidebar p-0 text-sidebar-foreground">
                <SheetHeader className="border-b border-sidebar-border p-4 text-left">
                  <SheetTitle className="text-sidebar-foreground">Navigation</SheetTitle>
                </SheetHeader>
                {Nav}
              </SheetContent>
            </Sheet>
            <div>
              <h1 className="font-heading text-lg font-semibold tracking-tight">{title}</h1>
              <p className="text-xs text-muted-foreground">{session.full_name}</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={logout}>
            <LogOut className="mr-2 h-4 w-4" />
            Déconnexion
          </Button>
        </header>
        <main className="flex-1 p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
