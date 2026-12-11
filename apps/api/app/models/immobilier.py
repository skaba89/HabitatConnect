"""V31–V40 — Programmes immobiliers, foncier, logements, attributions."""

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


class HousingProgram(Base, UUIDPrimaryKeyMixin, TimestampMixin, OrgScopedMixin):
    """Programme immobilier (opération de logement)."""

    __tablename__ = "housing_programs"
    __table_args__ = (
        UniqueConstraint("organization_id", "code", name="uq_housing_programs_org_code"),
    )

    code: Mapped[str] = mapped_column(String(64), nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text)
    commune: Mapped[str] = mapped_column(String(128), nullable=False)
    region: Mapped[str] = mapped_column(String(128), nullable=False, default="Conakry")
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="draft")
    planned_units: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    promoter_name: Mapped[str | None] = mapped_column(String(255))
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="GNF")


class LandParcel(Base, UUIDPrimaryKeyMixin, TimestampMixin, OrgScopedMixin):
    """Parcelle / lot foncier (références cadastrales synthétiques)."""

    __tablename__ = "land_parcels"
    __table_args__ = (
        UniqueConstraint(
            "organization_id", "cadastral_ref", name="uq_land_parcels_org_cadastral"
        ),
    )

    housing_program_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("housing_programs.id", ondelete="CASCADE"),
        index=True,
    )
    cadastral_ref: Mapped[str] = mapped_column(String(64), nullable=False)
    commune: Mapped[str] = mapped_column(String(128), nullable=False)
    quartier: Mapped[str | None] = mapped_column(String(128))
    area_m2: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="identified")
    title_number: Mapped[str | None] = mapped_column(String(128))
    notes: Mapped[str | None] = mapped_column(Text)


class HousingUnit(Base, UUIDPrimaryKeyMixin, TimestampMixin, OrgScopedMixin):
    """Logement / unité dans un programme."""

    __tablename__ = "housing_units"
    __table_args__ = (
        UniqueConstraint("organization_id", "code", name="uq_housing_units_org_code"),
    )

    housing_program_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("housing_programs.id", ondelete="CASCADE"),
        index=True,
    )
    land_parcel_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("land_parcels.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    code: Mapped[str] = mapped_column(String(64), nullable=False)
    typology: Mapped[str] = mapped_column(String(32), nullable=False)
    surface_m2: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    price_gnf: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="draft")
    building_block: Mapped[str | None] = mapped_column(String(64))
    floor_number: Mapped[int | None] = mapped_column(Integer)
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="GNF")


class UnitAttribution(Base, UUIDPrimaryKeyMixin, TimestampMixin, OrgScopedMixin):
    """Proposition d'attribution — décision finale toujours humaine."""

    __tablename__ = "unit_attributions"
    __table_args__ = (
        UniqueConstraint(
            "organization_id", "reference", name="uq_unit_attributions_org_ref"
        ),
    )

    housing_unit_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("housing_units.id", ondelete="CASCADE"),
        index=True,
    )
    citizen_profile_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("citizen_profiles.id", ondelete="CASCADE"),
        index=True,
    )
    housing_application_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("housing_applications.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    reference: Mapped[str] = mapped_column(String(32), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="proposed")
    proposed_by_user_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    decided_by_user_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    proposed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    decided_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    decision_notes: Mapped[str | None] = mapped_column(Text)
    proposal_notes: Mapped[str | None] = mapped_column(Text)


class LandRegistryRecord(Base, UUIDPrimaryKeyMixin, TimestampMixin, OrgScopedMixin):
    """Enregistrement de registre foncier (titre, mutation, servitude…)."""

    __tablename__ = "land_registry_records"
    __table_args__ = (
        UniqueConstraint(
            "organization_id",
            "reference",
            name="uq_land_registry_org_ref",
        ),
    )

    land_parcel_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("land_parcels.id", ondelete="CASCADE"),
        index=True,
    )
    record_type: Mapped[str] = mapped_column(String(64), nullable=False)
    reference: Mapped[str] = mapped_column(String(64), nullable=False)
    holder_name: Mapped[str] = mapped_column(String(255), nullable=False)
    recorded_on: Mapped[date] = mapped_column(Date, nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="active")
    notes: Mapped[str | None] = mapped_column(Text)
