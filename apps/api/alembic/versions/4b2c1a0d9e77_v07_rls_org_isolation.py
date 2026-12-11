"""v07_rls_org_isolation

Revision ID: 4b2c1a0d9e77
Revises: 3ea56c8fea5f
Create Date: 2026-12-11
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "4b2c1a0d9e77"
down_revision: Union[str, Sequence[str], None] = "3ea56c8fea5f"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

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
]


def upgrade() -> None:
    conn = op.get_bind()
    for table in TENANT_TABLES:
        conn.execute(text(f'ALTER TABLE "{table}" ENABLE ROW LEVEL SECURITY'))
        # FORCE so table owner is also constrained; superusers still bypass by design.
        conn.execute(text(f'ALTER TABLE "{table}" FORCE ROW LEVEL SECURITY'))
        policy = f"{table}_org_isolation"
        conn.execute(text(f'DROP POLICY IF EXISTS "{policy}" ON "{table}"'))
        conn.execute(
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

    # Application role without BYPASSRLS — for REC/PROD
    conn.execute(
        text(
            """
            DO $$
            BEGIN
              IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'habitalink_app') THEN
                CREATE ROLE habitalink_app LOGIN PASSWORD 'habitalink_app_dev' NOSUPERUSER NOBYPASSRLS;
              END IF;
            END$$;
            """
        )
    )
    conn.execute(text("GRANT USAGE ON SCHEMA public TO habitalink_app"))
    conn.execute(
        text(
            "GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO habitalink_app"
        )
    )
    conn.execute(
        text(
            "GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO habitalink_app"
        )
    )


def downgrade() -> None:
    conn = op.get_bind()
    for table in TENANT_TABLES:
        policy = f"{table}_org_isolation"
        conn.execute(text(f'DROP POLICY IF EXISTS "{policy}" ON "{table}"'))
        conn.execute(text(f'ALTER TABLE "{table}" NO FORCE ROW LEVEL SECURITY'))
        conn.execute(text(f'ALTER TABLE "{table}" DISABLE ROW LEVEL SECURITY'))
