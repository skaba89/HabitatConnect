import uuid
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base
from app.models.base import OrgScopedMixin, TimestampMixin, UUIDPrimaryKeyMixin


class CitizenProfile(Base, UUIDPrimaryKeyMixin, TimestampMixin, OrgScopedMixin):
    __tablename__ = "citizen_profiles"
    __table_args__ = (
        UniqueConstraint("organization_id", "user_id", name="uq_citizen_org_user"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    national_id: Mapped[str | None] = mapped_column(String(64))
    nationality: Mapped[str] = mapped_column(String(2), default="GN", nullable=False)
    date_of_birth: Mapped[str | None] = mapped_column(String(10))
    employment_sector: Mapped[str | None] = mapped_column(String(64))
    employer_name: Mapped[str | None] = mapped_column(String(255))
    matricule: Mapped[str | None] = mapped_column(String(64))
    monthly_income_gnf: Mapped[Decimal | None] = mapped_column(Numeric(18, 2))
    household_size: Mapped[int] = mapped_column(default=1, nullable=False)
    kyc_status: Mapped[str] = mapped_column(String(32), default="pending", nullable=False)
    preferred_regions: Mapped[str | None] = mapped_column(Text)

    applications: Mapped[list["HousingApplication"]] = relationship(
        back_populates="citizen"
    )


class Household(Base, UUIDPrimaryKeyMixin, TimestampMixin, OrgScopedMixin):
    __tablename__ = "households"

    citizen_profile_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("citizen_profiles.id", ondelete="CASCADE"), index=True
    )
    label: Mapped[str] = mapped_column(String(128), nullable=False)
    members_count: Mapped[int] = mapped_column(default=1, nullable=False)
    notes: Mapped[str | None] = mapped_column(Text)


class HousingApplication(Base, UUIDPrimaryKeyMixin, TimestampMixin, OrgScopedMixin):
    __tablename__ = "housing_applications"
    __table_args__ = (
        UniqueConstraint(
            "organization_id", "reference", name="uq_housing_app_org_ref"
        ),
    )

    citizen_profile_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("citizen_profiles.id", ondelete="CASCADE"),
        index=True,
    )
    reference: Mapped[str] = mapped_column(String(32), nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="draft", nullable=False)
    desired_typology: Mapped[str | None] = mapped_column(String(32))
    desired_region: Mapped[str | None] = mapped_column(String(64))
    desired_commune: Mapped[str | None] = mapped_column(String(128))
    requested_amount_gnf: Mapped[Decimal | None] = mapped_column(Numeric(18, 2))
    employment_status: Mapped[str | None] = mapped_column(String(64))
    employer_tenure_months: Mapped[int | None] = mapped_column(Integer)
    other_monthly_debt_gnf: Mapped[Decimal | None] = mapped_column(Numeric(18, 2))
    down_payment_gnf: Mapped[Decimal | None] = mapped_column(Numeric(18, 2))
    property_price_gnf: Mapped[Decimal | None] = mapped_column(Numeric(18, 2))
    project_type: Mapped[str | None] = mapped_column(String(64))
    project_description: Mapped[str | None] = mapped_column(Text)
    household_composition_json: Mapped[str | None] = mapped_column(Text)
    instruction_stage: Mapped[str] = mapped_column(
        String(32), default="draft", nullable=False
    )
    assigned_instructor_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    eligibility_status: Mapped[str] = mapped_column(
        String(32), default="not_evaluated", nullable=False
    )
    eligibility_notes: Mapped[str | None] = mapped_column(Text)
    instructor_notes: Mapped[str | None] = mapped_column(Text)
    is_submitted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    citizen: Mapped[CitizenProfile] = relationship(back_populates="applications")


class InstructionEvent(Base, UUIDPrimaryKeyMixin, TimestampMixin, OrgScopedMixin):
    """Audit trail for collaborative instruction workflow (V74)."""

    __tablename__ = "instruction_events"

    application_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("housing_applications.id", ondelete="CASCADE"),
        index=True,
    )
    actor_user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    from_stage: Mapped[str | None] = mapped_column(String(32))
    to_stage: Mapped[str] = mapped_column(String(32), nullable=False)
    event_type: Mapped[str] = mapped_column(String(64), nullable=False)
    comment: Mapped[str | None] = mapped_column(Text)


class FinancialAnalysisSnapshot(Base, UUIDPrimaryKeyMixin, TimestampMixin, OrgScopedMixin):
    """Persisted Decimal financial analysis for a housing application (V73)."""

    __tablename__ = "financial_analysis_snapshots"

    application_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("housing_applications.id", ondelete="CASCADE"),
        index=True,
    )
    created_by_user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="GNF")
    monthly_income_gnf: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    other_monthly_debt_gnf: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    requested_principal_gnf: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    down_payment_gnf: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    property_price_gnf: Mapped[Decimal | None] = mapped_column(Numeric(18, 2))
    annual_rate_percent: Mapped[Decimal] = mapped_column(Numeric(8, 4), nullable=False)
    term_months: Mapped[int] = mapped_column(Integer, nullable=False)
    monthly_payment_gnf: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    debt_ratio: Mapped[Decimal] = mapped_column(Numeric(8, 4), nullable=False)
    effort_rate: Mapped[Decimal] = mapped_column(Numeric(8, 4), nullable=False)
    residual_income_gnf: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    max_borrowable_gnf: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    assumptions_json: Mapped[str] = mapped_column(Text, nullable=False, default="{}")
    scenarios_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
