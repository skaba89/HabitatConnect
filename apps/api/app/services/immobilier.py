"""Règles métier immobilier / attribution (humain dans la boucle)."""

from __future__ import annotations

import secrets
from datetime import UTC, datetime
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.citizen import CitizenProfile, HousingApplication
from app.models.immobilier import HousingUnit, UnitAttribution
from app.models.org import User
from app.services.audit import write_audit
from app.services.finance_math import money


def attribution_ref() -> str:
    return f"ATT-{datetime.now(UTC).strftime('%Y%m%d')}-{secrets.token_hex(3).upper()}"


def propose_attribution(
    db: Session,
    *,
    user: User,
    housing_unit_id: UUID,
    citizen_profile_id: UUID,
    housing_application_id: UUID | None = None,
    proposal_notes: str | None = None,
) -> UnitAttribution:
    unit = (
        db.query(HousingUnit)
        .filter(
            HousingUnit.id == housing_unit_id,
            HousingUnit.organization_id == user.organization_id,
        )
        .with_for_update()
        .first()
    )
    if not unit:
        raise HTTPException(status_code=404, detail="Logement introuvable")
    if unit.status not in {"available", "draft"}:
        raise HTTPException(
            status_code=409,
            detail=f"Logement non proposable (statut={unit.status})",
        )

    citizen = (
        db.query(CitizenProfile)
        .filter(
            CitizenProfile.id == citizen_profile_id,
            CitizenProfile.organization_id == user.organization_id,
        )
        .first()
    )
    if not citizen:
        raise HTTPException(status_code=404, detail="Profil citoyen introuvable")

    if housing_application_id is not None:
        app = (
            db.query(HousingApplication)
            .filter(
                HousingApplication.id == housing_application_id,
                HousingApplication.organization_id == user.organization_id,
            )
            .first()
        )
        if not app:
            raise HTTPException(status_code=404, detail="Demande de logement introuvable")
        if app.citizen_profile_id != citizen.id:
            raise HTTPException(
                status_code=400,
                detail="La demande n'appartient pas au citoyen indiqué",
            )

    open_proposal = (
        db.query(UnitAttribution)
        .filter(
            UnitAttribution.housing_unit_id == unit.id,
            UnitAttribution.organization_id == user.organization_id,
            UnitAttribution.status == "proposed",
        )
        .first()
    )
    if open_proposal:
        raise HTTPException(
            status_code=409,
            detail="Une proposition d'attribution est déjà ouverte pour ce logement",
        )

    # Prix stocké et renvoyé toujours via Decimal quantize (pas de float).
    _ = money(unit.price_gnf)

    attribution = UnitAttribution(
        organization_id=user.organization_id,
        housing_unit_id=unit.id,
        citizen_profile_id=citizen.id,
        housing_application_id=housing_application_id,
        reference=attribution_ref(),
        status="proposed",
        proposed_by_user_id=user.id,
        proposal_notes=proposal_notes,
    )
    unit.status = "reserved"
    db.add(attribution)
    write_audit(
        db,
        action="immobilier.attribution.propose",
        entity_type="unit_attribution",
        entity_id=attribution.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={
            "unit_id": str(unit.id),
            "citizen_profile_id": str(citizen.id),
            "price_gnf": str(money(unit.price_gnf)),
        },
    )
    return attribution


def decide_attribution(
    db: Session,
    *,
    user: User,
    attribution_id: UUID,
    decision: str,
    decision_notes: str | None = None,
) -> UnitAttribution:
    """Approve or reject — never auto-final; caller must be a human role."""

    if decision not in {"approved", "rejected"}:
        raise HTTPException(status_code=400, detail="Décision invalide")

    attribution = (
        db.query(UnitAttribution)
        .filter(
            UnitAttribution.id == attribution_id,
            UnitAttribution.organization_id == user.organization_id,
        )
        .with_for_update()
        .first()
    )
    if not attribution:
        raise HTTPException(status_code=404, detail="Attribution introuvable")
    if attribution.status != "proposed":
        raise HTTPException(
            status_code=409,
            detail=f"Attribution déjà tranchée (statut={attribution.status})",
        )

    # Empêche l'auto-approbation par le même agent (double contrôle léger).
    if (
        attribution.proposed_by_user_id is not None
        and attribution.proposed_by_user_id == user.id
        and not user.is_superadmin
    ):
        raise HTTPException(
            status_code=403,
            detail="Le décideur doit être distinct du proposant (humain dans la boucle)",
        )

    unit = (
        db.query(HousingUnit)
        .filter(
            HousingUnit.id == attribution.housing_unit_id,
            HousingUnit.organization_id == user.organization_id,
        )
        .with_for_update()
        .first()
    )
    if not unit:
        raise HTTPException(status_code=404, detail="Logement introuvable")

    attribution.status = decision
    attribution.decided_by_user_id = user.id
    attribution.decided_at = datetime.now(UTC)
    attribution.decision_notes = decision_notes

    if decision == "approved":
        unit.status = "attributed"
    else:
        unit.status = "available"

    write_audit(
        db,
        action=f"immobilier.attribution.{decision}",
        entity_type="unit_attribution",
        entity_id=attribution.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={
            "decision": decision,
            "unit_id": str(unit.id),
            "unit_status": unit.status,
        },
    )
    return attribution
