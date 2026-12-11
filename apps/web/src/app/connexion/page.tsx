"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { HabitaLinkLogo } from "@/components/brand/logo";
import { AmbientGlow } from "@/components/motion/ambient-glow";
import { FadeUp } from "@/components/motion/fade-up";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch, type TokenResponse } from "@/lib/api";
import { saveSession, spaceHome } from "@/lib/auth-store";
import { cn } from "@/lib/utils";

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("citoyen@demo.habitalink.local");
  const [password, setPassword] = useState("HabitaLink!2026");
  const [loading, setLoading] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFieldError(null);

    if (!identifier.trim() || !password) {
      setFieldError("Renseignez l'identifiant et le mot de passe.");
      return;
    }

    setLoading(true);
    try {
      const session = await apiFetch<TokenResponse>("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({
          identifier,
          password,
          organization_code: "AGUIFIL-DEMO",
        }),
      });
      saveSession(session);
      toast.success("Connexion réussie");
      router.push(spaceHome(session.space));
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Échec de connexion";
      setFieldError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
      <aside className="relative hidden overflow-hidden hl-auth-panel text-white lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-12">
        <div className="pointer-events-none absolute inset-0 hl-noise" aria-hidden />
        <AmbientGlow className="-left-10 top-16 h-56 w-56" tone="gold" />
        <AmbientGlow className="bottom-10 right-0 h-64 w-64" tone="brand" />
        <div className="relative z-10">
          <HabitaLinkLogo inverted />
        </div>
        <div className="relative z-10 max-w-md">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-gold/90">
            Accès sécurisé
          </p>
          <h2 className="mt-4 font-heading text-3xl font-semibold tracking-tight xl:text-4xl">
            Pilotez le cycle du financement du logement.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-white/70">
            Espaces citoyen, instruction, finance, banque et direction —
            démonstration institutionnelle éditée par DSIG Consulting.
          </p>
        </div>
        <p className="relative z-10 text-xs text-white/45">
          Environnement de recette privé · aucune affiliation officielle
          revendiquée sans convention.
        </p>
      </aside>

      <div className="flex flex-col justify-center px-4 py-10 sm:px-8 lg:px-12 xl:px-16">
        <FadeUp className="mx-auto w-full max-w-md">
          <Link href="/" className="mb-8 inline-block lg:hidden">
            <HabitaLinkLogo />
          </Link>
          <h1 className="font-heading text-3xl font-semibold tracking-tight">
            Connexion
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Identifiez-vous pour accéder à votre espace métier HabitaLink 360.
          </p>

          <form onSubmit={onSubmit} className="mt-8 space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="identifier">E-mail ou téléphone</Label>
              <Input
                id="identifier"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  setFieldError(null);
                }}
                autoComplete="username"
                aria-invalid={!!fieldError}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Mot de passe</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setFieldError(null);
                }}
                autoComplete="current-password"
                aria-invalid={!!fieldError}
                required
              />
            </div>

            {fieldError ? (
              <p
                className="rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2 text-sm text-destructive"
                role="alert"
              >
                {fieldError}
              </p>
            ) : null}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Connexion…" : "Se connecter"}
            </Button>
          </form>

          <p className="mt-6 text-sm text-muted-foreground">
            Pas de compte ?{" "}
            <Link
              href="/inscription"
              className="font-medium text-brand underline-offset-4 hover:underline"
            >
              S&apos;inscrire
            </Link>
          </p>

          <div
            className={cn(
              "mt-8 rounded-xl border border-border/80 bg-white/70 p-4 text-xs leading-relaxed text-muted-foreground dark:bg-card/60",
            )}
          >
            <p className="font-medium text-foreground/80">Accès démonstration</p>
            <p className="mt-1.5">
              Domaine{" "}
              <code className="rounded bg-secondary px-1 py-0.5 text-[11px] text-foreground">
                *@demo.habitalink.local
              </code>{" "}
              · mot de passe{" "}
              <code className="rounded bg-secondary px-1 py-0.5 text-[11px] text-foreground">
                HabitaLink!2026
              </code>
            </p>
            <p className="mt-2 text-[11px] text-muted-foreground/90">
              Ex. citoyen@demo.habitalink.local · instructeur@demo.habitalink.local ·
              direction@demo.habitalink.local
            </p>
          </div>
        </FadeUp>
      </div>
    </div>
  );
}
