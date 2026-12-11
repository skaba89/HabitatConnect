import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { HabitaLinkLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function MarketingPage() {
  return (
    <div className="min-h-screen bg-brand-deep text-white">
      <section className="relative isolate flex min-h-screen flex-col overflow-hidden hl-hero-plane">
        <div className="pointer-events-none absolute inset-0 hl-filament animate-filament" aria-hidden />
        <div className="pointer-events-none absolute inset-0 hl-horizon" aria-hidden />
        <div className="pointer-events-none absolute inset-0 hl-noise" aria-hidden />

        {/* Soft violet orbs — langage DSIG */}
        <div
          className="pointer-events-none absolute -left-24 top-1/3 h-[28rem] w-[28rem] rounded-full bg-[#704bb9]/25 blur-3xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -right-16 bottom-0 h-[22rem] w-[36rem] rounded-full bg-[#d96a8f]/20 blur-3xl"
          aria-hidden
        />

        <header className="relative z-10 mx-auto flex w-full max-w-[90rem] items-center justify-between gap-4 px-5 py-5 md:px-10 lg:px-14">
          <HabitaLinkLogo inverted className="min-w-0" />
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Button
              variant="ghost"
              nativeButton={false}
              className="rounded-xl px-4 font-semibold text-white/85 hover:bg-white/10 hover:text-white"
              render={<Link href="/connexion" />}
            >
              Connexion
            </Button>
            <Button
              nativeButton={false}
              className="hl-cta-header h-10 px-5"
              render={<Link href="/inscription" />}
            >
              Ouvrir un compte
            </Button>
          </div>
        </header>

        <div className="relative z-10 mx-auto flex w-full max-w-[90rem] flex-1 flex-col justify-end px-5 pb-16 pt-10 md:justify-center md:px-10 md:pb-24 lg:px-14">
          <div className="max-w-4xl">
            <p className="hl-eyebrow animate-fade-up flex items-center gap-2 text-lavender">
              <span className="inline-block h-2 w-2 rounded-[2px] bg-gold" aria-hidden />
              DSIG Consulting · Guinée
            </p>

            <h1 className="hl-display animate-rise-in mt-7 text-[clamp(2.75rem,9vw,5.75rem)] text-white">
              HabitaLink{" "}
              <span className="text-lavender">360</span>
            </h1>

            <div className="animate-fade-up-delay mt-7 max-w-xl md:mt-8">
              <p className="text-[1.15rem] font-semibold leading-snug tracking-[-0.02em] text-white md:text-[1.35rem]">
                Le logement accessible. Le financement maîtrisé.
              </p>
              <p className="mt-4 max-w-lg text-[0.95rem] leading-relaxed text-white/65 md:text-base">
                Plateforme institutionnelle pour le cycle de vie du financement
                du logement — de la demande citoyenne au patrimoine.
              </p>
            </div>

            <div className="animate-fade-up-late mt-9 flex flex-wrap items-center gap-3 md:mt-10">
              <Button
                size="lg"
                nativeButton={false}
                className="hl-cta-primary h-12 px-6 text-[0.95rem]"
                render={<Link href="/inscription" />}
              >
                Portail citoyen
                <ArrowUpRight className="ml-1.5 h-4 w-4" />
              </Button>
              <Button
                size="lg"
                nativeButton={false}
                className="hl-cta-ghost h-12 px-6 text-[0.95rem]"
                render={<Link href="/connexion" />}
              >
                Espace institutionnel
              </Button>
            </div>
          </div>

          <div className="animate-fade-up-late mt-14 flex max-w-3xl items-start gap-3 border-t border-white/10 pt-6 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-white/45 md:mt-16">
            <span className="mt-0.5 inline-block h-8 w-[3px] shrink-0 rounded-sm bg-gold" aria-hidden />
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-8">
              <span>L&apos;expertise numérique, au service du logement</span>
              <span className="hidden h-3 w-px bg-white/15 md:block" />
              <span>GNF · FR / EN</span>
              <span className="hidden h-3 w-px bg-white/15 md:block" />
              <span>Édité par DSIG</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
