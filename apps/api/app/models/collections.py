"""Collections / recouvrement — paiements, allocations, dossiers d'impayés."""

from __future__ import annotations

import uuid
from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import (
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


class PaymentRecording(Base, UUIDPrimaryKeyMixin, TimestampMixin, OrgScopedMixin):
    """Enregistrement d'un paiement reçu (GNF Decimal)."""

    __tablename__ = "payment_recordings"
    __table_args__ = (
        UniqueConstraint(
            "organization_id",
            "external_reference",
            name="uq_payment_recordings_org_ext_ref",
        ),
    )

    loan_agreement_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("loan_agreements.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    amount_gnf: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="GNF")
    payment_date: Mapped[date] = mapped_column(Date, nullable=False)
    channel: Mapped[str] = mapped_column(String(32), nullable=False)
    # cash | mobile_money | bank_transfer | other
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="posted")
    # pending | posted | reversed
    external_reference: Mapped[str | None] = mapped_column(String(128))
    recorded_by_user_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    notes: Mapped[str | None] = mapped_column(Text)
    unallocated_gnf: Mapped[Decimal] = mapped_column(
        Numeric(18, 2), nullable=False, default=Decimal("0.00")
    )


class PaymentAllocation(Base, UUIDPrimaryKeyMixin, TimestampMixin, OrgScopedMixin):
    """Allocation d'un paiement vers principal / intérêts d'une échéance."""

    __tablename__ = "payment_allocations"

    payment_recording_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("payment_recordings.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    installment_schedule_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("installment_schedules.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    principal_allocated_gnf: Mapped[Decimal] = mapped_column(
        Numeric(18, 2), nullable=False, default=Decimal("0.00")
    )
    interest_allocated_gnf: Mapped[Decimal] = mapped_column(
        Numeric(18, 2), nullable=False, default=Decimal("0.00")
    )


class CollectionCase(Base, UUIDPrimaryKeyMixin, TimestampMixin, OrgScopedMixin):
    """Dossier de recouvrement lié à un prêt en retard."""

    __tablename__ = "collection_cases"
    __table_args__ = (
        UniqueConstraint(
            "organization_id", "reference", name="uq_collection_cases_org_ref"
        ),
    )

    loan_agreement_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("loan_agreements.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    citizen_profile_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("citizen_profiles.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    reference: Mapped[str] = mapped_column(String(32), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="open")
    # open | in_progress | promised | escalated | resolved | written_off
    dpd: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    arrears_principal_gnf: Mapped[Decimal] = mapped_column(
        Numeric(18, 2), nullable=False, default=Decimal("0.00")
    )
    arrears_interest_gnf: Mapped[Decimal] = mapped_column(
        Numeric(18, 2), nullable=False, default=Decimal("0.00")
    )
    arrears_total_gnf: Mapped[Decimal] = mapped_column(
        Numeric(18, 2), nullable=False, default=Decimal("0.00")
    )
    as_of_date: Mapped[date] = mapped_column(Date, nullable=False)
    assigned_to_user_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    opened_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    closed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    notes: Mapped[str | None] = mapped_column(Text)


class CollectionAction(Base, UUIDPrimaryKeyMixin, TimestampMixin, OrgScopedMixin):
    """Action humaine journalisée (rappel tracé — pas d'envoi spam automatique)."""

    __tablename__ = "collection_actions"

    collection_case_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("collection_cases.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    action_type: Mapped[str] = mapped_column(String(64), nullable=False)
    # reminder_logged | call_logged | visit_logged | promise_to_pay |
    # escalate | note | resolve | write_off_propose
    performed_by_user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    performed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    details: Mapped[str | None] = mapped_column(Text)
    next_follow_up_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    promise_amount_gnf: Mapped[Decimal | None] = mapped_column(Numeric(18, 2))
    promise_due_date: Mapped[date | None] = mapped_column(Date)
