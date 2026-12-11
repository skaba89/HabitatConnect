from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.deps import require_spaces
from app.db.session import get_db
from app.models.audit import AuditLog
from app.models.citizen import CitizenProfile, HousingApplication
from app.models.org import Organization, User

router = APIRouter(prefix="/admin", tags=["admin"])


class OrgSummary(BaseModel):
    id: str
    code: str
    name: str
    users: int
    citizens: int
    applications: int
    submitted: int


class DashboardStats(BaseModel):
    organizations: int
    users: int
    citizens: int
    applications: int
    submitted_applications: int
    audit_events: int


@router.get("/dashboard", response_model=DashboardStats)
def dashboard(
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("admin", "director", "superadmin")),
) -> DashboardStats:
    org_id = user.organization_id
    return DashboardStats(
        organizations=db.query(func.count(Organization.id)).scalar() or 0,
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


@router.get("/audit", response_model=list[dict])
def recent_audit(
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("admin", "director", "superadmin")),
) -> list[dict]:
    rows = (
        db.query(AuditLog)
        .filter(AuditLog.organization_id == user.organization_id)
        .order_by(AuditLog.created_at.desc())
        .limit(50)
        .all()
    )
    return [
        {
            "id": str(r.id),
            "action": r.action,
            "entity_type": r.entity_type,
            "entity_id": r.entity_id,
            "created_at": r.created_at.isoformat(),
            "actor_user_id": str(r.actor_user_id) if r.actor_user_id else None,
        }
        for r in rows
    ]
