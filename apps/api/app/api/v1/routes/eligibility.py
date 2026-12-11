import json
from datetime import UTC, datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import require_spaces
from app.db.session import get_db
from app.models.citizen import CitizenProfile, HousingApplication
from app.models.eligibility import EligibilityEvaluation, EligibilityRuleSet
from app.models.org import User
from app.schemas.eligibility import (
    EvaluateRequest,
    EvaluationResponse,
    HumanDecisionRequest,
    RuleSetCreate,
    RuleSetResponse,
)
from app.services.audit import write_audit
from app.services.eligibility_engine import evaluate_rules, parse_rules_json
from app.services.notifications import enqueue_notification

router = APIRouter(prefix="/eligibility", tags=["eligibility"])


def _to_ruleset_response(row: EligibilityRuleSet) -> RuleSetResponse:
    return RuleSetResponse(
        id=row.id,
        code=row.code,
        name=row.name,
        version=row.version,
        is_active=row.is_active,
        description=row.description,
        rules=parse_rules_json(row.rules_json),
        published_at=row.published_at,
        created_at=row.created_at,
    )


def _to_eval_response(row: EligibilityEvaluation) -> EvaluationResponse:
    return EvaluationResponse(
        id=row.id,
        application_id=row.application_id,
        rule_set_id=row.rule_set_id,
        result=row.result,
        details=json.loads(row.details_json or "[]"),
        human_decision=row.human_decision,
        human_notes=row.human_notes,
        evaluated_at=row.evaluated_at,
    )


@router.get("/rule-sets", response_model=list[RuleSetResponse])
def list_rule_sets(
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("instructor", "admin", "director")),
) -> list[RuleSetResponse]:
    rows = (
        db.query(EligibilityRuleSet)
        .filter(EligibilityRuleSet.organization_id == user.organization_id)
        .order_by(EligibilityRuleSet.code, EligibilityRuleSet.version.desc())
        .all()
    )
    return [_to_ruleset_response(r) for r in rows]


@router.post("/rule-sets", response_model=RuleSetResponse, status_code=201)
def create_rule_set(
    payload: RuleSetCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("admin", "director")),
) -> RuleSetResponse:
    latest = (
        db.query(EligibilityRuleSet)
        .filter(
            EligibilityRuleSet.organization_id == user.organization_id,
            EligibilityRuleSet.code == payload.code,
        )
        .order_by(EligibilityRuleSet.version.desc())
        .first()
    )
    version = (latest.version + 1) if latest else 1

    if payload.activate:
        db.query(EligibilityRuleSet).filter(
            EligibilityRuleSet.organization_id == user.organization_id,
            EligibilityRuleSet.code == payload.code,
            EligibilityRuleSet.is_active.is_(True),
        ).update({"is_active": False})

    row = EligibilityRuleSet(
        organization_id=user.organization_id,
        code=payload.code,
        name=payload.name,
        description=payload.description,
        version=version,
        is_active=payload.activate,
        rules_json=json.dumps(payload.rules, ensure_ascii=False),
        published_at=datetime.now(UTC) if payload.activate else None,
    )
    db.add(row)
    write_audit(
        db,
        action="eligibility.ruleset.create",
        entity_type="eligibility_rule_set",
        entity_id=row.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"code": payload.code, "version": version, "activate": payload.activate},
    )
    db.commit()
    db.refresh(row)
    return _to_ruleset_response(row)


@router.post("/evaluate", response_model=EvaluationResponse)
def evaluate_application(
    payload: EvaluateRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("instructor", "admin", "director")),
) -> EvaluationResponse:
    app = (
        db.query(HousingApplication)
        .filter(
            HousingApplication.id == payload.application_id,
            HousingApplication.organization_id == user.organization_id,
        )
        .first()
    )
    if not app:
        raise HTTPException(status_code=404, detail="Demande introuvable")

    profile = (
        db.query(CitizenProfile)
        .filter(CitizenProfile.id == app.citizen_profile_id)
        .first()
    )
    if not profile:
        raise HTTPException(status_code=404, detail="Profil citoyen introuvable")

    if payload.rule_set_id:
        ruleset = (
            db.query(EligibilityRuleSet)
            .filter(
                EligibilityRuleSet.id == payload.rule_set_id,
                EligibilityRuleSet.organization_id == user.organization_id,
            )
            .first()
        )
    else:
        ruleset = (
            db.query(EligibilityRuleSet)
            .filter(
                EligibilityRuleSet.organization_id == user.organization_id,
                EligibilityRuleSet.is_active.is_(True),
            )
            .order_by(EligibilityRuleSet.published_at.desc())
            .first()
        )
    if not ruleset:
        raise HTTPException(status_code=404, detail="Aucun jeu de règles actif")

    result, details = evaluate_rules(
        rules=parse_rules_json(ruleset.rules_json),
        profile=profile,
        application=app,
    )

    evaluation = EligibilityEvaluation(
        organization_id=user.organization_id,
        application_id=app.id,
        rule_set_id=ruleset.id,
        evaluated_by_user_id=user.id,
        result=result,
        details_json=json.dumps(details, ensure_ascii=False, default=str),
    )
    db.add(evaluation)

    # Advisory only — application eligibility_status updated as proposal
    app.eligibility_status = f"engine_{result}"
    app.eligibility_notes = (
        f"Évaluation moteur v{ruleset.version} ({ruleset.code}) = {result}. "
        "Décision humaine obligatoire."
    )

    enqueue_notification(
        db,
        organization_id=user.organization_id,
        user_id=profile.user_id,
        title="Évaluation d'éligibilité (proposition)",
        body=(
            f"Votre dossier {app.reference} a reçu une proposition d'éligibilité: {result}. "
            "Aucune décision finale n'est prise sans validation humaine."
        ),
        category="eligibility",
        related_entity_type="housing_application",
        related_entity_id=str(app.id),
    )

    write_audit(
        db,
        action="eligibility.evaluate",
        entity_type="eligibility_evaluation",
        entity_id=evaluation.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"result": result, "rule_set": ruleset.code, "version": ruleset.version},
    )
    db.commit()
    db.refresh(evaluation)
    return _to_eval_response(evaluation)


@router.post("/evaluations/{evaluation_id}/human-decision", response_model=EvaluationResponse)
def record_human_decision(
    evaluation_id: UUID,
    payload: HumanDecisionRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("instructor", "admin", "director")),
) -> EvaluationResponse:
    evaluation = (
        db.query(EligibilityEvaluation)
        .filter(
            EligibilityEvaluation.id == evaluation_id,
            EligibilityEvaluation.organization_id == user.organization_id,
        )
        .first()
    )
    if not evaluation:
        raise HTTPException(status_code=404, detail="Évaluation introuvable")

    evaluation.human_decision = payload.human_decision
    evaluation.human_notes = payload.human_notes

    app = (
        db.query(HousingApplication)
        .filter(HousingApplication.id == evaluation.application_id)
        .first()
    )
    if app:
        if payload.human_decision == "confirmed_eligible":
            app.eligibility_status = "eligible"
            app.status = "eligible"
        elif payload.human_decision == "confirmed_ineligible":
            app.eligibility_status = "ineligible"
            app.status = "rejected"
        else:
            app.eligibility_status = "deferred"
        app.eligibility_notes = payload.human_notes or app.eligibility_notes

        profile = (
            db.query(CitizenProfile)
            .filter(CitizenProfile.id == app.citizen_profile_id)
            .first()
        )
        if profile:
            enqueue_notification(
                db,
                organization_id=user.organization_id,
                user_id=profile.user_id,
                title="Décision humaine d'éligibilité",
                body=f"Dossier {app.reference}: {payload.human_decision}",
                category="eligibility",
                related_entity_type="housing_application",
                related_entity_id=str(app.id),
            )

    write_audit(
        db,
        action="eligibility.human_decision",
        entity_type="eligibility_evaluation",
        entity_id=evaluation.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"human_decision": payload.human_decision},
    )
    db.commit()
    db.refresh(evaluation)
    return _to_eval_response(evaluation)


@router.get("/evaluations/by-application/{application_id}", response_model=list[EvaluationResponse])
def list_evaluations(
    application_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("instructor", "admin", "director")),
) -> list[EvaluationResponse]:
    rows = (
        db.query(EligibilityEvaluation)
        .filter(
            EligibilityEvaluation.organization_id == user.organization_id,
            EligibilityEvaluation.application_id == application_id,
        )
        .order_by(EligibilityEvaluation.evaluated_at.desc())
        .all()
    )
    return [_to_eval_response(r) for r in rows]
