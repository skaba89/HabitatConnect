import type {
  CollectionActionType,
  CollectionCaseStatus,
  PaymentChannel,
} from "@/lib/api";

export const FINANCE_NAV = [
  { href: "/finance", label: "Portefeuille" },
  { href: "/finance/recouvrement", label: "Recouvrement" },
  { href: "/finance/impayes", label: "Impayés / DPD" },
  { href: "/finance/paiements", label: "Paiements" },
  { href: "/finance/garanties", label: "Garanties" },
  { href: "/finance/simulations", label: "Simulations" },
] as const;

export const CASE_STATUS_LABEL: Record<CollectionCaseStatus, string> = {
  open: "Ouvert",
  in_progress: "En cours",
  promised: "Promesse de paiement",
  escalated: "Escaladé",
  resolved: "Résolu",
  written_off: "Passé en perte",
};

export const CASE_STATUS_OPTIONS: CollectionCaseStatus[] = [
  "open",
  "in_progress",
  "promised",
  "escalated",
  "resolved",
  "written_off",
];

export const ACTION_TYPE_LABEL: Record<CollectionActionType, string> = {
  reminder_logged: "Rappel journalisé",
  call_logged: "Appel journalisé",
  visit_logged: "Visite journalisée",
  promise_to_pay: "Promesse de paiement",
  escalate: "Escalade",
  note: "Note interne",
  resolve: "Clôture opérationnelle",
  write_off_propose: "Proposition de perte",
};

export const ACTION_TYPE_OPTIONS: CollectionActionType[] = [
  "reminder_logged",
  "call_logged",
  "visit_logged",
  "promise_to_pay",
  "escalate",
  "note",
  "resolve",
  "write_off_propose",
];

export const CHANNEL_LABEL: Record<PaymentChannel, string> = {
  cash: "Espèces",
  mobile_money: "Mobile money",
  bank_transfer: "Virement bancaire",
  other: "Autre",
};

export const CHANNEL_OPTIONS: PaymentChannel[] = [
  "cash",
  "mobile_money",
  "bank_transfer",
  "other",
];

export function caseStatusLabel(status: string) {
  return (
    CASE_STATUS_LABEL[status as CollectionCaseStatus] ||
    status.replaceAll("_", " ")
  );
}

export function actionTypeLabel(type: string) {
  return (
    ACTION_TYPE_LABEL[type as CollectionActionType] ||
    type.replaceAll("_", " ")
  );
}

export function channelLabel(channel: string) {
  return CHANNEL_LABEL[channel as PaymentChannel] || channel.replaceAll("_", " ");
}

export function formatShortDate(value: string | null | undefined) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}
