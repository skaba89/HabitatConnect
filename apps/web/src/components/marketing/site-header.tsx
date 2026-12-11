"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";

import { HabitaLinkLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/locale-context";
import { cn } from "@/lib/utils";

const ANCHORS = [
  { id: "solutions", key: "solutions" as const },
  { id: "parcours", key: "parcours" as const },
  { id: "acteurs", key: "acteurs" as const },
  { id: "presence", key: "presence" as const },
  { id: "dsig", key: "dsig" as const },
  { id: "contact", key: "contact" as const },
  { id: "faq", key: "faq" as const },
];

export function SiteHeader({ inverted = false }: { inverted?: boolean }) {
  const { t, locale, setLocale } = useLocale();
  const [open, setOpen] = useState(false);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b backdrop-blur-md",
        inverted
          ? "border-white/10 bg-[#092820]/85 text-white"
          : "border-border/70 bg-[#f5f7f4]/90 text-foreground",
      )}
    >
      <div className="hl-section flex h-16 items-center justify-between gap-4 md:h-[4.25rem]">
        <Link href="/" className="min-w-0 shrink-0">
          <HabitaLinkLogo inverted={inverted} />
        </Link>

        <nav
          className="hidden items-center gap-6 lg:flex"
          aria-label="Navigation principale"
        >
          {ANCHORS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className={cn(
                "text-sm font-semibold tracking-tight transition-colors",
                inverted
                  ? "text-white/75 hover:text-white"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t.nav[item.key]}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <div
            className="hidden items-center rounded-xl border border-white/15 p-0.5 text-xs font-bold sm:flex"
            role="group"
            aria-label="Langue"
          >
            {(["fr", "en"] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLocale(code)}
                className={cn(
                  "rounded-[10px] px-2.5 py-1.5 uppercase tracking-wide transition-colors",
                  locale === code
                    ? inverted
                      ? "bg-mint text-brand-deep"
                      : "bg-brand text-white"
                    : inverted
                      ? "text-white/70 hover:text-white"
                      : "text-muted-foreground hover:text-foreground",
                )}
                aria-pressed={locale === code}
              >
                {code}
              </button>
            ))}
          </div>

          <Button
            variant="ghost"
            nativeButton={false}
            className={cn(
              "hidden rounded-xl px-3 font-semibold sm:inline-flex",
              inverted && "text-white/85 hover:bg-white/10 hover:text-white",
            )}
            render={<Link href="/connexion" />}
          >
            {t.nav.login}
          </Button>
          <Button
            nativeButton={false}
            className="hl-cta-header hidden h-10 px-4 sm:inline-flex"
            render={<Link href="/inscription" />}
          >
            {t.nav.register}
          </Button>

          <button
            type="button"
            className={cn(
              "inline-flex size-10 items-center justify-center rounded-xl border lg:hidden",
              inverted
                ? "border-white/20 text-white"
                : "border-border text-foreground",
            )}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={t.nav.menu}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open ? (
        <div
          id="mobile-nav"
          className={cn(
            "border-t px-5 py-4 lg:hidden",
            inverted ? "border-white/10 bg-[#092820]" : "border-border bg-background",
          )}
        >
          <nav className="flex flex-col gap-3" aria-label="Navigation mobile">
            {ANCHORS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="text-sm font-semibold"
                onClick={() => setOpen(false)}
              >
                {t.nav[item.key]}
              </a>
            ))}
            <div className="mt-2 flex gap-2">
              <Button
                nativeButton={false}
                className="hl-cta-header flex-1"
                render={<Link href="/inscription" />}
              >
                {t.nav.register}
              </Button>
              <Button
                variant="outline"
                nativeButton={false}
                className="flex-1 rounded-xl"
                render={<Link href="/connexion" />}
              >
                {t.nav.login}
              </Button>
            </div>
            <div className="mt-2 flex gap-2">
              {(["fr", "en"] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLocale(code)}
                  className={cn(
                    "rounded-xl border px-3 py-2 text-xs font-bold uppercase",
                    locale === code ? "border-brand bg-brand text-white" : "border-border",
                  )}
                >
                  {code}
                </button>
              ))}
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
