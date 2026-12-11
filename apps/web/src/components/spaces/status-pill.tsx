import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const TONE: Record<string, string> = {
  success: "border-brand/25 bg-brand/10 text-brand",
  warning: "border-gold/40 bg-[color-mix(in_srgb,var(--gold)_22%,white)] text-brand-deep",
  danger: "border-destructive/25 bg-destructive/10 text-destructive",
  neutral: "border-border bg-secondary text-secondary-foreground",
  info: "border-brand-deep/15 bg-brand-deep/5 text-brand-deep",
};

const STATUS_TONE: Record<string, keyof typeof TONE> = {
  draft: "neutral",
  brouillon: "neutral",
  submitted: "info",
  soumise: "info",
  under_review: "warning",
  en_instruction: "warning",
  eligible: "success",
  confirmed_eligible: "success",
  ineligible: "danger",
  confirmed_ineligible: "danger",
  approved: "success",
  rejected: "danger",
  accepted: "success",
  pending: "warning",
  proposed: "warning",
  resolved: "success",
  open: "warning",
  transferred: "info",
  agreement_ready: "success",
  active: "success",
  completed: "success",
  archived: "neutral",
  suspended: "warning",
  available: "success",
  reserved: "warning",
  attributed: "info",
  occupied: "info",
  vacant: "success",
  identified: "neutral",
  secured: "success",
  titled: "info",
  disputed: "danger",
  released: "neutral",
  litigious: "danger",
  in_progress: "warning",
  planning: "neutral",
  construction: "warning",
  delivery: "info",
};

const STATUS_LABEL: Record<string, string> = {
  draft: "Brouillon",
  submitted: "Soumise",
  under_review: "En instruction",
  eligible: "Éligible",
  ineligible: "Non éligible",
  confirmed_eligible: "Éligibilité confirmée",
  confirmed_ineligible: "Non éligible confirmé",
  approved: "Approuvé",
  rejected: "Refusé",
  accepted: "Accepté",
  pending: "En attente",
  proposed: "Proposée",
  resolved: "Résolu",
  open: "Ouverte",
  transferred: "Transmis",
  agreement_ready: "Échéancier prêt",
  active: "Actif",
  completed: "Achevé",
  archived: "Archivé",
  suspended: "Suspendu",
  available: "Disponible",
  reserved: "Réservé",
  attributed: "Attribué",
  occupied: "Occupé",
  vacant: "Vacant",
  identified: "Identifiée",
  secured: "Sécurisée",
  titled: "Titré",
  disputed: "Litigieuse",
  released: "Libérée",
  litigious: "Litigieux",
  in_progress: "En cours",
  planning: "Planification",
  construction: "Chantier",
  delivery: "Livraison",
};

export function statusLabel(status: string) {
  return STATUS_LABEL[status] || status.replaceAll("_", " ");
}

export function StatusPill({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const key = status.toLowerCase();
  const tone = STATUS_TONE[key] || "neutral";
  return (
    <Badge
      variant="outline"
      className={cn("rounded-md font-medium capitalize", TONE[tone], className)}
    >
      {statusLabel(status)}
    </Badge>
  );
}
