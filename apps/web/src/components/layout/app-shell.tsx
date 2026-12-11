"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  Building2,
  Cable,
  ClipboardList,
  FileText,
  FolderOpen,
  Landmark,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Calculator,
  MessageSquareWarning,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";

import { HabitaLinkLogo } from "@/components/brand/logo";
import { LoadingState } from "@/components/ux/loading-state";
import { Button } from "@/components/ui/button";
import {
  clearSession,
  loadSession,
  saveSession,
  spaceHome,
  spaceLabel,
} from "@/lib/auth-store";
import { apiFetch, type TokenResponse, type UserMeResponse } from "@/lib/api";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
};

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
    { href: "/instructeur/instruction", label: "Instruction", icon: ClipboardList },
    { href: "/instructeur/reclamations", label: "Réclamations", icon: MessageSquareWarning },
    { href: "/instructeur/citoyens", label: "Citoyens", icon: Users },
  ],
  finance_officer: [
    { href: "/finance", label: "Portefeuille prêts", icon: Wallet },
    { href: "/finance/garanties", label: "Fonds de garantie", icon: ShieldCheck },
    { href: "/finance/offres", label: "Offres", icon: FileText },
    { href: "/finance/decaissements", label: "Décaissements", icon: Landmark },
    { href: "/finance/simulations", label: "Simulations", icon: Calculator },
  ],
  bank_partner: [
    { href: "/banque", label: "Dossiers transmis", icon: Landmark },
  ],
  director: [
    { href: "/direction", label: "Cockpit", icon: LayoutDashboard },
    { href: "/direction/commission", label: "Commission", icon: ClipboardList },
    { href: "/direction/audit", label: "Journal d'audit", icon: Building2 },
  ],
  admin: [
    { href: "/admin", label: "Synthèse", icon: LayoutDashboard },
    { href: "/admin/organisations", label: "Organisations", icon: Building2 },
    { href: "/admin/utilisateurs", label: "Utilisateurs", icon: Users },
    { href: "/admin/roles", label: "Rôles", icon: ShieldCheck },
    { href: "/admin/integrations", label: "Intégrations", icon: Cable },
  ],
  promoter: [
    { href: "/promoteur", label: "Programmes", icon: Building2 },
  ],
  promoteur: [
    { href: "/promoteur", label: "Programmes", icon: Building2 },
  ],
  land_officer: [
    { href: "/foncier", label: "Foncier", icon: Map },
  ],
  foncier: [
    { href: "/foncier", label: "Foncier", icon: Map },
  ],
  asset_manager: [
    { href: "/patrimoine", label: "Patrimoine", icon: Landmark },
  ],
  patrimoine: [
    { href: "/patrimoine", label: "Patrimoine", icon: Landmark },
  ],
};

function isNavActive(pathname: string, href: string, home: string) {
  if (href === home) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function sessionFromMe(local: TokenResponse, me: UserMeResponse): TokenResponse {
  return {
    ...local,
    user_id: me.id,
    organization_id: me.organization_id,
    full_name: me.full_name,
    space: me.is_superadmin ? "admin" : me.space,
    roles: me.roles,
  };
}

export function AppShell({
  children,
  title,
}: {
  children: React.ReactNode;
  title: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState<TokenResponse | null>(null);
  const [ready, setReady] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function verifySession() {
      const local = loadSession();
      if (!local?.access_token) {
        if (!cancelled) {
          setSession(null);
          setReady(true);
          router.replace("/connexion");
        }
        return;
      }

      try {
        const me = await apiFetch<UserMeResponse>("/api/v1/auth/me", {
          token: local.access_token,
        });
        const verified = sessionFromMe(local, me);
        saveSession(verified);
        if (!cancelled) {
          setSession(verified);
          setReady(true);
        }
      } catch {
        clearSession();
        if (!cancelled) {
          setSession(null);
          setReady(true);
          router.replace("/connexion");
        }
      }
    }

    void verifySession();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const home = session ? spaceHome(session.space) : "/citoyen";

  useEffect(() => {
    if (!ready || !session) return;
    if (!pathname.startsWith(home)) {
      router.replace(home);
    }
  }, [ready, session, pathname, home, router]);

  const items = useMemo(() => {
    if (!session) return [];
    return (
      NAV_BY_SPACE[session.space] ||
      NAV_BY_SPACE[session.space === "superadmin" ? "admin" : "citizen"]
    );
  }, [session]);

  if (!ready || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="w-full max-w-sm">
          <LoadingState label="Vérification de la session…" rows={4} />
        </div>
      </div>
    );
  }

  function logout() {
    clearSession();
    router.push("/");
  }

  const Nav = (
    <nav className="flex flex-col gap-0.5 p-3" aria-label="Navigation principale">
      {items.map((item) => {
        const Icon = item.icon;
        const active = isNavActive(pathname, item.href, home);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileOpen(false)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group relative flex items-center gap-3 rounded-sm px-3 py-2.5 text-[0.8125rem] tracking-wide transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring/70",
              active
                ? "bg-sidebar-accent text-sidebar-primary shadow-[inset_2px_0_0_0_var(--sidebar-primary)]"
                : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground",
            )}
          >
            <Icon
              className={cn(
                "h-4 w-4 shrink-0 transition-opacity",
                active ? "opacity-100" : "opacity-75 group-hover:opacity-100",
              )}
            />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen">
      <aside className="hl-sidebar-depth hidden w-[16.5rem] shrink-0 text-sidebar-foreground md:flex md:flex-col">
        <div className="border-b border-sidebar-border/80 p-4">
          <Link
            href={home}
            className="block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring/70"
          >
            <HabitaLinkLogo inverted />
          </Link>
        </div>
        <div className="px-3 pt-4">
          <div className="border border-sidebar-border/60 bg-black/20 px-3 py-2.5">
            <p className="text-[0.6rem] font-medium uppercase tracking-[0.22em] text-sidebar-foreground/40">
              Espace actif
            </p>
            <p className="mt-1 text-base font-extrabold tracking-[-0.03em] text-sidebar-primary">
              {spaceLabel(session.space)}
            </p>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{Nav}</div>
        <div className="border-t border-sidebar-border/80 p-4 text-[11px] leading-relaxed text-white/50">
          Données synthétiques · environnement de démonstration DSIG
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border/60 bg-[#f5f7f4]/92 px-4 py-3.5 backdrop-blur-md dark:bg-card/80">
          <div className="flex min-w-0 items-center gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger
                className="inline-flex size-9 items-center justify-center rounded-sm border border-border bg-background text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 md:hidden"
                aria-label="Ouvrir le menu de navigation"
              >
                <Menu className="h-4 w-4" />
              </SheetTrigger>
              <SheetContent
                side="left"
                className="hl-sidebar-depth w-[18rem] max-w-[85vw] gap-0 border-sidebar-border p-0 text-sidebar-foreground"
                aria-describedby={undefined}
              >
                <SheetHeader className="border-b border-sidebar-border p-4 text-left">
                  <SheetTitle className="text-sidebar-foreground">
                    <HabitaLinkLogo inverted compact={false} />
                  </SheetTitle>
                  <p className="mt-3 inline-flex w-fit items-center rounded-md border border-sidebar-border/80 bg-black/20 px-2.5 py-1 text-xs text-sidebar-primary">
                    {spaceLabel(session.space)}
                  </p>
                </SheetHeader>
                {Nav}
              </SheetContent>
            </Sheet>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-extrabold tracking-[-0.04em] md:text-2xl">
                {title}
              </h1>
              <p className="mt-0.5 truncate text-[0.7rem] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                {session.full_name}
                <span className="mx-2 text-border">·</span>
                <span className="text-brand">{spaceLabel(session.space)}</span>
              </p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={logout} className="shrink-0">
            <LogOut className="mr-2 h-4 w-4" />
            <span className="hidden sm:inline">Déconnexion</span>
          </Button>
        </header>
        <main className="animate-fade-up flex-1 p-4 md:p-7 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
