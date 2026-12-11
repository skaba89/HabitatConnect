const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(/\/$/, "");

export type TokenResponse = {
  access_token: string;
  token_type: string;
  user_id: string;
  organization_id: string;
  full_name: string;
  space: string;
  roles: string[];
};

export type UserMeResponse = {
  id: string;
  organization_id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  space: string;
  roles: string[];
  is_superadmin: boolean;
};

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { token?: string | null } = {},
): Promise<T> {
  const { token, headers, ...rest } = options;
  const res = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body.detail || JSON.stringify(body);
    } catch {
      /* ignore */
    }
    throw new ApiError(res.status, typeof detail === "string" ? detail : "Erreur API");
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

/** Soft fetch for optional immobilier endpoints — 404/501 → empty, not crash. */
export type SoftResult<T> = {
  data: T;
  unavailable: boolean;
  error: string | null;
};

export async function apiFetchSoft<T>(
  path: string,
  options: RequestInit & { token?: string | null } = {},
  fallback: T,
): Promise<SoftResult<T>> {
  try {
    const data = await apiFetch<T>(path, options);
    return { data, unavailable: false, error: null };
  } catch (err) {
    if (err instanceof ApiError && (err.status === 404 || err.status === 501)) {
      return { data: fallback, unavailable: true, error: null };
    }
    return {
      data: fallback,
      unavailable: false,
      error: err instanceof Error ? err.message : "Erreur API",
    };
  }
}

const IMMO = "/api/v1/immobilier";

export type HousingProgram = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  commune: string;
  region: string;
  status: string;
  planned_units: number;
  promoter_name?: string | null;
  currency?: string;
  created_at?: string;
  updated_at?: string;
};

export type LandParcel = {
  id: string;
  housing_program_id: string;
  cadastral_ref: string;
  commune: string;
  quartier?: string | null;
  area_m2: string | number;
  status: string;
  title_number?: string | null;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
  /** Enriched client-side when programs are loaded */
  program_name?: string | null;
  program_code?: string | null;
};

export type HousingUnit = {
  id: string;
  housing_program_id: string;
  land_parcel_id?: string | null;
  code: string;
  typology: string;
  surface_m2: string | number;
  price_gnf: string | number;
  status: string;
  building_block?: string | null;
  floor_number?: number | null;
  currency?: string;
  created_at?: string;
  updated_at?: string;
  program_name?: string | null;
  parcel_ref?: string | null;
};

export type UnitAttribution = {
  id: string;
  reference: string;
  housing_unit_id: string;
  citizen_profile_id: string;
  housing_application_id?: string | null;
  status: string;
  proposed_by_user_id?: string | null;
  decided_by_user_id?: string | null;
  proposed_at: string;
  decided_at?: string | null;
  proposal_notes?: string | null;
  decision_notes?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type LandRegistryRecord = {
  id: string;
  land_parcel_id: string;
  record_type: string;
  reference: string;
  holder_name: string;
  recorded_on: string;
  status: string;
  notes?: string | null;
};

export type ConstructionDocument = {
  id: string;
  title: string;
  doc_type: string;
  status: string;
  program_id?: string | null;
  program_name?: string | null;
  uploaded_at?: string | null;
};

export function listPrograms(token: string) {
  return apiFetchSoft<HousingProgram[]>(`${IMMO}/programs`, { token }, []);
}

export function listParcels(token: string) {
  return apiFetchSoft<LandParcel[]>(`${IMMO}/parcels`, { token }, []);
}

export function listUnits(token: string) {
  return apiFetchSoft<HousingUnit[]>(`${IMMO}/units`, { token }, []);
}

export function listAttributions(token: string, status?: string) {
  const q = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiFetchSoft<UnitAttribution[]>(`${IMMO}/attributions${q}`, { token }, []);
}

export function listLandRegistry(token: string, parcelId?: string) {
  const q = parcelId ? `?parcel_id=${encodeURIComponent(parcelId)}` : "";
  return apiFetchSoft<LandRegistryRecord[]>(`${IMMO}/land-registry${q}`, { token }, []);
}

/** GED chantier — pas encore dans l'API immobilier ; soft-404 attendu. */
export function listProgramDocuments(token: string) {
  return apiFetchSoft<ConstructionDocument[]>(
    `${IMMO}/programs/documents`,
    { token },
    [],
  );
}

export function proposeAttribution(
  token: string,
  body: {
    housing_unit_id: string;
    citizen_profile_id: string;
    housing_application_id?: string | null;
    proposal_notes?: string | null;
  },
) {
  return apiFetch<UnitAttribution>(`${IMMO}/attributions/propose`, {
    method: "POST",
    token,
    body: JSON.stringify(body),
  });
}

export function decideAttribution(
  token: string,
  attributionId: string,
  decision: "approved" | "rejected",
  decision_notes?: string,
) {
  return apiFetch<UnitAttribution>(
    `${IMMO}/attributions/${attributionId}/decision`,
    {
      method: "POST",
      token,
      body: JSON.stringify({ decision, decision_notes }),
    },
  );
}

export function formatGnf(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return "—";
  const n = typeof value === "number" ? value : Number(value);
  if (Number.isNaN(n)) return String(value);
  return new Intl.NumberFormat("fr-GN", {
    style: "currency",
    currency: "GNF",
    maximumFractionDigits: 0,
  }).format(n);
}

export function formatArea(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return "—";
  const n = typeof value === "number" ? value : Number(value);
  if (Number.isNaN(n)) return String(value);
  return `${n.toLocaleString("fr-FR")} m²`;
}

/* ——— Analytics / cockpit direction (additive) ——— */

export type AnalyticsBucket = {
  key: string;
  label: string;
  count: number;
};

export type DirectionCockpit = {
  generated_at: string;
  org: {
    users: number;
    citizens: number;
    applications: number;
    submitted_applications: number;
    audit_events: number;
  };
  portfolio: {
    programs_total: number;
    programs_active: number;
    planned_units: number;
    units_total: number;
    units_by_status: AnalyticsBucket[];
    available_units: number;
    reserved_units: number;
    attributed_units: number;
    occupancy_pct: number | null;
  };
  instruction: {
    submitted_total: number;
    by_status: AnalyticsBucket[];
    by_eligibility: AnalyticsBucket[];
    aging: AnalyticsBucket[];
    sla_over_15d: number;
    median_age_days: number | null;
    oldest_open_days: number | null;
  };
  attributions: {
    total: number;
    proposed: number;
    approved: number;
    rejected: number;
    pending_decision: number;
    by_status: AnalyticsBucket[];
    avg_decision_days: number | null;
  };
  collections: {
    available: boolean;
    overdue_count: number | null;
    overdue_amount_gnf: string | number | null;
    message: string;
  };
};

/** Soft collections summary — 404/501 → unavailable (recouvrement chantier séparé). */
export type CollectionsSummary = {
  overdue_count: number;
  overdue_amount_gnf: number | string;
  at_risk_count?: number;
  currency?: string;
};

export function fetchDirectionCockpit(token: string) {
  return apiFetchSoft<DirectionCockpit | null>(
    "/api/v1/analytics/direction",
    { token },
    null,
  );
}

export function fetchCollectionsSummary(token: string) {
  return apiFetchSoft<CollectionsSummary | null>(
    "/api/v1/collections/summary",
    { token },
    null,
  );
}

export function formatPct(value: number | null | undefined) {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return `${value.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`;
}

export function formatDays(value: number | null | undefined) {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return `${value.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} j`;
}

/* ── Collections / recouvrement (`/api/v1/collections/**`) ─────────────── */

const COLLECTIONS = "/api/v1/collections";

export type PaymentChannel = "cash" | "mobile_money" | "bank_transfer" | "other";

export type CollectionCaseStatus =
  | "open"
  | "in_progress"
  | "promised"
  | "escalated"
  | "resolved"
  | "written_off";

export type CollectionActionType =
  | "reminder_logged"
  | "call_logged"
  | "visit_logged"
  | "promise_to_pay"
  | "escalate"
  | "note"
  | "resolve"
  | "write_off_propose";

export type PaymentAllocation = {
  installment_schedule_id: string;
  installment_number: number;
  principal_allocated_gnf: string;
  interest_allocated_gnf: string;
};

export type PaymentRecording = {
  id: string;
  loan_agreement_id: string;
  amount_gnf: string;
  currency: string;
  payment_date: string;
  channel: PaymentChannel | string;
  status: string;
  external_reference: string | null;
  unallocated_gnf: string;
  allocations: PaymentAllocation[];
  created_at: string;
};

export type OverdueLine = {
  installment_id: string;
  installment_number: number;
  due_date: string;
  dpd: number;
  outstanding_principal_gnf: string;
  outstanding_interest_gnf: string;
  outstanding_total_gnf: string;
};

export type ArrearsSnapshot = {
  loan_agreement_id: string;
  as_of: string;
  dpd: number;
  arrears_principal_gnf: string;
  arrears_interest_gnf: string;
  arrears_total_gnf: string;
  overdue_count: number;
  lines: OverdueLine[];
};

export type CollectionCase = {
  id: string;
  reference: string;
  loan_agreement_id: string;
  citizen_profile_id: string;
  status: CollectionCaseStatus | string;
  dpd: number;
  arrears_principal_gnf: string;
  arrears_interest_gnf: string;
  arrears_total_gnf: string;
  as_of_date: string;
  assigned_to_user_id: string | null;
  opened_at: string;
  closed_at: string | null;
  notes: string | null;
};

export type CollectionAction = {
  id: string;
  collection_case_id: string;
  action_type: CollectionActionType | string;
  performed_by_user_id: string;
  performed_at: string;
  details: string | null;
  next_follow_up_at: string | null;
  promise_amount_gnf: string | null;
  promise_due_date: string | null;
};

export type PaymentRecordPayload = {
  loan_agreement_id: string;
  amount_gnf: string;
  payment_date: string;
  channel: PaymentChannel;
  external_reference?: string | null;
  notes?: string | null;
  allocate?: boolean;
};

export type CollectionActionPayload = {
  action_type: CollectionActionType;
  details?: string | null;
  next_follow_up_at?: string | null;
  promise_amount_gnf?: string | null;
  promise_due_date?: string | null;
};

export type CollectionCaseOpenPayload = {
  loan_agreement_id: string;
  as_of?: string | null;
  assigned_to_user_id?: string | null;
  notes?: string | null;
};

export type CollectionCaseStatusPayload = {
  status: CollectionCaseStatus;
  notes?: string | null;
};

export function listCollectionCases(token: string, status?: string) {
  const q = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiFetch<CollectionCase[]>(`${COLLECTIONS}/cases${q}`, { token });
}

export function getCollectionCase(token: string, caseId: string) {
  return apiFetch<CollectionCase>(`${COLLECTIONS}/cases/${caseId}`, { token });
}

export function openCollectionCase(token: string, body: CollectionCaseOpenPayload) {
  return apiFetch<CollectionCase>(`${COLLECTIONS}/cases`, {
    method: "POST",
    token,
    body: JSON.stringify(body),
  });
}

export function updateCollectionCaseStatus(
  token: string,
  caseId: string,
  body: CollectionCaseStatusPayload,
) {
  return apiFetch<CollectionCase>(`${COLLECTIONS}/cases/${caseId}/status`, {
    method: "PATCH",
    token,
    body: JSON.stringify(body),
  });
}

export function listCollectionActions(token: string, caseId: string) {
  return apiFetch<CollectionAction[]>(`${COLLECTIONS}/cases/${caseId}/actions`, {
    token,
  });
}

export function logCollectionAction(
  token: string,
  caseId: string,
  body: CollectionActionPayload,
) {
  return apiFetch<CollectionAction>(`${COLLECTIONS}/cases/${caseId}/actions`, {
    method: "POST",
    token,
    body: JSON.stringify(body),
  });
}

export function listPayments(token: string, loanAgreementId?: string) {
  const q = loanAgreementId
    ? `?loan_agreement_id=${encodeURIComponent(loanAgreementId)}`
    : "";
  return apiFetch<PaymentRecording[]>(`${COLLECTIONS}/payments${q}`, { token });
}

export function recordPayment(token: string, body: PaymentRecordPayload) {
  return apiFetch<PaymentRecording>(`${COLLECTIONS}/payments`, {
    method: "POST",
    token,
    body: JSON.stringify(body),
  });
}

export function getAgreementArrears(
  token: string,
  agreementId: string,
  asOf?: string,
) {
  const q = asOf ? `?as_of=${encodeURIComponent(asOf)}` : "";
  return apiFetch<ArrearsSnapshot>(
    `${COLLECTIONS}/agreements/${agreementId}/arrears${q}`,
    { token },
  );
}

export { API_BASE };
