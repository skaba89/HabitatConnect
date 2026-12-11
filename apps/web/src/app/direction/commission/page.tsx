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

import { DirectionNav } from "../_components/direction-nav";

type Session = {
  id: string;
  reference: string;
  title: string;
  scheduled_on: string;
  status: string;
  location: string | null;
};

type AgendaItem = {
  id: string;
  loan_application_id: string;
  sort_order: number;
  summary: string | null;
  status: string;
};

type Decision = {
  id: string;
  decision: string;
  rationale: string | null;
  decided_at: string;
};

export default function CommissionPage() {
  const token = useSessionToken();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [agenda, setAgenda] = useState<AgendaItem[]>([]);
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("Commission de financement");
  const [scheduledOn, setScheduledOn] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [loanId, setLoanId] = useState("");
  const [decision, setDecision] = useState("approve");
  const [rationale, setRationale] = useState("");
  const [minutes, setMinutes] = useState("");

  const refresh = useCallback(async (accessToken: string) => {
    setLoading(true);
    setError(null);
    try {
      const list = await apiFetch<Session[]>("/api/v1/commission/sessions", {
        token: accessToken,
      });
      startTransition(() => {
        setSessions(list);
        setSelectedId((prev) => prev || list[0]?.id || "");
        setLoading(false);
      });
    } catch (e) {
      startTransition(() => {
        setError(e instanceof Error ? e.message : "Erreur");
        setLoading(false);
      });
    }
  }, []);

  const loadDetail = useCallback(async (accessToken: string, id: string) => {
    const [ag, dec] = await Promise.all([
      apiFetch<AgendaItem[]>(`/api/v1/commission/sessions/${id}/agenda`, {
        token: accessToken,
      }),
      apiFetch<Decision[]>(`/api/v1/commission/sessions/${id}/decisions`, {
        token: accessToken,
      }),
    ]);
    startTransition(() => {
      setAgenda(ag);
      setDecisions(dec);
    });
  }, []);

  useEffect(() => {
    if (!token) return;
    void refresh(token);
  }, [token, refresh]);

  useEffect(() => {
    if (!token || !selectedId) return;
    void loadDetail(token, selectedId).catch((e) =>
      toast.error(e instanceof Error ? e.message : "Chargement impossible"),
    );
  }, [token, selectedId, loadDetail]);

  async function createSession(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    try {
      const row = await apiFetch<Session>("/api/v1/commission/sessions", {
        method: "POST",
        token,
        body: JSON.stringify({
          title,
          scheduled_on: scheduledOn,
          location: "Conakry",
        }),
      });
      toast.success(`Séance ${row.reference} créée`);
      await refresh(token);
      setSelectedId(row.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Création refusée");
    }
  }

  async function convene() {
    if (!token || !selectedId) return;
    try {
      await apiFetch(`/api/v1/commission/sessions/${selectedId}/convene`, {
        method: "POST",
        token,
      });
      toast.success("Commission convoquée");
      await refresh(token);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Convocation refusée");
    }
  }

  async function addAgenda(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !selectedId || !loanId.trim()) return;
    try {
      await apiFetch(`/api/v1/commission/sessions/${selectedId}/agenda`, {
        method: "POST",
        token,
        body: JSON.stringify({
          loan_application_id: loanId.trim(),
          sort_order: agenda.length + 1,
          summary: "Dossier à examiner",
        }),
      });
      toast.success("Dossier ajouté à l’ordre du jour");
      await loadDetail(token, selectedId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Ajout refusé");
    }
  }

  async function recordDecision(agendaItemId: string) {
    if (!token || !selectedId) return;
    try {
      await apiFetch(`/api/v1/commission/sessions/${selectedId}/decisions`, {
        method: "POST",
        token,
        body: JSON.stringify({
          agenda_item_id: agendaItemId,
          decision,
          rationale: rationale || null,
        }),
      });
      toast.success("Décision humaine enregistrée");
      await loadDetail(token, selectedId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Décision refusée");
    }
  }

  async function validateMinutes() {
    if (!token || !selectedId) return;
    try {
      await apiFetch(`/api/v1/commission/sessions/${selectedId}/minutes`, {
        method: "PUT",
        token,
        body: JSON.stringify({
          minutes_text: minutes,
          validate_minutes: true,
        }),
      });
      toast.success("Procès-verbal validé");
      await refresh(token);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Validation refusée");
    }
  }

  return (
    <AppShell title="Commission de financement">
      <SectionReveal>
        <PageHeader
          eyebrow="V75 · Direction"
          title="Commission de financement"
          description="Ordres du jour, avis, décisions et procès-verbaux — validation humaine obligatoire."
        />
      </SectionReveal>
      <DirectionNav />

      <SectionPanel className="mt-8">
        <form onSubmit={createSession} className="flex flex-wrap items-end gap-3">
          <div className="space-y-2">
            <Label htmlFor="com-title">Titre</Label>
            <Input
              id="com-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-11 min-w-[16rem] rounded-xl"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="com-date">Date</Label>
            <Input
              id="com-date"
              type="date"
              value={scheduledOn}
              onChange={(e) => setScheduledOn(e.target.value)}
              className="h-11 rounded-xl"
              required
            />
          </div>
          <Button type="submit" className="h-11">
            Créer la séance
          </Button>
        </form>
      </SectionPanel>

      {loading ? <LoadingState className="mt-8" label="Chargement des commissions…" /> : null}
      {error ? (
        <ErrorState className="mt-8" title="Erreur" description={error} />
      ) : null}
      {!loading && !error && sessions.length === 0 ? (
        <EmptyState
          className="mt-8"
          title="Aucune séance"
          description="Créez une commission pour examiner les dossiers prêts."
        />
      ) : null}

      {sessions.length > 0 ? (
        <div className="mt-8 grid gap-6 lg:grid-cols-[14rem_1fr]">
          <SectionPanel>
            <h2 className="font-heading text-sm font-bold text-brand-deep">Séances</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {sessions.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    className={`w-full rounded-lg px-3 py-2 text-left ${
                      selectedId === s.id
                        ? "bg-brand-deep/10 font-semibold text-brand-deep"
                        : "hover:bg-muted"
                    }`}
                    onClick={() => setSelectedId(s.id)}
                  >
                    <span className="block">{s.reference}</span>
                    <span className="text-muted-foreground">{s.status}</span>
                  </button>
                </li>
              ))}
            </ul>
            <Button type="button" variant="outline" className="mt-4 w-full" onClick={() => void convene()}>
              Convoquer
            </Button>
          </SectionPanel>

          <div className="space-y-6">
            <SectionPanel>
              <h3 className="font-heading font-bold text-brand-deep">Ordre du jour</h3>
              <form onSubmit={addAgenda} className="mt-4 flex flex-wrap items-end gap-3">
                <div className="space-y-2">
                  <Label htmlFor="loan-uuid">UUID demande de prêt</Label>
                  <Input
                    id="loan-uuid"
                    value={loanId}
                    onChange={(e) => setLoanId(e.target.value)}
                    className="h-11 min-w-[18rem] rounded-xl"
                    required
                  />
                </div>
                <Button type="submit" className="h-11">
                  Ajouter
                </Button>
              </form>
              <ul className="mt-4 space-y-3 text-sm">
                {agenda.length === 0 ? (
                  <li className="text-muted-foreground">Aucun dossier</li>
                ) : (
                  agenda.map((item) => (
                    <li key={item.id} className="border-t border-border pt-3">
                      <p className="font-semibold">
                        #{item.sort_order} · {item.status}
                      </p>
                      <p className="text-muted-foreground">{item.summary ?? item.loan_application_id}</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <select
                          className="h-10 rounded-xl border border-border bg-background px-3"
                          value={decision}
                          onChange={(e) => setDecision(e.target.value)}
                          aria-label="Décision"
                        >
                          <option value="approve">Approuver</option>
                          <option value="reject">Rejeter</option>
                          <option value="reserve">Réserver</option>
                          <option value="adjourn">Ajourner</option>
                        </select>
                        <Input
                          value={rationale}
                          onChange={(e) => setRationale(e.target.value)}
                          placeholder="Motivation"
                          className="h-10 min-w-[12rem] rounded-xl"
                        />
                        <Button type="button" onClick={() => void recordDecision(item.id)}>
                          Enregistrer la décision
                        </Button>
                      </div>
                    </li>
                  ))
                )}
              </ul>
            </SectionPanel>

            <SectionPanel>
              <h3 className="font-heading font-bold text-brand-deep">Décisions</h3>
              <ul className="mt-3 space-y-2 text-sm">
                {decisions.length === 0 ? (
                  <li className="text-muted-foreground">Aucune décision</li>
                ) : (
                  decisions.map((d) => (
                    <li key={d.id} className="border-t border-border pt-2">
                      <span className="font-semibold">{d.decision}</span>
                      {d.rationale ? ` — ${d.rationale}` : ""}
                    </li>
                  ))
                )}
              </ul>
            </SectionPanel>

            <SectionPanel>
              <h3 className="font-heading font-bold text-brand-deep">Procès-verbal</h3>
              <textarea
                className="mt-3 min-h-[8rem] w-full rounded-xl border border-border bg-background p-3 text-sm"
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
                placeholder="Rédiger le PV (validation humaine requise)"
              />
              <Button type="button" className="mt-3" onClick={() => void validateMinutes()}>
                Valider le PV et clôturer
              </Button>
            </SectionPanel>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
