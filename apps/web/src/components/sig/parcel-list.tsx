"use client";

import { StatusPill } from "@/components/spaces";
import { formatArea } from "@/lib/api";
import type { ParcelGeo } from "./guinea-map";
import styles from "./sig.module.css";

export function ParcelList({
  parcels,
  selectedId,
  onSelect,
}: {
  parcels: ParcelGeo[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <div className={styles.listPanel}>
      <div className={styles.listHeader}>
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-brand">
          Inventaire
        </p>
        <h3 className="font-heading text-sm font-semibold text-brand-deep">
          Parcelles ({parcels.length})
        </h3>
      </div>
      <div className={styles.listScroll} role="listbox" aria-label="Liste des parcelles">
        {parcels.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            Aucune parcelle pour ce filtre.
          </p>
        ) : (
          parcels.map((p) => {
            const active = p.id === selectedId;
            return (
              <button
                key={p.id}
                type="button"
                role="option"
                aria-selected={active}
                className={`${styles.parcelRow} ${active ? styles.parcelRowActive : ""}`}
                onClick={() => onSelect(p.id)}
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium text-brand-deep">
                    {p.cadastral_ref}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {p.commune}
                    {p.quartier ? ` · ${p.quartier}` : ""} · {p.regionName}
                  </span>
                </span>
                <span className="flex flex-col items-end gap-1">
                  <StatusPill status={p.status} />
                  <span className="text-[11px] text-muted-foreground">
                    {formatArea(p.area_m2)}
                  </span>
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
