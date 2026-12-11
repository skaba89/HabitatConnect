"use client";

import { startTransition, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";

import {
  CaseActionsTimeline,
  CaseStatusBadge,
  CASE_STATUS_OPTIONS,
  caseStatusLabel,
  DpdBadge,
  FinanceNav,
  formatShortDate,
  LogActionForm,
} from "@/components/finance";
import { AppShell } from "@/components/layout/app-shell";
import {
  DataTableShell,
  EmptyState,
  ErrorState,
  FilterBar,
  LoadingState,
  PageHeader,
  SectionPanel,
  SectionReveal,
  WorkflowTimeline,
} from "@/components/spaces";
import { StatStrip } from "@/components/ux";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useSessionToken } from "@/hooks/use-session-token";
import {
  formatGnf,
  listCollectionActions,
  listCollectionCases,
  openCollectionCase,
  updateCollectionCaseStatus,
  type CollectionAction,
  type CollectionCase,
  type CollectionCaseStatus,
} from "@/lib/api";

export default function RecouvrementPage() {
  const token = useSessionToken();
  const [cases, setCases] = useState<CollectionCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [actions, setActions] = useState<CollectionAction[]>([]);
  const [actionsLoading, setActionsLoading] = useState(false);
  const [statusNotes, setStatusNotes] = useState("");
  const [openAgreementId, setOpenAgreementId] = useState("");
  const [openNotes, setOpenNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(
    async (accessToken: string, status?: string) => {
      setLoading(true);
      setError(null);
      try {
        const rows = await listCollectionCases(
          accessToken,
          status || undefined,
        );
        startTransition(() => {
          setCases(rows);
          setLoading(false);
          setSelectedId((prev) => {
            if (prev && rows.some((c) => c.id === prev)) return prev;
            return rows[0]?.id ?? null;
          });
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
    if (!token) return;
    void refresh(token, statusFilter);
  }, [token, statusFilter, refresh]);

  const selected = useMemo(
    () => cases.find((c) => c.id === selectedId) ?? null,
    [cases, selectedId],
  );

  const loadActions = useCallback(
    async (accessToken: string, caseId: string) => {
      setActionsLoading(true);
      try {
        const rows = await listCollectionActions(accessToken, caseId);
        startTransition(() => {
          setActions(rows);
          setActionsLoading(false);
        });
      } catch (e) {
        startTransition(() => {
          setActions([]);
          setActionsLoading(false);
        });
        toast.error(
          e instanceof Error ? e.message : "Impossible de charger les actions",
        );
      }
    },
    [],
  );

  useEffect(() => {
    if (!token || !selectedId) {
      setActions([]);
      return;
    }
    void loadActions(token, selectedId);
  }, [token, selectedId, loadActions]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return cases;
    return cases.filter(
      (c) =>
        c.reference.toLowerCase().includes(q) ||
        c.status.toLowerCase().includes(q) ||
        c.loan_agreement_id.toLowerCase().includes(q) ||
        String(c.dpd).includes(q),
    );
  }, [cases, query]);

  const stats = useMemo(() => {
    const openCount = cases.filter(
      (c) => c.status === "open" || c.status === "in_progress",
    ).length;
    const maxDpd = cases.reduce((m, c) => Math.max(m, c.dpd), 0);
    const totalArrears = cases.reduce(
      (s, c) => s + (Number(c.arrears_total_gnf) || 0),
      0,
    );
    const escalated = cases.filter((c) => c.status === "escalated").length;
    return { openCount, maxDpd, totalArrears, escalated };
  }, [cases]);

  async function changeStatus(next: CollectionCaseStatus) {
    if (!token || !selected) return;
    if (next === "written_off") {
      const ok = window.confirm(
        "Passation en perte réservée direction / admin. Continuer ?",
      );
      if (!ok) return;
    }
    setBusy(true);
    try {
      const updated = await updateCollectionCaseStatus(token, selected.id, {
        status: next,
        notes: statusNotes.trim() || null,
      });
      toast.success(`Statut → ${caseStatusLabel(updated.status)}`);
      setStatusNotes("");
      await refresh(token, statusFilter);
      setSelectedId(updated.id);
      await loadActions(token, updated.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec mise à jour");
    } finally {
      setBusy(false);
    }
  }

  async function openOrRefreshCase(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !openAgreementId.trim()) {
      toast.error("UUID de convention requis");
      return;
    }
    setBusy(true);
    try {
      const created = await openCollectionCase(token, {
        loan_agreement_id: openAgreementId.trim(),
        notes: openNotes.trim() || null,
      });
      toast.success(`Dossier ${created.reference} ouvert / actualisé`);
      setOpenAgreementId("");
      setOpenNotes("");
      await refresh(token, statusFilter);
      setSelectedId(created.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec ouverture");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell title="Recouvrement">
      <SectionReveal>
        <PageHeader
          eyebrow="Finance · Recouvrement"
          title="Dossiers de recouvrement"
          description="Pilotage humain des arriérés — DPD, actions journalisées et décisions sensibles. Aucune décision de crédit autonome."
          actions={
            <Button
              variant="outline"
              render={<Link href="/finance/paiements" />}
            >
              Enregistrer un paiement
            </Button>
          }
        />
      </SectionReveal>

      <FinanceNav />

      {!loading && !error && cases.length > 0 ? (
        <SectionReveal delayMs={30}>
          <StatStrip
            className="mb-6"
            items={[
              {
                label: "Dossiers actifs",
                value: String(stats.openCount),
                hint: `${cases.length} au total`,
              },
              {
                label: "DPD max",
                value: `${stats.maxDpd} j`,
                hint: "Jours de retard",
              },
              {
                label: "Encours arriérés",
                value: formatGnf(stats.totalArrears),
                hint: "Somme des dossiers listés",
              },
              {
                label: "Escaladés",
                value: String(stats.escalated),
                hint: "Suivi renforcé",
              },
            ]}
          />
        </SectionReveal>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1.4fr_0.9fr]">
        <SectionReveal delayMs={50}>
          <SectionPanel>
            <FilterBar
              query={query}
              onQueryChange={setQuery}
              placeholder="Référence, statut, DPD…"
              filters={
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm"
                  aria-label="Filtrer par statut"
                >
                  <option value="">Tous les statuts</option>
                  {CASE_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {caseStatusLabel(s)}
                    </option>
                  ))}
                </select>
              }
            />

            {loading && <LoadingState rows={6} />}
            {!loading && error && (
              <ErrorState
                description={error}
                onRetry={() => token && void refresh(token, statusFilter)}
              />
            )}
            {!loading && !error && filtered.length === 0 && (
              <EmptyState
                title="Aucun dossier de recouvrement"
                description="Ouvrez un dossier à partir d'une convention en arriéré, ou élargissez le filtre de statut."
              />
            )}
            {!loading && !error && filtered.length > 0 && (
              <DataTableShell>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Référence</TableHead>
                      <TableHead>DPD</TableHead>
                      <TableHead>Arriérés</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead>Ouvert</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((row) => (
                      <TableRow
                        key={row.id}
                        className={
                          row.id === selectedId
                            ? "bg-brand/5 cursor-pointer"
                            : "cursor-pointer"
                        }
                        onClick={() => setSelectedId(row.id)}
                        data-state={row.id === selectedId ? "selected" : undefined}
                      >
                        <TableCell className="font-medium">
                          {row.reference}
                        </TableCell>
                        <TableCell>
                          <DpdBadge dpd={row.dpd} />
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {formatGnf(row.arrears_total_gnf)}
                        </TableCell>
                        <TableCell>
                          <CaseStatusBadge status={row.status} />
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {formatShortDate(row.opened_at)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </DataTableShell>
            )}
          </SectionPanel>
        </SectionReveal>

        <div className="space-y-6">
          <SectionReveal delayMs={90}>
            <SectionPanel>
              {!selected ? (
                <EmptyState
                  title="Sélectionnez un dossier"
                  description="Les actions humaines et le changement de statut s'affichent ici."
                />
              ) : (
                <div className="space-y-5">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-brand">
                      Dossier sélectionné
                    </p>
                    <h3 className="mt-1 font-heading text-lg font-semibold text-brand-deep">
                      {selected.reference}
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Convention{" "}
                      <span className="font-mono">
                        {selected.loan_agreement_id.slice(0, 8)}…
                      </span>{" "}
                      · arrêté au {formatShortDate(selected.as_of_date)}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <Metric label="DPD" value={<DpdBadge dpd={selected.dpd} />} />
                    <Metric
                      label="Total arriérés"
                      value={formatGnf(selected.arrears_total_gnf)}
                    />
                    <Metric
                      label="Capital"
                      value={formatGnf(selected.arrears_principal_gnf)}
                    />
                    <Metric
                      label="Intérêts"
                      value={formatGnf(selected.arrears_interest_gnf)}
                    />
                  </div>

                  {selected.notes ? (
                    <p className="rounded-lg border border-border/70 bg-secondary/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                      {selected.notes}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      render={
                        <Link
                          href={`/finance/impayes?agreement=${selected.loan_agreement_id}`}
                        />
                      }
                    >
                      Voir DPD détaillé
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      render={
                        <Link
                          href={`/finance/paiements?agreement=${selected.loan_agreement_id}`}
                        />
                      }
                    >
                      Encaisser
                    </Button>
                  </div>

                  <div className="space-y-2 border-t border-border/70 pt-4">
                    <Label htmlFor="status-notes">Notes de décision</Label>
                    <Textarea
                      id="status-notes"
                      value={statusNotes}
                      onChange={(e) => setStatusNotes(e.target.value)}
                      rows={2}
                      placeholder="Justification humaine du changement de statut"
                    />
                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          "in_progress",
                          "promised",
                          "escalated",
                          "resolved",
                          "written_off",
                        ] as CollectionCaseStatus[]
                      ).map((s) => (
                        <Button
                          key={s}
                          size="sm"
                          variant={s === "written_off" ? "destructive" : "outline"}
                          disabled={busy || selected.status === s}
                          onClick={() => void changeStatus(s)}
                        >
                          {caseStatusLabel(s)}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-border/70 pt-4">
                    <h4 className="mb-3 font-heading text-sm font-semibold">
                      Journaliser une action
                    </h4>
                    {token ? (
                      <LogActionForm
                        token={token}
                        caseId={selected.id}
                        onLogged={() =>
                          token && void loadActions(token, selected.id)
                        }
                      />
                    ) : null}
                  </div>

                  <div className="border-t border-border/70 pt-4">
                    <h4 className="mb-3 font-heading text-sm font-semibold">
                      Historique des actions
                    </h4>
                    {actionsLoading ? (
                      <LoadingState rows={3} />
                    ) : (
                      <CaseActionsTimeline actions={actions} />
                    )}
                  </div>
                </div>
              )}
            </SectionPanel>
          </SectionReveal>

          <SectionReveal delayMs={120}>
            <SectionPanel>
              <h3 className="mb-3 font-heading text-base font-semibold">
                Ouvrir / rafraîchir un dossier
              </h3>
              <p className="mb-4 text-xs text-muted-foreground">
                Calcule les arriérés à la date du jour et crée ou actualise le
                dossier de recouvrement lié à la convention.
              </p>
              <form onSubmit={openOrRefreshCase} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="open-agreement">Convention (UUID)</Label>
                  <Input
                    id="open-agreement"
                    value={openAgreementId}
                    onChange={(e) => setOpenAgreementId(e.target.value)}
                    className="font-mono text-xs"
                    placeholder="loan_agreement_id"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="open-notes">Notes</Label>
                  <Textarea
                    id="open-notes"
                    value={openNotes}
                    onChange={(e) => setOpenNotes(e.target.value)}
                    rows={2}
                  />
                </div>
                <Button type="submit" size="sm" disabled={busy || !token}>
                  Ouvrir le dossier
                </Button>
              </form>
            </SectionPanel>
          </SectionReveal>

          <SectionReveal delayMs={150}>
            <SectionPanel>
              <h3 className="mb-4 font-heading text-base font-semibold">
                Parcours agent
              </h3>
              <WorkflowTimeline
                steps={[
                  {
                    id: "1",
                    label: "Identifier l'arriéré",
                    detail: "DPD et montants Decimal GNF",
                    state: "done",
                  },
                  {
                    id: "2",
                    label: "Contacter & journaliser",
                    detail: "Rappel, appel, visite — action humaine",
                    state: selected ? "current" : "todo",
                  },
                  {
                    id: "3",
                    label: "Encaisser / promesse",
                    detail: "Paiement alloué ou engagement daté",
                    state: "todo",
                  },
                  {
                    id: "4",
                    label: "Décision de statut",
                    detail: "Résolution ou escalade auditée",
                    state: "todo",
                  },
                ]}
              />
            </SectionPanel>
          </SectionReveal>
        </div>
      </div>
    </AppShell>
  );
}

function Metric({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-border/70 bg-secondary/30 px-3 py-2">
      <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
        {label}
      </p>
      <div className="mt-1 text-sm font-semibold text-brand-deep">{value}</div>
    </div>
  );
}
