from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.api.deps import require_spaces, user_role_codes
from app.db.session import get_db
from app.models.audit import AuditLog
from app.models.citizen import CitizenProfile, HousingApplication
from app.models.org import Organization, Role, User, UserRole

router = APIRouter(prefix="/admin", tags=["admin"])

_ADMIN_SPACES = ("admin", "director", "superadmin")


class OrgSummary(BaseModel):
    id: str
    code: str
    name: str
    kind: str
    country_code: str
    is_active: bool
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


class AdminUserRow(BaseModel):
    id: str
    organization_id: str
    organization_code: str | None = None
    organization_name: str | None = None
    full_name: str
    email: str | None = None
    phone: str | None = None
    space: str
    roles: list[str]
    is_active: bool
    is_superadmin: bool
    last_login_at: str | None = None


class AdminRoleRow(BaseModel):
    id: str
    organization_id: str | None = None
    code: str
    name: str
    description: str | None = None
    permissions: str
    assigned_users: int


@router.get("/dashboard", response_model=DashboardStats)
def dashboard(
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*_ADMIN_SPACES)),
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


@router.get("/organizations", response_model=list[OrgSummary])
def list_organizations(
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*_ADMIN_SPACES)),
) -> list[OrgSummary]:
    """Liste des organisations avec compteurs — lecture ops multi-org."""
    _ = user
    orgs = db.query(Organization).order_by(Organization.code.asc()).all()
    out: list[OrgSummary] = []
    for org in orgs:
        out.append(
            OrgSummary(
                id=str(org.id),
                code=org.code,
                name=org.name,
                kind=org.kind,
                country_code=org.country_code,
                is_active=bool(org.is_active),
                users=db.query(func.count(User.id))
                .filter(User.organization_id == org.id)
                .scalar()
                or 0,
                citizens=db.query(func.count(CitizenProfile.id))
                .filter(CitizenProfile.organization_id == org.id)
                .scalar()
                or 0,
                applications=db.query(func.count(HousingApplication.id))
                .filter(HousingApplication.organization_id == org.id)
                .scalar()
                or 0,
                submitted=db.query(func.count(HousingApplication.id))
                .filter(
                    HousingApplication.organization_id == org.id,
                    HousingApplication.is_submitted.is_(True),
                )
                .scalar()
                or 0,
            )
        )
    return out


@router.get("/users", response_model=list[AdminUserRow])
def list_users(
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*_ADMIN_SPACES)),
) -> list[AdminUserRow]:
    """Utilisateurs de l'organisation courante (toutes orgs si superadmin)."""
    q = (
        db.query(User)
        .options(joinedload(User.organization), joinedload(User.roles).joinedload(UserRole.role))
        .order_by(User.full_name.asc())
    )
    if not user.is_superadmin:
        q = q.filter(User.organization_id == user.organization_id)
    rows = q.limit(500).all()
    return [
        AdminUserRow(
            id=str(u.id),
            organization_id=str(u.organization_id),
            organization_code=u.organization.code if u.organization else None,
            organization_name=u.organization.name if u.organization else None,
            full_name=u.full_name,
            email=u.email,
            phone=u.phone,
            space=u.space,
            roles=user_role_codes(u),
            is_active=bool(u.is_active),
            is_superadmin=bool(u.is_superadmin),
            last_login_at=u.last_login_at.isoformat() if u.last_login_at else None,
        )
        for u in rows
    ]


@router.get("/roles", response_model=list[AdminRoleRow])
def list_roles(
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*_ADMIN_SPACES)),
) -> list[AdminRoleRow]:
    """Rôles de l'organisation courante avec effectifs assignés."""
    roles = (
        db.query(Role)
        .filter(Role.organization_id == user.organization_id)
        .order_by(Role.code.asc())
        .all()
    )
    out: list[AdminRoleRow] = []
    for role in roles:
        assigned = (
            db.query(func.count(UserRole.id)).filter(UserRole.role_id == role.id).scalar()
            or 0
        )
        out.append(
            AdminRoleRow(
                id=str(role.id),
                organization_id=str(role.organization_id) if role.organization_id else None,
                code=role.code,
                name=role.name,
                description=role.description,
                permissions=role.permissions,
                assigned_users=int(assigned),
            )
        )
    return out


@router.get("/audit", response_model=list[dict])
def recent_audit(
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*_ADMIN_SPACES)),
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
