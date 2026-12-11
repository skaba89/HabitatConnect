import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { HabitaLinkLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function MarketingPage() {
  return (
    <div className="min-h-screen bg-brand-deep text-white">
      <section className="relative isolate flex min-h-screen flex-col overflow-hidden hl-hero-plane">
        {/* Atmosphère organique uniquement — aucun motif en grille */}
        <div className="pointer-events-none absolute inset-0 hl-horizon" aria-hidden />
        <div className="pointer-events-none absolute inset-0 hl-wave" aria-hidden />
        <div className="pointer-events-none absolute inset-0 hl-noise" aria-hidden />

        <div
          className="pointer-events-none absolute -left-28 top-[28%] h-[26rem] w-[26rem] rounded-full bg-brand/35 blur-3xl animate-soft-drift"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -right-20 bottom-[-4rem] h-[22rem] w-[34rem] rounded-full bg-teal/15 blur-3xl"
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
            <p className="hl-eyebrow animate-fade-up text-mint">
              DSIG Consulting · Guinée
            </p>

            <h1 className="hl-display animate-rise-in mt-7 text-[clamp(2.75rem,9vw,5.75rem)] text-white">
              HabitaLink{" "}
              <span className="text-mint">360</span>
            </h1>

            <div className="animate-fade-up-delay mt-7 max-w-xl md:mt-8">
              <div className="hl-gold-rule mb-5" />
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

          <div className="animate-fade-up-late mt-14 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/10 pt-6 text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-white/45 md:mt-16">
            <span className="whitespace-nowrap">Expertise numérique · logement</span>
            <span className="hidden h-3 w-px bg-white/15 sm:block" aria-hidden />
            <span className="whitespace-nowrap">GNF · FR / EN</span>
            <span className="hidden h-3 w-px bg-white/15 sm:block" aria-hidden />
            <span className="whitespace-nowrap">Conçu par DSIG Consulting</span>
          </div>
        </div>
      </section>
    </div>
  );
}
