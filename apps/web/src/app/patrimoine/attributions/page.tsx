"use client";

import { startTransition, useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { UserCheck } from "lucide-react";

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
  SpaceNav,
  StatusPill,
  WorkflowTimeline,
} from "@/components/spaces";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useSoftList } from "@/hooks/use-soft-list";
import { useSessionToken } from "@/hooks/use-session-token";
import {
  apiFetchSoft,
  decideAttribution,
  listAttributions,
  listUnits,
  proposeAttribution,
} from "@/lib/api";

const NAV = [
  { href: "/patrimoine", label: "Synthèse" },
  { href: "/patrimoine/logements", label: "Stock logements" },
  { href: "/patrimoine/attributions", label: "Attributions HITL" },
];

type CitizenProfile = {
  id: string;
  employer_name?: string | null;
  employment_sector?: string | null;
  kyc_status?: string;
};

export default function HeritageAttributionsPage() {
  const token = useSessionToken();
  const attributions = useSoftList(listAttributions);
  const units = useSoftList(listUnits);
  const [query, setQuery] = useState("");
  const [unitId, setUnitId] = useState("");
  const [citizenId, setCitizenId] = useState("");
  const [notes, setNotes] = useState("");
  const [citizens, setCitizens] = useState<CitizenProfile[]>([]);
  const [citizensUnavailable, setCitizensUnavailable] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    void (async () => {
      const res = await apiFetchSoft<CitizenProfile[]>(
        "/api/v1/citizens/profiles",
        { token },
        [],
      );
      if (cancelled) return;
      startTransition(() => {
        setCitizens(res.data);
        setCitizensUnavailable(res.unavailable || Boolean(res.error));
        if (res.data[0]) setCitizenId((prev) => prev || res.data[0].id);
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const availableUnits = useMemo(
    () => units.items.filter((u) => u.status === "available" || u.status === "draft"),
    [units.items],
  );

  const unitOptions = availableUnits.length ? availableUnits : units.items;
  const effectiveUnitId =
    unitId ||
    unitOptions.find((u) => u.status === "available")?.id ||
    unitOptions[0]?.id ||
    "";

  const unitCode = useCallback(
    (id: string) => {
      const found = units.items.find((u) => u.id === id);
      return found?.code || id.slice(0, 8);
    },
    [units.items],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return attributions.items;
    return attributions.items.filter(
      (a) =>
        a.reference.toLowerCase().includes(q) ||
        a.status.toLowerCase().includes(q) ||
        a.housing_unit_id.toLowerCase().includes(q) ||
        a.citizen_profile_id.toLowerCase().includes(q),
    );
  }, [attributions.items, query]);

  async function onPropose(e: React.FormEvent) {
    e.preventDefault();
    const housingUnitId = effectiveUnitId;
    if (!token || !housingUnitId || !citizenId) {
      toast.error("Logement et profil citoyen requis");
      return;
    }
    setSubmitting(true);
    try {
      await proposeAttribution(token, {
        housing_unit_id: housingUnitId,
        citizen_profile_id: citizenId,
        proposal_notes: notes || "Proposition HITL de démonstration",
      });
      toast.success("Attribution proposée — en attente de validation direction");
      setNotes("");
      await attributions.refresh();
      await units.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur de proposition");
    } finally {
      setSubmitting(false);
    }
  }

  async function onDecide(id: string, decision: "approved" | "rejected") {
    if (!token) return;
    try {
      await decideAttribution(
        token,
        id,
        decision,
        decision === "approved"
          ? "Approbation direction (démo HITL)"
          : "Rejet direction (démo HITL)",
      );
      toast.success(
        decision === "approved" ? "Attribution approuvée" : "Attribution rejetée",
      );
      await attributions.refresh();
      await units.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur de décision");
    }
  }

  return (
    <AppShell title="Attributions HITL">
      <SectionReveal>
        <PageHeader
          eyebrow="Patrimoine"
          title="Attributions — proposer puis valider"
          description="Circuit humain obligatoire : propose → approve/reject. Aucune attribution automatique."
        />
      </SectionReveal>
      <SpaceNav items={NAV} />

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <SectionReveal delayMs={40}>
          <SectionPanel>
            <h3 className="mb-4 font-heading text-lg font-semibold">
              Proposer une attribution
            </h3>
            {(attributions.unavailable || units.unavailable) && (
              <EmptyState
                className="mb-4"
                icon={UserCheck}
                title="API immobilier indisponible"
                description="Les endpoints /api/v1/immobilier/* ne sont pas encore fusionnés. Le formulaire s'activera dès disponibilité."
              />
            )}
            <form onSubmit={onPropose} className="space-y-4">
              <div className="space-y-2">
                <Label>Logement</Label>
                <select
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  value={effectiveUnitId}
                  onChange={(e) => setUnitId(e.target.value)}
                  disabled={units.unavailable || unitOptions.length === 0}
                >
                  {unitOptions.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.code} · {u.typology} ({u.status})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label>Profil citoyen</Label>
                {citizensUnavailable || citizens.length === 0 ? (
                  <Input
                    value={citizenId}
                    onChange={(e) => setCitizenId(e.target.value)}
                    placeholder="UUID profil citoyen"
                  />
                ) : (
                  <select
                    className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    value={citizenId}
                    onChange={(e) => setCitizenId(e.target.value)}
                  >
                    {citizens.map((c) => (
                      <option key={c.id} value={c.id}>
                        {(c.employer_name || c.employment_sector || c.id.slice(0, 8)) +
                          (c.kyc_status ? ` · ${c.kyc_status}` : "")}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div className="space-y-2">
                <Label>Notes de proposition</Label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Justification métier (HITL)"
                />
              </div>
              <Button
                type="submit"
                disabled={
                  submitting ||
                  attributions.unavailable ||
                  units.unavailable ||
                  !effectiveUnitId ||
                  !citizenId
                }
              >
                {submitting ? "Envoi…" : "Proposer (HITL)"}
              </Button>
            </form>
          </SectionPanel>
        </SectionReveal>

        <div className="space-y-6">
          <SectionReveal delayMs={80}>
            <SectionPanel>
              <h3 className="mb-3 font-heading text-base font-semibold">
                Circuit HITL
              </h3>
              <WorkflowTimeline
                steps={[
                  {
                    id: "1",
                    label: "Proposition",
                    detail: "Instructeur / promoteur / foncier",
                    state: "done",
                  },
                  {
                    id: "2",
                    label: "Décision direction",
                    detail: "Approve ou reject — jamais automatique",
                    state: "current",
                  },
                  {
                    id: "3",
                    label: "Statut logement",
                    detail: "Passage en attributed si approuvé",
                    state: "todo",
                  },
                ]}
              />
            </SectionPanel>
          </SectionReveal>

          <SectionReveal delayMs={120}>
            <SectionPanel>
              <FilterBar
                query={query}
                onQueryChange={setQuery}
                placeholder="Référence, statut, IDs…"
              />
              {attributions.loading && <LoadingState />}
              {!attributions.loading && attributions.error && (
                <ErrorState
                  description={attributions.error}
                  onRetry={attributions.refresh}
                />
              )}
              {!attributions.loading &&
                !attributions.error &&
                (attributions.unavailable || filtered.length === 0) && (
                  <EmptyState
                    icon={UserCheck}
                    title={
                      attributions.unavailable
                        ? "API attributions indisponible"
                        : "Aucune attribution"
                    }
                    description={
                      attributions.unavailable
                        ? "L'endpoint /api/v1/immobilier/attributions n'est pas encore disponible."
                        : "Proposez une attribution pour démarrer le circuit HITL."
                    }
                  />
                )}
              {!attributions.loading &&
                !attributions.error &&
                !attributions.unavailable &&
                filtered.length > 0 && (
                  <DataTableShell>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Référence</TableHead>
                          <TableHead>Logement</TableHead>
                          <TableHead>Statut</TableHead>
                          <TableHead>Décision</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filtered.map((a) => (
                          <TableRow key={a.id}>
                            <TableCell>
                              <div className="font-medium">{a.reference}</div>
                              <div className="text-xs text-muted-foreground">
                                {new Date(a.proposed_at).toLocaleString("fr-FR")}
                              </div>
                            </TableCell>
                            <TableCell>{unitCode(a.housing_unit_id)}</TableCell>
                            <TableCell>
                              <StatusPill status={a.status} />
                            </TableCell>
                            <TableCell>
                              {a.status === "proposed" ? (
                                <div className="flex flex-wrap gap-2">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => onDecide(a.id, "approved")}
                                  >
                                    Approuver
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => onDecide(a.id, "rejected")}
                                  >
                                    Rejeter
                                  </Button>
                                </div>
                              ) : (
                                <span className="text-xs text-muted-foreground">
                                  {a.decided_at
                                    ? new Date(a.decided_at).toLocaleDateString(
                                        "fr-FR",
                                      )
                                    : "—"}
                                </span>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </DataTableShell>
                )}
            </SectionPanel>
          </SectionReveal>
        </div>
      </div>
    </AppShell>
  );
}
