import secrets
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import require_spaces
from app.db.session import get_db
from app.models.citizen import CitizenProfile, HousingApplication
from app.models.org import User
from app.schemas.citizen import (
    HousingApplicationCreate,
    HousingApplicationResponse,
    HousingApplicationUpdate,
)
from app.services.audit import write_audit

router = APIRouter(prefix="/applications", tags=["applications"])


def _reference() -> str:
    stamp = datetime.now(UTC).strftime("%Y%m%d")
    return f"HL-{stamp}-{secrets.token_hex(3).upper()}"


def _get_citizen_profile(db: Session, user: User) -> CitizenProfile:
    profile = (
        db.query(CitizenProfile)
        .filter(
            CitizenProfile.user_id == user.id,
            CitizenProfile.organization_id == user.organization_id,
        )
        .first()
    )
    if not profile:
        raise HTTPException(status_code=404, detail="Profil citoyen requis")
    return profile


@router.get("/mine", response_model=list[HousingApplicationResponse])
def list_mine(
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("citizen")),
) -> list[HousingApplication]:
    profile = _get_citizen_profile(db, user)
    return (
        db.query(HousingApplication)
        .filter(
            HousingApplication.citizen_profile_id == profile.id,
            HousingApplication.organization_id == user.organization_id,
        )
        .order_by(HousingApplication.created_at.desc())
        .all()
    )


@router.post("", response_model=HousingApplicationResponse, status_code=201)
def create_application(
    payload: HousingApplicationCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("citizen")),
) -> HousingApplication:
    profile = _get_citizen_profile(db, user)
    app = HousingApplication(
        organization_id=user.organization_id,
        citizen_profile_id=profile.id,
        reference=_reference(),
        status="draft",
        desired_typology=payload.desired_typology,
        desired_region=payload.desired_region,
        desired_commune=payload.desired_commune,
        requested_amount_gnf=payload.requested_amount_gnf,
    )
    db.add(app)
    write_audit(
        db,
        action="application.create",
        entity_type="housing_application",
        entity_id=app.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
    )
    db.commit()
    db.refresh(app)
    return app


@router.post("/{application_id}/submit", response_model=HousingApplicationResponse)
def submit_application(
    application_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("citizen")),
) -> HousingApplication:
    profile = _get_citizen_profile(db, user)
    app = (
        db.query(HousingApplication)
        .filter(
            HousingApplication.id == application_id,
            HousingApplication.citizen_profile_id == profile.id,
            HousingApplication.organization_id == user.organization_id,
        )
        .first()
    )
    if not app:
        raise HTTPException(status_code=404, detail="Demande introuvable")
    if app.is_submitted:
        raise HTTPException(status_code=409, detail="Demande déjà soumise")
    app.is_submitted = True
    app.status = "submitted"
    app.instruction_stage = "submitted"
    write_audit(
        db,
        action="application.submit",
        entity_type="housing_application",
        entity_id=app.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
    )
    db.commit()
    db.refresh(app)
    return app


@router.get("/inbox", response_model=list[HousingApplicationResponse])
def instructor_inbox(
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("instructor", "admin", "director")),
) -> list[HousingApplication]:
    return (
        db.query(HousingApplication)
        .filter(
            HousingApplication.organization_id == user.organization_id,
            HousingApplication.is_submitted.is_(True),
        )
        .order_by(HousingApplication.updated_at.desc())
        .limit(200)
        .all()
    )


@router.patch("/{application_id}", response_model=HousingApplicationResponse)
def update_application(
    application_id: str,
    payload: HousingApplicationUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(
        require_spaces("citizen", "instructor", "admin", "director")
    ),
) -> HousingApplication:
    query = db.query(HousingApplication).filter(
        HousingApplication.id == application_id,
        HousingApplication.organization_id == user.organization_id,
    )
    if user.space == "citizen":
        profile = _get_citizen_profile(db, user)
        query = query.filter(HousingApplication.citizen_profile_id == profile.id)
    app = query.first()
    if not app:
        raise HTTPException(status_code=404, detail="Demande introuvable")

    data = payload.model_dump(exclude_unset=True)
    if user.space == "citizen":
        forbidden = {"status", "eligibility_status", "eligibility_notes", "instructor_notes"}
        data = {k: v for k, v in data.items() if k not in forbidden}
        if app.is_submitted:
            raise HTTPException(status_code=409, detail="Demande soumise non modifiable")

    for field, value in data.items():
        setattr(app, field, value)

    write_audit(
        db,
        action="application.update",
        entity_type="housing_application",
        entity_id=app.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"fields": list(data.keys())},
    )
    db.commit()
    db.refresh(app)
    return app
