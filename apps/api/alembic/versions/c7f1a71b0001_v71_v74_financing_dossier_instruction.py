"""v71_v74_financing_dossier_instruction

Revision ID: c7f1a71b0001
Revises: a7f3e91c2b44
Create Date: 2026-12-11

Hypothèses métier documentées dans docs/FINANCIAL_RULES.md — non réglementaires AGUIFIL.
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "c7f1a71b0001"
down_revision: Union[str, Sequence[str], None] = "a7f3e91c2b44"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


INSTRUCTION_STAGES = (
    "draft",
    "submitted",
    "prequalification",
    "document_check",
    "instruction",
    "complement_requested",
    "financial_analysis",
    "hierarchical_review",
    "commission_ready",
    "decided",
    "closed",
)


def upgrade() -> None:
    op.add_column(
        "housing_applications",
        sa.Column("employment_status", sa.String(length=64), nullable=True),
    )
    op.add_column(
        "housing_applications",
        sa.Column("employer_tenure_months", sa.Integer(), nullable=True),
    )
    op.add_column(
        "housing_applications",
        sa.Column("other_monthly_debt_gnf", sa.Numeric(18, 2), nullable=True),
    )
    op.add_column(
        "housing_applications",
        sa.Column("down_payment_gnf", sa.Numeric(18, 2), nullable=True),
    )
    op.add_column(
        "housing_applications",
        sa.Column("property_price_gnf", sa.Numeric(18, 2), nullable=True),
    )
    op.add_column(
        "housing_applications",
        sa.Column("project_type", sa.String(length=64), nullable=True),
    )
    op.add_column(
        "housing_applications",
        sa.Column("project_description", sa.Text(), nullable=True),
    )
    op.add_column(
        "housing_applications",
        sa.Column("household_composition_json", sa.Text(), nullable=True),
    )
    op.add_column(
        "housing_applications",
        sa.Column(
            "instruction_stage",
            sa.String(length=32),
            nullable=False,
            server_default="draft",
        ),
    )
    op.add_column(
        "housing_applications",
        sa.Column("assigned_instructor_id", postgresql.UUID(as_uuid=True), nullable=True),
    )
    op.create_foreign_key(
        "fk_housing_apps_assigned_instructor",
        "housing_applications",
        "users",
        ["assigned_instructor_id"],
        ["id"],
        ondelete="SET NULL",
    )
    op.create_index(
        "ix_housing_applications_instruction_stage",
        "housing_applications",
        ["instruction_stage"],
    )
    op.create_index(
        "ix_housing_applications_assigned_instructor_id",
        "housing_applications",
        ["assigned_instructor_id"],
    )

    op.create_table(
        "instruction_events",
        sa.Column("id", postgresql.UUID(as_uuid=True), server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("organization_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("application_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("actor_user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("from_stage", sa.String(length=32), nullable=True),
        sa.Column("to_stage", sa.String(length=32), nullable=False),
        sa.Column("event_type", sa.String(length=64), nullable=False),
        sa.Column("comment", sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["application_id"], ["housing_applications.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["actor_user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_instruction_events_organization_id", "instruction_events", ["organization_id"])
    op.create_index("ix_instruction_events_application_id", "instruction_events", ["application_id"])

    op.create_table(
        "financial_analysis_snapshots",
        sa.Column("id", postgresql.UUID(as_uuid=True), server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("organization_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("application_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("created_by_user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("currency", sa.String(length=3), nullable=False, server_default="GNF"),
        sa.Column("monthly_income_gnf", sa.Numeric(18, 2), nullable=False),
        sa.Column("other_monthly_debt_gnf", sa.Numeric(18, 2), nullable=False),
        sa.Column("requested_principal_gnf", sa.Numeric(18, 2), nullable=False),
        sa.Column("down_payment_gnf", sa.Numeric(18, 2), nullable=False),
        sa.Column("property_price_gnf", sa.Numeric(18, 2), nullable=True),
        sa.Column("annual_rate_percent", sa.Numeric(8, 4), nullable=False),
        sa.Column("term_months", sa.Integer(), nullable=False),
        sa.Column("monthly_payment_gnf", sa.Numeric(18, 2), nullable=False),
        sa.Column("debt_ratio", sa.Numeric(8, 4), nullable=False),
        sa.Column("effort_rate", sa.Numeric(8, 4), nullable=False),
        sa.Column("residual_income_gnf", sa.Numeric(18, 2), nullable=False),
        sa.Column("max_borrowable_gnf", sa.Numeric(18, 2), nullable=False),
        sa.Column("assumptions_json", sa.Text(), nullable=False, server_default="{}"),
        sa.Column("scenarios_json", sa.Text(), nullable=False, server_default="[]"),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["application_id"], ["housing_applications.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["created_by_user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_financial_analysis_snapshots_organization_id",
        "financial_analysis_snapshots",
        ["organization_id"],
    )
    op.create_index(
        "ix_financial_analysis_snapshots_application_id",
        "financial_analysis_snapshots",
        ["application_id"],
    )


def downgrade() -> None:
    op.drop_table("financial_analysis_snapshots")
    op.drop_table("instruction_events")
    op.drop_index("ix_housing_applications_assigned_instructor_id", table_name="housing_applications")
    op.drop_index("ix_housing_applications_instruction_stage", table_name="housing_applications")
    op.drop_constraint("fk_housing_apps_assigned_instructor", "housing_applications", type_="foreignkey")
    op.drop_column("housing_applications", "assigned_instructor_id")
    op.drop_column("housing_applications", "instruction_stage")
    op.drop_column("housing_applications", "household_composition_json")
    op.drop_column("housing_applications", "project_description")
    op.drop_column("housing_applications", "project_type")
    op.drop_column("housing_applications", "property_price_gnf")
    op.drop_column("housing_applications", "down_payment_gnf")
    op.drop_column("housing_applications", "other_monthly_debt_gnf")
    op.drop_column("housing_applications", "employer_tenure_months")
    op.drop_column("housing_applications", "employment_status")
