"""PostgreSQL Row Level Security helpers for multi-tenant isolation.

Application code must SET LOCAL app.current_org_id = '<uuid>' per transaction
(see middleware / dependency). Superuser bypasses RLS — tests use a limited role
when available; otherwise policies are still created for REC/PROD roles.
"""

from sqlalchemy import text
from sqlalchemy.orm import Session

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
    "payment_recordings",
    "payment_allocations",
    "collection_cases",
    "collection_actions",
]


def apply_org_rls_policies(connection) -> None:
    for table in TENANT_TABLES:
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


def set_current_org(db: Session, organization_id: str) -> None:
    db.execute(
        text("SELECT set_config('app.current_org_id', :org_id, true)"),
        {"org_id": str(organization_id)},
    )
