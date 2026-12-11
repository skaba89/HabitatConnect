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
    <div className="grid min-h-screen lg:grid-cols-[0.9fr_1.1fr]">
      <aside className="relative hidden overflow-hidden hl-auth-panel text-[#f7f5f0] lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <div className="pointer-events-none absolute inset-0 hl-filament opacity-50" aria-hidden />
        <div className="pointer-events-none absolute inset-0 hl-noise" aria-hidden />
        <div className="relative z-10">
          <HabitaLinkLogo inverted />
        </div>
        <div className="relative z-10 max-w-md">
          <p className="hl-eyebrow text-gold/85">Portail citoyen</p>
          <h2 className="hl-display mt-6 text-5xl text-[#f7f5f0] xl:text-6xl">
            Déposez.
            <span className="mt-2 block text-gold">Suivez.</span>
          </h2>
          <div className="hl-gold-rule mt-8 w-20" />
          <p className="mt-6 text-sm leading-relaxed text-[#f7f5f0]/55">
            Espace personnel, pièces justificatives, simulation et suivi — dans
            un environnement de démonstration contrôlé.
          </p>
        </div>
        <p className="relative z-10 text-[0.65rem] uppercase tracking-[0.2em] text-[#f7f5f0]/35">
          HabitaLink 360 · DSIG Consulting
        </p>
      </aside>

      <div className="relative flex flex-col justify-center bg-[#f7f5f0] px-5 py-12 sm:px-10 lg:px-14 xl:px-20">
        <div className="relative mx-auto w-full max-w-md animate-fade-up">
          <Link href="/" className="mb-10 inline-block lg:hidden">
            <HabitaLinkLogo />
          </Link>
          <p className="hl-eyebrow text-brand">Nouveau dossier</p>
          <h1 className="font-heading mt-4 text-4xl font-medium tracking-tight text-brand-deep md:text-5xl">
            Inscription
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Créez votre espace pour déposer et suivre une demande de logement.
          </p>

          <form onSubmit={onSubmit} className="mt-10 space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="fullName" className="text-[0.7rem] uppercase tracking-[0.14em]">
                Nom complet
              </Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  setFieldError(null);
                }}
                className="h-11 rounded-sm border-border/80 bg-white/80"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone" className="text-[0.7rem] uppercase tracking-[0.14em]">
                Téléphone
              </Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setFieldError(null);
                }}
                className="h-11 rounded-sm border-border/80 bg-white/80"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email" className="text-[0.7rem] uppercase tracking-[0.14em]">
                E-mail (optionnel)
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 rounded-sm border-border/80 bg-white/80"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-[0.7rem] uppercase tracking-[0.14em]">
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
                autoComplete="new-password"
                className="h-11 rounded-sm border-border/80 bg-white/80"
                required
              />
            </div>

            {fieldError ? (
              <p
                className="rounded-sm border border-destructive/25 bg-destructive/5 px-3 py-2 text-sm text-destructive"
                role="alert"
              >
                {fieldError}
              </p>
            ) : null}

            <Button
              type="submit"
              className="h-11 w-full rounded-full bg-brand-deep text-[#f7f5f0] hover:bg-brand"
              disabled={loading}
            >
              {loading ? "Création…" : "Créer mon compte"}
            </Button>
          </form>

          <p className="mt-8 text-sm text-muted-foreground">
            Déjà inscrit ?{" "}
            <Link
              href="/connexion"
              className="font-medium text-brand underline-offset-4 hover:underline"
            >
              Se connecter
            </Link>
          </p>

          <div className="mt-10 border-t border-border/70 pt-6 text-xs leading-relaxed text-muted-foreground">
            <p className="font-medium uppercase tracking-[0.16em] text-foreground/70">
              Compte de démo existant
            </p>
            <p className="mt-2">
              Domaine{" "}
              <code className="rounded-sm bg-secondary px-1.5 py-0.5 text-[11px] text-foreground">
                *@demo.habitalink.local
              </code>
              . Identifiants fournis hors interface.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
