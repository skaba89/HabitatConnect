"use client";

import Link from "next/link";
import { ExternalLink, MapPinned } from "lucide-react";

import { StatusPill } from "@/components/spaces";
import { Button } from "@/components/ui/button";
import { formatArea } from "@/lib/api";
import type { ParcelGeo } from "./guinea-map";
import styles from "./sig.module.css";

export function ParcelDetail({
  parcel,
  program,
}: {
  parcel: ParcelGeo | null;
  program: { id: string; code: string; name: string } | null;
}) {
  return (
    <div className={styles.detailPanel}>
      <div className={styles.detailHeader}>
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-brand">
          Fiche cadastrale
        </p>
        <h3 className="font-heading text-sm font-semibold text-brand-deep">
          {parcel ? parcel.cadastral_ref : "Sélection"}
        </h3>
      </div>

      {!parcel ? (
        <div className={styles.detailEmpty}>
          <MapPinned className="mx-auto mb-3 h-8 w-8 text-brand/40" aria-hidden />
          <p>
            Sélectionnez une parcelle sur la carte ou dans l&apos;inventaire pour
            afficher la référence, la commune, la surface et le rattachement
            programme.
          </p>
        </div>
      ) : (
        <div className={styles.detailBody}>
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={parcel.status} />
            <span className="text-xs text-muted-foreground">{parcel.regionName}</span>
          </div>

          <dl className={styles.metaGrid}>
            <div className={styles.metaItem}>
              <dt>Réf. cadastrale</dt>
              <dd>{parcel.cadastral_ref}</dd>
            </div>
            <div className={styles.metaItem}>
              <dt>Commune</dt>
              <dd>
                {parcel.commune}
                {parcel.quartier ? (
                  <span className="mt-0.5 block text-sm font-normal text-muted-foreground">
                    Quartier {parcel.quartier}
                  </span>
                ) : null}
              </dd>
            </div>
            <div className={styles.metaItem}>
              <dt>Surface</dt>
              <dd>{formatArea(parcel.area_m2)}</dd>
            </div>
            <div className={styles.metaItem}>
              <dt>Titre</dt>
              <dd>{parcel.title_number || "—"}</dd>
            </div>
            <div className={styles.metaItem}>
              <dt>Programme</dt>
              <dd>
                {program ? (
                  <>
                    <span className="block">{program.name}</span>
                    <span className="mt-0.5 block text-sm font-normal text-muted-foreground">
                      {program.code}
                    </span>
                  </>
                ) : (
                  <span className="font-normal text-muted-foreground">
                    Non rattaché
                  </span>
                )}
              </dd>
            </div>
            {parcel.notes ? (
              <div className={styles.metaItem}>
                <dt>Notes</dt>
                <dd className="!font-normal !text-sm leading-relaxed text-muted-foreground">
                  {parcel.notes}
                </dd>
              </div>
            ) : null}
          </dl>

          <div className="mt-auto flex flex-col gap-2 border-t border-border/60 pt-3">
            <Button
              variant="outline"
              size="sm"
              className="justify-between"
              render={<Link href={`/foncier?ref=${encodeURIComponent(parcel.cadastral_ref)}`} />}
            >
              Voir dans l&apos;inventaire
              <ExternalLink className="h-3.5 w-3.5 opacity-60" />
            </Button>
            {program ? (
              <Button
                variant="ghost"
                size="sm"
                className="justify-between text-brand"
                render={
                  <Link href={`/foncier/rattachement?parcel=${encodeURIComponent(parcel.id)}`} />
                }
              >
                Circuit de rattachement
                <ExternalLink className="h-3.5 w-3.5 opacity-60" />
              </Button>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
