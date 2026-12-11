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
import { saveSession } from "@/lib/auth-store";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("+224");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFieldError(null);

    if (!fullName.trim()) {
      setFieldError("Le nom complet est obligatoire.");
      return;
    }
    if (!phone.trim() || phone.trim().length < 8) {
      setFieldError("Indiquez un numéro de téléphone valide.");
      return;
    }
    if (password.length < 8) {
      setFieldError("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }

    setLoading(true);
    try {
      const session = await apiFetch<TokenResponse>("/api/v1/auth/register", {
        method: "POST",
        body: JSON.stringify({
          full_name: fullName,
          phone,
          email: email || null,
          password,
          organization_code: "AGUIFIL-DEMO",
        }),
      });
      saveSession(session);
      toast.success("Compte créé");
      router.push("/citoyen");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Inscription impossible";
      setFieldError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[0.95fr_1.05fr]">
      <aside className="relative hidden overflow-hidden hl-auth-panel text-white lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-12">
        <div className="pointer-events-none absolute inset-0 hl-noise" aria-hidden />
        <AmbientGlow className="left-8 top-20 h-52 w-52" tone="brand" />
        <AmbientGlow className="-right-8 bottom-16 h-60 w-60" tone="gold" />
        <div className="relative z-10">
          <HabitaLinkLogo inverted />
        </div>
        <div className="relative z-10 max-w-md">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-gold/90">
            Portail citoyen
          </p>
          <h2 className="mt-4 font-heading text-3xl font-semibold tracking-tight xl:text-4xl">
            Déposez et suivez votre demande de logement.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-white/70">
            Création d&apos;espace personnel, dépôt de pièces, simulation et
            suivi — dans un environnement de démonstration contrôlé.
          </p>
        </div>
        <p className="relative z-10 text-xs text-white/45">
          HabitaLink 360 · DSIG Consulting
        </p>
      </aside>

      <div className="flex flex-col justify-center px-4 py-10 sm:px-8 lg:px-12 xl:px-16">
        <FadeUp className="mx-auto w-full max-w-md">
          <Link href="/" className="mb-8 inline-block lg:hidden">
            <HabitaLinkLogo />
          </Link>
          <h1 className="font-heading text-3xl font-semibold tracking-tight">
            Inscription citoyenne
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Créez votre espace personnel pour déposer et suivre une demande de
            logement.
          </p>

          <form onSubmit={onSubmit} className="mt-8 space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="fullName">Nom complet</Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  setFieldError(null);
                }}
                autoComplete="name"
                aria-invalid={!!fieldError}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Téléphone</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setFieldError(null);
                }}
                autoComplete="tel"
                aria-invalid={!!fieldError}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">E-mail (optionnel)</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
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
                autoComplete="new-password"
                minLength={8}
                aria-invalid={!!fieldError}
                required
              />
              <p className="text-[11px] text-muted-foreground">
                Minimum 8 caractères.
              </p>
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
              {loading ? "Création…" : "Créer mon compte"}
            </Button>
          </form>

          <p className="mt-6 text-sm text-muted-foreground">
            Déjà inscrit ?{" "}
            <Link
              href="/connexion"
              className="font-medium text-brand underline-offset-4 hover:underline"
            >
              Se connecter
            </Link>
          </p>

          <div className="mt-8 rounded-xl border border-border/80 bg-white/70 p-4 text-xs leading-relaxed text-muted-foreground dark:bg-card/60">
            <p className="font-medium text-foreground/80">Compte de démo existant</p>
            <p className="mt-1.5">
              Utilisez un identifiant{" "}
              <code className="rounded bg-secondary px-1 py-0.5 text-[11px]">
                *@demo.habitalink.local
              </code>{" "}
              et le mot de passe{" "}
              <code className="rounded bg-secondary px-1 py-0.5 text-[11px]">
                HabitaLink!2026
              </code>{" "}
              depuis la page connexion.
            </p>
          </div>
        </FadeUp>
      </div>
    </div>
  );
}
