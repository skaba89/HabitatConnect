from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import require_spaces
from app.db.session import get_db
from app.models.citizen import CitizenProfile
from app.models.claims import Claim
from app.models.org import User
from app.schemas.claims import ClaimCreate, ClaimResponse, ClaimUpdate
from app.services.audit import write_audit
from app.services.notifications import enqueue_notification

router = APIRouter(prefix="/claims", tags=["claims"])


def _citizen_profile(db: Session, user: User) -> CitizenProfile:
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


@router.post("", response_model=ClaimResponse, status_code=201)
def create_claim(
    payload: ClaimCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("citizen")),
) -> Claim:
    profile = _citizen_profile(db, user)
    claim = Claim(
        organization_id=user.organization_id,
        citizen_profile_id=profile.id,
        application_id=payload.application_id,
        created_by_user_id=user.id,
        claim_type=payload.claim_type,
        subject=payload.subject,
        body=payload.body,
        status="open",
    )
    db.add(claim)
    write_audit(
        db,
        action="claim.create",
        entity_type="claim",
        entity_id=claim.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
    )
    db.commit()
    db.refresh(claim)
    return claim


@router.get("/mine", response_model=list[ClaimResponse])
def my_claims(
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("citizen")),
) -> list[Claim]:
    profile = _citizen_profile(db, user)
    return (
        db.query(Claim)
        .filter(
            Claim.organization_id == user.organization_id,
            Claim.citizen_profile_id == profile.id,
        )
        .order_by(Claim.created_at.desc())
        .all()
    )


@router.get("/inbox", response_model=list[ClaimResponse])
def claims_inbox(
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("instructor", "admin", "director")),
) -> list[Claim]:
    return (
        db.query(Claim)
        .filter(Claim.organization_id == user.organization_id)
        .order_by(Claim.created_at.desc())
        .limit(200)
        .all()
    )


@router.patch("/{claim_id}", response_model=ClaimResponse)
def update_claim(
    claim_id: UUID,
    payload: ClaimUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("instructor", "admin", "director")),
) -> Claim:
    claim = (
        db.query(Claim)
        .filter(Claim.id == claim_id, Claim.organization_id == user.organization_id)
        .first()
    )
    if not claim:
        raise HTTPException(status_code=404, detail="Réclamation introuvable")

    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        setattr(claim, key, value)
    claim.assigned_to_user_id = user.id

    profile = (
        db.query(CitizenProfile)
        .filter(CitizenProfile.id == claim.citizen_profile_id)
        .first()
    )
    if profile and payload.status:
        enqueue_notification(
            db,
            organization_id=user.organization_id,
            user_id=profile.user_id,
            title="Mise à jour de votre réclamation",
            body=f"Votre réclamation « {claim.subject} » est maintenant: {payload.status}",
            category="claims",
            related_entity_type="claim",
            related_entity_id=str(claim.id),
        )

    write_audit(
        db,
        action="claim.update",
        entity_type="claim",
        entity_id=claim.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details=data,
    )
    db.commit()
    db.refresh(claim)
    return claim
