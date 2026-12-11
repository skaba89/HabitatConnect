"use client";

import { useMemo, useState } from "react";

import type { HousingProgram, LandParcel } from "@/lib/api";
import type { GuineaRegionId } from "./guinea-geo";
import { PARCEL_STATUS_OPTIONS } from "./guinea-geo";
import { GuineaMap, enrichParcelsForMap, type ParcelGeo } from "./guinea-map";
import { ParcelDetail } from "./parcel-detail";
import { ParcelList } from "./parcel-list";
import styles from "./sig.module.css";

export function MapShell({
  parcels,
  programs,
  initialParcelId,
}: {
  parcels: LandParcel[];
  programs: HousingProgram[];
  initialParcelId?: string | null;
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [communeFilter, setCommuneFilter] = useState("all");
  const [regionFilter, setRegionFilter] = useState<GuineaRegionId | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialParcelId || null,
  );

  const programMap = useMemo(() => {
    const map = new Map<string, HousingProgram>();
    for (const p of programs) map.set(p.id, p);
    return map;
  }, [programs]);

  const programRegionById = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of programs) map.set(p.id, p.region);
    return map;
  }, [programs]);

  const geoParcels = useMemo(
    () => enrichParcelsForMap(parcels, programRegionById),
    [parcels, programRegionById],
  );

  const communes = useMemo(() => {
    const set = new Set<string>();
    for (const p of parcels) {
      if (p.commune) set.add(p.commune);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "fr"));
  }, [parcels]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return geoParcels.filter((p) => {
      const prog = programMap.get(p.housing_program_id);
      const matchesQuery =
        !q ||
        p.cadastral_ref.toLowerCase().includes(q) ||
        p.commune.toLowerCase().includes(q) ||
        (p.quartier || "").toLowerCase().includes(q) ||
        p.regionName.toLowerCase().includes(q) ||
        (prog?.name || "").toLowerCase().includes(q) ||
        (prog?.code || "").toLowerCase().includes(q);
      const matchesStatus = statusFilter === "all" || p.status === statusFilter;
      const matchesCommune =
        communeFilter === "all" || p.commune === communeFilter;
      const matchesRegion = !regionFilter || p.regionId === regionFilter;
      return matchesQuery && matchesStatus && matchesCommune && matchesRegion;
    });
  }, [
    geoParcels,
    query,
    statusFilter,
    communeFilter,
    regionFilter,
    programMap,
  ]);

  /** Selection is only active when the parcel remains in the filtered set. */
  const activeSelectedId =
    selectedId && filtered.some((p) => p.id === selectedId) ? selectedId : null;

  const selected: ParcelGeo | null =
    filtered.find((p) => p.id === activeSelectedId) || null;

  const selectedProgram = selected
    ? programMap.get(selected.housing_program_id) || null
    : null;

  const selectParcel = (id: string) => {
    setSelectedId(id);
    const hit = geoParcels.find((p) => p.id === id);
    if (hit) setRegionFilter(hit.regionId);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative w-full sm:max-w-xs">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Réf., commune, programme…"
            aria-label="Rechercher une parcelle"
            className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          />
        </div>
        <select
          className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filtrer par statut foncier"
        >
          {PARCEL_STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select
          className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
          value={communeFilter}
          onChange={(e) => setCommuneFilter(e.target.value)}
          aria-label="Filtrer par commune"
        >
          <option value="all">Toutes les communes</option>
          {communes.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        {regionFilter ? (
          <button
            type="button"
            className="h-9 rounded-lg border border-brand/30 bg-brand/10 px-3 text-sm text-brand"
            onClick={() => setRegionFilter(null)}
          >
            Région filtrée · effacer
          </button>
        ) : null}
      </div>

      <div className={styles.shell}>
        <ParcelList
          parcels={filtered}
          selectedId={activeSelectedId}
          onSelect={selectParcel}
        />
        <GuineaMap
          parcels={filtered}
          selectedId={activeSelectedId}
          activeRegionId={regionFilter}
          onSelectParcel={selectParcel}
          onSelectRegion={setRegionFilter}
        />
        <ParcelDetail
          parcel={selected}
          program={
            selectedProgram
              ? {
                  id: selectedProgram.id,
                  code: selectedProgram.code,
                  name: selectedProgram.name,
                }
              : null
          }
        />
      </div>
    </div>
  );
}
