from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import require_spaces
from app.db.session import get_db
from app.models.citizen import CitizenProfile
from app.models.org import User
from app.schemas.citizen import CitizenProfileResponse, CitizenProfileUpdate
from app.services.audit import write_audit

router = APIRouter(prefix="/citizens", tags=["citizens"])


@router.get("/me/profile", response_model=CitizenProfileResponse)
def get_my_profile(
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("citizen", "instructor", "admin")),
) -> CitizenProfile:
    profile = (
        db.query(CitizenProfile)
        .filter(
            CitizenProfile.user_id == user.id,
            CitizenProfile.organization_id == user.organization_id,
        )
        .first()
    )
    if not profile:
        raise HTTPException(status_code=404, detail="Profil citoyen introuvable")
    return profile


@router.put("/me/profile", response_model=CitizenProfileResponse)
def update_my_profile(
    payload: CitizenProfileUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("citizen")),
) -> CitizenProfile:
    profile = (
        db.query(CitizenProfile)
        .filter(
            CitizenProfile.user_id == user.id,
            CitizenProfile.organization_id == user.organization_id,
        )
        .first()
    )
    if not profile:
        raise HTTPException(status_code=404, detail="Profil citoyen introuvable")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(profile, field, value)

    write_audit(
        db,
        action="citizen.profile.update",
        entity_type="citizen_profile",
        entity_id=profile.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"fields": list(payload.model_dump(exclude_unset=True).keys())},
    )
    db.commit()
    db.refresh(profile)
    return profile


@router.get("/profiles", response_model=list[CitizenProfileResponse])
def list_profiles(
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("instructor", "admin", "director")),
) -> list[CitizenProfile]:
    return (
        db.query(CitizenProfile)
        .filter(CitizenProfile.organization_id == user.organization_id)
        .order_by(CitizenProfile.created_at.desc())
        .limit(100)
        .all()
    )
