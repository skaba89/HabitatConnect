import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { HabitaLinkLogo } from "@/components/brand/logo";
import { AmbientGlow } from "@/components/motion/ambient-glow";
import { FadeUp } from "@/components/motion/fade-up";
import { Button } from "@/components/ui/button";

export default function MarketingPage() {
  return (
    <div className="min-h-screen bg-brand-deep text-white">
      <section className="relative isolate flex min-h-screen flex-col overflow-hidden hl-atmosphere">
        <div className="pointer-events-none absolute inset-0 hl-grid-fade" aria-hidden />
        <div className="pointer-events-none absolute inset-0 hl-noise" aria-hidden />
        <AmbientGlow className="-left-16 top-24 h-64 w-64" tone="brand" />
        <AmbientGlow className="right-0 top-10 h-72 w-72" tone="gold" />
        <AmbientGlow
          className="bottom-10 left-1/3 h-56 w-80 opacity-60"
          tone="brand"
        />

        <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-5 md:px-6">
          <HabitaLinkLogo inverted className="min-w-0" />
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Button
              variant="ghost"
              nativeButton={false}
              className="text-white/85 hover:bg-white/10 hover:text-white"
              render={<Link href="/connexion" />}
            >
              Connexion
            </Button>
            <Button
              nativeButton={false}
              className="bg-gold text-brand-deep hover:bg-gold/90"
              render={<Link href="/inscription" />}
            >
              <span className="sm:hidden">S&apos;inscrire</span>
              <span className="hidden sm:inline">Créer un compte</span>
            </Button>
          </div>
        </header>

        <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 pb-20 pt-10 md:px-6 md:pb-24">
          <FadeUp className="max-w-3xl">
            <p className="mb-5 text-xs font-medium uppercase tracking-[0.22em] text-gold/90 md:text-sm">
              DSIG Consulting · édition commerciale
            </p>
            <h1 className="font-heading text-5xl font-semibold tracking-tight text-white md:text-7xl">
              HabitaLink{" "}
              <span className="bg-[linear-gradient(120deg,#F5E6C0_0%,#D8BB79_55%,#B8944F_100%)] bg-clip-text text-transparent">
                360
              </span>
            </h1>
            <p className="mt-5 max-w-xl font-heading text-xl font-medium tracking-tight text-white/92 md:text-2xl">
              Le logement accessible. Le financement maîtrisé.
            </p>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-white/70 md:text-lg">
              Plateforme institutionnelle pour piloter le cycle de vie du
              financement du logement — de la demande citoyenne à la gestion du
              patrimoine.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Button
                size="lg"
                nativeButton={false}
                className="bg-white text-brand-deep hover:bg-white/90"
                render={<Link href="/inscription" />}
              >
                Accéder au portail citoyen
                <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                nativeButton={false}
                className="border-white/25 bg-white/5 text-white hover:bg-white/10 hover:text-white"
                render={<Link href="/connexion" />}
              >
                Espace institutionnel
              </Button>
            </div>
          </FadeUp>

          <FadeUp
            delay="short"
            className="mt-16 max-w-2xl border-t border-white/15 pt-6 text-sm leading-relaxed text-white/55"
          >
            Marché initial : République de Guinée · GNF · FR/EN · architecture
            souveraine compatible VPS DSIG. Environnement de démonstration —
            aucune affiliation institutionnelle n&apos;est revendiquée sans
            convention.
          </FadeUp>
        </div>
      </section>
    </div>
  );
}
