"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MapIcon } from "lucide-react";
import { Suspense } from "react";

import { MapShell } from "@/components/sig";
import { AppShell } from "@/components/layout/app-shell";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  SectionPanel,
  SectionReveal,
  SpaceNav,
} from "@/components/spaces";
import { Button } from "@/components/ui/button";
import { useSoftList } from "@/hooks/use-soft-list";
import { listParcels, listPrograms } from "@/lib/api";

const NAV = [
  { href: "/foncier", label: "Parcelles" },
  { href: "/foncier/carte", label: "Carte SIG" },
  { href: "/foncier/registre", label: "Registre foncier" },
  { href: "/foncier/rattachement", label: "Rattachement programme" },
];

function CarteFoncierContent() {
  const searchParams = useSearchParams();
  const initialParcelId = searchParams.get("parcel");

  const parcels = useSoftList(listParcels);
  const programs = useSoftList(listPrograms);

  const loading = parcels.loading || programs.loading;
  const error = parcels.error;
  const unavailable = parcels.unavailable;

  return (
    <AppShell title="Carte foncière">
      <SectionReveal>
        <PageHeader
          eyebrow="Foncier · SIG cadastral"
          title="Carte foncière"
          description="Lecture institutionnelle du parcellaire par région et commune — synchronisation liste · carte · fiche. Source : /api/v1/immobilier/parcels."
          actions={
            <Button variant="outline" render={<Link href="/foncier" />}>
              Inventaire tabulaire
            </Button>
          }
        />
      </SectionReveal>
      <SpaceNav items={NAV} />

      <SectionReveal delayMs={50}>
        <SectionPanel padded={false} className="overflow-hidden p-4 md:p-5">
          {loading && (
            <div className="px-1 py-8">
              <LoadingState label="Chargement du parcellaire…" />
            </div>
          )}
          {!loading && error && (
            <div className="px-1 py-4">
              <ErrorState description={error} onRetry={parcels.refresh} />
            </div>
          )}
          {!loading && !error && unavailable && (
            <div className="px-1 py-4">
              <EmptyState
                icon={MapIcon}
                title="API parcelles indisponible"
                description="L'endpoint /api/v1/immobilier/parcels n'est pas encore disponible. La carte SIG s'activera dès le déploiement."
              />
            </div>
          )}
          {!loading && !error && !unavailable && parcels.items.length === 0 && (
            <div className="px-1 py-4">
              <EmptyState
                icon={MapIcon}
                title="Aucune parcelle à cartographier"
                description="Le registre cadastral est vide pour cette organisation. Créez des parcelles côté API immobilier pour les visualiser ici."
              />
            </div>
          )}
          {!loading && !error && !unavailable && parcels.items.length > 0 && (
            <MapShell
              key={initialParcelId || "carte-all"}
              parcels={parcels.items}
              programs={programs.items}
              initialParcelId={initialParcelId}
            />
          )}
        </SectionPanel>
      </SectionReveal>
    </AppShell>
  );
}

export default function CarteFoncierPage() {
  return (
    <Suspense
      fallback={
        <AppShell title="Carte foncière">
          <div className="px-1 py-12">
            <LoadingState label="Préparation de la carte…" />
          </div>
        </AppShell>
      }
    >
      <CarteFoncierContent />
    </Suspense>
  );
}
