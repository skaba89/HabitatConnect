"""PostgreSQL Row Level Security helpers for multi-tenant isolation.

Application code must SET LOCAL app.current_org_id = '<uuid>' per transaction
(see middleware / dependency). Superusers and BYPASSRLS roles ignore policies —
CI proves isolation under the non-superuser role ``habitalink_app`` (marker
``rls_role``). DEV compose often connects as table-owner ``habitalink``
(superuser), so policies exist but are not enforced until the app role is used.
"""

from sqlalchemy import text
from sqlalchemy.orm import Session

APP_ROLE_NAME = "habitalink_app"
# DEV / CI only — never a production secret. Overridable via ensure_* password=.
APP_ROLE_PASSWORD_DEV = "habitalink_app_dev"

TENANT_TABLES = [
    "users",
    "roles",
    "citizen_profiles",
    "households",
    "housing_applications",
    "financing_simulations",
    "documents",
    "eligibility_rule_sets",
    "eligibility_evaluations",
    "notifications",
    "claims",
    "bank_partners",
    "guarantee_funds",
    "subsidy_programs",
    "loan_applications",
    "loan_agreements",
    "installment_schedules",
    "guarantee_commitments",
    "subsidy_awards",
    "bank_case_transfers",
    "housing_programs",
    "land_parcels",
    "housing_units",
    "unit_attributions",
    "land_registry_records",
    "payment_recordings",
    "payment_allocations",
    "collection_cases",
    "collection_actions",
]


def apply_org_rls_policies(connection) -> None:
    """ENABLE + FORCE RLS and (re)create org isolation policies on tenant tables.

    Tables missing from the current schema are skipped so create_all / partial
    migrations stay usable in tests.
    """
    existing = {
        row[0]
        for row in connection.execute(
            text(
                """
                SELECT tablename
                FROM pg_tables
                WHERE schemaname = 'public'
                """
            )
        )
    }
    for table in TENANT_TABLES:
        if table not in existing:
            continue
        connection.execute(text(f'ALTER TABLE "{table}" ENABLE ROW LEVEL SECURITY'))
        connection.execute(text(f'ALTER TABLE "{table}" FORCE ROW LEVEL SECURITY'))
        policy = f"{table}_org_isolation"
        connection.execute(text(f'DROP POLICY IF EXISTS "{policy}" ON "{table}"'))
        connection.execute(
            text(
                f"""
                CREATE POLICY "{policy}" ON "{table}"
                FOR ALL
                USING (
                    organization_id::text = current_setting('app.current_org_id', true)
                )
                WITH CHECK (
                    organization_id::text = current_setting('app.current_org_id', true)
                )
                """
            )
        )


def ensure_habitalink_app_role(
    connection, *, password: str = APP_ROLE_PASSWORD_DEV
) -> None:
    """Create or harden the non-superuser app role used in REC/PROD and CI RLS tests."""
    if "'" in password or "\\" in password:
        raise ValueError("app role password must not contain quotes or backslashes")
    connection.execute(
        text(
            f"""
            DO $$
            BEGIN
              IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '{APP_ROLE_NAME}') THEN
                CREATE ROLE {APP_ROLE_NAME}
                  LOGIN PASSWORD '{password}'
                  NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE;
              ELSE
                ALTER ROLE {APP_ROLE_NAME}
                  WITH LOGIN PASSWORD '{password}'
                  NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE;
              END IF;
            END$$;
            """
        )
    )
    # Allow bootstrap / CI superuser to SET ROLE for evidence tests.
    connection.execute(text(f"GRANT {APP_ROLE_NAME} TO CURRENT_USER"))
    db_name = connection.execute(text("SELECT current_database()")).scalar()
    connection.execute(
        text(f'GRANT CONNECT ON DATABASE "{db_name}" TO {APP_ROLE_NAME}')
    )
    connection.execute(text(f"GRANT USAGE ON SCHEMA public TO {APP_ROLE_NAME}"))


def grant_app_role_table_privileges(connection) -> None:
    """Grant DML on current public tables/sequences to ``habitalink_app``."""
    connection.execute(
        text(
            f"GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES "
            f"IN SCHEMA public TO {APP_ROLE_NAME}"
        )
    )
    connection.execute(
        text(
            f"GRANT USAGE, SELECT ON ALL SEQUENCES "
            f"IN SCHEMA public TO {APP_ROLE_NAME}"
        )
    )


def bootstrap_rls_for_schema(connection) -> None:
    """Apply policies, ensure app role, and grant DML (post create_all / migrate)."""
    apply_org_rls_policies(connection)
    ensure_habitalink_app_role(connection)
    grant_app_role_table_privileges(connection)


def set_current_org(db: Session, organization_id: str) -> None:
    db.execute(
        text("SELECT set_config('app.current_org_id', :org_id, true)"),
        {"org_id": str(organization_id)},
    )
