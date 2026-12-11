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
  const [identifier, setIdentifier] = useState("citoyen@demo.habitalink.local");
  const [password, setPassword] = useState("HabitaLink!2026");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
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
      toast.error(err instanceof Error ? err.message : "Échec de connexion");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-10">
      <Link href="/" className="mb-8">
        <HabitaLinkLogo />
      </Link>
      <h1 className="font-heading text-3xl font-semibold tracking-tight">Connexion</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Comptes de démonstration synthétiques. Mot de passe : HabitaLink!2026
      </p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="identifier">E-mail ou téléphone</Label>
          <Input
            id="identifier"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Mot de passe</Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Connexion…" : "Se connecter"}
        </Button>
      </form>
      <p className="mt-6 text-sm text-muted-foreground">
        Pas de compte ?{" "}
        <Link href="/inscription" className="text-brand underline-offset-4 hover:underline">
          S&apos;inscrire
        </Link>
      </p>
      <div className="mt-8 rounded-xl border border-border bg-white/70 p-4 text-xs text-muted-foreground">
        Exemples : citoyen@demo.habitalink.local · instructeur@demo.habitalink.local ·
        direction@demo.habitalink.local
      </div>
    </div>
  );
}
