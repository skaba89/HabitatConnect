"use client";

import { useSearchParams } from "next/navigation";
import { startTransition, Suspense, useCallback, useEffect, useMemo, useState } from "react";

import {
  channelLabel,
  FinanceNav,
  formatShortDate,
  RecordPaymentForm,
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
  StatusPill,
} from "@/components/spaces";
import { StatStrip } from "@/components/ux";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useSessionToken } from "@/hooks/use-session-token";
import { formatGnf, listPayments, type PaymentRecording } from "@/lib/api";

function PaiementsContent() {
  const token = useSessionToken();
  const searchParams = useSearchParams();
  const agreementFromUrl = searchParams.get("agreement") || "";

  const [payments, setPayments] = useState<PaymentRecording[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [agreementFilter, setAgreementFilter] = useState(agreementFromUrl);

  useEffect(() => {
    if (agreementFromUrl) setAgreementFilter(agreementFromUrl);
  }, [agreementFromUrl]);

  const refresh = useCallback(
    async (accessToken: string, agreementId?: string) => {
      setLoading(true);
      setError(null);
      try {
        const rows = await listPayments(
          accessToken,
          agreementId || undefined,
        );
        startTransition(() => {
          setPayments(rows);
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
    if (!token) return;
    void refresh(token, agreementFilter || undefined);
  }, [token, agreementFilter, refresh]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return payments;
    return payments.filter(
      (p) =>
        p.channel.toLowerCase().includes(q) ||
        (p.external_reference || "").toLowerCase().includes(q) ||
        p.loan_agreement_id.toLowerCase().includes(q) ||
        p.status.toLowerCase().includes(q),
    );
  }, [payments, query]);

  const stats = useMemo(() => {
    const total = payments.reduce((s, p) => s + (Number(p.amount_gnf) || 0), 0);
    const unallocated = payments.reduce(
      (s, p) => s + (Number(p.unallocated_gnf) || 0),
      0,
    );
    return {
      count: payments.length,
      total,
      unallocated,
    };
  }, [payments]);

  return (
    <>
      <SectionReveal>
        <PageHeader
          eyebrow="Finance · Encaissements"
          title="Paiements"
          description="Enregistrement manuel des encaissements GNF (Decimal) avec allocation intérêts puis capital. Canaux stub mobile money / virement disponibles côté API."
        />
      </SectionReveal>

      <FinanceNav />

      {!loading && !error && payments.length > 0 ? (
        <SectionReveal delayMs={30}>
          <StatStrip
            className="mb-6"
            items={[
              {
                label: "Paiements",
                value: String(stats.count),
                hint: agreementFilter ? "Filtre convention" : "200 derniers",
              },
              {
                label: "Volume encaissé",
                value: formatGnf(stats.total),
              },
              {
                label: "Non alloué",
                value: formatGnf(stats.unallocated),
                hint: "Reste à imputer",
              },
            ]}
          />
        </SectionReveal>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <SectionReveal delayMs={50}>
          <SectionPanel>
            <FilterBar
              query={query}
              onQueryChange={setQuery}
              placeholder="Canal, référence, convention…"
              filters={
                <input
                  value={agreementFilter}
                  onChange={(e) => setAgreementFilter(e.target.value)}
                  placeholder="Filtrer UUID convention"
                  className="h-9 w-full max-w-xs rounded-lg border border-input bg-transparent px-3 font-mono text-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:w-56"
                  aria-label="Filtrer par convention"
                />
              }
            />

            {loading && <LoadingState rows={5} />}
            {!loading && error && (
              <ErrorState
                description={error}
                onRetry={() =>
                  token && void refresh(token, agreementFilter || undefined)
                }
              />
            )}
            {!loading && !error && filtered.length === 0 && (
              <EmptyState
                title="Aucun paiement enregistré"
                description="Utilisez le formulaire pour saisir un encaissement lié à une convention de prêt."
              />
            )}
            {!loading && !error && filtered.length > 0 && (
              <DataTableShell>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Montant</TableHead>
                      <TableHead>Canal</TableHead>
                      <TableHead>Réf.</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead>Allocations</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell>{formatShortDate(p.payment_date)}</TableCell>
                        <TableCell className="font-medium tabular-nums">
                          {formatGnf(p.amount_gnf)}
                          {Number(p.unallocated_gnf) > 0 ? (
                            <span className="mt-0.5 block text-[11px] font-normal text-amber-800">
                              non alloué {formatGnf(p.unallocated_gnf)}
                            </span>
                          ) : null}
                        </TableCell>
                        <TableCell>{channelLabel(p.channel)}</TableCell>
                        <TableCell className="max-w-[8rem] truncate font-mono text-xs text-muted-foreground">
                          {p.external_reference || "—"}
                        </TableCell>
                        <TableCell>
                          <StatusPill status={p.status} />
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {p.allocations.length === 0
                            ? "—"
                            : p.allocations
                                .map(
                                  (a) =>
                                    `#${a.installment_number} (${formatGnf(
                                      Number(a.principal_allocated_gnf) +
                                        Number(a.interest_allocated_gnf),
                                    )})`,
                                )
                                .join(", ")}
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
              Enregistrer un paiement
            </h3>
            <p className="mb-4 text-xs text-muted-foreground">
              Montants saisis en GNF (2 décimales). L&apos;allocation suit
              l&apos;ordre intérêts puis capital sur l&apos;échéance la plus
              ancienne.
            </p>
            {token ? (
              <RecordPaymentForm
                key={agreementFilter || "blank"}
                token={token}
                defaultAgreementId={agreementFilter}
                onRecorded={() =>
                  void refresh(token, agreementFilter || undefined)
                }
              />
            ) : (
              <LoadingState rows={4} />
            )}
          </SectionPanel>
        </SectionReveal>
      </div>
    </>
  );
}

export default function PaiementsPage() {
  return (
    <AppShell title="Paiements">
      <Suspense
        fallback={
          <SectionPanel>
            <LoadingState rows={5} />
          </SectionPanel>
        }
      >
        <PaiementsContent />
      </Suspense>
    </AppShell>
  );
}
