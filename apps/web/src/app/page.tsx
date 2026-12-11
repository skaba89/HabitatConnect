import Link from "next/link";
import { ArrowRight, Building2, Landmark, ShieldCheck } from "lucide-react";

import { HabitaLinkLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function MarketingPage() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 md:px-6">
        <HabitaLinkLogo />
        <div className="flex items-center gap-2">
          <Button variant="ghost" render={<Link href="/connexion" />}>
            Connexion
          </Button>
          <Button render={<Link href="/inscription" />}>Créer un compte</Button>
        </div>
      </header>

      <section className="relative mx-auto grid min-h-[calc(100vh-5.5rem)] w-full max-w-6xl items-center gap-10 px-4 pb-16 pt-6 md:grid-cols-[1.1fr_0.9fr] md:px-6">
        <div className="animate-fade-up">
          <p className="mb-4 text-sm font-medium uppercase tracking-[0.18em] text-brand">
            DSIG Consulting · HabitaLink 360
          </p>
          <h1 className="font-heading text-4xl font-semibold tracking-tight text-brand-deep md:text-6xl">
            HabitaLink{" "}
            <span className="bg-[linear-gradient(120deg,#24775A,#D8BB79)] bg-clip-text text-transparent">
              360
            </span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground md:text-xl">
            Le logement accessible. Le financement maîtrisé. Une plateforme
            institutionnelle pour piloter le cycle de vie du financement du
            logement — de la demande citoyenne à la gestion du patrimoine.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" render={<Link href="/inscription" />}>
              Accéder au portail citoyen
              <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
            <Button size="lg" variant="outline" render={<Link href="/connexion" />}>
              Espace institutionnel
            </Button>
          </div>
          <p className="mt-6 max-w-lg text-xs leading-relaxed text-muted-foreground">
            Édition commerciale DSIG. Les interfaces métier sont destinées à un
            environnement de recette privé. Aucune affiliation officielle
            AGUIFIL n&apos;est revendiquée sans convention.
          </p>
        </div>

        <div className="animate-fade-up-delay relative overflow-hidden rounded-[2rem] border border-white/40 bg-[linear-gradient(160deg,#102B29_0%,#1a4a40_45%,#24775A_100%)] p-8 text-white shadow-2xl shadow-brand-deep/20">
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-gold/30 blur-3xl animate-soft-pulse" />
          <div className="absolute bottom-0 left-0 h-32 w-full bg-[radial-gradient(circle_at_20%_80%,rgba(216,187,121,0.35),transparent_55%)]" />
          <div className="relative space-y-6">
            <p className="text-sm uppercase tracking-[0.2em] text-gold">
              Cycle institutionnel
            </p>
            <ul className="space-y-4 text-sm/relaxed text-white/90">
              <li className="flex gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
                Inscription, KYC et instruction administrative traçable.
              </li>
              <li className="flex gap-3">
                <Landmark className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
                Simulation financière, partenaires bancaires et fonds de
                garantie.
              </li>
              <li className="flex gap-3">
                <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
                Programmes immobiliers, foncier, attribution et patrimoine.
              </li>
            </ul>
            <div className="rounded-2xl border border-white/15 bg-white/5 p-4 text-xs text-white/75">
              Marché initial : République de Guinée · GNF · FR/EN · architecture
              souveraine compatible VPS DSIG.
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
