"""V75–V80 — commission de financement, offres, décaissements, échanges partenaires."""

from __future__ import annotations

import uuid
from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.session import Base
from app.models.base import OrgScopedMixin, TimestampMixin, UUIDPrimaryKeyMixin, utcnow


class FinancingCommission(Base, UUIDPrimaryKeyMixin, TimestampMixin, OrgScopedMixin):
    """Séance de commission de financement (décision humaine obligatoire)."""

    __tablename__ = "financing_commissions"
    __table_args__ = (
        UniqueConstraint("organization_id", "reference", name="uq_financing_commissions_org_ref"),
    )

    reference: Mapped[str] = mapped_column(String(32), nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    scheduled_on: Mapped[date] = mapped_column(Date, nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="draft")
    # draft | convened | in_session | closed | cancelled
    location: Mapped[str | None] = mapped_column(String(255))
    agenda_notes: Mapped[str | None] = mapped_column(Text)
    minutes_text: Mapped[str | None] = mapped_column(Text)
    minutes_validated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    minutes_validated_by: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    chair_user_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )


class CommissionParticipant(Base, UUIDPrimaryKeyMixin, TimestampMixin, OrgScopedMixin):
    __tablename__ = "commission_participants"
    __table_args__ = (
        UniqueConstraint(
            "commission_id", "user_id", name="uq_commission_participants_commission_user"
        ),
    )

    commission_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("financing_commissions.id", ondelete="CASCADE"),
        index=True,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    role_label: Mapped[str] = mapped_column(String(64), nullable=False, default="membre")
    is_present: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    has_voting_right: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)


class CommissionAgendaItem(Base, UUIDPrimaryKeyMixin, TimestampMixin, OrgScopedMixin):
    __tablename__ = "commission_agenda_items"
    __table_args__ = (
        UniqueConstraint(
            "commission_id",
            "sort_order",
            name="uq_commission_agenda_sort",
        ),
    )

    commission_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("financing_commissions.id", ondelete="CASCADE"),
        index=True,
    )
    loan_application_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("loan_applications.id", ondelete="CASCADE"),
        index=True,
    )
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    summary: Mapped[str | None] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="pending")
    # pending | examined | decided | adjourned


class CommissionDecision(Base, UUIDPrimaryKeyMixin, TimestampMixin, OrgScopedMixin):
    __tablename__ = "commission_decisions"

    commission_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("financing_commissions.id", ondelete="CASCADE"),
        index=True,
    )
    agenda_item_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("commission_agenda_items.id", ondelete="CASCADE"),
        index=True,
    )
    loan_application_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("loan_applications.id", ondelete="CASCADE"),
        index=True,
    )
    decision: Mapped[str] = mapped_column(String(32), nullable=False)
    # approve | reject | reserve | adjourn
    reserves: Mapped[str | None] = mapped_column(Text)
    rationale: Mapped[str | None] = mapped_column(Text)
    decided_by: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False
    )
    decided_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class FinancingOffer(Base, UUIDPrimaryKeyMixin, TimestampMixin, OrgScopedMixin):
    """Offre de financement versionnée — paramètres configurables, non réglementaires."""

    __tablename__ = "financing_offers"
    __table_args__ = (
        UniqueConstraint(
            "loan_application_id", "version", name="uq_financing_offers_loan_version"
        ),
        UniqueConstraint("organization_id", "reference", name="uq_financing_offers_org_ref"),
    )

    loan_application_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("loan_applications.id", ondelete="CASCADE"),
        index=True,
    )
    reference: Mapped[str] = mapped_column(String(32), nullable=False)
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="draft")
    # draft | proposed | accepted | rejected | expired | superseded
    principal_gnf: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    annual_rate_percent: Mapped[Decimal] = mapped_column(Numeric(8, 4), nullable=False)
    term_months: Mapped[int] = mapped_column(Integer, nullable=False)
    monthly_payment_gnf: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    total_cost_gnf: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    down_payment_gnf: Mapped[Decimal] = mapped_column(
        Numeric(18, 2), nullable=False, default=Decimal("0.00")
    )
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="GNF")
    conditions_text: Mapped[str | None] = mapped_column(Text)
    guarantees_required: Mapped[str | None] = mapped_column(Text)
    valid_until: Mapped[date | None] = mapped_column(Date)
    proposed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    responded_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    response_notes: Mapped[str | None] = mapped_column(Text)
    created_by: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )


class Disbursement(Base, UUIDPrimaryKeyMixin, TimestampMixin, OrgScopedMixin):
    """Décaissement / tranche — séparation des responsabilités (double contrôle)."""

    __tablename__ = "disbursements"
    __table_args__ = (
        UniqueConstraint("organization_id", "reference", name="uq_disbursements_org_ref"),
        UniqueConstraint(
            "loan_agreement_id",
            "tranche_number",
            name="uq_disbursements_agreement_tranche",
        ),
    )

    loan_agreement_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("loan_agreements.id", ondelete="CASCADE"),
        index=True,
    )
    loan_application_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("loan_applications.id", ondelete="CASCADE"),
        index=True,
    )
    reference: Mapped[str] = mapped_column(String(32), nullable=False)
    tranche_number: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    amount_gnf: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="GNF")
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="draft")
    # draft | pending_approval | authorized | executed | cancelled
    prerequisites_met: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    prerequisites_notes: Mapped[str | None] = mapped_column(Text)
    requested_by: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False
    )
    authorized_by: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    authorized_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    executed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    cancellation_reason: Mapped[str | None] = mapped_column(Text)
    supporting_document_ref: Mapped[str | None] = mapped_column(String(128))


class PartnerExchange(Base, UUIDPrimaryKeyMixin, TimestampMixin, OrgScopedMixin):
    """Échange documentaire / statut avec banque partenaire (adaptateur simulé OK)."""

    __tablename__ = "partner_exchanges"

    bank_partner_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("bank_partners.id", ondelete="CASCADE"), index=True
    )
    loan_application_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("loan_applications.id", ondelete="CASCADE"),
        index=True,
    )
    direction: Mapped[str] = mapped_column(String(16), nullable=False)
    # outbound | inbound
    channel: Mapped[str] = mapped_column(String(32), nullable=False, default="simulated")
    subject: Mapped[str] = mapped_column(String(255), nullable=False)
    body: Mapped[str | None] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="queued")
    # queued | sent | acknowledged | failed
    adapter_ref: Mapped[str | None] = mapped_column(String(64))
    created_by: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
