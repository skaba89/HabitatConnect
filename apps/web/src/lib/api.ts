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

export type HousingProgram = {
  id: string;
  code: string;
  name: string;
  status: string;
  region?: string | null;
  commune?: string | null;
  lots_total?: number;
  lots_completed?: number;
  progress_percent?: number;
  updated_at?: string | null;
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

export type Parcel = {
  id: string;
  cadastral_ref: string;
  status: string;
  area_m2?: number | null;
  commune?: string | null;
  region?: string | null;
  program_id?: string | null;
  program_code?: string | null;
  program_name?: string | null;
};

export type HousingUnit = {
  id: string;
  code: string;
  typology?: string | null;
  floor?: number | null;
  status: string;
  program_id?: string | null;
  program_name?: string | null;
  parcel_id?: string | null;
  parcel_ref?: string | null;
};

export type Attribution = {
  id: string;
  unit_id: string;
  unit_code?: string | null;
  citizen_name?: string | null;
  status: string;
  attributed_at?: string | null;
  program_name?: string | null;
  typology?: string | null;
};

export function listPrograms(token: string) {
  return apiFetchSoft<HousingProgram[]>("/api/v1/programs", { token }, []);
}

export function listProgramDocuments(token: string) {
  return apiFetchSoft<ConstructionDocument[]>(
    "/api/v1/programs/documents",
    { token },
    [],
  );
}

export function listParcels(token: string) {
  return apiFetchSoft<Parcel[]>("/api/v1/parcels", { token }, []);
}

export function listUnits(token: string) {
  return apiFetchSoft<HousingUnit[]>("/api/v1/units", { token }, []);
}

export function listAttributions(token: string) {
  return apiFetchSoft<Attribution[]>("/api/v1/attributions", { token }, []);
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

export { API_BASE };
