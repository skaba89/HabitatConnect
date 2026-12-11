"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/app-shell";
import {
  ErrorState,
  LoadingState,
  PageHeader,
  SectionPanel,
  SectionReveal,
  StatusPill,
} from "@/components/spaces";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api";
import { useSessionToken } from "@/hooks/use-session-token";

type Profile = {
  id: string;
  employment_sector: string | null;
  employer_name: string | null;
  matricule: string | null;
  monthly_income_gnf: string | null;
  household_size: number;
  preferred_regions: string | null;
  kyc_status: string;
};

export default function CitizenProfilePage() {
  const token = useSessionToken();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (accessToken: string) => {
    try {
      const p = await apiFetch<Profile>("/api/v1/citizens/me/profile", {
        token: accessToken,
      });
      startTransition(() => {
        setProfile(p);
        setError(null);
        setPageLoading(false);
      });
    } catch (e) {
      startTransition(() => {
        setError(e instanceof Error ? e.message : "Erreur");
        setPageLoading(false);
      });
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    void load(token);
  }, [token, load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!profile || !token) return;
    setLoading(true);
    try {
      const updated = await apiFetch<Profile>("/api/v1/citizens/me/profile", {
        method: "PUT",
        token,
        body: JSON.stringify({
          employment_sector: profile.employment_sector,
          employer_name: profile.employer_name,
          matricule: profile.matricule,
          monthly_income_gnf: profile.monthly_income_gnf,
          household_size: profile.household_size,
          preferred_regions: profile.preferred_regions,
        }),
      });
      setProfile(updated);
      toast.success("Profil mis à jour");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell title="Profil socio-économique">
      <SectionReveal>
        <PageHeader
          eyebrow="Citoyen"
          title="Profil socio-économique"
          description="Informations utilisées pour l'instruction et les propositions d'éligibilité."
        />
      </SectionReveal>

      <SectionReveal delayMs={50}>
        <SectionPanel className="max-w-xl">
          {pageLoading && <LoadingState rows={6} />}
          {!pageLoading && error && (
            <ErrorState
              description={error}
              onRetry={() => {
                setPageLoading(true);
                if (token) void load(token);
              }}
            />
          )}
          {!pageLoading && !error && profile && (
            <form onSubmit={save} className="space-y-4">
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">Statut KYC</span>
                <StatusPill status={profile.kyc_status} />
              </div>
              <div className="space-y-2">
                <Label>Secteur d&apos;emploi</Label>
                <Input
                  value={profile.employment_sector || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, employment_sector: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Employeur</Label>
                <Input
                  value={profile.employer_name || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, employer_name: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Matricule</Label>
                <Input
                  value={profile.matricule || ""}
                  onChange={(e) => setProfile({ ...profile, matricule: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Revenu mensuel (GNF)</Label>
                <Input
                  value={profile.monthly_income_gnf || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, monthly_income_gnf: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Taille du ménage</Label>
                <Input
                  type="number"
                  value={profile.household_size}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      household_size: Number(e.target.value),
                    })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Régions préférées</Label>
                <Input
                  value={profile.preferred_regions || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, preferred_regions: e.target.value })
                  }
                />
              </div>
              <Button type="submit" disabled={loading}>
                {loading ? "Enregistrement…" : "Enregistrer"}
              </Button>
            </form>
          )}
        </SectionPanel>
      </SectionReveal>
    </AppShell>
  );
}
