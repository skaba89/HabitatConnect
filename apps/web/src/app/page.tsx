import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { HabitaLinkLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function MarketingPage() {
  return (
    <div className="min-h-screen bg-ink text-[#f7f5f0]">
      <section className="relative isolate flex min-h-screen flex-col overflow-hidden hl-hero-plane">
        {/* Architectural plane — dominant full-bleed atmosphere */}
        <div className="pointer-events-none absolute inset-0 hl-filament animate-filament" aria-hidden />
        <div className="pointer-events-none absolute inset-0 hl-horizon" aria-hidden />
        <div className="pointer-events-none absolute inset-0 hl-noise" aria-hidden />

        {/* Filament accents */}
        <div
          className="pointer-events-none absolute left-[12%] top-0 hidden h-full w-px bg-gradient-to-b from-transparent via-gold/35 to-transparent md:block animate-gold-breathe"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute bottom-[18%] left-0 hidden h-px w-full bg-gradient-to-r from-transparent via-gold/25 to-transparent lg:block"
          aria-hidden
        />
        <svg
          className="pointer-events-none absolute -right-8 bottom-0 h-[55vh] w-[55vw] opacity-[0.14] md:opacity-[0.18]"
          viewBox="0 0 800 600"
          fill="none"
          aria-hidden
        >
          <path d="M40 520 L220 180 L400 520 Z" stroke="#C4A46A" strokeWidth="1.2" />
          <path d="M220 180 L520 80 L700 420 L400 520 Z" stroke="#C4A46A" strokeWidth="1" />
          <path d="M520 80 L760 160" stroke="#F7F5F0" strokeWidth="0.8" opacity="0.5" />
          <circle cx="220" cy="180" r="3" fill="#C4A46A" />
          <circle cx="520" cy="80" r="3" fill="#C4A46A" />
        </svg>

        <header className="relative z-10 mx-auto flex w-full max-w-[90rem] items-center justify-between gap-4 px-5 py-6 md:px-10 lg:px-14">
          <HabitaLinkLogo inverted className="min-w-0" />
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Button
              variant="ghost"
              nativeButton={false}
              className="rounded-full px-4 text-[#f7f5f0]/80 hover:bg-white/5 hover:text-[#f7f5f0]"
              render={<Link href="/connexion" />}
            >
              Connexion
            </Button>
            <Button
              nativeButton={false}
              className="rounded-full bg-gold px-5 text-ink hover:bg-gold-soft"
              render={<Link href="/inscription" />}
            >
              Ouvrir un compte
            </Button>
          </div>
        </header>

        <div className="relative z-10 mx-auto flex w-full max-w-[90rem] flex-1 flex-col justify-end px-5 pb-16 pt-10 md:justify-center md:px-10 md:pb-24 lg:px-14">
          <div className="max-w-5xl">
            <p className="hl-eyebrow animate-fade-up text-gold/90">
              DSIG Consulting · Guinée
            </p>

            <h1 className="hl-display animate-rise-in mt-8 text-[clamp(3.4rem,12vw,9.5rem)] text-[#f7f5f0]">
              HabitaLink
              <span className="mt-1 block text-gold md:mt-2">360</span>
            </h1>

            <div className="animate-fade-up-delay mt-8 max-w-xl md:mt-10">
              <div className="hl-gold-rule mb-6 w-24" />
              <p className="font-heading text-2xl font-medium tracking-tight text-[#f7f5f0]/92 md:text-3xl">
                Le logement accessible. Le financement maîtrisé.
              </p>
              <p className="mt-4 max-w-md text-[0.95rem] leading-relaxed text-[#f7f5f0]/55 md:text-base">
                Plateforme institutionnelle pour le cycle de vie du financement
                du logement — de la demande citoyenne au patrimoine.
              </p>
            </div>

            <div className="animate-fade-up-late mt-10 flex flex-wrap items-center gap-3 md:mt-12">
              <Button
                size="lg"
                nativeButton={false}
                className="hl-cta-primary h-12 px-7 text-[0.95rem]"
                render={<Link href="/inscription" />}
              >
                Portail citoyen
                <ArrowUpRight className="ml-1.5 h-4 w-4" />
              </Button>
              <Button
                size="lg"
                nativeButton={false}
                className="hl-cta-ghost h-12 px-7 text-[0.95rem]"
                render={<Link href="/connexion" />}
              >
                Espace institutionnel
              </Button>
            </div>
          </div>

          <div className="animate-fade-up-late mt-16 flex max-w-3xl flex-col gap-3 border-t border-white/10 pt-6 text-[0.7rem] uppercase tracking-[0.18em] text-[#f7f5f0]/40 md:mt-20 md:flex-row md:items-center md:gap-8">
            <span>République de Guinée</span>
            <span className="hidden h-3 w-px bg-white/15 md:block" />
            <span>GNF · FR / EN</span>
            <span className="hidden h-3 w-px bg-white/15 md:block" />
            <span>Architecture souveraine DSIG</span>
          </div>
        </div>
      </section>
    </div>
  );
}
