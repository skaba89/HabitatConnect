"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  startTransition,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { toast } from "sonner";

import {
  CaseStatusBadge,
  DpdBadge,
  FinanceNav,
  formatShortDate,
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
import { useSessionToken } from "@/hooks/use-session-token";
import {
  formatGnf,
  getAgreementArrears,
  listCollectionCases,
  type ArrearsSnapshot,
  type CollectionCase,
} from "@/lib/api";

function ImpayesContent() {
  const token = useSessionToken();
  const searchParams = useSearchParams();
  const agreementFromUrl = searchParams.get("agreement") || "";

  const [cases, setCases] = useState<CollectionCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [agreementId, setAgreementId] = useState(agreementFromUrl);
  const [arrears, setArrears] = useState<ArrearsSnapshot | null>(null);
  const [arrearsLoading, setArrearsLoading] = useState(false);
  const [arrearsError, setArrearsError] = useState<string | null>(null);

  useEffect(() => {
    if (agreementFromUrl) setAgreementId(agreementFromUrl);
  }, [agreementFromUrl]);

  const refreshCases = useCallback(async (accessToken: string) => {
    setLoading(true);
    setError(null);
    try {
      const rows = await listCollectionCases(accessToken);
      startTransition(() => {
        setCases(rows);
        setLoading(false);
      });
    } catch (e) {
      startTransition(() => {
        setError(e instanceof Error ? e.message : "Erreur");
        setLoading(false);
      });
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    void refreshCases(token);
  }, [token, refreshCases]);

  const loadArrears = useCallback(
    async (accessToken: string, id: string) => {
      if (!id.trim()) {
        setArrears(null);
        setArrearsError(null);
        return;
      }
      setArrearsLoading(true);
      setArrearsError(null);
      try {
        const snap = await getAgreementArrears(accessToken, id.trim());
        startTransition(() => {
          setArrears(snap);
          setArrearsLoading(false);
        });
      } catch (e) {
        startTransition(() => {
          setArrears(null);
          setArrearsError(e instanceof Error ? e.message : "Erreur");
          setArrearsLoading(false);
        });
      }
    },
    [],
  );

  useEffect(() => {
    if (!token || !agreementId) return;
    void loadArrears(token, agreementId);
  }, [token, agreementId, loadArrears]);

  const overdueCases = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = [...cases]
      .filter((c) => c.dpd > 0 || Number(c.arrears_total_gnf) > 0)
      .sort((a, b) => b.dpd - a.dpd);
    if (!q) return rows;
    return rows.filter(
      (c) =>
        c.reference.toLowerCase().includes(q) ||
        c.loan_agreement_id.toLowerCase().includes(q) ||
        String(c.dpd).includes(q),
    );
  }, [cases, query]);

  const portfolioStats = useMemo(() => {
    const withDpd = cases.filter((c) => c.dpd > 0);
    const maxDpd = withDpd.reduce((m, c) => Math.max(m, c.dpd), 0);
    const buckets = {
      "1-30": withDpd.filter((c) => c.dpd <= 30).length,
      "31-90": withDpd.filter((c) => c.dpd > 30 && c.dpd <= 90).length,
      "90+": withDpd.filter((c) => c.dpd > 90).length,
    };
    const total = withDpd.reduce(
      (s, c) => s + (Number(c.arrears_total_gnf) || 0),
      0,
    );
    return { count: withDpd.length, maxDpd, buckets, total };
  }, [cases]);

  function inspectCase(c: CollectionCase) {
    setAgreementId(c.loan_agreement_id);
    toast.message(`DPD ${c.dpd} j — ${c.reference}`);
  }

  return (
    <>
      <SectionReveal>
        <PageHeader
          eyebrow="Finance · Impayés"
          title="Arriérés et DPD"
          description="Vue Days Past Due et détail des échéances en retard. Les montants restent en Decimal GNF côté API — affichage institutionnel ici."
          actions={
            <Button
              variant="outline"
              render={<Link href="/finance/recouvrement" />}
            >
              Dossiers recouvrement
            </Button>
          }
        />
      </SectionReveal>

      <FinanceNav />

      {!loading && !error ? (
        <SectionReveal delayMs={30}>
          <StatStrip
            className="mb-6"
            items={[
              {
                label: "Dossiers en retard",
                value: String(portfolioStats.count),
                hint: `DPD max ${portfolioStats.maxDpd} j`,
              },
              {
                label: "1–30 jours",
                value: String(portfolioStats.buckets["1-30"]),
              },
              {
                label: "31–90 jours",
                value: String(portfolioStats.buckets["31-90"]),
              },
              {
                label: "Encours impayés",
                value: formatGnf(portfolioStats.total),
                hint: `${portfolioStats.buckets["90+"]} à +90 j`,
              },
            ]}
          />
        </SectionReveal>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.95fr]">
        <SectionReveal delayMs={50}>
          <SectionPanel>
            <FilterBar
              query={query}
              onQueryChange={setQuery}
              placeholder="Référence ou DPD…"
            />
            {loading && <LoadingState rows={5} />}
            {!loading && error && (
              <ErrorState
                description={error}
                onRetry={() => token && void refreshCases(token)}
              />
            )}
            {!loading && !error && overdueCases.length === 0 && (
              <EmptyState
                title="Aucun impayé signalé"
                description="Les dossiers de recouvrement avec DPD ou arriérés apparaîtront ici, triés par sévérité."
              />
            )}
            {!loading && !error && overdueCases.length > 0 && (
              <DataTableShell>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Dossier</TableHead>
                      <TableHead>DPD</TableHead>
                      <TableHead>Arriérés</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {overdueCases.map((c) => (
                      <TableRow
                        key={c.id}
                        className={
                          c.loan_agreement_id === agreementId
                            ? "bg-brand/5"
                            : undefined
                        }
                      >
                        <TableCell className="font-medium">
                          {c.reference}
                        </TableCell>
                        <TableCell>
                          <DpdBadge dpd={c.dpd} />
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {formatGnf(c.arrears_total_gnf)}
                        </TableCell>
                        <TableCell>
                          <CaseStatusBadge status={c.status} />
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => inspectCase(c)}
                          >
                            Détail DPD
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </DataTableShell>
            )}
          </SectionPanel>
        </SectionReveal>

        <SectionReveal delayMs={90}>
          <SectionPanel>
            <h3 className="mb-1 font-heading text-base font-semibold text-brand-deep">
              Détail arriérés par convention
            </h3>
            <p className="mb-4 text-xs text-muted-foreground">
              GET /api/v1/collections/agreements/&#123;id&#125;/arrears —
              lignes d&apos;échéances en retard.
            </p>

            <form
              className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end"
              onSubmit={(e) => {
                e.preventDefault();
                if (token) void loadArrears(token, agreementId);
              }}
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <Label htmlFor="arrears-agreement">Convention (UUID)</Label>
                <Input
                  id="arrears-agreement"
                  value={agreementId}
                  onChange={(e) => setAgreementId(e.target.value)}
                  className="font-mono text-xs"
                  placeholder="loan_agreement_id"
                />
              </div>
              <Button type="submit" size="sm" disabled={!token || !agreementId}>
                Calculer
              </Button>
            </form>

            {arrearsLoading && <LoadingState rows={4} />}
            {!arrearsLoading && arrearsError && (
              <ErrorState
                description={arrearsError}
                onRetry={() => token && void loadArrears(token, agreementId)}
              />
            )}
            {!arrearsLoading && !arrearsError && !arrears && (
              <EmptyState
                title="Sélectionnez une convention"
                description="Choisissez un dossier dans la liste ou saisissez l'UUID de la convention."
              />
            )}
            {!arrearsLoading && !arrearsError && arrears && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <Kpi label="DPD" value={<DpdBadge dpd={arrears.dpd} />} />
                  <Kpi
                    label="Échéances en retard"
                    value={String(arrears.overdue_count)}
                  />
                  <Kpi
                    label="Capital"
                    value={formatGnf(arrears.arrears_principal_gnf)}
                  />
                  <Kpi
                    label="Intérêts"
                    value={formatGnf(arrears.arrears_interest_gnf)}
                  />
                </div>
                <p className="text-sm font-medium text-brand-deep">
                  Total {formatGnf(arrears.arrears_total_gnf)}
                  <span className="ml-2 text-xs font-normal text-muted-foreground">
                    arrêté au {formatShortDate(arrears.as_of)}
                  </span>
                </p>

                {arrears.lines.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Aucune ligne en retard à cette date.
                  </p>
                ) : (
                  <DataTableShell>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>#</TableHead>
                          <TableHead>Échéance</TableHead>
                          <TableHead>DPD</TableHead>
                          <TableHead>Restant</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {arrears.lines.map((line) => (
                          <TableRow key={line.installment_id}>
                            <TableCell>{line.installment_number}</TableCell>
                            <TableCell>
                              {formatShortDate(line.due_date)}
                            </TableCell>
                            <TableCell>
                              <DpdBadge dpd={line.dpd} />
                            </TableCell>
                            <TableCell className="tabular-nums">
                              {formatGnf(line.outstanding_total_gnf)}
                              <span className="mt-0.5 block text-[11px] text-muted-foreground">
                                C {formatGnf(line.outstanding_principal_gnf)} ·
                                I {formatGnf(line.outstanding_interest_gnf)}
                              </span>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </DataTableShell>
                )}

                <Button
                  size="sm"
                  variant="outline"
                  render={
                    <Link
                      href={`/finance/paiements?agreement=${arrears.loan_agreement_id}`}
                    />
                  }
                >
                  Enregistrer un paiement
                </Button>
              </div>
            )}
          </SectionPanel>
        </SectionReveal>
      </div>
    </>
  );
}

function Kpi({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border/70 bg-secondary/30 px-3 py-2">
      <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
        {label}
      </p>
      <div className="mt-1 text-sm font-semibold text-brand-deep">{value}</div>
    </div>
  );
}

export default function ImpayesPage() {
  return (
    <AppShell title="Impayés / DPD">
      <Suspense
        fallback={
          <SectionPanel>
            <LoadingState rows={5} />
          </SectionPanel>
        }
      >
        <ImpayesContent />
      </Suspense>
    </AppShell>
  );
}
