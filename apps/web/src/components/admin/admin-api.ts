import { apiFetchSoft, type SoftResult } from "@/lib/api";

export type AdminDashboard = {
  organizations: number;
  users: number;
  citizens: number;
  applications: number;
  submitted_applications: number;
  audit_events: number;
};

export type AdminOrg = {
  id: string;
  code: string;
  name: string;
  kind: string;
  country_code: string;
  is_active: boolean;
  users: number;
  citizens: number;
  applications: number;
  submitted: number;
};

export type AdminUser = {
  id: string;
  organization_id: string;
  organization_code?: string | null;
  organization_name?: string | null;
  full_name: string;
  email?: string | null;
  phone?: string | null;
  space: string;
  roles: string[];
  is_active: boolean;
  is_superadmin: boolean;
  last_login_at?: string | null;
};

export type AdminRole = {
  id: string;
  organization_id?: string | null;
  code: string;
  name: string;
  description?: string | null;
  permissions: string;
  assigned_users: number;
};

export type IntegrationItem = {
  id: string;
  name: string;
  category: string;
  protocol: string;
  status: string;
  capabilities: string[];
  live_enabled: boolean;
  notes: string;
};

export type IntegrationsResponse = {
  integrations: IntegrationItem[];
  live_master_enabled: boolean;
  disclaimer?: string;
};

export function fetchAdminDashboard(token: string) {
  return apiFetchSoft<AdminDashboard | null>(
    "/api/v1/admin/dashboard",
    { token },
    null,
  );
}

export function listAdminOrgs(token: string): Promise<SoftResult<AdminOrg[]>> {
  return apiFetchSoft<AdminOrg[]>("/api/v1/admin/organizations", { token }, []);
}

export function listAdminUsers(token: string): Promise<SoftResult<AdminUser[]>> {
  return apiFetchSoft<AdminUser[]>("/api/v1/admin/users", { token }, []);
}

export function listAdminRoles(token: string): Promise<SoftResult<AdminRole[]>> {
  return apiFetchSoft<AdminRole[]>("/api/v1/admin/roles", { token }, []);
}

export function listIntegrations(
  token: string,
): Promise<SoftResult<IntegrationsResponse>> {
  return apiFetchSoft<IntegrationsResponse>(
    "/api/v1/integrations",
    { token },
    {
      integrations: [],
      live_master_enabled: false,
      disclaimer:
        "Registre d'intégrations indisponible — aucun adaptateur présenté comme live.",
    },
  );
}
