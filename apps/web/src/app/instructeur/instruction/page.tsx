"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/app-shell";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  SectionPanel,
  SectionReveal,
} from "@/components/spaces";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api";
import { useSessionToken } from "@/hooks/use-session-token";

type Dossier = {
  id: string;
  reference: string;
  instruction_stage: string;
  requested_amount_gnf: string | null;
  down_payment_gnf: string | null;
  property_price_gnf: string | null;
  employment_status: string | null;
  eligibility_status: string;
};

type Analysis = {
  id: string;
  monthly_payment_gnf: string;
  debt_ratio: string;
  effort_rate: string;
  residual_income_gnf: string;
  max_borrowable_gnf: string;
  created_at: string;
};

type EventRow = {
  id: string;
  from_stage: string | null;
  to_stage: string;
  event_type: string;
  comment: string | null;
  created_at: string;
};

export default function InstructionWorkspacePage() {
  const token = useSessionToken();
  const [applicationId, setApplicationId] = useState("");
  const [dossier, setDossier] = useState<Dossier | null>(null);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toStage, setToStage] = useState("prequalification");
  const [comment, setComment] = useState("");

  const load = useCallback(
    async (accessToken: string, id: string) => {
      setLoading(true);
      setError(null);
      try {
        const [d, ev, an] = await Promise.all([
          apiFetch<Dossier>(`/api/v1/instruction/dossiers/${id}`, {
            token: accessToken,
          }),
          apiFetch<EventRow[]>(`/api/v1/instruction/dossiers/${id}/events`, {
            token: accessToken,
          }),
          apiFetch<Analysis[]>(`/api/v1/instruction/dossiers/${id}/analysis`, {
            token: accessToken,
          }),
        ]);
        startTransition(() => {
          setDossier(d);
          setEvents(ev);
          setAnalyses(an);
          setLoading(false);
        });
      } catch (e) {
        startTransition(() => {
          setError(e instanceof Error ? e.message : "Erreur");
          setLoading(false);
        });
      }
    },
    [],
  );

  useEffect(() => {
    if (!token || !applicationId) return;
  }, [token, applicationId]);

  async function onOpen(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !applicationId.trim()) return;
    await load(token, applicationId.trim());
  }

  async function onTransition() {
    if (!token || !dossier) return;
    try {
      await apiFetch(`/api/v1/instruction/dossiers/${dossier.id}/transition`, {
        method: "POST",
        token,
        body: JSON.stringify({
          to_stage: toStage,
          comment: comment || null,
          assign_to_self: true,
        }),
      });
      toast.success("Étape mise à jour");
      await load(token, dossier.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Transition refusée");
    }
  }

  async function onAnalyze() {
    if (!token || !dossier) return;
    try {
      await apiFetch(`/api/v1/instruction/dossiers/${dossier.id}/analysis`, {
        method: "POST",
        token,
        body: JSON.stringify({}),
      });
      toast.success("Analyse financière enregistrée");
      await load(token, dossier.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Analyse impossible");
    }
  }

  return (
    <AppShell title="Instruction collaborative">
      <SectionReveal>
        <PageHeader
          eyebrow="V71–V74"
          title="Instruction collaborative"
          description="Dossier unifié, transitions d’étape et analyse Decimal — décisions humaines obligatoires."
        />
      </SectionReveal>

      <SectionPanel className="mt-8">
        <form onSubmit={onOpen} className="flex flex-wrap items-end gap-3">
          <div className="space-y-2">
            <Label htmlFor="app-id">Identifiant dossier (UUID)</Label>
            <Input
              id="app-id"
              value={applicationId}
              onChange={(e) => setApplicationId(e.target.value)}
              className="h-11 min-w-[20rem] rounded-xl"
              placeholder="UUID housing_application"
              required
            />
          </div>
          <Button type="submit" className="h-11">
            Ouvrir
          </Button>
        </form>
      </SectionPanel>

      {loading ? <LoadingState className="mt-8" label="Chargement du dossier…" /> : null}
      {error ? (
        <ErrorState className="mt-8" title="Impossible d’ouvrir le dossier" description={error} />
      ) : null}
      {!loading && !error && !dossier ? (
        <EmptyState
          className="mt-8"
          title="Aucun dossier ouvert"
          description="Saisissez l’UUID d’une demande pour démarrer l’instruction."
        />
      ) : null}

      {dossier ? (
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <SectionPanel>
            <h2 className="font-heading text-lg font-bold text-brand-deep">
              {dossier.reference}
            </h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Étape</dt>
                <dd className="font-semibold">{dossier.instruction_stage}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Montant demandé</dt>
                <dd>{dossier.requested_amount_gnf ?? "—"} GNF</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Apport</dt>
                <dd>{dossier.down_payment_gnf ?? "—"} GNF</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Prix bien</dt>
                <dd>{dossier.property_price_gnf ?? "—"} GNF</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Emploi</dt>
                <dd>{dossier.employment_status ?? "—"}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Éligibilité</dt>
                <dd>{dossier.eligibility_status}</dd>
              </div>
            </dl>
            <div className="mt-6 space-y-3 border-t border-border pt-4">
              <Label htmlFor="to-stage">Nouvelle étape</Label>
              <Input
                id="to-stage"
                value={toStage}
                onChange={(e) => setToStage(e.target.value)}
                className="h-11 rounded-xl"
              />
              <Label htmlFor="comment">Commentaire</Label>
              <Input
                id="comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="h-11 rounded-xl"
              />
              <div className="flex flex-wrap gap-2">
                <Button type="button" onClick={() => void onTransition()}>
                  Transitionner
                </Button>
                <Button type="button" variant="outline" onClick={() => void onAnalyze()}>
                  Lancer analyse Decimal
                </Button>
              </div>
            </div>
          </SectionPanel>

          <div className="space-y-6">
            <SectionPanel>
              <h3 className="font-heading font-bold text-brand-deep">Historique</h3>
              <ul className="mt-4 space-y-3 text-sm">
                {events.length === 0 ? (
                  <li className="text-muted-foreground">Aucun événement</li>
                ) : (
                  events.map((ev) => (
                    <li key={ev.id} className="border-t border-border pt-2">
                      <p className="font-semibold">
                        {ev.from_stage ?? "∅"} → {ev.to_stage}
                      </p>
                      <p className="text-muted-foreground">
                        {ev.event_type}
                        {ev.comment ? ` — ${ev.comment}` : ""}
                      </p>
                    </li>
                  ))
                )}
              </ul>
            </SectionPanel>
            <SectionPanel>
              <h3 className="font-heading font-bold text-brand-deep">Analyses</h3>
              <ul className="mt-4 space-y-3 text-sm">
                {analyses.length === 0 ? (
                  <li className="text-muted-foreground">Aucune analyse</li>
                ) : (
                  analyses.map((a) => (
                    <li key={a.id} className="border-t border-border pt-2">
                      <p>
                        Mensualité {a.monthly_payment_gnf} · DTI {a.debt_ratio} · Effort{" "}
                        {a.effort_rate}
                      </p>
                      <p className="text-muted-foreground">
                        Reste à vivre {a.residual_income_gnf} · Capacité max{" "}
                        {a.max_borrowable_gnf}
                      </p>
                    </li>
                  ))
                )}
              </ul>
            </SectionPanel>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
