"""V71–V74 — dossier unifié, analyse financière, instruction collaborative."""

from __future__ import annotations

from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import require_spaces
from app.db.session import get_db
from app.models.citizen import (
    CitizenProfile,
    FinancialAnalysisSnapshot,
    HousingApplication,
    InstructionEvent,
)
from app.models.org import User
from app.schemas.instruction import (
    INSTRUCTION_TRANSITIONS,
    DossierResponse,
    DossierUpdate,
    FinancialAnalysisRequest,
    FinancialAnalysisResponse,
    InstructionEventResponse,
    InstructionTransitionRequest,
)
from app.services.audit import write_audit
from app.services.financing_analysis import analyze_financing

router = APIRouter(prefix="/instruction", tags=["instruction"])


def _get_app(db: Session, org_id: UUID, application_id: UUID) -> HousingApplication:
    app = (
        db.query(HousingApplication)
        .filter(
            HousingApplication.id == application_id,
            HousingApplication.organization_id == org_id,
        )
        .first()
    )
    if not app:
        raise HTTPException(status_code=404, detail="Dossier introuvable")
    return app


@router.get("/dossiers/{application_id}", response_model=DossierResponse)
def get_dossier(
    application_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("instructor", "finance", "director", "admin", "citizen")),
) -> HousingApplication:
    return _get_app(db, user.organization_id, application_id)


@router.patch("/dossiers/{application_id}", response_model=DossierResponse)
def update_dossier(
    application_id: UUID,
    payload: DossierUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("instructor", "citizen", "admin")),
) -> HousingApplication:
    app = _get_app(db, user.organization_id, application_id)
    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        setattr(app, key, value)
    write_audit(
        db,
        action="dossier.update",
        entity_type="housing_application",
        entity_id=app.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"fields": list(data.keys())},
    )
    db.commit()
    db.refresh(app)
    return app


@router.post(
    "/dossiers/{application_id}/transition",
    response_model=DossierResponse,
)
def transition_stage(
    application_id: UUID,
    payload: InstructionTransitionRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("instructor", "admin", "director")),
) -> HousingApplication:
    app = _get_app(db, user.organization_id, application_id)
    current = app.instruction_stage or "draft"
    allowed = INSTRUCTION_TRANSITIONS.get(current, set())
    if payload.to_stage not in allowed:
        raise HTTPException(
            status_code=400,
            detail=f"Transition interdite: {current} → {payload.to_stage}",
        )
    event = InstructionEvent(
        organization_id=user.organization_id,
        application_id=app.id,
        actor_user_id=user.id,
        from_stage=current,
        to_stage=payload.to_stage,
        event_type="stage_transition",
        comment=payload.comment,
    )
    app.instruction_stage = payload.to_stage
    if payload.to_stage == "submitted":
        app.is_submitted = True
        app.status = "submitted"
    if payload.assign_to_self:
        app.assigned_instructor_id = user.id
    db.add(event)
    write_audit(
        db,
        action="instruction.transition",
        entity_type="housing_application",
        entity_id=app.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"from": current, "to": payload.to_stage},
    )
    db.commit()
    db.refresh(app)
    return app


@router.get(
    "/dossiers/{application_id}/events",
    response_model=list[InstructionEventResponse],
)
def list_events(
    application_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("instructor", "finance", "director", "admin")),
) -> list[InstructionEvent]:
    _get_app(db, user.organization_id, application_id)
    return (
        db.query(InstructionEvent)
        .filter(
            InstructionEvent.application_id == application_id,
            InstructionEvent.organization_id == user.organization_id,
        )
        .order_by(InstructionEvent.created_at.asc())
        .all()
    )


@router.post(
    "/dossiers/{application_id}/analysis",
    response_model=FinancialAnalysisResponse,
    status_code=201,
)
def create_analysis(
    application_id: UUID,
    payload: FinancialAnalysisRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("instructor", "finance", "admin")),
) -> FinancialAnalysisSnapshot:
    app = _get_app(db, user.organization_id, application_id)
    profile = (
        db.query(CitizenProfile)
        .filter(
            CitizenProfile.id == app.citizen_profile_id,
            CitizenProfile.organization_id == user.organization_id,
        )
        .first()
    )
    if not profile or profile.monthly_income_gnf is None:
        raise HTTPException(status_code=400, detail="Revenu mensuel citoyen requis")
    if app.requested_amount_gnf is None:
        raise HTTPException(status_code=400, detail="Montant sollicité requis")

    result = analyze_financing(
        monthly_income_gnf=profile.monthly_income_gnf,
        other_monthly_debt_gnf=app.other_monthly_debt_gnf or Decimal("0"),
        requested_principal_gnf=app.requested_amount_gnf,
        down_payment_gnf=app.down_payment_gnf or Decimal("0"),
        property_price_gnf=app.property_price_gnf,
        annual_rate_percent=payload.annual_rate_percent,
        term_months=payload.term_months,
        max_debt_ratio=payload.max_debt_ratio,
        max_effort_rate=payload.max_effort_rate,
        min_residual_gnf=payload.min_residual_gnf,
    )
    # Attach estimated payment for eligibility rules that need it
    app._estimated_monthly_payment_gnf = result["monthly_payment_gnf"]  # type: ignore[attr-defined]

    snap = FinancialAnalysisSnapshot(
        organization_id=user.organization_id,
        application_id=app.id,
        created_by_user_id=user.id,
        currency="GNF",
        monthly_income_gnf=result["monthly_income_gnf"],
        other_monthly_debt_gnf=result["other_monthly_debt_gnf"],
        requested_principal_gnf=result["requested_principal_gnf"],
        down_payment_gnf=result["down_payment_gnf"],
        property_price_gnf=result["property_price_gnf"],
        annual_rate_percent=result["annual_rate_percent"],
        term_months=result["term_months"],
        monthly_payment_gnf=result["monthly_payment_gnf"],
        debt_ratio=result["debt_ratio"],
        effort_rate=result["effort_rate"],
        residual_income_gnf=result["residual_income_gnf"],
        max_borrowable_gnf=result["max_borrowable_gnf"],
        assumptions_json=result["assumptions_json"],
        scenarios_json=result["scenarios_json"],
    )
    db.add(snap)
    if app.instruction_stage in {"instruction", "document_check", "prequalification"}:
        prev = app.instruction_stage
        app.instruction_stage = "financial_analysis"
        db.add(
            InstructionEvent(
                organization_id=user.organization_id,
                application_id=app.id,
                actor_user_id=user.id,
                from_stage=prev,
                to_stage="financial_analysis",
                event_type="analysis_created",
                comment="Analyse financière Decimal enregistrée",
            )
        )
    write_audit(
        db,
        action="instruction.analysis",
        entity_type="financial_analysis_snapshot",
        entity_id=snap.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"application_id": str(app.id)},
    )
    db.commit()
    db.refresh(snap)
    return snap


@router.get(
    "/dossiers/{application_id}/analysis",
    response_model=list[FinancialAnalysisResponse],
)
def list_analyses(
    application_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("instructor", "finance", "director", "admin")),
) -> list[FinancialAnalysisSnapshot]:
    _get_app(db, user.organization_id, application_id)
    return (
        db.query(FinancialAnalysisSnapshot)
        .filter(
            FinancialAnalysisSnapshot.application_id == application_id,
            FinancialAnalysisSnapshot.organization_id == user.organization_id,
        )
        .order_by(FinancialAnalysisSnapshot.created_at.desc())
        .all()
    )
