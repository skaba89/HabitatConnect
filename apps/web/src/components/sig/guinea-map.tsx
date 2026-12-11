"use client";

import { useMemo } from "react";

import type { LandParcel } from "@/lib/api";
import {
  GUINEA_REGIONS,
  STATUS_MAP_COLOR,
  type GuineaRegionId,
  parcelMarkerPosition,
  resolveRegionId,
} from "./guinea-geo";
import styles from "./sig.module.css";

export type ParcelGeo = LandParcel & {
  regionId: GuineaRegionId;
  regionName: string;
  x: number;
  y: number;
};

export function enrichParcelsForMap(
  parcels: LandParcel[],
  programRegionById: Map<string, string>,
): ParcelGeo[] {
  return parcels.map((p) => {
    const regionId = resolveRegionId(
      p.commune,
      programRegionById.get(p.housing_program_id),
    );
    const region = GUINEA_REGIONS.find((r) => r.id === regionId)!;
    const { x, y } = parcelMarkerPosition(p.id, regionId);
    return {
      ...p,
      regionId,
      regionName: region.name,
      x,
      y,
    };
  });
}

export function GuineaMap({
  parcels,
  selectedId,
  activeRegionId,
  onSelectParcel,
  onSelectRegion,
}: {
  parcels: ParcelGeo[];
  selectedId: string | null;
  activeRegionId: GuineaRegionId | null;
  onSelectParcel: (id: string) => void;
  onSelectRegion: (id: GuineaRegionId | null) => void;
}) {
  const counts = useMemo(() => {
    const map = new Map<GuineaRegionId, number>();
    for (const p of parcels) {
      map.set(p.regionId, (map.get(p.regionId) || 0) + 1);
    }
    return map;
  }, [parcels]);

  const selected = parcels.find((p) => p.id === selectedId) || null;

  return (
    <div className={styles.mapStage} role="img" aria-label="Carte cadastrale de la Guinée">
      <div className={`${styles.mapChrome} ${styles.mapChromeTop}`}>
        <span>République de Guinée · régions</span>
        <span>{parcels.length} parcelle{parcels.length === 1 ? "" : "s"} visible{parcels.length === 1 ? "" : "s"}</span>
      </div>

      <svg
        className={styles.mapSvg}
        viewBox="0 0 860 620"
        role="presentation"
      >
        {/* Atlantic suggestion */}
        <ellipse cx="40" cy="380" rx="90" ry="160" fill="var(--sig-water)" opacity="0.55" />
        <ellipse cx="20" cy="280" rx="70" ry="120" fill="var(--sig-water)" opacity="0.4" />

        {GUINEA_REGIONS.map((region) => {
          const active =
            activeRegionId === region.id ||
            selected?.regionId === region.id;
          const count = counts.get(region.id) || 0;
          return (
            <g key={region.id}>
              <path
                d={region.path}
                className={`${styles.region} ${active ? styles.regionActive : ""}`}
                onClick={() =>
                  onSelectRegion(
                    activeRegionId === region.id ? null : region.id,
                  )
                }
                aria-label={`${region.name}, ${count} parcelle${count === 1 ? "" : "s"}`}
              >
                <title>
                  {region.name} — {count} parcelle{count === 1 ? "" : "s"}
                </title>
              </path>
              <text
                x={region.cx}
                y={region.cy + 4}
                textAnchor="middle"
                className={styles.regionLabel}
              >
                {region.name}
              </text>
            </g>
          );
        })}

        {parcels.map((p) => {
          const isSelected = p.id === selectedId;
          const fill =
            STATUS_MAP_COLOR[p.status] || "var(--sig-status-identified)";
          return (
            <g
              key={p.id}
              className={`${styles.marker} ${isSelected ? styles.markerSelected : ""}`}
              onClick={(e) => {
                e.stopPropagation();
                onSelectParcel(p.id);
              }}
              role="button"
              tabIndex={0}
              aria-label={`Parcelle ${p.cadastral_ref}, ${p.commune}`}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectParcel(p.id);
                }
              }}
            >
              {isSelected ? (
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={10}
                  fill={fill}
                  opacity={0.35}
                  className={styles.markerPulse}
                />
              ) : null}
              <circle
                cx={p.x}
                cy={p.y}
                r={isSelected ? 7.5 : 5.5}
                fill={fill}
                stroke="#fff"
                strokeWidth={1.75}
              />
              <title>
                {p.cadastral_ref} · {p.commune}
              </title>
            </g>
          );
        })}
      </svg>

      <div className={`${styles.mapChrome} ${styles.mapChromeBottom}`}>
        <span>
          <i
            className={styles.legendDot}
            style={{ background: "var(--sig-status-secured)" }}
          />{" "}
          Sécurisée
        </span>
        <span>
          <i
            className={styles.legendDot}
            style={{ background: "var(--sig-status-titled)" }}
          />{" "}
          Titré
        </span>
        <span>
          <i
            className={styles.legendDot}
            style={{ background: "var(--sig-status-disputed)" }}
          />{" "}
          Litigieuse
        </span>
        <span>
          <i
            className={styles.legendDot}
            style={{ background: "var(--sig-status-identified)" }}
          />{" "}
          Identifiée
        </span>
      </div>
    </div>
  );
}
