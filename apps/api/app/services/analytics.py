"""Agrégats BI direction — lecture seule, org-scoped."""

from __future__ import annotations

from datetime import UTC, datetime
from statistics import median

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.audit import AuditLog
from app.models.citizen import CitizenProfile, HousingApplication
from app.models.immobilier import HousingProgram, HousingUnit, UnitAttribution
from app.models.org import User
from app.schemas.analytics import (
    AttributionAnalytics,
    CollectionsStub,
    CountBucket,
    DirectionCockpit,
    InstructionAnalytics,
    OrgPulse,
    PortfolioAnalytics,
)

STATUS_LABELS: dict[str, str] = {
    "draft": "Brouillon",
    "submitted": "Soumise",
    "under_review": "En instruction",
    "eligible": "Éligible",
    "ineligible": "Non éligible",
    "not_evaluated": "Non évalué",
    "pending": "En attente",
    "confirmed_eligible": "Éligibilité confirmée",
    "confirmed_ineligible": "Non éligible confirmé",
    "proposed": "Proposée",
    "approved": "Approuvée",
    "rejected": "Refusée",
    "available": "Disponible",
    "reserved": "Réservé",
    "attributed": "Attribué",
    "occupied": "Occupé",
    "active": "Actif",
    "completed": "Achevé",
    "archived": "Archivé",
}

AGING_ORDER = ("0-7 j", "8-15 j", "16-30 j", "> 30 j")


def _label(key: str) -> str:
    return STATUS_LABELS.get(key, key.replace("_", " "))


def _count_by(rows: list[tuple[str | None, int]]) -> list[CountBucket]:
    return [
        CountBucket(key=key or "unknown", label=_label(key or "unknown"), count=count)
        for key, count in rows
        if count
    ]


def _age_days(now: datetime, then: datetime | None) -> float | None:
    if then is None:
        return None
    if then.tzinfo is None:
        then = then.replace(tzinfo=UTC)
    return max(0.0, (now - then).total_seconds() / 86400.0)


def _aging_bucket(days: float) -> str:
    if days <= 7:
        return "0-7 j"
    if days <= 15:
        return "8-15 j"
    if days <= 30:
        return "16-30 j"
    return "> 30 j"


def build_direction_cockpit(db: Session, user: User) -> DirectionCockpit:
    org_id = user.organization_id
    now = datetime.now(UTC)

    org = OrgPulse(
        users=db.query(func.count(User.id)).filter(User.organization_id == org_id).scalar()
        or 0,
        citizens=db.query(func.count(CitizenProfile.id))
        .filter(CitizenProfile.organization_id == org_id)
        .scalar()
        or 0,
        applications=db.query(func.count(HousingApplication.id))
        .filter(HousingApplication.organization_id == org_id)
        .scalar()
        or 0,
        submitted_applications=db.query(func.count(HousingApplication.id))
        .filter(
            HousingApplication.organization_id == org_id,
            HousingApplication.is_submitted.is_(True),
        )
        .scalar()
        or 0,
        audit_events=db.query(func.count(AuditLog.id))
        .filter(AuditLog.organization_id == org_id)
        .scalar()
        or 0,
    )

    programs_total = (
        db.query(func.count(HousingProgram.id))
        .filter(HousingProgram.organization_id == org_id)
        .scalar()
        or 0
    )
    programs_active = (
        db.query(func.count(HousingProgram.id))
        .filter(
            HousingProgram.organization_id == org_id,
            HousingProgram.status == "active",
        )
        .scalar()
        or 0
    )
    planned_units = (
        db.query(func.coalesce(func.sum(HousingProgram.planned_units), 0))
        .filter(HousingProgram.organization_id == org_id)
        .scalar()
        or 0
    )
    units_total = (
        db.query(func.count(HousingUnit.id))
        .filter(HousingUnit.organization_id == org_id)
        .scalar()
        or 0
    )
    unit_status_rows = (
        db.query(HousingUnit.status, func.count(HousingUnit.id))
        .filter(HousingUnit.organization_id == org_id)
        .group_by(HousingUnit.status)
        .all()
    )
    units_by_status = _count_by([(k, int(v)) for k, v in unit_status_rows])
    by_unit = {b.key: b.count for b in units_by_status}
    available = by_unit.get("available", 0)
    reserved = by_unit.get("reserved", 0)
    attributed = by_unit.get("attributed", 0) + by_unit.get("occupied", 0)
    denom = available + reserved + attributed
    occupancy_pct = round(100.0 * attributed / denom, 1) if denom else None

    portfolio = PortfolioAnalytics(
        programs_total=programs_total,
        programs_active=programs_active,
        planned_units=int(planned_units),
        units_total=units_total,
        units_by_status=units_by_status,
        available_units=available,
        reserved_units=reserved,
        attributed_units=attributed,
        occupancy_pct=occupancy_pct,
    )

    submitted_apps = (
        db.query(HousingApplication)
        .filter(
            HousingApplication.organization_id == org_id,
            HousingApplication.is_submitted.is_(True),
        )
        .all()
    )
    status_counts: dict[str, int] = {}
    elig_counts: dict[str, int] = {}
    aging_counts = {k: 0 for k in AGING_ORDER}
    ages: list[float] = []
    open_ages: list[float] = []
    for app in submitted_apps:
        status_counts[app.status] = status_counts.get(app.status, 0) + 1
        elig_counts[app.eligibility_status] = (
            elig_counts.get(app.eligibility_status, 0) + 1
        )
        age = _age_days(now, app.updated_at or app.created_at)
        if age is None:
            continue
        ages.append(age)
        # Dossiers encore ouverts pour le SLA (pas encore tranchés définitivement)
        closed = app.status in {"approved", "rejected", "archived", "completed"}
        if not closed:
            open_ages.append(age)
            aging_counts[_aging_bucket(age)] += 1

    instruction = InstructionAnalytics(
        submitted_total=len(submitted_apps),
        by_status=_count_by(list(status_counts.items())),
        by_eligibility=_count_by(list(elig_counts.items())),
        aging=[
            CountBucket(key=k, label=k, count=aging_counts[k]) for k in AGING_ORDER
        ],
        sla_over_15d=sum(1 for d in open_ages if d > 15),
        median_age_days=round(float(median(ages)), 1) if ages else None,
        oldest_open_days=int(max(open_ages)) if open_ages else None,
    )

    attributions = (
        db.query(UnitAttribution)
        .filter(UnitAttribution.organization_id == org_id)
        .all()
    )
    attr_counts: dict[str, int] = {}
    decision_days: list[float] = []
    for attr in attributions:
        attr_counts[attr.status] = attr_counts.get(attr.status, 0) + 1
        if attr.decided_at and attr.proposed_at:
            proposed = attr.proposed_at
            decided = attr.decided_at
            if proposed.tzinfo is None:
                proposed = proposed.replace(tzinfo=UTC)
            if decided.tzinfo is None:
                decided = decided.replace(tzinfo=UTC)
            decision_days.append(
                max(0.0, (decided - proposed).total_seconds() / 86400.0)
            )

    proposed = attr_counts.get("proposed", 0)
    attribution_analytics = AttributionAnalytics(
        total=len(attributions),
        proposed=proposed,
        approved=attr_counts.get("approved", 0),
        rejected=attr_counts.get("rejected", 0),
        pending_decision=proposed,
        by_status=_count_by(list(attr_counts.items())),
        avg_decision_days=round(sum(decision_days) / len(decision_days), 1)
        if decision_days
        else None,
    )

    return DirectionCockpit(
        generated_at=now,
        org=org,
        portfolio=portfolio,
        instruction=instruction,
        attributions=attribution_analytics,
        collections=CollectionsStub(),
    )
