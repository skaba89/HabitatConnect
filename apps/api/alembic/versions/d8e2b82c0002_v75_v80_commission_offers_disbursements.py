"""v75_v80_commission_offers_disbursements

Revision ID: d8e2b82c0002
Revises: c7f1a71b0001
Create Date: 2026-12-11

Règles juridiques / taux AGUIFIL non inventés — champs configurables.
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "d8e2b82c0002"
down_revision: Union[str, Sequence[str], None] = "c7f1a71b0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("guarantee_commitments", sa.Column("expires_on", sa.Date(), nullable=True))
    op.add_column(
        "guarantee_commitments",
        sa.Column("released_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column("guarantee_commitments", sa.Column("release_reason", sa.Text(), nullable=True))
    op.add_column(
        "guarantee_commitments",
        sa.Column("released_by", postgresql.UUID(as_uuid=True), nullable=True),
    )
    op.create_foreign_key(
        "fk_guarantee_commitments_released_by",
        "guarantee_commitments",
        "users",
        ["released_by"],
        ["id"],
        ondelete="SET NULL",
    )

    op.create_table(
        "financing_commissions",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("organization_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False),
        sa.Column("reference", sa.String(32), nullable=False),
        sa.Column("title", sa.String(255), nullable=False),
        sa.Column("scheduled_on", sa.Date(), nullable=False),
        sa.Column("status", sa.String(32), nullable=False, server_default="draft"),
        sa.Column("location", sa.String(255), nullable=True),
        sa.Column("agenda_notes", sa.Text(), nullable=True),
        sa.Column("minutes_text", sa.Text(), nullable=True),
        sa.Column("minutes_validated_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("minutes_validated_by", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("chair_user_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("organization_id", "reference", name="uq_financing_commissions_org_ref"),
    )
    op.create_index("ix_financing_commissions_org", "financing_commissions", ["organization_id"])

    op.create_table(
        "commission_participants",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("organization_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False),
        sa.Column("commission_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("financing_commissions.id", ondelete="CASCADE"), nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("role_label", sa.String(64), nullable=False, server_default="membre"),
        sa.Column("is_present", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("has_voting_right", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("commission_id", "user_id", name="uq_commission_participants_commission_user"),
    )
    op.create_index("ix_commission_participants_commission", "commission_participants", ["commission_id"])

    op.create_table(
        "commission_agenda_items",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("organization_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False),
        sa.Column("commission_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("financing_commissions.id", ondelete="CASCADE"), nullable=False),
        sa.Column("loan_application_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("loan_applications.id", ondelete="CASCADE"), nullable=False),
        sa.Column("sort_order", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("summary", sa.Text(), nullable=True),
        sa.Column("status", sa.String(32), nullable=False, server_default="pending"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("commission_id", "sort_order", name="uq_commission_agenda_sort"),
    )
    op.create_index("ix_commission_agenda_commission", "commission_agenda_items", ["commission_id"])

    op.create_table(
        "commission_decisions",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("organization_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False),
        sa.Column("commission_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("financing_commissions.id", ondelete="CASCADE"), nullable=False),
        sa.Column("agenda_item_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("commission_agenda_items.id", ondelete="CASCADE"), nullable=False),
        sa.Column("loan_application_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("loan_applications.id", ondelete="CASCADE"), nullable=False),
        sa.Column("decision", sa.String(32), nullable=False),
        sa.Column("reserves", sa.Text(), nullable=True),
        sa.Column("rationale", sa.Text(), nullable=True),
        sa.Column("decided_by", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("decided_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_commission_decisions_commission", "commission_decisions", ["commission_id"])

    op.create_table(
        "financing_offers",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("organization_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False),
        sa.Column("loan_application_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("loan_applications.id", ondelete="CASCADE"), nullable=False),
        sa.Column("reference", sa.String(32), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("status", sa.String(32), nullable=False, server_default="draft"),
        sa.Column("principal_gnf", sa.Numeric(18, 2), nullable=False),
        sa.Column("annual_rate_percent", sa.Numeric(8, 4), nullable=False),
        sa.Column("term_months", sa.Integer(), nullable=False),
        sa.Column("monthly_payment_gnf", sa.Numeric(18, 2), nullable=False),
        sa.Column("total_cost_gnf", sa.Numeric(18, 2), nullable=False),
        sa.Column("down_payment_gnf", sa.Numeric(18, 2), nullable=False, server_default="0"),
        sa.Column("currency", sa.String(3), nullable=False, server_default="GNF"),
        sa.Column("conditions_text", sa.Text(), nullable=True),
        sa.Column("guarantees_required", sa.Text(), nullable=True),
        sa.Column("valid_until", sa.Date(), nullable=True),
        sa.Column("proposed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("responded_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("response_notes", sa.Text(), nullable=True),
        sa.Column("created_by", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("loan_application_id", "version", name="uq_financing_offers_loan_version"),
        sa.UniqueConstraint("organization_id", "reference", name="uq_financing_offers_org_ref"),
    )
    op.create_index("ix_financing_offers_loan", "financing_offers", ["loan_application_id"])

    op.create_table(
        "disbursements",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("organization_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False),
        sa.Column("loan_agreement_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("loan_agreements.id", ondelete="CASCADE"), nullable=False),
        sa.Column("loan_application_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("loan_applications.id", ondelete="CASCADE"), nullable=False),
        sa.Column("reference", sa.String(32), nullable=False),
        sa.Column("tranche_number", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("amount_gnf", sa.Numeric(18, 2), nullable=False),
        sa.Column("currency", sa.String(3), nullable=False, server_default="GNF"),
        sa.Column("status", sa.String(32), nullable=False, server_default="draft"),
        sa.Column("prerequisites_met", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("prerequisites_notes", sa.Text(), nullable=True),
        sa.Column("requested_by", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("authorized_by", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("authorized_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("executed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("cancellation_reason", sa.Text(), nullable=True),
        sa.Column("supporting_document_ref", sa.String(128), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("organization_id", "reference", name="uq_disbursements_org_ref"),
        sa.UniqueConstraint("loan_agreement_id", "tranche_number", name="uq_disbursements_agreement_tranche"),
    )
    op.create_index("ix_disbursements_agreement", "disbursements", ["loan_agreement_id"])

    op.create_table(
        "partner_exchanges",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("organization_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False),
        sa.Column("bank_partner_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("bank_partners.id", ondelete="CASCADE"), nullable=False),
        sa.Column("loan_application_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("loan_applications.id", ondelete="CASCADE"), nullable=False),
        sa.Column("direction", sa.String(16), nullable=False),
        sa.Column("channel", sa.String(32), nullable=False, server_default="simulated"),
        sa.Column("subject", sa.String(255), nullable=False),
        sa.Column("body", sa.Text(), nullable=True),
        sa.Column("status", sa.String(32), nullable=False, server_default="queued"),
        sa.Column("adapter_ref", sa.String(64), nullable=True),
        sa.Column("created_by", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_partner_exchanges_bank", "partner_exchanges", ["bank_partner_id"])


def downgrade() -> None:
    op.drop_table("partner_exchanges")
    op.drop_table("disbursements")
    op.drop_table("financing_offers")
    op.drop_table("commission_decisions")
    op.drop_table("commission_agenda_items")
    op.drop_table("commission_participants")
    op.drop_table("financing_commissions")
    op.drop_constraint("fk_guarantee_commitments_released_by", "guarantee_commitments", type_="foreignkey")
    op.drop_column("guarantee_commitments", "released_by")
    op.drop_column("guarantee_commitments", "release_reason")
    op.drop_column("guarantee_commitments", "released_at")
    op.drop_column("guarantee_commitments", "expires_on")
