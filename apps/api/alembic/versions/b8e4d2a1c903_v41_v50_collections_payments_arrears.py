"""v41_v50_collections_payments_arrears

Revision ID: b8e4d2a1c903
Revises: a7f3e91c2b44
Create Date: 2026-12-11
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy import text

revision: str = "b8e4d2a1c903"
down_revision: Union[str, Sequence[str], None] = "a7f3e91c2b44"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

NEW_TENANT_TABLES = [
    "payment_recordings",
    "payment_allocations",
    "collection_cases",
    "collection_actions",
]


def upgrade() -> None:
    op.add_column(
        "installment_schedules",
        sa.Column(
            "paid_principal_gnf",
            sa.Numeric(precision=18, scale=2),
            nullable=False,
            server_default="0.00",
        ),
    )
    op.add_column(
        "installment_schedules",
        sa.Column(
            "paid_interest_gnf",
            sa.Numeric(precision=18, scale=2),
            nullable=False,
            server_default="0.00",
        ),
    )

    op.create_table(
        "payment_recordings",
        sa.Column("loan_agreement_id", sa.UUID(), nullable=False),
        sa.Column("amount_gnf", sa.Numeric(precision=18, scale=2), nullable=False),
        sa.Column("currency", sa.String(length=3), nullable=False),
        sa.Column("payment_date", sa.Date(), nullable=False),
        sa.Column("channel", sa.String(length=32), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("external_reference", sa.String(length=128), nullable=True),
        sa.Column("recorded_by_user_id", sa.UUID(), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("unallocated_gnf", sa.Numeric(precision=18, scale=2), nullable=False),
        sa.Column("id", sa.UUID(), server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("organization_id", sa.UUID(), nullable=False),
        sa.ForeignKeyConstraint(
            ["loan_agreement_id"], ["loan_agreements.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["recorded_by_user_id"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "organization_id",
            "external_reference",
            name="uq_payment_recordings_org_ext_ref",
        ),
    )
    op.create_index(
        op.f("ix_payment_recordings_loan_agreement_id"),
        "payment_recordings",
        ["loan_agreement_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_payment_recordings_organization_id"),
        "payment_recordings",
        ["organization_id"],
        unique=False,
    )

    op.create_table(
        "payment_allocations",
        sa.Column("payment_recording_id", sa.UUID(), nullable=False),
        sa.Column("installment_schedule_id", sa.UUID(), nullable=False),
        sa.Column(
            "principal_allocated_gnf", sa.Numeric(precision=18, scale=2), nullable=False
        ),
        sa.Column(
            "interest_allocated_gnf", sa.Numeric(precision=18, scale=2), nullable=False
        ),
        sa.Column("id", sa.UUID(), server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("organization_id", sa.UUID(), nullable=False),
        sa.ForeignKeyConstraint(
            ["installment_schedule_id"],
            ["installment_schedules.id"],
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(
            ["payment_recording_id"], ["payment_recordings.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_payment_allocations_installment_schedule_id"),
        "payment_allocations",
        ["installment_schedule_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_payment_allocations_organization_id"),
        "payment_allocations",
        ["organization_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_payment_allocations_payment_recording_id"),
        "payment_allocations",
        ["payment_recording_id"],
        unique=False,
    )

    op.create_table(
        "collection_cases",
        sa.Column("loan_agreement_id", sa.UUID(), nullable=False),
        sa.Column("citizen_profile_id", sa.UUID(), nullable=False),
        sa.Column("reference", sa.String(length=32), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("dpd", sa.Integer(), nullable=False),
        sa.Column("arrears_principal_gnf", sa.Numeric(precision=18, scale=2), nullable=False),
        sa.Column("arrears_interest_gnf", sa.Numeric(precision=18, scale=2), nullable=False),
        sa.Column("arrears_total_gnf", sa.Numeric(precision=18, scale=2), nullable=False),
        sa.Column("as_of_date", sa.Date(), nullable=False),
        sa.Column("assigned_to_user_id", sa.UUID(), nullable=True),
        sa.Column("opened_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("closed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("id", sa.UUID(), server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("organization_id", sa.UUID(), nullable=False),
        sa.ForeignKeyConstraint(["assigned_to_user_id"], ["users.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(
            ["citizen_profile_id"], ["citizen_profiles.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["loan_agreement_id"], ["loan_agreements.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "organization_id", "reference", name="uq_collection_cases_org_ref"
        ),
    )
    op.create_index(
        op.f("ix_collection_cases_citizen_profile_id"),
        "collection_cases",
        ["citizen_profile_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_collection_cases_loan_agreement_id"),
        "collection_cases",
        ["loan_agreement_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_collection_cases_organization_id"),
        "collection_cases",
        ["organization_id"],
        unique=False,
    )

    op.create_table(
        "collection_actions",
        sa.Column("collection_case_id", sa.UUID(), nullable=False),
        sa.Column("action_type", sa.String(length=64), nullable=False),
        sa.Column("performed_by_user_id", sa.UUID(), nullable=False),
        sa.Column("performed_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("details", sa.Text(), nullable=True),
        sa.Column("next_follow_up_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("promise_amount_gnf", sa.Numeric(precision=18, scale=2), nullable=True),
        sa.Column("promise_due_date", sa.Date(), nullable=True),
        sa.Column("id", sa.UUID(), server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("organization_id", sa.UUID(), nullable=False),
        sa.ForeignKeyConstraint(
            ["collection_case_id"], ["collection_cases.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["performed_by_user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_collection_actions_collection_case_id"),
        "collection_actions",
        ["collection_case_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_collection_actions_organization_id"),
        "collection_actions",
        ["organization_id"],
        unique=False,
    )

    conn = op.get_bind()
    for table in NEW_TENANT_TABLES:
        conn.execute(text(f'ALTER TABLE "{table}" ENABLE ROW LEVEL SECURITY'))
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

    conn.execute(
        text(
            "GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO habitalink_app"
        )
    )


def downgrade() -> None:
    conn = op.get_bind()
    for table in reversed(NEW_TENANT_TABLES):
        policy = f"{table}_org_isolation"
        conn.execute(text(f'DROP POLICY IF EXISTS "{policy}" ON "{table}"'))
        conn.execute(text(f'ALTER TABLE "{table}" NO FORCE ROW LEVEL SECURITY'))
        conn.execute(text(f'ALTER TABLE "{table}" DISABLE ROW LEVEL SECURITY'))

    op.drop_index(
        op.f("ix_collection_actions_organization_id"), table_name="collection_actions"
    )
    op.drop_index(
        op.f("ix_collection_actions_collection_case_id"), table_name="collection_actions"
    )
    op.drop_table("collection_actions")

    op.drop_index(op.f("ix_collection_cases_organization_id"), table_name="collection_cases")
    op.drop_index(
        op.f("ix_collection_cases_loan_agreement_id"), table_name="collection_cases"
    )
    op.drop_index(
        op.f("ix_collection_cases_citizen_profile_id"), table_name="collection_cases"
    )
    op.drop_table("collection_cases")

    op.drop_index(
        op.f("ix_payment_allocations_payment_recording_id"),
        table_name="payment_allocations",
    )
    op.drop_index(
        op.f("ix_payment_allocations_organization_id"), table_name="payment_allocations"
    )
    op.drop_index(
        op.f("ix_payment_allocations_installment_schedule_id"),
        table_name="payment_allocations",
    )
    op.drop_table("payment_allocations")

    op.drop_index(
        op.f("ix_payment_recordings_organization_id"), table_name="payment_recordings"
    )
    op.drop_index(
        op.f("ix_payment_recordings_loan_agreement_id"), table_name="payment_recordings"
    )
    op.drop_table("payment_recordings")

    op.drop_column("installment_schedules", "paid_interest_gnf")
    op.drop_column("installment_schedules", "paid_principal_gnf")
