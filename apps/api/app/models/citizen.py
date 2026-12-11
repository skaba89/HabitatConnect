import uuid
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    ForeignKey,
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
    eligibility_status: Mapped[str] = mapped_column(
        String(32), default="not_evaluated", nullable=False
    )
    eligibility_notes: Mapped[str | None] = mapped_column(Text)
    instructor_notes: Mapped[str | None] = mapped_column(Text)
    is_submitted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    citizen: Mapped[CitizenProfile] = relationship(back_populates="applications")
