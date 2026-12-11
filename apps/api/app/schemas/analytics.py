"""Schémas BI / cockpit direction — agrégats lecture seule."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field


class CountBucket(BaseModel):
    key: str
    label: str
    count: int = Field(ge=0)


class PortfolioAnalytics(BaseModel):
    programs_total: int = 0
    programs_active: int = 0
    planned_units: int = 0
    units_total: int = 0
    units_by_status: list[CountBucket] = Field(default_factory=list)
    available_units: int = 0
    reserved_units: int = 0
    attributed_units: int = 0
    occupancy_pct: float | None = None


class InstructionAnalytics(BaseModel):
    submitted_total: int = 0
    by_status: list[CountBucket] = Field(default_factory=list)
    by_eligibility: list[CountBucket] = Field(default_factory=list)
    aging: list[CountBucket] = Field(default_factory=list)
    sla_over_15d: int = 0
    median_age_days: float | None = None
    oldest_open_days: int | None = None


class AttributionAnalytics(BaseModel):
    total: int = 0
    proposed: int = 0
    approved: int = 0
    rejected: int = 0
    pending_decision: int = 0
    by_status: list[CountBucket] = Field(default_factory=list)
    avg_decision_days: float | None = None


class OrgPulse(BaseModel):
    users: int = 0
    citizens: int = 0
    applications: int = 0
    submitted_applications: int = 0
    audit_events: int = 0


class CollectionsStub(BaseModel):
    """Placeholder — le module recouvrement est livré par un autre chantier."""

    available: bool = False
    overdue_count: int | None = None
    overdue_amount_gnf: Decimal | None = None
    message: str = (
        "Module recouvrement non branché — risque impayés indisponible pour l'instant."
    )


class DirectionCockpit(BaseModel):
    generated_at: datetime
    org: OrgPulse
    portfolio: PortfolioAnalytics
    instruction: InstructionAnalytics
    attributions: AttributionAnalytics
    collections: CollectionsStub
