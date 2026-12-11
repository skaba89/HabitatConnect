"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { HabitaLinkLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch, type TokenResponse } from "@/lib/api";
import { saveSession, spaceHome } from "@/lib/auth-store";

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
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
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_0.9fr]">
      <aside className="relative hidden overflow-hidden hl-auth-panel text-white lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <div className="pointer-events-none absolute inset-0 hl-filament opacity-50" aria-hidden />
        <div className="pointer-events-none absolute inset-0 hl-noise" aria-hidden />
        <div
          className="pointer-events-none absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-[#d96a8f]/25 blur-3xl"
          aria-hidden
        />

        <div className="relative z-10">
          <HabitaLinkLogo inverted />
        </div>

        <div className="relative z-10 max-w-lg">
          <p className="hl-eyebrow flex items-center gap-2 text-lavender">
            <span className="inline-block h-2 w-2 rounded-[2px] bg-gold" aria-hidden />
            Accès sécurisé
          </p>
          <h2 className="hl-display mt-6 text-[clamp(2.4rem,4vw,3.75rem)] text-white">
            Pilotez le cycle
            <span className="mt-1 block text-lavender">du financement.</span>
          </h2>
          <div className="hl-gold-rule mt-8" />
          <p className="mt-6 max-w-sm text-sm leading-relaxed text-white/60">
            Espaces citoyen, instruction, finance, banque et direction —
            démonstration institutionnelle éditée par DSIG Consulting.
          </p>
        </div>

        <p className="relative z-10 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-white/35">
          Recette privée · sans affiliation revendiquée
        </p>
      </aside>

      <div className="relative flex flex-col justify-center bg-[#fbfdff] px-5 py-12 sm:px-10 lg:px-14 xl:px-20">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(ellipse_at_top,rgba(209,198,255,0.35),transparent_70%)]" aria-hidden />
        <div className="relative mx-auto w-full max-w-md animate-fade-up">
          <Link href="/" className="mb-10 inline-block lg:hidden">
            <HabitaLinkLogo />
          </Link>
          <p className="hl-eyebrow text-brand">Session</p>
          <h1 className="mt-4 text-4xl font-extrabold tracking-[-0.05em] text-brand-deep md:text-5xl">
            Connexion
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Identifiez-vous pour accéder à votre espace métier HabitaLink 360.
          </p>

          <form onSubmit={onSubmit} className="mt-10 space-y-5" noValidate>
            <div className="space-y-2">
              <Label htmlFor="identifier" className="text-[0.7rem] font-bold uppercase tracking-[0.14em]">
                E-mail ou téléphone
              </Label>
              <Input
                id="identifier"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  setFieldError(null);
                }}
                autoComplete="username"
                aria-invalid={!!fieldError}
                className="h-11 rounded-xl border-border/90 bg-white"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-[0.7rem] font-bold uppercase tracking-[0.14em]">
                Mot de passe
              </Label>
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
                className="h-11 rounded-xl border-border/90 bg-white"
                required
              />
            </div>

            {fieldError ? (
              <p
                className="rounded-xl border border-destructive/25 bg-destructive/5 px-3 py-2 text-sm text-destructive"
                role="alert"
              >
                {fieldError}
              </p>
            ) : null}

            <Button
              type="submit"
              className="h-11 w-full rounded-xl bg-brand-deep font-bold text-white hover:bg-[#29164c]"
              disabled={loading}
            >
              {loading ? "Connexion…" : "Se connecter"}
            </Button>
          </form>

          <p className="mt-8 text-sm text-muted-foreground">
            Pas de compte ?{" "}
            <Link
              href="/inscription"
              className="font-bold text-brand underline-offset-4 hover:underline"
            >
              S&apos;inscrire
            </Link>
          </p>

          <div className="mt-10 border-t border-border/70 pt-6 text-xs leading-relaxed text-muted-foreground">
            <p className="font-bold uppercase tracking-[0.14em] text-foreground/70">
              Accès démonstration
            </p>
            <p className="mt-2">
              Comptes de recette sur{" "}
              <code className="rounded-md bg-secondary px-1.5 py-0.5 text-[11px] text-foreground">
                *@demo.habitalink.local
              </code>
              . Identifiants communiqués hors interface.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
